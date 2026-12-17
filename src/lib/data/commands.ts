import { z } from "zod";
import { assignGroups, computeSeries, gameRecordingError, groupRoster, nextGameType } from "../aaa";
import { checkAaaGate, todayInZone } from "../time";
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
} from "../validation";
import type { Snapshot } from "../views";
import { DomainError, nameKey, type DataSource, type StaffRole } from "./source";

export type ActionState = { ok: boolean; message: string } | null;
export type Command = (fd: FormData) => Promise<ActionState>;

export interface CommandContext {
  source: DataSource;
  snapshot: () => Snapshot;
  deviceId: () => string;
  playerId: () => string | null;
  setPlayerId: (id: string | null) => void;
  staffRole: () => StaffRole | null;
  setStaffRole: (role: StaffRole | null) => void;
  refresh: () => Promise<void>;
  navigate: (href: string) => void;
}

function errorMessage(e: unknown): string {
  if (e instanceof DomainError) return e.message;
  if (e instanceof z.ZodError) return e.issues[0]?.message ?? "Ungültige Eingabe.";
  console.error(e);
  return "Unerwarteter Fehler. Bitte später erneut versuchen.";
}

/** Erstellt alle Befehle der Oberfläche. Jeder Befehl validiert, schreibt und lädt danach neu. */
export function createCommands(ctx: CommandContext) {
  const run =
    (fn: (fd: FormData) => Promise<string>): Command =>
    async (fd) => {
      try {
        const message = await fn(fd);
        await ctx.refresh();
        return { ok: true, message };
      } catch (e) {
        await ctx.refresh().catch(() => undefined);
        return { ok: false, message: errorMessage(e) };
      }
    };

  const requireStaff = () => {
    if (!ctx.staffRole()) throw new DomainError("Nur Organisatoren dürfen das.");
  };
  const requireEvening = (id: string) => {
    const e = ctx.snapshot().evenings.find((x) => x.id === id);
    if (!e) throw new DomainError("Dieser ARAM-Abend existiert nicht (mehr).");
    return e;
  };

  return {
    /* ------------------------------ Spieler ------------------------------ */
    signUp: run(async (fd) => {
      const input = signUpSchema.parse(formToObject(fd));
      const player = await ctx.source.signUp(input.eveningId, input.name, input.status, ctx.deviceId());
      ctx.setPlayerId(player.id);
      return input.status === "angemeldet"
        ? `Willkommen in der Lobby, ${player.name}! Denk an § 1: gespielt wird bis zum Sieg.`
        : `Eingetragen als „${input.status}“, ${player.name}.`;
    }),

    quickJoin: run(async (fd) => {
      const eveningId = idSchema.parse(fd.get("eveningId"));
      const status = statusSchema.parse(fd.get("status") ?? "angemeldet");
      const playerId = ctx.playerId();
      if (!playerId) throw new DomainError("Bitte zuerst einmal mit Spielernamen eintragen.");
      await ctx.source.setMyStatus(eveningId, playerId, status, ctx.deviceId());
      return status === "angemeldet"
        ? "Du bist dabei! Möge der Bessere stealen."
        : status === "abgemeldet"
          ? "Du hast dich ausgetragen. Schade!"
          : "Als „vielleicht“ eingetragen.";
    }),

    forgetMe: run(async () => {
      ctx.setPlayerId(null);
      return "Dieses Gerät hat dich vergessen.";
    }),

    /* ---------------------------- Organisator ---------------------------- */
    login: run(async (fd) => {
      const { password } = loginSchema.parse(formToObject(fd));
      const email = String(fd.get("email") ?? "").trim();
      const role = await ctx.source.login(email, password);
      ctx.setStaffRole(role);
      return "Angemeldet.";
    }),

    logout: run(async () => {
      await ctx.source.logout();
      ctx.setStaffRole(null);
      return "Abgemeldet.";
    }),

    createEvening: run(async (fd) => {
      requireStaff();
      const input = createEveningSchema.parse(formToObject(fd));
      if (input.date < todayInZone()) throw new DomainError("Ein neuer Abend kann nicht in der Vergangenheit liegen.");
      if (ctx.snapshot().evenings.some((e) => e.date === input.date))
        throw new DomainError("Für dieses Datum gibt es bereits einen ARAM-Abend.");
      const evening = await ctx.source.createEvening(input);
      ctx.navigate(`/abend/?id=${evening.id}`);
      return "ARAM-Abend angelegt.";
    }),

    addPlayer: run(async (fd) => {
      requireStaff();
      const input = signUpSchema.parse(formToObject(fd));
      requireEvening(input.eveningId);
      const snap = ctx.snapshot();
      const known = snap.players.find((p) => nameKey(p.name) === nameKey(input.name));
      const reg = known && snap.registrations.find((r) => r.eveningId === input.eveningId && r.playerId === known.id);
      if (known && reg?.status === input.status)
        throw new DomainError(`„${known.name}“ ist bereits als „${input.status}“ eingetragen.`);
      const player = await ctx.source.addPlayer(input.eveningId, input.name, input.status);
      return `${player.name} wurde eingetragen.`;
    }),

    setPlayerStatus: run(async (fd) => {
      requireStaff();
      const input = setStatusSchema.parse(formToObject(fd));
      await ctx.source.setRegistration(input.eveningId, input.playerId, input.status);
      return "Status geändert.";
    }),

    removePlayer: run(async (fd) => {
      requireStaff();
      const { eveningId, playerId } = eveningPlayerSchema.parse(formToObject(fd));
      await ctx.source.deleteRegistration(eveningId, playerId);
      return "Spieler entfernt.";
    }),

    toggleRegistration: run(async (fd) => {
      requireStaff();
      const eveningId = idSchema.parse(fd.get("eveningId"));
      const open = fd.get("open") === "true";
      const e = requireEvening(eveningId);
      if (e.closedAt && open) throw new DomainError("Der Abend ist bereits beendet.");
      await ctx.source.updateEvening(eveningId, { registrationOpen: open });
      return open ? "Anmeldung geöffnet." : "Anmeldung geschlossen.";
    }),

    /** § 6 – Ein Abend darf erst ab 18:00 Uhr gestartet werden (die Datenbank prüft zusätzlich). */
    startEvening: run(async (fd) => {
      requireStaff();
      const e = requireEvening(idSchema.parse(fd.get("eveningId")));
      if (e.startedAt) throw new DomainError("Der Abend läuft bereits.");
      if (e.closedAt) throw new DomainError("Der Abend ist bereits beendet.");
      const now = new Date();
      const gate = checkAaaGate(e.date, now);
      if (!gate.allowed) throw new DomainError(gate.reason);
      await ctx.source.updateEvening(e.id, { startedAt: now.toISOString() });
      return "Der Abend hat begonnen! Zuerst das Warm-ARAM.";
    }),

    /** Erstes Spiel = Warm-ARAM, danach AAA; nach einem AAA-Sieg ist die Serie abgeschlossen. */
    recordGame: run(async (fd) => {
      requireStaff();
      const input = recordGameSchema.parse(formToObject(fd));
      const snap = ctx.snapshot();
      const e = requireEvening(input.eveningId);
      const games = snap.games.filter((g) => g.eveningId === e.id);
      const groups = assignGroups(
        snap.registrations.filter((r) => r.eveningId === e.id),
        snap.players,
      );
      const group = groups.find((g) => g.groupNo === input.groupNo);
      const series = computeSeries(input.groupNo, games, groupRoster(groups, input.groupNo));
      const gate = checkAaaGate(e.date, new Date());
      const error = gameRecordingError(e, series, gate.allowed, gate.reason);
      if (error) throw new DomainError(error);
      if (!group && series.games.length === 0)
        throw new DomainError(`Gruppe ${input.groupNo} hat keine angemeldeten Spieler.`);

      const type = nextGameType(series.games);
      await ctx.source.createGame({
        eveningId: e.id,
        groupNo: input.groupNo,
        seq: series.games.length + 1,
        type,
        result: input.result,
        playerIds: group?.members.map((m) => m.player.id) ?? series.games.at(-1)?.playerIds ?? [],
      });
      if (type === "warm")
        return input.result === "win"
          ? "Warm-ARAM gewonnen – zählt aber nicht (§ 2). Jetzt beginnt das AAA!"
          : "Warm-ARAM verloren. Aufgewärmt ist aufgewärmt – jetzt beginnt das AAA!";
      return input.result === "win"
        ? series.round > 1
          ? "AAA-SIEG! Auch der Neustart ist geschafft – Serie abgeschlossen. 🏆"
          : "AAA-SIEG! Die Serie ist erfolgreich abgeschlossen. 🏆"
        : "Niederlage. Die AAA-Serie bleibt aktiv – weiter geht's (§ 1).";
    }),

    undoLastGame: run(async (fd) => {
      requireStaff();
      const { eveningId, groupNo } = groupSchema.parse(formToObject(fd));
      const series = computeSeries(
        groupNo,
        ctx.snapshot().games.filter((g) => g.eveningId === eveningId),
      );
      const last = series.games.at(-1);
      if (!last) throw new DomainError("Es gibt kein Spiel zum Rückgängigmachen.");
      await ctx.source.deleteGame(last.id);
      return "Letztes Spiel entfernt.";
    }),

    closeEvening: run(async (fd) => {
      requireStaff();
      const e = requireEvening(idSchema.parse(fd.get("eveningId")));
      if (e.closedAt) throw new DomainError("Der Abend ist bereits beendet.");
      await ctx.source.updateEvening(e.id, { closedAt: new Date().toISOString(), registrationOpen: false });
      return "Abend beendet.";
    }),

    reopenEvening: run(async (fd) => {
      requireStaff();
      const e = requireEvening(idSchema.parse(fd.get("eveningId")));
      await ctx.source.updateEvening(e.id, { closedAt: null });
      return "Abend wieder geöffnet.";
    }),

    deleteEvening: run(async (fd) => {
      requireStaff();
      if (ctx.staffRole() !== "admin") throw new DomainError("Nur Administratoren dürfen Abende löschen.");
      await ctx.source.deleteEvening(idSchema.parse(fd.get("eveningId")));
      ctx.navigate("/abende/");
      return "Abend gelöscht.";
    }),
  };
}

export type Commands = ReturnType<typeof createCommands>;
