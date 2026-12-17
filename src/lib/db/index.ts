import "server-only";
import { localRepository } from "./local";
import type { Repository } from "./repository";
import { supabaseRepository } from "./supabase";

export { DomainError } from "./repository";

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Liefert das aktive Repository: Supabase, wenn konfiguriert, sonst lokale JSON-Datei. */
export function getRepo(): Repository {
  return isSupabaseConfigured() ? supabaseRepository : localRepository;
}
