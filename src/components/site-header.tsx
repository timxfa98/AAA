import { Swords } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { getSession } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/types";
import { NavLinks } from "./nav-links";

async function SessionBadge() {
  const session = await getSession();
  if (session.role === "guest") return null;
  return (
    <Badge variant={session.staffRole ? "gold" : "hextech"} className="hidden sm:inline-flex">
      {ROLE_LABEL[session.role]}
    </Badge>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-gold-700/40 bg-abyss-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="ARAM Night – Startseite">
          <span className="grid size-9 place-items-center rounded-full border border-gold-400/70 bg-abyss-850 text-gold-300 shadow-[0_0_16px_-4px_rgb(200_155_60/0.7)] transition-transform group-hover:rotate-12">
            <Swords className="size-4.5" />
          </span>
          <span className="font-display text-lg font-bold tracking-[0.18em] text-gold-gradient">
            ARAM NIGHT
          </span>
        </Link>
        <div className="ml-auto flex items-center gap-3">
          <Suspense fallback={null}>
            <SessionBadge />
          </Suspense>
          <Badge variant="win" pulse className="hidden md:inline-flex">
            Community Online
          </Badge>
        </div>
      </div>
      <NavLinks />
    </header>
  );
}
