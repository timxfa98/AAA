import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/skeleton";
import { EveningDetailView } from "@/components/views/evening-detail-view";

export const metadata: Metadata = { title: "ARAM-Abend" };

/** Detailseite eines Abends: /abend/?id=<uuid> (Query-Parameter, da GitHub Pages statisch ist). */
export default function EveningPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EveningDetailView />
    </Suspense>
  );
}
