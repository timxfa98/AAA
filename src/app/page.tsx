import { AbyssHero } from "@/components/abyss-hero";
import { Rulebook } from "@/components/rulebook";
import { DashboardView } from "@/components/views/dashboard-view";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <AbyssHero>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.35em] text-hextech-300">
          Howling Abyss · Private Lobby
        </p>
        <h1 className="font-display text-4xl font-bold tracking-wide text-ice-gradient sm:text-6xl">
          THE AAA EXPERIENCE
        </h1>
        <p className="mt-3 max-w-xl text-lg text-ice-200/90">
          Ein Abend. Fünf Spieler. Ein Ziel. Der Sieg.
        </p>
      </AbyssHero>
      {/* Das Wichtigste zuerst: das verbindliche Regelwerk */}
      <Rulebook level={2} />
      <DashboardView />
    </div>
  );
}
