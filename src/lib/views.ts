/**
 * Abgeleitete Ansichten auf einen Datenstand – reine Funktionen, laufen im Browser.
 */
import {
  assignGroups,
  computeSeries,
  groupRoster,
  eveningStatus,
  relevantGroupNumbers,
  type Group,
  type SeriesState,
} from "./aaa";
import { checkAaaGate, todayInZone, type AaaGate } from "./time";
import type {
  Evening,
  EveningStatus,
  Game,
  Player,
  Registration,
  RegistrationStatus,
} from "./types";

export interface Snapshot {
  evenings: Evening[];
  players: Player[];
  registrations: Registration[];
  games: Game[];
}

export const EMPTY_SNAPSHOT: Snapshot = { evenings: [], players: [], registrations: [], games: [] };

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
}

export function buildEveningView(snapshot: Snapshot, evening: Evening, now: Date): EveningView {
  const registrations = snapshot.registrations.filter((r) => r.eveningId === evening.id);
  const games = snapshot.games.filter((g) => g.eveningId === evening.id);
  const byId = new Map(snapshot.players.map((p) => [p.id, p]));
  const groups = assignGroups(registrations, snapshot.players);
  // § 7: Neustart bei neuen Spielern nur für Abende, die noch nicht beendet wurden.
  const series = relevantGroupNumbers(groups, games).map((n) =>
    computeSeries(n, games, evening.closedAt ? undefined : groupRoster(groups, n)),
  );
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
  };
}

export function myRegistrationStatus(view: EveningView, playerId: string | null): RegistrationStatus | null {
  if (!playerId) return null;
  return (
    [...view.groups.flatMap((g) => g.members), ...view.maybe, ...view.declined].find(
      (v) => v.player.id === playerId,
    )?.registration.status ?? null
  );
}

export function allEveningViews(snapshot: Snapshot, now: Date): EveningView[] {
  return snapshot.evenings
    .map((e) => buildEveningView(snapshot, e, now))
    .sort((a, b) => b.evening.date.localeCompare(a.evening.date));
}

/**
 * Wählt den "nächsten" Abend für das Dashboard:
 * 1. ein laufender (gestartet, nicht abgeschlossen) Abend,
 * 2. sonst der früheste kommende Abend ab heute,
 * 3. sonst der zuletzt gespielte Abend.
 */
export function pickCurrentEvening(views: EveningView[], now: Date): EveningView | null {
  const today = todayInZone(now);
  const byDate = [...views].sort((a, b) => a.evening.date.localeCompare(b.evening.date));
  return (
    byDate.find((v) => v.status === "aktiv") ??
    byDate.find((v) => v.evening.date >= today && v.status !== "abgeschlossen") ??
    byDate.filter((v) => v.evening.date <= today).at(-1) ??
    null
  );
}

export function aaaWinsOn(snapshot: Snapshot, date: string): number {
  const ids = new Set(snapshot.evenings.filter((e) => e.date === date).map((e) => e.id));
  return snapshot.games.filter((g) => ids.has(g.eveningId) && g.type === "aaa" && g.result === "win")
    .length;
}
