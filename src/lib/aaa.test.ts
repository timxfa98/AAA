import { describe, expect, it } from "vitest";
import {
  assignGroups,
  computeSeries,
  eveningStatus,
  gameRecordingError,
  nextGameType,
  openSlots,
} from "./aaa";
import { computeStats } from "./stats";
import { checkAaaGate } from "./time";
import type { Evening, Game, Player, Registration } from "./types";

const TZ = "Europe/Berlin";

const evening = (over: Partial<Evening> = {}): Evening => ({
  id: "e1",
  date: "2026-12-18",
  startTime: "18:00",
  title: "ARAM am Abend",
  notes: null,
  registrationOpen: true,
  startedAt: null,
  closedAt: null,
  createdAt: "2026-12-01T10:00:00Z",
  ...over,
});

let seq = 0;
const game = (type: Game["type"], result: Game["result"], over: Partial<Game> = {}): Game => {
  seq += 1;
  return {
    id: `g${seq}`,
    eveningId: "e1",
    groupNo: 1,
    seq,
    type,
    result,
    playerIds: ["p1"],
    createdAt: new Date(Date.UTC(2026, 11, 18, 18, seq)).toISOString(),
    ...over,
  };
};

const series = (...games: [Game["type"], Game["result"]][]) => {
  seq = 0;
  return games.map(([t, r]) => game(t, r));
};

describe("§ 6 – Die 18-Uhr-Regel", () => {
  it("blockiert ein AAA vor 18:00 Uhr (Berliner Zeit)", () => {
    // 17:59 Uhr in Berlin = 16:59 UTC (Winterzeit)
    const gate = checkAaaGate("2026-12-18", new Date("2026-12-18T16:59:00Z"), TZ);
    expect(gate.allowed).toBe(false);
    expect(gate.code).toBe("too_early");
  });

  it("erlaubt ein AAA ab genau 18:00 Uhr", () => {
    const gate = checkAaaGate("2026-12-18", new Date("2026-12-18T17:00:00Z"), TZ);
    expect(gate.allowed).toBe(true);
  });

  it("berücksichtigt die Sommerzeit", () => {
    // 17:30 UTC im Juli = 19:30 Berlin
    expect(checkAaaGate("2026-07-01", new Date("2026-07-01T17:30:00Z"), TZ).allowed).toBe(true);
    // 15:30 UTC im Juli = 17:30 Berlin
    expect(checkAaaGate("2026-07-01", new Date("2026-07-01T15:30:00Z"), TZ).allowed).toBe(false);
  });

  it("blockiert Abende in der Zukunft", () => {
    const gate = checkAaaGate("2026-12-19", new Date("2026-12-18T20:00:00Z"), TZ);
    expect(gate.allowed).toBe(false);
    expect(gate.code).toBe("future_date");
  });

  it("erlaubt Nachträge für vergangene Abende (auch nach Mitternacht)", () => {
    // 00:30 Uhr am Folgetag – der Abend läuft noch
    expect(checkAaaGate("2026-12-18", new Date("2026-12-18T23:30:00Z"), TZ).allowed).toBe(true);
  });
});

describe("§ 2 – Warm-ARAM", () => {
  it("das erste Spiel ist automatisch das Warm-ARAM", () => {
    expect(nextGameType([])).toBe("warm");
    expect(nextGameType(series(["warm", "loss"]))).toBe("aaa");
  });

  it("ein Warm-ARAM-Sieg zählt nicht als AAA-Sieg", () => {
    const s = computeSeries(1, series(["warm", "win"]));
    expect(s.aaaWins).toBe(0);
    expect(s.completed).toBe(false);
    expect(s.mode).toBe("aaa");
    expect(s.nextGameType).toBe("aaa");
  });
});

describe("§ 1 – Die AAA-Pflicht", () => {
  it("vor dem Warm-ARAM ist die Serie im Aufwärm-Modus", () => {
    expect(computeSeries(1, []).mode).toBe("warmup");
  });

  it("Niederlagen beenden die AAA-Serie nicht", () => {
    const s = computeSeries(1, series(["warm", "loss"], ["aaa", "loss"], ["aaa", "loss"], ["aaa", "loss"]));
    expect(s.completed).toBe(false);
    expect(s.mode).toBe("aaa");
    expect(s.aaaLosses).toBe(3);
  });

  it("ein AAA-Sieg schließt die Serie ab", () => {
    const s = computeSeries(1, series(["warm", "win"], ["aaa", "loss"], ["aaa", "loss"], ["aaa", "win"]));
    expect(s.completed).toBe(true);
    expect(s.mode).toBe("completed");
    expect(s.nextGameType).toBeNull();
    expect(s.lossesBeforeWin).toBe(2);
  });

  it("nach Abschluss dürfen keine Spiele mehr erfasst werden", () => {
    const e = evening({ startedAt: "2026-12-18T17:05:00Z" });
    const s = computeSeries(1, series(["warm", "loss"], ["aaa", "win"]));
    expect(gameRecordingError(e, s, true, "")).toMatch(/abgeschlossen/);
  });

  it("vor dem Start des Abends dürfen keine Spiele erfasst werden", () => {
    expect(gameRecordingError(evening(), computeSeries(1, []), true, "")).toMatch(/nicht gestartet/);
  });

  it("die 18-Uhr-Regel greift auch bei der Spielerfassung", () => {
    const e = evening({ startedAt: "2026-12-18T17:05:00Z" });
    expect(gameRecordingError(e, computeSeries(1, []), false, "zu früh")).toBe("zu früh");
  });

  it("ein laufender Abend erlaubt die Erfassung", () => {
    const e = evening({ startedAt: "2026-12-18T17:05:00Z" });
    expect(gameRecordingError(e, computeSeries(1, series(["warm", "loss"])), true, "")).toBeNull();
  });
});

describe("§ 7 – Neue Spieler in der Lobby", () => {
  const p = (ids: string[]) => ({ playerIds: ids });
  const wonWith = (ids: string[]) => {
    seq = 0;
    return [game("warm", "loss", p(ids)), game("aaa", "loss", p(ids)), game("aaa", "win", p(ids))];
  };

  it("bleibt abgeschlossen, solange niemand Neues dazukommt", () => {
    const s = computeSeries(1, wonWith(["a", "b"]), ["a", "b"]);
    expect(s.completed).toBe(true);
    expect(s.round).toBe(1);
    expect(s.roundLosses).toBe(1);
  });

  it("Abmeldungen nach dem Sieg starten nichts neu", () => {
    expect(computeSeries(1, wonWith(["a", "b"]), ["a"]).completed).toBe(true);
  });

  it("neuer Spieler nach dem Sieg → AAA beginnt für alle von vorne (ohne Warm-ARAM)", () => {
    const s = computeSeries(1, wonWith(["a", "b"]), ["a", "b", "c"]);
    expect(s.completed).toBe(false);
    expect(s.mode).toBe("aaa");
    expect(s.newcomerIds).toEqual(["c"]);
    expect(s.round).toBe(2);
    expect(s.roundGames).toHaveLength(0);
    expect(s.nextGameType).toBe("aaa");
    expect(gameRecordingError(evening({ startedAt: "x" }), s, true, "")).toBeNull();
  });

  it("der neue Durchgang läuft bis zum nächsten Sieg, Niederlagen beenden ihn nicht", () => {
    const games = wonWith(["a", "b"]);
    games.push(game("aaa", "loss", p(["a", "b", "c"])));
    let s = computeSeries(1, games, ["a", "b", "c"]);
    expect(s.completed).toBe(false);
    expect(s.round).toBe(2);
    expect(s.roundLosses).toBe(1);

    // Auch wenn der Neue wieder geht: der begonnene Durchgang muss beendet werden.
    expect(computeSeries(1, games, ["a", "b"]).completed).toBe(false);

    games.push(game("aaa", "win", p(["a", "b", "c"])));
    s = computeSeries(1, games, ["a", "b", "c"]);
    expect(s.completed).toBe(true);
    expect(s.aaaWins).toBe(2);
    expect(s.lossesBeforeWin).toBe(1);
  });

  it("ohne Kader (beendete Abende, Statistik) zählt der letzte Sieg", () => {
    expect(computeSeries(1, wonWith(["a"])).completed).toBe(true);
  });
});

describe("Gruppen à 5 Spieler", () => {
  const players: Player[] = Array.from({ length: 12 }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Spieler ${i + 1}`,
    createdAt: "2026-12-01T00:00:00Z",
  }));
  const reg = (i: number, status: Registration["status"] = "angemeldet"): Registration => ({
    id: `r${i}`,
    eveningId: "e1",
    playerId: `p${i}`,
    status,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: `2026-12-01T00:00:${String(i).padStart(2, "0")}Z`,
  });

  it("bildet bei mehr als fünf Anmeldungen eine weitere Gruppe", () => {
    const groups = assignGroups([1, 2, 3, 4, 5, 6, 7].map((i) => reg(i)), players);
    expect(groups).toHaveLength(2);
    expect(groups[0].members).toHaveLength(5);
    expect(groups[0].full).toBe(true);
    expect(groups[1].members.map((m) => m.player.id)).toEqual(["p6", "p7"]);
  });

  it("berücksichtigt nur angemeldete Spieler in Anmeldereihenfolge", () => {
    const groups = assignGroups([reg(3), reg(1), reg(2, "vielleicht"), reg(4, "abgemeldet")], players);
    expect(groups).toHaveLength(1);
    expect(groups[0].members.map((m) => m.player.id)).toEqual(["p1", "p3"]);
  });

  it("berechnet freie Plätze", () => {
    expect(openSlots(0)).toBe(5);
    expect(openSlots(3)).toBe(2);
    expect(openSlots(5)).toBe(0);
    expect(openSlots(6)).toBe(4);
  });
});

describe("Abend-Status", () => {
  it("Anmeldung offen → aktiv → abgeschlossen", () => {
    expect(eveningStatus(evening(), [computeSeries(1, [])])).toBe("anmeldung_offen");
    expect(eveningStatus(evening({ registrationOpen: false }), [computeSeries(1, [])])).toBe("geplant");
    const started = evening({ startedAt: "2026-12-18T17:00:00Z" });
    expect(eveningStatus(started, [computeSeries(1, series(["warm", "win"], ["aaa", "loss"]))])).toBe("aktiv");
    expect(eveningStatus(started, [computeSeries(1, series(["warm", "win"], ["aaa", "win"]))])).toBe(
      "abgeschlossen",
    );
  });

  it("bleibt aktiv, solange eine weitere Gruppe ihre Serie noch nicht gewonnen hat", () => {
    const started = evening({ startedAt: "2026-12-18T17:00:00Z" });
    const g1 = computeSeries(1, series(["warm", "loss"], ["aaa", "win"]));
    expect(eveningStatus(started, [g1, computeSeries(2, [])])).toBe("aktiv");
    expect(eveningStatus({ ...started, closedAt: "2026-12-18T23:00:00Z" }, [g1, computeSeries(2, [])])).toBe(
      "abgeschlossen",
    );
  });
});

describe("Statistik", () => {
  it("zählt Siege, Warm-ARAMs, Niederlagenserien und Quoten", () => {
    seq = 0;
    const games = [
      game("warm", "win", { playerIds: ["p1", "p2"] }),
      game("aaa", "loss", { playerIds: ["p1", "p2"] }),
      game("aaa", "loss", { playerIds: ["p1", "p2"] }),
      game("aaa", "loss", { playerIds: ["p1"] }),
      game("aaa", "win", { playerIds: ["p1"] }),
    ];
    const players: Player[] = [
      { id: "p1", name: "A", createdAt: "" },
      { id: "p2", name: "B", createdAt: "" },
    ];
    const s = computeStats([evening({ startedAt: "x" })], games, players);
    expect(s.totalAaaWins).toBe(1);
    expect(s.warmGamesPlayed).toBe(1);
    expect(s.aaaGamesPlayed).toBe(4);
    expect(s.longestLossStreak).toBe(3);
    expect(s.completedEvenings).toBe(1);
    expect(s.avgLossesBeforeWin).toBe(3);
    expect(s.players[0].player.id).toBe("p1");
    expect(s.players[0].winRate).toBeCloseTo(0.25);
    expect(s.players[1].winRate).toBe(0);
  });
});
