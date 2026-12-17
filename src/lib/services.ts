import "server-only";
import { connection } from "next/server";
import {
  assignGroups,
  computeSeries,
  eveningStatus,
  gameRecordingError,
  nextGameType,
  relevantGroupNumbers,
  type Group,
  type SeriesState,
} from "./aaa";
import { DomainError, getRepo } from "./db";
import { computeStats } from "./stats";
import { checkAaaGate, todayInZone, type AaaGate } from "./time";
import type {
  Evening,
  EveningStatus,
  Game,
  Player,
  Registration,
  RegistrationStatus,
} from "./types";

/* ------------------------------------------------------------------ */
/* Lesen                                                               */
/* ------------------------------------------------------------------ */

export interface RegistrationView {
  registration: Registration;
  player: Player;
}

export interface EveningView {
  evening: Evening;
  status: EveningStatus;
  gate: AaaGate;
  groups: Group[];
  maybe: RegistrationView[];
  declined: RegistrationView[];
  confirmedCount: number;
  series: SeriesState[];
  games: Game[];
  players: Player[];
  todayAaaWins: number;
}

function buildEveningView(
  evening: Evening,
  registrations: Registration[],
  games: Game[],
  players: Player[],
  now: Date,
): EveningView {
  const byId = new Map(players.map((p) => [p.id, p]));
  const groups = assignGroups(registrations, players);
  const series = relevantGroupNumbers(groups, games).map((n) => computeSeries(n, games));
  const withPlayer = (status: RegistrationStatus) =>
    registrations
      .filter((r) => r.status === status && byId.has(r.playerId))
      .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
      .map((r) => ({ registration: r, player: byId.get(r.playerId)! }));

  return {
    evening,
    status: eveningStatus(evening, series),
    gate: checkAaaGate(evening.date, now),
    groups,
    maybe: withPlayer("vielleicht"),
    declined: withPlayer("abgemeldet"),
    confirmedCount: groups.reduce((n, g) => n + g.members.length, 0),
    series,
    games,
    players,
    todayAaaWins: games.filter((g) => g.type === "aaa" && g.result === "win").length,
  };
}

export async function getEveningView(id: string): Promise<EveningView | null> {
  await connection();
  const repo = getRepo();
  const evening = await repo.getEvening(id);
  if (!evening) return null;
  const [registrations, games, players] = await Promise.all([
    repo.listRegistrations(id),
    repo.listGames(id),
    repo.listPlayers(),
  ]);
  return buildEveningView(evening, registrations, games, players, new Date());
}

/**
 * Wählt den "nächsten" Abend für das Dashboard:
 * 1. ein laufender (gestartet, nicht abgeschlossen) Abend,
 * 2. sonst der früheste kommende Abend ab heute,
 * 3. sonst der zuletzt gespielte Abend.
 */
export async function getDashboard() {
  await connection();
  const repo = getRepo();
  const now = new Date();
  const today = todayInZone(now);
  const [evenings, registrations, games, players] = await Promise.all([
    repo.listEvenings(),
    repo.listRegistrations(),
    repo.listGames(),
    repo.listPlayers(),
  ]);

  const views = evenings.map((e) =>
    buildEveningView(
      e,
      registrations.filter((r) => r.eveningId === e.id),
      games.filter((g) => g.eveningId === e.id),
      players,
      now,
    ),
  );
  const byDate = [...views].sort((a, b) => a.evening.date.localeCompare(b.evening.date));
  const current =
    byDate.find((v) => v.status === "aktiv") ??
    byDate.find((v) => v.evening.date >= today && v.status !== "abgeschlossen") ??
    byDate.filter((v) => v.evening.date <= today).at(-1) ??
    null;

  const todayWins = games.filter(
    (g) =>
      g.type === "aaa" &&
      g.result === "win" &&
      evenings.find((e) => e.id === g.eveningId)?.date === today,
  ).length;

  return {
    current,
    upcoming: byDate.filter((v) => v.evening.date >= today && v !== current).slice(0, 3),
    stats: computeStats(evenings, games, players),
    todayWins,
    today,
  };
}

export async function listEveningViews() {
  await connection();
  const repo = getRepo();
  const now = new Date();
  const [evenings, registrations, games, players] = await Promise.all([
    repo.listEvenings(),
    repo.listRegistrations(),
    repo.listGames(),
    repo.listPlayers(),
  ]);
  return evenings
    .map((e) =>
      buildEveningView(
        e,
        registrations.filter((r) => r.eveningId === e.id),
        games.filter((g) => g.eveningId === e.id),
        players,
        now,
      ),
    )
    .sort((a, b) => b.evening.date.localeCompare(a.evening.date));
}

export async function getStats() {
  await connection();
  const repo = getRepo();
  const [evenings, games, players] = await Promise.all([
    repo.listEvenings(),
    repo.listGames(),
    repo.listPlayers(),
  ]);
  return computeStats(evenings, games, players);
}

export async function getPlayer(id: string | null): Promise<Player | null> {
  if (!id) return null;
  await connection();
  const players = await getRepo().listPlayers();
  return players.find((p) => p.id === id) ?? null;
}

/* ------------------------------------------------------------------ */
/* Schreiben                                                           */
/* ------------------------------------------------------------------ */

async function requireEvening(id: string): Promise<Evening> {
  const evening = await getRepo().getEvening(id);
  if (!evening) throw new DomainError("Dieser ARAM-Abend existiert nicht (mehr).");
  return evening;
}

async function assertRegistrationOpen(evening: Evening, byOrganizer: boolean) {
  if (evening.closedAt) throw new DomainError("Dieser Abend ist bereits beendet.");
  if (!byOrganizer && !evening.registrationOpen)
    throw new DomainError("Die Anmeldung für diesen Abend ist geschlossen.");
}

/**
 * Spieler trägt sich (oder der Organisator trägt jemanden) mit Spielernamen ein.
 * Schutz vor doppelten Anmeldungen: Ein Name kann pro Abend nur einmal eingetragen werden.
 * Gehört der Name schon zu einem anderen Gerät, darf nur der Organisator ihn ändern.
 */
export async function signUp(input: {
  eveningId: string;
  name: string;
  status: RegistrationStatus;
  currentPlayerId: string | null;
  byOrganizer: boolean;
}): Promise<Player> {
  const repo = getRepo();
  const evening = await requireEvening(input.eveningId);
  await assertRegistrationOpen(evening, input.byOrganizer);

  let player = await repo.findPlayerByName(input.name);
  if (player) {
    const regs = await repo.listRegistrations(evening.id);
    const existing = regs.find((r) => r.playerId === player!.id);
    const isSelf = player.id === input.currentPlayerId;
    if (existing && !isSelf && !input.byOrganizer) {
      throw new DomainError(
        `„${player.name}“ ist für diesen Abend bereits eingetragen. Doppelte Anmeldungen sind nicht möglich.`,
      );
    }
    if (existing && existing.status === input.status) {
      throw new DomainError(`„${player.name}“ ist bereits als „${input.status}“ eingetragen.`);
    }
  } else {
    player = await repo.createPlayer(input.name);
  }
  await repo.upsertRegistration(evening.id, player.id, input.status);
  return player;
}

export async function setRegistrationStatus(input: {
  eveningId: string;
  playerId: string;
  status: RegistrationStatus;
  byOrganizer: boolean;
}) {
  const repo = getRepo();
  const evening = await requireEvening(input.eveningId);
  await assertRegistrationOpen(evening, input.byOrganizer);
  const players = await repo.listPlayers();
  if (!players.some((p) => p.id === input.playerId))
    throw new DomainError("Spieler nicht gefunden.");
  await repo.upsertRegistration(evening.id, input.playerId, input.status);
}

export async function removeRegistration(eveningId: string, playerId: string) {
  await requireEvening(eveningId);
  await getRepo().deleteRegistration(eveningId, playerId);
}

export async function createEvening(input: {
  date: string;
  startTime: string;
  title: string;
  notes: string | null;
}) {
  if (input.date < todayInZone()) throw new DomainError("Ein neuer Abend kann nicht in der Vergangenheit liegen.");
  const existing = (await getRepo().listEvenings()).filter((e) => e.date === input.date);
  if (existing.length) throw new DomainError("Für dieses Datum gibt es bereits einen ARAM-Abend.");
  return getRepo().createEvening(input);
}

export async function setRegistrationOpen(eveningId: string, open: boolean) {
  const evening = await requireEvening(eveningId);
  if (evening.closedAt && open) throw new DomainError("Der Abend ist bereits beendet.");
  await getRepo().updateEvening(eveningId, { registrationOpen: open });
}

/** § 6 – Ein Abend darf erst ab 18:00 Uhr gestartet werden. */
export async function startEvening(eveningId: string, now = new Date()) {
  const evening = await requireEvening(eveningId);
  if (evening.startedAt) throw new DomainError("Der Abend läuft bereits.");
  if (evening.closedAt) throw new DomainError("Der Abend ist bereits beendet.");
  const gate = checkAaaGate(evening.date, now);
  if (!gate.allowed) throw new DomainError(gate.reason);
  await getRepo().updateEvening(eveningId, { startedAt: now.toISOString() });
}

export async function closeEvening(eveningId: string) {
  const evening = await requireEvening(eveningId);
  if (evening.closedAt) throw new DomainError("Der Abend ist bereits beendet.");
  await getRepo().updateEvening(eveningId, { closedAt: new Date().toISOString(), registrationOpen: false });
}

export async function reopenEvening(eveningId: string) {
  await requireEvening(eveningId);
  await getRepo().updateEvening(eveningId, { closedAt: null });
}

export async function deleteEvening(eveningId: string) {
  await requireEvening(eveningId);
  await getRepo().deleteEvening(eveningId);
}

/**
 * Erfasst das nächste Spiel einer Gruppe. Der Spieltyp wird automatisch bestimmt:
 * erstes Spiel = Warm-ARAM, danach AAA. Nach einem AAA-Sieg ist die Serie abgeschlossen.
 */
export async function recordGame(input: {
  eveningId: string;
  groupNo: number;
  result: Game["result"];
  now?: Date;
}) {
  const repo = getRepo();
  const now = input.now ?? new Date();
  const evening = await requireEvening(input.eveningId);
  const [games, registrations, players] = await Promise.all([
    repo.listGames(evening.id),
    repo.listRegistrations(evening.id),
    repo.listPlayers(),
  ]);
  const series = computeSeries(input.groupNo, games);
  const gate = checkAaaGate(evening.date, now);
  const error = gameRecordingError(evening, series, gate.allowed, gate.reason);
  if (error) throw new DomainError(error);

  const group = assignGroups(registrations, players).find((g) => g.groupNo === input.groupNo);
  if (!group && series.games.length === 0)
    throw new DomainError(`Gruppe ${input.groupNo} hat keine angemeldeten Spieler.`);

  const type = nextGameType(series.games);
  const game = await repo.createGame({
    eveningId: evening.id,
    groupNo: input.groupNo,
    seq: series.games.length + 1,
    type,
    result: input.result,
    playerIds: group?.members.map((m) => m.player.id) ?? series.games.at(-1)?.playerIds ?? [],
  });
  return { game, completedNow: type === "aaa" && input.result === "win" };
}

/** Macht das zuletzt erfasste Spiel einer Gruppe rückgängig (Korrektur von Fehleingaben). */
export async function undoLastGame(eveningId: string, groupNo: number) {
  const repo = getRepo();
  await requireEvening(eveningId);
  const series = computeSeries(groupNo, await repo.listGames(eveningId));
  const last = series.games.at(-1);
  if (!last) throw new DomainError("Es gibt kein Spiel zum Rückgängigmachen.");
  await repo.deleteGame(last.id);
}
