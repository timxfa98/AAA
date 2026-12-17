"use client";

import { CalendarDays, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useData } from "@/components/data-provider";
import { WhenReady } from "@/components/session-ui";
import { EveningStatusBadge } from "@/components/status-badges";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatDateDE } from "@/lib/time";
import { allEveningViews } from "@/lib/views";

export function EveningListView() {
  return (
    <WhenReady>
      <EveningList />
    </WhenReady>
  );
}

function EveningList() {
  const { snapshot, now } = useData();
  const views = allEveningViews(snapshot, now);
  if (views.length === 0) {
    return (
      <Card>
        <p className="text-ice-300/80">
          Noch keine Abende.{" "}
          <Link href="/organisator/" className="text-gold-300 underline">
            Jetzt einen planen
          </Link>
          .
        </p>
      </Card>
    );
  }
  return (
    <ul className="space-y-3">
      {views.map((v) => {
        const won = v.series.some((s) => s.completed);
        return (
          <li key={v.evening.id}>
            <Link href={`/abend/?id=${v.evening.id}`} className="group block">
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
                  {v.games.length > 0 && <Badge variant="muted">{v.games.length} Spiele</Badge>}
                  {won && <Badge variant="gold">AAA geschafft</Badge>}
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
