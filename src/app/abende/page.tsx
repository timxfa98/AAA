import type { Metadata } from "next";
import { EveningListView } from "@/components/views/evening-list-view";

export const metadata: Metadata = { title: "ARAM-Abende" };

export default function EveningsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-bold text-gold-gradient">ARAM-Abende</h1>
        <p className="mt-1 text-ice-300/80">Kommende Abende und die AAA-Abend-Historie.</p>
      </header>
      <EveningListView />
    </div>
  );
}
