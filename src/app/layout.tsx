import type { Metadata, Viewport } from "next";
import { Cinzel, Inter } from "next/font/google";
import { DataProvider } from "@/components/data-provider";
import { StatusBanner } from "@/components/session-ui";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "ARAM am Abend – The AAA Experience", template: "%s · ARAM am Abend" },
  description:
    "Ein Abend. Fünf Spieler. Ein Ziel. Der Sieg. – ARAM-Abende organisieren, AAA-Serien verfolgen, Regeln einhalten.",
};

export const viewport: Viewport = {
  themeColor: "#010a13",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${inter.variable} ${cinzel.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <div className="snowfall" aria-hidden />
        <DataProvider>
          <SiteHeader />
          <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-10">
            <StatusBanner />
            {children}
          </main>
        </DataProvider>
        <footer className="relative z-10 border-t border-abyss-700/60 py-6 text-center text-xs uppercase tracking-[0.2em] text-ice-300/50">
          ARAM am Abend · Unofficial Community Project
          <span className="mt-1 block normal-case tracking-normal text-ice-300/35">
            Nicht mit Riot Games verbunden. League of Legends ist eine Marke von Riot Games, Inc.
          </span>
        </footer>
      </body>
    </html>
  );
}
