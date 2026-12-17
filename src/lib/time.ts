import { AAA_START_HOUR, APP_TIMEZONE } from "./config";

export interface ZonedParts {
  /** YYYY-MM-DD */
  date: string;
  hour: number;
  minute: number;
}

/** Datum und Uhrzeit von `now` in der angegebenen Zeitzone. */
export function zonedParts(now: Date, timeZone: string = APP_TIMEZONE): ZonedParts {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const p = Object.fromEntries(fmt.formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), minute: Number(p.minute) };
}

export function todayInZone(now: Date = new Date(), timeZone: string = APP_TIMEZONE): string {
  return zonedParts(now, timeZone).date;
}

export type AaaGateCode = "ok" | "too_early" | "future_date";

export interface AaaGate {
  allowed: boolean;
  code: AaaGateCode;
  reason: string;
}

/**
 * § 6 – Die 18-Uhr-Regel.
 * Ein Abend (und damit Warm-ARAM und AAA) darf erst ab 18:00 Uhr am Tag des Abends
 * in der App-Zeitzone gestartet werden. Liegt der Abend in der Vergangenheit, ist das erlaubt
 * (z. B. Nachtrag), liegt er in der Zukunft, nicht.
 */
export function checkAaaGate(
  eveningDate: string,
  now: Date = new Date(),
  timeZone: string = APP_TIMEZONE,
): AaaGate {
  const local = zonedParts(now, timeZone);
  if (eveningDate > local.date) {
    return {
      allowed: false,
      code: "future_date",
      reason: `Dieser Abend findet erst am ${formatDateDE(eveningDate)} statt.`,
    };
  }
  if (eveningDate === local.date && local.hour < AAA_START_HOUR) {
    return {
      allowed: false,
      code: "too_early",
      reason: `Es ist ${pad(local.hour)}:${pad(local.minute)} Uhr – das ist Nachmittag. Vor 18:00 Uhr ist kein Abend und somit kein AAA möglich (§ 6).`,
    };
  }
  return { allowed: true, code: "ok", reason: "Es ist Abend. Das AAA darf beginnen." };
}

/** Ist es gerade (heute) nach 18 Uhr? Unabhängig von einem konkreten Abend. */
export function isEveningNow(now: Date = new Date(), timeZone: string = APP_TIMEZONE): boolean {
  return zonedParts(now, timeZone).hour >= AAA_START_HOUR;
}

/** Minuten bis 18:00 Uhr heute (0, wenn bereits Abend). */
export function minutesUntilEvening(now: Date = new Date(), timeZone: string = APP_TIMEZONE): number {
  const { hour, minute } = zonedParts(now, timeZone);
  if (hour >= AAA_START_HOUR) return 0;
  return (AAA_START_HOUR - hour) * 60 - minute;
}

export function formatDateDE(date: string, opts: { long?: boolean } = {}): string {
  const d = new Date(`${date}T12:00:00Z`);
  return new Intl.DateTimeFormat("de-DE", {
    timeZone: "UTC",
    weekday: opts.long ? "long" : "short",
    day: "2-digit",
    month: opts.long ? "long" : "2-digit",
    year: "numeric",
  }).format(d);
}

export function formatTimeDE(iso: string, timeZone: string = APP_TIMEZONE): string {
  return new Intl.DateTimeFormat("de-DE", { timeZone, hour: "2-digit", minute: "2-digit" }).format(
    new Date(iso),
  );
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}
