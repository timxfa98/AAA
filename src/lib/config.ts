/** Zentrale Konstanten der AAA-Regeln. */

/** Maximale Spieleranzahl pro Gruppe (ein ARAM-Team). */
export const MAX_GROUP_SIZE = 5;

/** § 6 – Die 18-Uhr-Regel: frühester Start eines AAA (volle Stunde, lokale Zeit). */
export const AAA_START_HOUR = 18;

/** Benötigte AAA-Siege, bis eine Serie abgeschlossen ist (§ 1). */
export const REQUIRED_AAA_WINS = 1;

/** Zeitzone, in der "Abend" definiert ist. Vercel-Server laufen in UTC. */
export const APP_TIMEZONE = process.env.APP_TIMEZONE || "Europe/Berlin";
