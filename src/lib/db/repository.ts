import type { Evening, Game, Player, Registration, RegistrationStatus } from "../types";

/** Fachlicher Fehler mit einer für Nutzer lesbaren Meldung. */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainError";
  }
}

export interface NewEvening {
  date: string;
  startTime: string;
  title: string;
  notes: string | null;
}

export interface NewGame {
  eveningId: string;
  groupNo: number;
  seq: number;
  type: Game["type"];
  result: Game["result"];
  playerIds: string[];
}

export type EveningPatch = Partial<Pick<Evening, "registrationOpen" | "startedAt" | "closedAt">>;

/**
 * Speicher-Abstraktion. Implementiert durch Supabase (Produktion)
 * und eine lokale JSON-Datei (Entwicklung ohne Supabase).
 * Doppelte Einträge werden auf Speicherebene verhindert und als DomainError gemeldet.
 */
export interface Repository {
  readonly kind: "supabase" | "local";

  listEvenings(): Promise<Evening[]>;
  getEvening(id: string): Promise<Evening | null>;
  createEvening(input: NewEvening): Promise<Evening>;
  updateEvening(id: string, patch: EveningPatch): Promise<void>;
  deleteEvening(id: string): Promise<void>;

  listPlayers(): Promise<Player[]>;
  findPlayerByName(name: string): Promise<Player | null>;
  createPlayer(name: string): Promise<Player>;

  listRegistrations(eveningId?: string): Promise<Registration[]>;
  /** Legt an oder ändert den Status (eine Anmeldung pro Spieler und Abend). */
  upsertRegistration(eveningId: string, playerId: string, status: RegistrationStatus): Promise<void>;
  deleteRegistration(eveningId: string, playerId: string): Promise<void>;

  listGames(eveningId?: string): Promise<Game[]>;
  createGame(input: NewGame): Promise<Game>;
  deleteGame(id: string): Promise<void>;
}

export function nameKey(name: string): string {
  return name.trim().toLowerCase();
}
