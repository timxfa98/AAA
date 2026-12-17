export const REGISTRATION_STATUSES = ["angemeldet", "vielleicht", "abgemeldet"] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

export type GameType = "warm" | "aaa";
export type GameResult = "win" | "loss";

export type Role = "admin" | "organizer" | "player" | "guest";

export type EveningStatus = "geplant" | "anmeldung_offen" | "aktiv" | "abgeschlossen";

export interface Evening {
  id: string;
  /** Kalenderdatum (YYYY-MM-DD) in der App-Zeitzone */
  date: string;
  /** Geplante Startzeit (HH:MM), nie vor 18:00 */
  startTime: string;
  title: string;
  notes: string | null;
  registrationOpen: boolean;
  /** Zeitpunkt, an dem der Organisator den Abend gestartet hat (frühestens 18:00) */
  startedAt: string | null;
  /** Manuell beendet (z. B. Abbruch) */
  closedAt: string | null;
  createdAt: string;
}

export interface Player {
  id: string;
  name: string;
  createdAt: string;
}

export interface Registration {
  id: string;
  eveningId: string;
  playerId: string;
  status: RegistrationStatus;
  createdAt: string;
  /** Wird gesetzt, wenn sich der Status ändert – bestimmt die Reihenfolge in den Gruppen */
  updatedAt: string;
}

export interface Game {
  id: string;
  eveningId: string;
  groupNo: number;
  /** Laufende Nummer innerhalb der Gruppe; 1 ist immer das Warm-ARAM */
  seq: number;
  type: GameType;
  result: GameResult;
  /** Schnappschuss der Gruppe zum Zeitpunkt des Spiels (für Spielerstatistiken) */
  playerIds: string[];
  createdAt: string;
}

export const STATUS_LABEL: Record<RegistrationStatus, string> = {
  angemeldet: "Angemeldet",
  vielleicht: "Vielleicht",
  abgemeldet: "Abgemeldet",
};

export const EVENING_STATUS_LABEL: Record<EveningStatus, string> = {
  geplant: "Geplant",
  anmeldung_offen: "Anmeldung offen",
  aktiv: "Aktiv",
  abgeschlossen: "Abgeschlossen",
};

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrator",
  organizer: "Organisator",
  player: "Spieler",
  guest: "Gast",
};
