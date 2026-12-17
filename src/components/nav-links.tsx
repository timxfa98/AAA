"use client";

import { BarChart3, CalendarDays, Crown, Home, ScrollText } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Dashboard", icon: Home },
  { href: "/abende", label: "Abende", icon: CalendarDays },
  { href: "/regeln", label: "Regelwerk", icon: ScrollText },
  { href: "/statistik", label: "Statistik", icon: BarChart3 },
  { href: "/organisator", label: "Organisator", icon: Crown },
];

function ActiveNavList() {
  return <NavList pathname={usePathname()} />;
}

/** usePathname ist bei dynamischen Routen request-abhängig → Suspense mit statischem Fallback. */
export function NavLinks() {
  return (
    <Suspense fallback={<NavList pathname={null} />}>
      <ActiveNavList />
    </Suspense>
  );
}

function NavList({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Hauptnavigation" className="border-t border-abyss-700/60">
      <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 [scrollbar-width:none]">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const active = pathname !== null && (href === "/" ? pathname === "/" : pathname.startsWith(href));
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center gap-2 px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap transition-colors",
                  active ? "text-gold-100" : "text-ice-300/70 hover:text-ice-100",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
                <span
                  className={cn(
                    "absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-linear-to-r from-transparent via-gold-400 to-transparent transition-opacity",
                    active ? "opacity-100" : "opacity-0",
                  )}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
