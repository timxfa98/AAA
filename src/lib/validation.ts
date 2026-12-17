import { z } from "zod";
import { REGISTRATION_STATUSES } from "./types";

export const summonerNameSchema = z
  .string({ error: "Bitte gib einen Spielernamen ein." })
  .trim()
  .min(2, "Der Spielername muss mindestens 2 Zeichen lang sein.")
  .max(32, "Der Spielername darf höchstens 32 Zeichen lang sein.")
  .regex(
    /^[\p{L}\p{N} _.#-]+$/u,
    "Erlaubt sind Buchstaben, Zahlen, Leerzeichen sowie _ . # -",
  )
  .transform((s) => s.replace(/\s+/g, " "));

export const idSchema = z.uuid("Ungültige ID.");

export const statusSchema = z.enum(REGISTRATION_STATUSES, { error: "Ungültiger Status." });

export const signUpSchema = z.object({
  eveningId: idSchema,
  name: summonerNameSchema,
  status: statusSchema.default("angemeldet"),
});

export const eveningPlayerSchema = z.object({
  eveningId: idSchema,
  playerId: idSchema,
});

export const setStatusSchema = z.object({
  eveningId: idSchema,
  playerId: idSchema,
  status: statusSchema,
});

export const createEveningSchema = z.object({
  date: z.iso.date("Bitte ein gültiges Datum wählen."),
  startTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Bitte eine gültige Uhrzeit wählen.")
    .refine((t) => t >= "18:00", "§ 6: Ein ARAM-Abend beginnt frühestens um 18:00 Uhr."),
  title: z
    .string()
    .trim()
    .min(1, "Bitte einen Titel angeben.")
    .max(80, "Der Titel darf höchstens 80 Zeichen lang sein."),
  notes: z
    .string()
    .trim()
    .max(500, "Notizen dürfen höchstens 500 Zeichen lang sein.")
    .transform((s) => (s.length ? s : null))
    .nullable()
    .default(null),
});

export const groupSchema = z.object({
  eveningId: idSchema,
  groupNo: z.coerce.number().int().min(1).max(20),
});

export const recordGameSchema = groupSchema.extend({
  result: z.enum(["win", "loss"], { error: "Ergebnis muss Sieg oder Niederlage sein." }),
});

export const loginSchema = z.object({
  password: z.string().min(1, "Bitte Passwort eingeben.").max(200),
});

/** FormData → einfaches Objekt (leere Felder werden weggelassen). */
export function formToObject(fd: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) {
    if (typeof v === "string" && !k.startsWith("$ACTION")) out[k] = v;
  }
  return out;
}
