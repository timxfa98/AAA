import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { Role } from "./types";

/**
 * Bewusst einfache Rollenverwaltung für Version 1 (siehe Anforderung 7):
 * - Gast: kein Cookie, darf alles Öffentliche sehen.
 * - Spieler: trägt sich mit Spielernamen ein; ein signiertes Cookie merkt sich, wer man ist,
 *   damit man nur sich selbst ein- und austragen kann.
 * - Organisator / Administrator: Login per Passwort aus Umgebungsvariablen.
 * Ein vollwertiges Login (Supabase Auth) ist für Phase 2 vorgesehen.
 */

const SESSION_COOKIE = "aram_session";
const PLAYER_COOKIE = "aram_player";
const SESSION_DAYS = 30;
const DEV_PASSWORD = "aram";

const isProd = process.env.NODE_ENV === "production";

function secret(): string | null {
  return process.env.SESSION_SECRET || (isProd ? null : "dev-only-insecure-session-secret");
}

function hmac(value: string, key: string) {
  return createHmac("sha256", key).update(value).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function sign(value: string): string | null {
  const key = secret();
  return key ? `${value}.${hmac(value, key)}` : null;
}

export function verify(token: string | undefined): string | null {
  const key = secret();
  if (!token || !key) return null;
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return null;
  const value = token.slice(0, idx);
  return safeEqual(token.slice(idx + 1), hmac(value, key)) ? value : null;
}

/** Ist ein Organisator-Login überhaupt möglich (Passwort + Secret gesetzt)? */
export function loginConfigured(): { ok: boolean; devFallback: boolean } {
  const hasPw = Boolean(process.env.ADMIN_PASSWORD || process.env.ORGANIZER_PASSWORD);
  if (isProd) return { ok: hasPw && Boolean(process.env.SESSION_SECRET), devFallback: false };
  return { ok: true, devFallback: !hasPw };
}

export function roleForPassword(password: string): "admin" | "organizer" | null {
  const admin = process.env.ADMIN_PASSWORD;
  const organizer = process.env.ORGANIZER_PASSWORD;
  if (admin && safeEqual(password, admin)) return "admin";
  if (organizer && safeEqual(password, organizer)) return "organizer";
  if (!isProd && !admin && !organizer && password === DEV_PASSWORD) return "admin";
  return null;
}

const cookieOpts = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: isProd,
  path: "/",
  maxAge: SESSION_DAYS * 24 * 60 * 60,
};

export async function setStaffSession(role: "admin" | "organizer") {
  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const token = sign(`${role}:${exp}`);
  if (!token) throw new Error("SESSION_SECRET fehlt.");
  (await cookies()).set(SESSION_COOKIE, token, cookieOpts);
}

export async function clearStaffSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function setPlayerCookie(playerId: string) {
  const token = sign(playerId);
  if (token) (await cookies()).set(PLAYER_COOKIE, token, { ...cookieOpts, maxAge: 365 * 24 * 3600 });
}

export async function clearPlayerCookie() {
  (await cookies()).delete(PLAYER_COOKIE);
}

export interface Session {
  /** höchste Rolle dieser Sitzung */
  role: Role;
  staffRole: "admin" | "organizer" | null;
  playerId: string | null;
}

export async function getSession(): Promise<Session> {
  const jar = await cookies();
  await connection(); // Ablaufprüfung nutzt die aktuelle Zeit → nur zur Request-Zeit auswerten
  let staffRole: Session["staffRole"] = null;
  const staff = verify(jar.get(SESSION_COOKIE)?.value);
  if (staff) {
    const [role, exp] = staff.split(":");
    if ((role === "admin" || role === "organizer") && Number(exp) > Date.now()) staffRole = role;
  }
  const playerId = verify(jar.get(PLAYER_COOKIE)?.value);
  return { role: staffRole ?? (playerId ? "player" : "guest"), staffRole, playerId };
}

export function canManage(session: Session): boolean {
  return session.staffRole === "admin" || session.staffRole === "organizer";
}

export function isAdmin(session: Session): boolean {
  return session.staffRole === "admin";
}
