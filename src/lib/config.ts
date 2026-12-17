/** Zentrale Konstanten der AAA-Regeln. */

/** Maximale Spieleranzahl pro Gruppe (ein ARAM-Team). */
export const MAX_GROUP_SIZE = 5;

/** § 6 – Die 18-Uhr-Regel: frühester Start eines AAA (volle Stunde, lokale Zeit). */
export const AAA_START_HOUR = 18;

/** Benötigte AAA-Siege, bis eine Serie abgeschlossen ist (§ 1). */
export const REQUIRED_AAA_WINS = 1;

/** Zeitzone, in der "Abend" definiert ist – unabhängig von der Zeitzone des Geräts. */
export const APP_TIMEZONE = process.env.NEXT_PUBLIC_APP_TIMEZONE || "Europe/Berlin";

/** Supabase (öffentliche Werte – Schutz erfolgt über Row Level Security in der Datenbank). */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

/** Passwort für den Organisator-Login im Demo-Modus (ohne Supabase). */
export const DEMO_PASSWORD = "aram";
