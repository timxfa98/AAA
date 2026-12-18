# ARAM am Abend – The AAA Experience

> Ein Abend. Fünf Spieler. Ein Ziel. Der Sieg.

Das verbindliche AAA-Regelwerk unserer League-of-Legends-ARAM-Abende – als eine Seite im Howling-Abyss-Look.

**Live:** <https://timxfa98.github.io/AAA/> (GitHub Pages)

Inoffizielles Community-Projekt, nicht mit Riot Games verbunden. Alle Grafiken sind eigene SVG/CSS-Illustrationen.

## Inhalt

Eine einzige Seite: Titelbild „The AAA Experience“ und darunter das vollständige Regelwerk (§ 1–9) mit Motto.
Keine Anmeldung, keine Datenbank, keine Konten.

Die Regeln stehen in [`src/lib/rules.ts`](src/lib/rules.ts). Eine Regel ändern oder ergänzen = diese Datei
bearbeiten und auf `main` pushen; die Seite wird automatisch neu veröffentlicht. Die letzte Regel
(„Allgemeine Gültigkeit“) steht immer als Schlusswort am Ende.

Tech-Stack: Next.js 16 (App Router, statischer Export) · TypeScript · Tailwind CSS 4 · Vitest ·
GitHub Actions + GitHub Pages

## Veröffentlichung

Jeder Push auf `main` baut die Seite und veröffentlicht sie über `.github/workflows/deploy.yml`
(einmalig nötig: Repository → Settings → Pages → Source: „GitHub Actions“).

## Lokale Entwicklung

Voraussetzung: Node.js ≥ 20.9

```bash
npm install
npm run dev          # http://localhost:3000
```

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver |
| `npm run build` | Statischer Export nach `out/` (inkl. Nachbearbeitung für GitHub Pages) |
| `npm test` | Prüft das Regelwerk (Nummerierung, Schlussregel, Kernregeln) |
| `npm run typecheck` | TypeScript-Prüfung |
| `npm run lint` | ESLint |

## Projektstruktur

```
src/
  app/
    page.tsx               Startseite: Titelbild + Regelwerk
    layout.tsx             Kopfzeile, Fußzeile, Schriften
    icon.svg               Favicon „AAA“ (apple-icon.png für Apple-Geräte)
    not-found.tsx          404-Seite
  components/
    abyss-hero.tsx         Howling-Abyss-Illustration
    rulebook.tsx           Darstellung des Regelwerks
    site-header.tsx
  lib/
    rules.ts               Die Regeln (§ 1–9) und das Motto
scripts/fix-static-export.mjs   Nachbearbeitung des Exports für GitHub Pages
.github/workflows/deploy.yml    Build & Deploy auf GitHub Pages
```

Die frühere Version mit Abend-Planung, Einschreibung, Gruppen, Ergebnissen, Statistik und Organisator-Bereich
(inkl. Supabase-Anbindung) ist in der Git-Historie erhalten (Commit `2833971`).
