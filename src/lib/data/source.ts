import type { Evening, Game, Player, RegistrationStatus } from "../types";
import type { Snapshot } from "../views";

/** Fachlicher Fehler mit einer für Nutzer lesbaren Meldung. */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainError";
  }
}

export type StaffRole = "admin" | "organizer";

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
 * Datenquelle im Browser.
 * - "supabase": gemeinsame Datenbank; Regeln & Rechte werden per RLS, Triggern und RPCs in Postgres erzwungen.
 * - "demo": localStorage, nur auf diesem Gerät (für GitHub Pages ohne Supabase-Konfiguration).
 */
export interface DataSource {
  readonly kind: "supabase" | "demo";

  load(): Promise<Snapshot>;

  /* Organisator-Login */
  currentStaffRole(): Promise<StaffRole | null>;
  login(email: string, password: string): Promise<StaffRole>;
  logout(): Promise<void>;

  /* Spieler (ohne Login, über eine Geräte-ID) */
  signUp(eveningId: string, name: string, status: RegistrationStatus, deviceId: string): Promise<Player>;
  setMyStatus(eveningId: string, playerId: string, status: RegistrationStatus, deviceId: string): Promise<void>;

  /* Organisator */
  createEvening(input: NewEvening): Promise<Evening>;
  updateEvening(id: string, patch: EveningPatch): Promise<void>;
  deleteEvening(id: string): Promise<void>;
  addPlayer(eveningId: string, name: string, status: RegistrationStatus): Promise<Player>;
  setRegistration(eveningId: string, playerId: string, status: RegistrationStatus): Promise<void>;
  deleteRegistration(eveningId: string, playerId: string): Promise<void>;
  createGame(input: NewGame): Promise<void>;
  deleteGame(id: string): Promise<void>;
}

export function nameKey(name: string): string {
  return name.trim().toLowerCase();
}
