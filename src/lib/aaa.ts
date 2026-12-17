/**
 * Das AAA-System – reine Funktionen ohne Datenbankzugriff, damit die Regeln testbar sind.
 */
import { MAX_GROUP_SIZE } from "./config";
import type {
  Evening,
  EveningStatus,
  Game,
  GameType,
  Player,
  Registration,
} from "./types";

export type SeriesMode = "warmup" | "aaa" | "completed";

export interface SeriesState {
  groupNo: number;
  games: Game[];
  warmGame: Game | null;
  aaaGames: Game[];
  /** AAA-Siege insgesamt (über alle Durchgänge) */
  aaaWins: number;
  aaaLosses: number;
  /** Durchgang der Serie: 1 = erstes AAA, 2+ = Neustart wegen neuer Spieler (§ 7) */
  round: number;
  /** AAA-Spiele des aktuellen (bzw. gerade gewonnenen) Durchgangs */
  roundGames: Game[];
  roundLosses: number;
  /** Spieler, die nach dem letzten AAA-Sieg neu in die Gruppe gekommen sind (§ 7) */
  newcomerIds: string[];
  /** Serie erfolgreich abgeschlossen: letzter AAA-Sieg und seitdem kein neuer Spieler */
  completed: boolean;
  /** Was als Nächstes gespielt wird bzw. Endzustand */
  mode: SeriesMode;
  nextGameType: GameType | null;
  /** Niederlagen bis zum ersten AAA-Sieg (null, solange kein Sieg) */
  lossesBeforeWin: number | null;
}

/**
 * Leitet den Zustand einer AAA-Serie (eine Gruppe an einem Abend) aus ihren Spielen ab.
 * - Das erste Spiel ist immer das Warm-ARAM (§ 2) – ein Sieg zählt nicht.
 * - Danach läuft die AAA-Serie, Niederlagen beenden sie nicht.
 * - Ein AAA-Sieg schließt die Serie ab (§ 1).
 * - § 7: Ist nach dem letzten AAA-Sieg ein neuer Spieler in der Gruppe (`roster` = aktuelle
 *   Gruppenmitglieder), beginnt das AAA für die ganze Gruppe von vorne – ohne neues Warm-ARAM.
 *   Ohne `roster` (z. B. für beendete Abende/Statistik) wird kein Neustart erkannt.
 */
export function computeSeries(groupNo: number, allGames: Game[], roster?: string[]): SeriesState {
  const games = allGames.filter((g) => g.groupNo === groupNo).sort((a, b) => a.seq - b.seq);
  const warmGame = games.find((g) => g.type === "warm") ?? null;
  const aaaGames = games.filter((g) => g.type === "aaa");
  const aaaWins = aaaGames.filter((g) => g.result === "win").length;
  const aaaLosses = aaaGames.filter((g) => g.result === "loss").length;

  const lastGame = games.at(-1);
  const endsWithWin = lastGame?.type === "aaa" && lastGame.result === "win";
  const newcomerIds =
    endsWithWin && roster ? roster.filter((id) => !lastGame.playerIds.includes(id)) : [];
  const completed = endsWithWin && newcomerIds.length === 0;

  // Durchgänge: jeder AAA-Sieg beendet einen Durchgang.
  let lastWinIdx = -1;
  aaaGames.forEach((g, i) => {
    if (g.result === "win" && i < aaaGames.length - 1) lastWinIdx = i;
  });
  const roundGames =
    endsWithWin && newcomerIds.length > 0 ? [] : aaaGames.slice(lastWinIdx + 1);
  const round = aaaWins + (completed ? 0 : 1);
  const roundLosses = roundGames.filter((g) => g.result === "loss").length;

  const firstWinIdx = aaaGames.findIndex((g) => g.result === "win");
  const lossesBeforeWin = firstWinIdx === -1 ? null : firstWinIdx;

  let mode: SeriesMode;
  if (completed) mode = "completed";
  else if (!warmGame) mode = "warmup";
  else mode = "aaa";

  return {
    groupNo,
    games,
    warmGame,
    aaaGames,
    aaaWins,
    aaaLosses,
    round,
    roundGames,
    roundLosses,
    newcomerIds,
    completed,
    mode,
    nextGameType: completed ? null : nextGameType(games),
    lossesBeforeWin,
  };
}

/** Das erste Spiel einer Gruppe ist automatisch das Warm-ARAM, alle weiteren sind AAA. */
export function nextGameType(groupGames: Game[]): GameType {
  return groupGames.length === 0 ? "warm" : "aaa";
}

/** Aktuelle Spieler-IDs einer Gruppe (für den Neustart nach § 7). */
export function groupRoster(groups: Group[], groupNo: number): string[] {
  return groups.find((g) => g.groupNo === groupNo)?.members.map((m) => m.player.id) ?? [];
}

export interface GroupMember {
  player: Player;
  registration: Registration;
}

export interface Group {
  groupNo: number;
  members: GroupMember[];
  full: boolean;
}

/**
 * Teilt alle "angemeldet"-Spieler in der Reihenfolge ihrer Anmeldung in Gruppen à 5 ein.
 * Die letzte Gruppe kann unvollständig sein.
 */
export function assignGroups(registrations: Registration[], players: Player[]): Group[] {
  const byId = new Map(players.map((p) => [p.id, p]));
  const confirmed = registrations
    .filter((r) => r.status === "angemeldet" && byId.has(r.playerId))
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt) || a.id.localeCompare(b.id));

  const groups: Group[] = [];
  for (let i = 0; i < confirmed.length; i += MAX_GROUP_SIZE) {
    const chunk = confirmed.slice(i, i + MAX_GROUP_SIZE);
    groups.push({
      groupNo: groups.length + 1,
      members: chunk.map((r) => ({ registration: r, player: byId.get(r.playerId)! })),
      full: chunk.length === MAX_GROUP_SIZE,
    });
  }
  return groups;
}

/** Freie Plätze bis zur nächsten vollständigen Gruppe. */
export function openSlots(confirmedCount: number): number {
  const rest = confirmedCount % MAX_GROUP_SIZE;
  return rest === 0 ? (confirmedCount === 0 ? MAX_GROUP_SIZE : 0) : MAX_GROUP_SIZE - rest;
}

/** Gruppennummern, die an diesem Abend relevant sind (eingeteilt oder bereits gespielt). */
export function relevantGroupNumbers(groups: Group[], games: Game[]): number[] {
  const nums = new Set<number>(groups.map((g) => g.groupNo));
  for (const g of games) nums.add(g.groupNo);
  if (nums.size === 0) nums.add(1);
  return [...nums].sort((a, b) => a - b);
}

/**
 * Abgeschlossen ist ein Abend, wenn der Organisator ihn beendet hat oder
 * jede eingeteilte Gruppe ihre AAA-Serie gewonnen hat.
 */
export function eveningStatus(evening: Evening, series: SeriesState[]): EveningStatus {
  if (evening.closedAt) return "abgeschlossen";
  if (series.length > 0 && series.every((s) => s.completed)) return "abgeschlossen";
  if (evening.startedAt) return "aktiv";
  if (evening.registrationOpen) return "anmeldung_offen";
  return "geplant";
}

/**
 * Prüft, ob für eine Gruppe ein weiteres Spiel erfasst werden darf.
 * Gibt eine Fehlermeldung zurück oder null, wenn alles in Ordnung ist.
 */
export function gameRecordingError(
  evening: Evening,
  series: SeriesState,
  gateAllowed: boolean,
  gateReason: string,
): string | null {
  if (evening.closedAt) return "Dieser Abend wurde bereits beendet.";
  if (!gateAllowed) return gateReason;
  if (!evening.startedAt) return "Der Abend wurde noch nicht gestartet.";
  if (series.completed)
    return `Die AAA-Serie von Gruppe ${series.groupNo} ist bereits mit einem Sieg abgeschlossen. GG!`;
  return null;
}
