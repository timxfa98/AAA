import { computeSeries, type SeriesState } from "./aaa";
import type { Evening, Game, Player } from "./types";

export interface PlayerStats {
  player: Player;
  eveningsPlayed: number;
  warmGames: number;
  aaaGames: number;
  aaaWins: number;
  /** AAA-Siegquote 0..1 (null ohne AAA-Spiele) */
  winRate: number | null;
}

export interface SeriesSummary {
  evening: Evening;
  series: SeriesState;
}

export interface GlobalStats {
  eveningsPlayed: number;
  completedEvenings: number;
  totalAaaWins: number;
  aaaGamesPlayed: number;
  warmGamesPlayed: number;
  /** Längste Niederlagenserie innerhalb einer AAA-Serie */
  longestLossStreak: number;
  /** Durchschnittliche Niederlagen bis zum ersten Sieg (abgeschlossene Serien) */
  avgLossesBeforeWin: number | null;
  series: SeriesSummary[];
  players: PlayerStats[];
}

export function computeStats(evenings: Evening[], games: Game[], players: Player[]): GlobalStats {
  const gamesByEvening = new Map<string, Game[]>();
  for (const g of games) {
    const list = gamesByEvening.get(g.eveningId) ?? [];
    list.push(g);
    gamesByEvening.set(g.eveningId, list);
  }

  const series: SeriesSummary[] = [];
  const sortedEvenings = [...evenings].sort((a, b) => a.date.localeCompare(b.date));
  for (const evening of sortedEvenings) {
    const eg = gamesByEvening.get(evening.id) ?? [];
    const groupNos = [...new Set(eg.map((g) => g.groupNo))].sort((a, b) => a - b);
    for (const n of groupNos) series.push({ evening, series: computeSeries(n, eg) });
  }

  const eveningsWithGames = new Set(games.map((g) => g.eveningId));
  const completedEvenings = new Set(
    series.filter((s) => s.series.completed).map((s) => s.evening.id),
  );

  let longestLossStreak = 0;
  for (const { series: s } of series) {
    let streak = 0;
    for (const g of s.aaaGames) {
      streak = g.result === "loss" ? streak + 1 : 0;
      longestLossStreak = Math.max(longestLossStreak, streak);
    }
  }

  const finished = series.filter((s) => s.series.lossesBeforeWin !== null);
  const avgLossesBeforeWin = finished.length
    ? finished.reduce((sum, s) => sum + (s.series.lossesBeforeWin ?? 0), 0) / finished.length
    : null;

  const playerStats: PlayerStats[] = players
    .map((player) => {
      const own = games.filter((g) => g.playerIds.includes(player.id));
      const aaa = own.filter((g) => g.type === "aaa");
      const wins = aaa.filter((g) => g.result === "win").length;
      return {
        player,
        eveningsPlayed: new Set(own.map((g) => g.eveningId)).size,
        warmGames: own.filter((g) => g.type === "warm").length,
        aaaGames: aaa.length,
        aaaWins: wins,
        winRate: aaa.length ? wins / aaa.length : null,
      };
    })
    .filter((p) => p.eveningsPlayed > 0)
    .sort(
      (a, b) =>
        b.aaaWins - a.aaaWins || (b.winRate ?? 0) - (a.winRate ?? 0) || b.aaaGames - a.aaaGames,
    );

  return {
    eveningsPlayed: eveningsWithGames.size,
    completedEvenings: completedEvenings.size,
    totalAaaWins: games.filter((g) => g.type === "aaa" && g.result === "win").length,
    aaaGamesPlayed: games.filter((g) => g.type === "aaa").length,
    warmGamesPlayed: games.filter((g) => g.type === "warm").length,
    longestLossStreak,
    avgLossesBeforeWin,
    series: series.reverse(),
    players: playerStats,
  };
}
