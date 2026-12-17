import { createClient, type PostgrestError, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "../config";
import type { Evening, Game, Player, Registration } from "../types";
import { DomainError, type DataSource, type StaffRole } from "./source";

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

/** Übersetzt Datenbankfehler (Constraints, Trigger, RLS) in verständliche Meldungen. */
function check(error: PostgrestError | null, duplicateMessage = "Dieser Eintrag existiert bereits.") {
  if (!error) return;
  if (error.code === "23505") throw new DomainError(duplicateMessage);
  if (error.code === "P0001") throw new DomainError(error.message);
  if (error.code === "42501") throw new DomainError("Keine Berechtigung – bitte als Organisator anmelden.");
  if (error.code === "23514") throw new DomainError("Ungültige Eingabe (Datenbankprüfung).");
  throw new Error(`Supabase: ${error.message}`);
}

let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  client ??= createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "aram-night.auth" },
  });
  return client;
}

export const supabaseSource: DataSource = {
  kind: "supabase",

  async load() {
    const [e, p, r, g] = await Promise.all([
      db().from("evenings").select("*").order("date"),
      db().from("players").select("id,name,created_at").order("name"),
      db().from("registrations").select("*"),
      db().from("games").select("*").order("seq"),
    ]);
    check(e.error);
    check(p.error);
    check(r.error);
    check(g.error);
    return {
      evenings: (e.data as EveningRow[]).map(toEvening),
      players: (p.data as PlayerRow[]).map(toPlayer),
      registrations: (r.data as RegistrationRow[]).map(toRegistration),
      games: (g.data as GameRow[]).map(toGame),
    };
  },

  async currentStaffRole() {
    const { data } = await db().auth.getSession();
    if (!data.session) return null;
    const { data: role, error } = await db().rpc("my_role");
    if (error) return null;
    return (role as StaffRole | null) ?? null;
  },
  async login(email, password) {
    const { error } = await db().auth.signInWithPassword({ email, password });
    if (error) throw new DomainError("E-Mail oder Passwort falsch.");
    const role = await this.currentStaffRole();
    if (!role) {
      await db().auth.signOut();
      throw new DomainError("Dieses Konto ist kein Organisator. Trage es in der Tabelle „staff“ ein.");
    }
    return role;
  },
  async logout() {
    await db().auth.signOut();
  },

  async signUp(eveningId, name, status, deviceId) {
    const { data, error } = await db().rpc("sign_up", {
      p_evening: eveningId,
      p_name: name,
      p_status: status,
      p_device: deviceId,
    });
    check(error);
    return { id: data as string, name, createdAt: new Date().toISOString() };
  },
  async setMyStatus(eveningId, playerId, status, deviceId) {
    const { error } = await db().rpc("set_my_status", {
      p_evening: eveningId,
      p_player: playerId,
      p_status: status,
      p_device: deviceId,
    });
    check(error);
  },

  async createEvening(input) {
    const { data, error } = await db()
      .from("evenings")
      .insert({ date: input.date, start_time: input.startTime, title: input.title, notes: input.notes })
      .select("*")
      .single();
    check(error, "Für dieses Datum gibt es bereits einen ARAM-Abend.");
    return toEvening(data as EveningRow);
  },
  async updateEvening(id, patch) {
    const row: Partial<EveningRow> = {};
    if (patch.registrationOpen !== undefined) row.registration_open = patch.registrationOpen;
    if (patch.startedAt !== undefined) row.started_at = patch.startedAt;
    if (patch.closedAt !== undefined) row.closed_at = patch.closedAt;
    const { data, error } = await db().from("evenings").update(row).eq("id", id).select("id");
    check(error);
    if (!data?.length) throw new DomainError("Keine Berechtigung – bitte als Organisator anmelden.");
  },
  async deleteEvening(id) {
    const { data, error } = await db().from("evenings").delete().eq("id", id).select("id");
    check(error);
    if (!data?.length) throw new DomainError("Nur Administratoren dürfen Abende löschen.");
  },
  async addPlayer(eveningId, name, status) {
    const { data, error } = await db().rpc("staff_add_player", {
      p_evening: eveningId,
      p_name: name,
      p_status: status,
    });
    check(error);
    return { id: data as string, name, createdAt: new Date().toISOString() };
  },
  async setRegistration(eveningId, playerId, status) {
    const { data, error } = await db()
      .from("registrations")
      .update({ status })
      .eq("evening_id", eveningId)
      .eq("player_id", playerId)
      .select("id");
    check(error);
    if (!data?.length) throw new DomainError("Keine Berechtigung – bitte als Organisator anmelden.");
  },
  async deleteRegistration(eveningId, playerId) {
    const { error } = await db()
      .from("registrations")
      .delete()
      .eq("evening_id", eveningId)
      .eq("player_id", playerId);
    check(error);
  },
  async createGame(input) {
    const { error } = await db().from("games").insert({
      evening_id: input.eveningId,
      group_no: input.groupNo,
      seq: input.seq,
      type: input.type,
      result: input.result,
      player_ids: input.playerIds,
    });
    check(error, "Dieses Spiel wurde gerade bereits erfasst. Bitte neu laden.");
  },
  async deleteGame(id) {
    const { error } = await db().from("games").delete().eq("id", id);
    check(error);
  },
};
