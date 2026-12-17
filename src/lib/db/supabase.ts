import "server-only";
import { createClient, type PostgrestError, type SupabaseClient } from "@supabase/supabase-js";
import type { Evening, Game, Player, Registration } from "../types";
import { DomainError, type Repository } from "./repository";

/* Zeilen-Typen der Datenbank (snake_case) */
interface EveningRow {
  id: string;
  date: string;
  start_time: string;
  title: string;
  notes: string | null;
  registration_open: boolean;
  started_at: string | null;
  closed_at: string | null;
  created_at: string;
}
interface PlayerRow {
  id: string;
  name: string;
  created_at: string;
}
interface RegistrationRow {
  id: string;
  evening_id: string;
  player_id: string;
  status: Registration["status"];
  created_at: string;
  updated_at: string;
}
interface GameRow {
  id: string;
  evening_id: string;
  group_no: number;
  seq: number;
  type: Game["type"];
  result: Game["result"];
  player_ids: string[];
  created_at: string;
}

const toEvening = (r: EveningRow): Evening => ({
  id: r.id,
  date: r.date,
  startTime: r.start_time.slice(0, 5),
  title: r.title,
  notes: r.notes,
  registrationOpen: r.registration_open,
  startedAt: r.started_at,
  closedAt: r.closed_at,
  createdAt: r.created_at,
});
const toPlayer = (r: PlayerRow): Player => ({ id: r.id, name: r.name, createdAt: r.created_at });
const toRegistration = (r: RegistrationRow): Registration => ({
  id: r.id,
  eveningId: r.evening_id,
  playerId: r.player_id,
  status: r.status,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});
const toGame = (r: GameRow): Game => ({
  id: r.id,
  eveningId: r.evening_id,
  groupNo: r.group_no,
  seq: r.seq,
  type: r.type,
  result: r.result,
  playerIds: r.player_ids ?? [],
  createdAt: r.created_at,
});

/** Übersetzt Datenbankfehler (Constraints, Trigger) in verständliche Meldungen. */
function check(error: PostgrestError | null, duplicateMessage = "Dieser Eintrag existiert bereits.") {
  if (!error) return;
  if (error.code === "23505") throw new DomainError(duplicateMessage);
  if (error.code === "P0001") throw new DomainError(error.message);
  if (error.code === "23514") throw new DomainError("Ungültige Eingabe (Datenbankprüfung).");
  throw new Error(`Supabase: ${error.message}`);
}

let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!client) {
    client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

export const supabaseRepository: Repository = {
  kind: "supabase",

  async listEvenings() {
    const { data, error } = await db().from("evenings").select("*").order("date");
    check(error);
    return (data as EveningRow[]).map(toEvening);
  },
  async getEvening(id) {
    const { data, error } = await db().from("evenings").select("*").eq("id", id).maybeSingle();
    check(error);
    return data ? toEvening(data as EveningRow) : null;
  },
  async createEvening(input) {
    const { data, error } = await db()
      .from("evenings")
      .insert({ date: input.date, start_time: input.startTime, title: input.title, notes: input.notes })
      .select("*")
      .single();
    check(error);
    return toEvening(data as EveningRow);
  },
  async updateEvening(id, patch) {
    const row: Partial<EveningRow> = {};
    if (patch.registrationOpen !== undefined) row.registration_open = patch.registrationOpen;
    if (patch.startedAt !== undefined) row.started_at = patch.startedAt;
    if (patch.closedAt !== undefined) row.closed_at = patch.closedAt;
    const { error } = await db().from("evenings").update(row).eq("id", id);
    check(error);
  },
  async deleteEvening(id) {
    const { error } = await db().from("evenings").delete().eq("id", id);
    check(error);
  },

  async listPlayers() {
    const { data, error } = await db().from("players").select("*").order("name");
    check(error);
    return (data as PlayerRow[]).map(toPlayer);
  },
  async findPlayerByName(name) {
    const { data, error } = await db()
      .from("players")
      .select("*")
      .eq("name_key", name.trim().toLowerCase())
      .maybeSingle();
    check(error);
    return data ? toPlayer(data as PlayerRow) : null;
  },
  async createPlayer(name) {
    const { data, error } = await db().from("players").insert({ name }).select("*").single();
    check(error, `Der Spielername „${name}“ ist bereits vergeben.`);
    return toPlayer(data as PlayerRow);
  },

  async listRegistrations(eveningId) {
    let q = db().from("registrations").select("*");
    if (eveningId) q = q.eq("evening_id", eveningId);
    const { data, error } = await q;
    check(error);
    return (data as RegistrationRow[]).map(toRegistration);
  },
  async upsertRegistration(eveningId, playerId, status) {
    const { data: existing, error: readErr } = await db()
      .from("registrations")
      .select("id,status")
      .eq("evening_id", eveningId)
      .eq("player_id", playerId)
      .maybeSingle();
    check(readErr);
    if (existing) {
      if (existing.status === status) return;
      const { error } = await db()
        .from("registrations")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", existing.id);
      check(error);
      return;
    }
    const { error } = await db()
      .from("registrations")
      .insert({ evening_id: eveningId, player_id: playerId, status });
    check(error, "Dieser Spieler ist für diesen Abend bereits eingetragen.");
  },
  async deleteRegistration(eveningId, playerId) {
    const { error } = await db()
      .from("registrations")
      .delete()
      .eq("evening_id", eveningId)
      .eq("player_id", playerId);
    check(error);
  },

  async listGames(eveningId) {
    let q = db().from("games").select("*").order("seq");
    if (eveningId) q = q.eq("evening_id", eveningId);
    const { data, error } = await q;
    check(error);
    return (data as GameRow[]).map(toGame);
  },
  async createGame(input) {
    const { data, error } = await db()
      .from("games")
      .insert({
        evening_id: input.eveningId,
        group_no: input.groupNo,
        seq: input.seq,
        type: input.type,
        result: input.result,
        player_ids: input.playerIds,
      })
      .select("*")
      .single();
    check(error, "Dieses Spiel wurde gerade bereits erfasst. Bitte neu laden.");
    return toGame(data as GameRow);
  },
  async deleteGame(id) {
    const { error } = await db().from("games").delete().eq("id", id);
    check(error);
  },
};
