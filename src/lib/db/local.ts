import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Evening, Game, Player, Registration } from "../types";
import { DomainError, nameKey, type Repository } from "./repository";

interface Db {
  evenings: Evening[];
  players: Player[];
  registrations: Registration[];
  games: Game[];
}

const DB_FILE = path.join(/*turbopackIgnore: true*/ process.cwd(), ".data", "db.json");

let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<Db> {
  try {
    return JSON.parse(await fs.readFile(/*turbopackIgnore: true*/ DB_FILE, "utf8")) as Db;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT")
      return { evenings: [], players: [], registrations: [], games: [] };
    throw e;
  }
}

async function save(db: Db) {
  await fs.mkdir(/*turbopackIgnore: true*/ path.dirname(DB_FILE), { recursive: true });
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  await fs.writeFile(/*turbopackIgnore: true*/ tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(/*turbopackIgnore: true*/ tmp, DB_FILE);
}

/** Serialisiert Schreibzugriffe, damit parallele Anfragen sich nicht überschreiben. */
function mutate<T>(fn: (db: Db) => T): Promise<T> {
  const run = queue.then(async () => {
    const db = await load();
    const result = fn(db);
    await save(db);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

async function read<T>(fn: (db: Db) => T): Promise<T> {
  await queue;
  return fn(await load());
}

const now = () => new Date().toISOString();

export const localRepository: Repository = {
  kind: "local",

  listEvenings: () => read((db) => [...db.evenings]),
  getEvening: (id) => read((db) => db.evenings.find((e) => e.id === id) ?? null),
  createEvening: (input) =>
    mutate((db) => {
      const evening: Evening = {
        id: randomUUID(),
        ...input,
        registrationOpen: true,
        startedAt: null,
        closedAt: null,
        createdAt: now(),
      };
      db.evenings.push(evening);
      return evening;
    }),
  updateEvening: (id, patch) =>
    mutate((db) => {
      const e = db.evenings.find((x) => x.id === id);
      if (!e) throw new DomainError("Abend nicht gefunden.");
      Object.assign(e, patch);
    }),
  deleteEvening: (id) =>
    mutate((db) => {
      db.evenings = db.evenings.filter((e) => e.id !== id);
      db.registrations = db.registrations.filter((r) => r.eveningId !== id);
      db.games = db.games.filter((g) => g.eveningId !== id);
    }),

  listPlayers: () => read((db) => [...db.players]),
  findPlayerByName: (name) =>
    read((db) => db.players.find((p) => nameKey(p.name) === nameKey(name)) ?? null),
  createPlayer: (name) =>
    mutate((db) => {
      if (db.players.some((p) => nameKey(p.name) === nameKey(name)))
        throw new DomainError(`Der Spielername „${name}“ ist bereits vergeben.`);
      const player: Player = { id: randomUUID(), name, createdAt: now() };
      db.players.push(player);
      return player;
    }),

  listRegistrations: (eveningId) =>
    read((db) => db.registrations.filter((r) => !eveningId || r.eveningId === eveningId)),
  upsertRegistration: (eveningId, playerId, status) =>
    mutate((db) => {
      const existing = db.registrations.find(
        (r) => r.eveningId === eveningId && r.playerId === playerId,
      );
      if (existing) {
        if (existing.status !== status) {
          existing.status = status;
          existing.updatedAt = now();
        }
        return;
      }
      const ts = now();
      db.registrations.push({
        id: randomUUID(),
        eveningId,
        playerId,
        status,
        createdAt: ts,
        updatedAt: ts,
      });
    }),
  deleteRegistration: (eveningId, playerId) =>
    mutate((db) => {
      db.registrations = db.registrations.filter(
        (r) => !(r.eveningId === eveningId && r.playerId === playerId),
      );
    }),

  listGames: (eveningId) =>
    read((db) => db.games.filter((g) => !eveningId || g.eveningId === eveningId)),
  createGame: (input) =>
    mutate((db) => {
      const group = db.games.filter(
        (g) => g.eveningId === input.eveningId && g.groupNo === input.groupNo,
      );
      // gleiche Garantien wie die Datenbank-Constraints in Supabase
      if (group.some((g) => g.seq === input.seq))
        throw new DomainError("Dieses Spiel wurde gerade bereits erfasst. Bitte neu laden.");
      if (group.some((g) => g.type === "aaa" && g.result === "win"))
        throw new DomainError("Die AAA-Serie ist bereits abgeschlossen.");
      if ((input.seq === 1) !== (input.type === "warm"))
        throw new DomainError("Nur das erste Spiel eines Abends ist ein Warm-ARAM.");
      const game: Game = { id: randomUUID(), ...input, createdAt: now() };
      db.games.push(game);
      return game;
    }),
  deleteGame: (id) =>
    mutate((db) => {
      db.games = db.games.filter((g) => g.id !== id);
    }),
};
