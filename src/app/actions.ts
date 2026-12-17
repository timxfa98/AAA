"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  canManage,
  clearPlayerCookie,
  clearStaffSession,
  getSession,
  isAdmin,
  loginConfigured,
  roleForPassword,
  setPlayerCookie,
  setStaffSession,
  type Session,
} from "@/lib/auth";
import { DomainError } from "@/lib/db";
import * as svc from "@/lib/services";
import {
  createEveningSchema,
  eveningPlayerSchema,
  formToObject,
  groupSchema,
  idSchema,
  loginSchema,
  recordGameSchema,
  setStatusSchema,
  signUpSchema,
  statusSchema,
} from "@/lib/validation";

export type ActionState = { ok: boolean; message: string } | null;

async function run(fn: () => Promise<string>): Promise<ActionState> {
  try {
    const message = await fn();
    refresh();
    return { ok: true, message };
  } catch (e) {
    if (e instanceof DomainError) return { ok: false, message: e.message };
    if (e instanceof z.ZodError) return { ok: false, message: e.issues[0]?.message ?? "Ungültige Eingabe." };
    console.error(e);
    return { ok: false, message: "Unerwarteter Fehler. Bitte später erneut versuchen." };
  }
}

async function requireStaff(): Promise<Session> {
  const session = await getSession();
  if (!canManage(session)) throw new DomainError("Nur Organisatoren dürfen das.");
  return session;
}

/* ------------------------------ Spieler ------------------------------ */

export async function signUpAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    const input = signUpSchema.parse(formToObject(fd));
    const session = await getSession();
    const player = await svc.signUp({ ...input, currentPlayerId: session.playerId, byOrganizer: false });
    await setPlayerCookie(player.id);
    return input.status === "angemeldet"
      ? `Willkommen in der Lobby, ${player.name}! Denk an § 1: gespielt wird bis zum Sieg.`
      : `Eingetragen als „${input.status}“, ${player.name}.`;
  });
}

/** Ein-Klick-Einschreibung für bekannte Spieler (Cookie). */
export async function quickJoinAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    const eveningId = idSchema.parse(fd.get("eveningId"));
    const status = statusSchema.parse(fd.get("status") ?? "angemeldet");
    const session = await getSession();
    if (!session.playerId) throw new DomainError("Bitte zuerst einmal mit Spielernamen eintragen.");
    await svc.setRegistrationStatus({ eveningId, playerId: session.playerId, status, byOrganizer: false });
    return status === "angemeldet"
      ? "Du bist dabei! Möge der Bessere stealen."
      : status === "abgemeldet"
        ? "Du hast dich ausgetragen. Schade!"
        : "Als „vielleicht“ eingetragen.";
  });
}

export async function forgetMeAction(): Promise<ActionState> {
  return run(async () => {
    await clearPlayerCookie();
    return "Dieses Gerät hat dich vergessen.";
  });
}

/* ---------------------------- Organisator ---------------------------- */

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let ok = false;
  const result = await run(async () => {
    const { password } = loginSchema.parse(formToObject(fd));
    if (!loginConfigured().ok)
      throw new DomainError("Login ist nicht eingerichtet (ORGANIZER_PASSWORD / SESSION_SECRET fehlen).");
    const role = roleForPassword(password);
    if (!role) {
      await new Promise((r) => setTimeout(r, 600)); // bremst Rateversuche
      throw new DomainError("Falsches Passwort.");
    }
    await setStaffSession(role);
    ok = true;
    return "Angemeldet.";
  });
  if (ok) redirect("/organisator");
  return result;
}

export async function logoutAction(): Promise<void> {
  await clearStaffSession();
  redirect("/");
}

export async function createEveningAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let id: string | null = null;
  const result = await run(async () => {
    await requireStaff();
    const input = createEveningSchema.parse(formToObject(fd));
    id = (await svc.createEvening(input)).id;
    return "ARAM-Abend angelegt.";
  });
  if (id) redirect(`/abende/${id}`);
  return result;
}

export async function addPlayerAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    await requireStaff();
    const input = signUpSchema.parse(formToObject(fd));
    const player = await svc.signUp({ ...input, currentPlayerId: null, byOrganizer: true });
    return `${player.name} wurde eingetragen.`;
  });
}

export async function setPlayerStatusAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    await requireStaff();
    const input = setStatusSchema.parse(formToObject(fd));
    await svc.setRegistrationStatus({ ...input, byOrganizer: true });
    return "Status geändert.";
  });
}

export async function removePlayerAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    await requireStaff();
    const { eveningId, playerId } = eveningPlayerSchema.parse(formToObject(fd));
    await svc.removeRegistration(eveningId, playerId);
    return "Spieler entfernt.";
  });
}

export async function toggleRegistrationAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    await requireStaff();
    const eveningId = idSchema.parse(fd.get("eveningId"));
    const open = fd.get("open") === "true";
    await svc.setRegistrationOpen(eveningId, open);
    return open ? "Anmeldung geöffnet." : "Anmeldung geschlossen.";
  });
}

export async function startEveningAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    await requireStaff();
    await svc.startEvening(idSchema.parse(fd.get("eveningId")));
    return "Der Abend hat begonnen! Zuerst das Warm-ARAM.";
  });
}

export async function recordGameAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    await requireStaff();
    const input = recordGameSchema.parse(formToObject(fd));
    const { game, completedNow } = await svc.recordGame(input);
    if (game.type === "warm")
      return game.result === "win"
        ? "Warm-ARAM gewonnen – zählt aber nicht (§ 2). Jetzt beginnt das AAA!"
        : "Warm-ARAM verloren. Aufgewärmt ist aufgewärmt – jetzt beginnt das AAA!";
    return completedNow
      ? "AAA-SIEG! Die Serie ist erfolgreich abgeschlossen. 🏆"
      : "Niederlage. Die AAA-Serie bleibt aktiv – weiter geht's (§ 1).";
  });
}

export async function undoLastGameAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    await requireStaff();
    const { eveningId, groupNo } = groupSchema.parse(formToObject(fd));
    await svc.undoLastGame(eveningId, groupNo);
    return "Letztes Spiel entfernt.";
  });
}

export async function closeEveningAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    await requireStaff();
    await svc.closeEvening(idSchema.parse(fd.get("eveningId")));
    return "Abend beendet.";
  });
}

export async function reopenEveningAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    await requireStaff();
    await svc.reopenEvening(idSchema.parse(fd.get("eveningId")));
    return "Abend wieder geöffnet.";
  });
}

export async function deleteEveningAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let done = false;
  const result = await run(async () => {
    const session = await requireStaff();
    if (!isAdmin(session)) throw new DomainError("Nur Administratoren dürfen Abende löschen.");
    await svc.deleteEvening(idSchema.parse(fd.get("eveningId")));
    done = true;
    return "Abend gelöscht.";
  });
  if (done) redirect("/abende");
  return result;
}
