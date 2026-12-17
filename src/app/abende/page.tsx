import { CalendarDays, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/skeleton";
import { EveningStatusBadge } from "@/components/status-badges";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { listEveningViews } from "@/lib/services";
import { formatDateDE } from "@/lib/time";

export const metadata: Metadata = { title: "ARAM-Abende" };

export default function EveningsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-bold text-gold-gradient">ARAM-Abende</h1>
        <p className="mt-1 text-ice-300/80">Kommende Abende und die AAA-Abend-Historie.</p>
      </header>
      <Suspense fallback={<PageSkeleton />}>
        <EveningList />
      </Suspense>
    </div>
  );
}

async function EveningList() {
  const views = await listEveningViews();
  if (views.length === 0) {
    return (
      <Card>
        <p className="text-ice-300/80">
          Noch keine Abende. <Link href="/organisator" className="text-gold-300 underline">Jetzt einen planen</Link>.
        </p>
      </Card>
    );
  }
  return (
    <ul className="space-y-3">
      {views.map((v) => {
        const wins = v.series.filter((s) => s.completed).length;
        const games = v.games.length;
        return (
          <li key={v.evening.id}>
            <Link href={`/abende/${v.evening.id}`} className="group block">
              <Card className="flex flex-wrap items-center gap-4 p-4 group-hover:border-gold-400/60">
                <CalendarDays className="size-6 text-hextech-400" />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg text-gold-100">{v.evening.title}</p>
                  <p className="text-sm text-ice-300/80">
                    {formatDateDE(v.evening.date, { long: true })} · {v.evening.startTime} Uhr
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="muted">{v.confirmedCount} Spieler</Badge>
                  {games > 0 && <Badge variant="muted">{games} Spiele</Badge>}
                  {wins > 0 && <Badge variant="gold">AAA geschafft</Badge>}
                  <EveningStatusBadge status={v.status} />
                </div>
                <ChevronRight className="size-5 text-ice-300/50 transition-transform group-hover:translate-x-1" />
              </Card>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
