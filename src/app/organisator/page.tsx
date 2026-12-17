import { Crown } from "lucide-react";
import type { Metadata } from "next";
import { OrganizerView } from "@/components/views/organizer-view";

export const metadata: Metadata = { title: "Organisator" };

export default function OrganizerPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="flex items-center gap-3">
        <Crown className="size-8 text-gold-400" />
        <div>
          <h1 className="font-display text-3xl font-bold text-gold-gradient">Organisator-Bereich</h1>
          <p className="text-ice-300/80">Abende planen, Spieler verwalten, Ergebnisse erfassen.</p>
        </div>
      </header>
      <OrganizerView />
    </div>
  );
}
