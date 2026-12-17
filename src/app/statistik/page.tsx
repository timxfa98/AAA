import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/skeleton";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { getStats } from "@/lib/services";
import { formatDateDE } from "@/lib/time";

export const metadata: Metadata = { title: "AAA-Statistik" };

export default function StatsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-bold text-gold-gradient">AAA-Statistik</h1>
        <p className="mt-1 text-ice-300/80">Siege, Niederlagen und die Legenden der Gruppe.</p>
      </header>
      <Suspense fallback={<PageSkeleton />}>
        <StatsContent />
      </Suspense>
    </div>
  );
}

async function StatsContent() {
  const s = await getStats();
  const tiles: [string, React.ReactNode][] = [
    ["Gespielte AAA-Abende", s.eveningsPlayed],
    ["Erfolgreiche AAA-Abende", s.completedEvenings],
    ["AAA-Siege gesamt", s.totalAaaWins],
    ["Gespielte AAA-Partien", s.aaaGamesPlayed],
    ["Gespielte Warm-ARAMs", s.warmGamesPlayed],
    ["Längste Niederlagenserie", s.longestLossStreak],
    ["Ø Niederlagen bis zum Sieg", s.avgLossesBeforeWin === null ? "–" : s.avgLossesBeforeWin.toFixed(1)],
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {tiles.map(([label, value]) => (
          <Card key={label} className="p-4">
            <p className="font-display text-3xl font-bold text-gold-100">{value}</p>
            <p className="text-xs uppercase tracking-widest text-ice-300/70">{label}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Erfolgsquote pro Spieler</CardTitle>
          </CardHeader>
          {s.players.length === 0 ? (
            <p className="text-sm text-ice-300/70">Noch keine Spiele erfasst.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-ice-300/60">
                  <tr>
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 pr-2">Spieler</th>
                    <th className="py-2 pr-2 text-right">Abende</th>
                    <th className="py-2 pr-2 text-right">AAA</th>
                    <th className="py-2 pr-2 text-right">Siege</th>
                    <th className="py-2 text-right">Quote</th>
                  </tr>
                </thead>
                <tbody>
                  {s.players.map((p, i) => (
                    <tr key={p.player.id} className="border-t border-abyss-700/70">
                      <td className="py-2 pr-2 font-display text-gold-400">{i + 1}</td>
                      <td className="py-2 pr-2 font-medium">{p.player.name}</td>
                      <td className="py-2 pr-2 text-right">{p.eveningsPlayed}</td>
                      <td className="py-2 pr-2 text-right">{p.aaaGames}</td>
                      <td className="py-2 pr-2 text-right">{p.aaaWins}</td>
                      <td className="py-2 text-right">
                        {p.winRate === null ? "–" : `${Math.round(p.winRate * 100)} %`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>AAA-Serien</CardTitle>
          </CardHeader>
          {s.series.length === 0 ? (
            <p className="text-sm text-ice-300/70">Noch keine Serien gespielt.</p>
          ) : (
            <ul className="space-y-2">
              {s.series.map(({ evening, series }) => (
                <li
                  key={`${evening.id}-${series.groupNo}`}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-abyss-600/60 bg-abyss-900/50 px-3 py-2 text-sm"
                >
                  <Link href={`/abende/${evening.id}`} className="font-medium hover:text-gold-100">
                    {formatDateDE(evening.date)}
                  </Link>
                  {series.groupNo > 1 && <Badge variant="muted">Gruppe {series.groupNo}</Badge>}
                  <span className="text-ice-300/70">
                    {series.aaaGames.length} AAA-Partien · {series.aaaLosses} Niederlagen
                  </span>
                  <span className="ml-auto">
                    {series.completed ? (
                      <Badge variant="gold">Sieg nach {series.lossesBeforeWin} Niederlagen</Badge>
                    ) : series.aaaGames.length ? (
                      <Badge variant="maybe">offen</Badge>
                    ) : (
                      <Badge variant="muted">nur Warm-ARAM</Badge>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
