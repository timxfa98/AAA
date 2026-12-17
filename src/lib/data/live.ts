import { EMPTY_SNAPSHOT, type Snapshot } from "../views";
import type { StaffRole } from "./source";

/**
 * Aktueller Datenstand für die Befehle (außerhalb des React-Renderings).
 * Es gibt genau einen DataProvider pro Seite, daher genügt ein Modul-Speicher.
 */
const state: { snapshot: Snapshot; playerId: string | null; role: StaffRole | null } = {
  snapshot: EMPTY_SNAPSHOT,
  playerId: null,
  role: null,
};

export const live = {
  snapshot: () => state.snapshot,
  playerId: () => state.playerId,
  role: () => state.role,
  setSnapshot: (s: Snapshot) => {
    state.snapshot = s;
  },
  setPlayerId: (id: string | null) => {
    state.playerId = id;
  },
  setRole: (r: StaffRole | null) => {
    state.role = r;
  },
};
