import { assignGroups, computeSeries, groupRoster } from "../aaa";
import { DEMO_PASSWORD } from "../config";
import type { Evening, Player, Registration, RegistrationStatus } from "../types";
import { EMPTY_SNAPSHOT, type Snapshot } from "../views";
import { DomainError, nameKey, type DataSource, type StaffRole } from "./source";

/**
 * Demo-Datenquelle: speichert alles im localStorage dieses Browsers.
 * Bildet dieselben Schutzregeln nach wie die Supabase-Datenbank.
 */
const DB_KEY = "aram-night.demo-db";
const ROLE_KEY = "aram-night.demo-role";

interface DemoDb extends Snapshot {
  /** playerId → Geräte-IDs, die diesen Spieler eingetragen haben */
  devices: Record<string, string[]>;
}

function load(): DemoDb {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw) as DemoDb;
  } catch {
    /* defekte Daten ignorieren */
  }
  return { ...structuredClone(EMPTY_SNAPSHOT), devices: {} };
}

function mutate<T>(fn: (db: DemoDb) => T): T {
  const db = load();
  const result = fn(db);
  localStorage.setItem(DB_KEY, JSON.stringify(db));
  return result;
}

const now = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();

function requireStaff() {
  if (!localStorage.getItem(ROLE_KEY)) throw new DomainError("Nur Organisatoren dürfen das.");
}

function upsertRegistration(db: DemoDb, eveningId: string, playerId: string, status: RegistrationStatus) {
  const existing = db.registrations.find((r) => r.eveningId === eveningId && r.playerId === playerId);
  if (existing) {
    if (existing.status !== status) {
      existing.status = status;
      existing.updatedAt = now();
    }
    return;
  }
  const ts = now();
  const reg: Registration = { id: uuid(), eveningId, playerId, status, createdAt: ts, updatedAt: ts };
  db.registrations.push(reg);
}

function findOrCreatePlayer(db: DemoDb, name: string): Player {
  let player = db.players.find((p) => nameKey(p.name) === nameKey(name));
  if (!player) {
    player = { id: uuid(), name, createdAt: now() };
    db.players.push(player);
  }
  return player;
}

function openEvening(db: DemoDb, id: string): Evening {
  const e = db.evenings.find((x) => x.id === id);
  if (!e) throw new DomainError("Dieser ARAM-Abend existiert nicht (mehr).");
  return e;
}

export const demoSource: DataSource = {
  kind: "demo",

  async load() {
    const { evenings, players, registrations, games } = load();
    return { evenings, players, registrations, games };
  },

  async currentStaffRole() {
    return (localStorage.getItem(ROLE_KEY) as StaffRole | null) ?? null;
  },
  async login(_email, password) {
    if (password !== DEMO_PASSWORD) throw new DomainError("Falsches Passwort.");
    localStorage.setItem(ROLE_KEY, "admin");
    return "admin";
  },
  async logout() {
    localStorage.removeItem(ROLE_KEY);
  },

  async signUp(eveningId, name, status, deviceId) {
    return mutate((db) => {
      const e = openEvening(db, eveningId);
      if (e.closedAt || !e.registrationOpen) throw new DomainError("Die Anmeldung für diesen Abend ist geschlossen.");
      const player = findOrCreatePlayer(db, name);
      const reg = db.registrations.find((r) => r.eveningId === eveningId && r.playerId === player.id);
      const ownDevice = (db.devices[player.id] ?? []).includes(deviceId);
      if (reg && !ownDevice)
        throw new DomainError(
          `„${player.name}“ ist für diesen Abend bereits eingetragen. Doppelte Anmeldungen sind nicht möglich.`,
        );
      db.devices[player.id] = [...new Set([...(db.devices[player.id] ?? []), deviceId])];
      upsertRegistration(db, eveningId, player.id, status);
      return player;
    });
  },
  async setMyStatus(eveningId, playerId, status, deviceId) {
    mutate((db) => {
      const e = openEvening(db, eveningId);
      if (e.closedAt || !e.registrationOpen) throw new DomainError("Die Anmeldung für diesen Abend ist geschlossen.");
      if (!(db.devices[playerId] ?? []).includes(deviceId))
        throw new DomainError("Du kannst nur deinen eigenen Status ändern.");
      upsertRegistration(db, eveningId, playerId, status);
    });
  },

  async createEvening(input) {
    requireStaff();
    return mutate((db) => {
      if (db.evenings.some((e) => e.date === input.date))
        throw new DomainError("Für dieses Datum gibt es bereits einen ARAM-Abend.");
      const evening: Evening = {
        id: uuid(),
        ...input,
        registrationOpen: true,
        startedAt: null,
        closedAt: null,
        createdAt: now(),
      };
      db.evenings.push(evening);
      return evening;
    });
  },
  async updateEvening(id, patch) {
    requireStaff();
    mutate((db) => Object.assign(openEvening(db, id), patch));
  },
  async deleteEvening(id) {
    requireStaff();
    mutate((db) => {
      db.evenings = db.evenings.filter((e) => e.id !== id);
      db.registrations = db.registrations.filter((r) => r.eveningId !== id);
      db.games = db.games.filter((g) => g.eveningId !== id);
    });
  },
  async addPlayer(eveningId, name, status) {
    requireStaff();
    return mutate((db) => {
      openEvening(db, eveningId);
      const player = findOrCreatePlayer(db, name);
      upsertRegistration(db, eveningId, player.id, status);
      return player;
    });
  },
  async setRegistration(eveningId, playerId, status) {
    requireStaff();
    mutate((db) => upsertRegistration(db, eveningId, playerId, status));
  },
  async deleteRegistration(eveningId, playerId) {
    requireStaff();
    mutate((db) => {
      db.registrations = db.registrations.filter((r) => !(r.eveningId === eveningId && r.playerId === playerId));
    });
  },
  async createGame(input) {
    requireStaff();
    mutate((db) => {
      const e = openEvening(db, input.eveningId);
      if (!e.startedAt) throw new DomainError("Der Abend wurde noch nicht gestartet.");
      const group = db.games.filter((g) => g.eveningId === input.eveningId && g.groupNo === input.groupNo);
      if (input.seq !== group.length + 1)
        throw new DomainError("Der Spielstand hat sich geändert. Bitte neu laden.");
      // § 1 / § 7: nach einem AAA-Sieg nur weiter, wenn ein neuer Spieler in der Gruppe ist
      const groups = assignGroups(db.registrations.filter((r) => r.eveningId === input.eveningId), db.players);
      if (computeSeries(input.groupNo, group, groupRoster(groups, input.groupNo)).completed)
        throw new DomainError("Die AAA-Serie ist bereits abgeschlossen.");
      if ((input.seq === 1) !== (input.type === "warm"))
        throw new DomainError("Nur das erste Spiel eines Abends ist ein Warm-ARAM.");
      db.games.push({ id: uuid(), ...input, createdAt: now() });
    });
  },
  async deleteGame(id) {
    requireStaff();
    mutate((db) => {
      db.games = db.games.filter((g) => g.id !== id);
    });
  },
};
