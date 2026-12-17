"use client";

import { FlaskConical, WifiOff } from "lucide-react";
import { useData } from "@/components/data-provider";
import { PageSkeleton } from "@/components/skeleton";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABEL } from "@/lib/types";

export function SessionBadge() {
  const { role, staffRole } = useData();
  if (role === "guest") return null;
  return (
    <Badge variant={staffRole ? "gold" : "hextech"} className="hidden sm:inline-flex">
      {ROLE_LABEL[role]}
    </Badge>
  );
}

/** Hinweis im Demo-Modus bzw. bei Verbindungsproblemen. */
export function StatusBanner() {
  const { source, error } = useData();
  if (error) {
    return (
      <div role="alert" className="mb-4 flex items-center gap-2 rounded-lg border border-loss/40 bg-loss/10 px-4 py-2 text-sm text-loss">
        <WifiOff className="size-4 shrink-0" /> {error}
      </div>
    );
  }
  if (source !== "demo") return null;
  return (
    <div className="mb-4 flex items-start gap-2 rounded-lg border border-maybe/40 bg-maybe/10 px-4 py-2 text-sm text-maybe">
      <FlaskConical className="mt-0.5 size-4 shrink-0" />
      <span>
        <strong>Demo-Modus:</strong> Es ist noch keine Supabase-Datenbank verbunden. Daten werden nur in diesem Browser
        gespeichert und sind für andere nicht sichtbar.
      </span>
    </div>
  );
}

/** Zeigt ein Skeleton, bis die Daten das erste Mal geladen sind. */
export function WhenReady({ children }: { children: React.ReactNode }) {
  const { ready } = useData();
  return ready ? <>{children}</> : <PageSkeleton />;
}
