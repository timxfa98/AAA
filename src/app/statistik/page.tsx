import type { Metadata } from "next";
import { StatsView } from "@/components/views/stats-view";

export const metadata: Metadata = { title: "AAA-Statistik" };

export default function StatsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-bold text-gold-gradient">AAA-Statistik</h1>
        <p className="mt-1 text-ice-300/80">Siege, Niederlagen und die Legenden der Gruppe.</p>
      </header>
      <StatsView />
    </div>
  );
}
