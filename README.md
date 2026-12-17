# ARAM Night – The AAA Experience

> Ein Abend. Fünf Spieler. Ein Ziel. Der Sieg.

Webanwendung für eine private League-of-Legends-Freundesgruppe: ARAM-Abende planen, Spieler einschreiben,
Gruppen à fünf bilden, Warm-ARAM und AAA-Serie verfolgen – und das heilige AAA-Regelwerk durchsetzen.

Inoffizielles Community-Projekt, nicht mit Riot Games verbunden. Alle Grafiken sind eigene SVG/CSS-Illustrationen.

## Funktionen (Phase 1 – MVP)

| Bereich | Umsetzung |
| --- | --- |
| Dashboard | Nächster Abend, AAA-Status `0 / 1`, Spieler `x / 5`, freie Plätze, 18-Uhr-Ampel, Spielmodus, Regel-Kurzfassung, AAA-Bilanz |
| Einschreibung | Summoner Name ohne Registrierung, Status *Angemeldet / Vielleicht / Abgemeldet*, Ein-Klick-Einschreibung für bekannte Geräte, selbst ein- und austragen |
| Gruppen | Automatisch à 5 Spieler in Anmeldereihenfolge; ab dem 6. Spieler entsteht Gruppe 2 usw. |
| AAA-System | 1. Spiel = Warm-ARAM (Sieg zählt nicht), danach AAA-Serie bis zum ersten Sieg; Niederlagen beenden sie nicht |
| 18-Uhr-Regel | Abend starten und Spiele erfassen erst ab 18:00 Uhr (Europe/Berlin) – in UI, Server **und** Datenbank |
| Ergebnisse | Sieg/Niederlage pro Gruppe, automatischer Abschluss nach AAA-Sieg, Rückgängig-Funktion, Spielhistorie pro Abend |
| Regelwerk | Eigene Seite `/regeln`, § 1–7, Kennzeichnung der technisch durchgesetzten Regeln |
| Statistik | Gespielte/erfolgreiche Abende, AAA-Siege, AAA-Partien, Warm-ARAMs, längste Niederlagenserie, Ø Niederlagen bis zum Sieg, Erfolgsquote pro Spieler |
| Rollen | Gast, Spieler (Cookie), Organisator & Administrator (Passwort) |
| Organisator | Abende anlegen, Anmeldung öffnen/schließen, Spieler manuell hinzufügen/entfernen/Status ändern, Abend starten/beenden; Admin darf löschen |

## Tech-Stack

Next.js 16 (App Router, Server Actions, Cache Components) · TypeScript · Tailwind CSS 4 ·
Komponenten im shadcn/ui-Stil (`src/components/ui`, `components.json`) · Supabase (PostgreSQL) · Zod · Vitest · Vercel

## Schnellstart (lokal)

Voraussetzung: Node.js ≥ 20.9

```bash
npm install
npm run dev
```

Öffne <http://localhost:3000>. Ohne weitere Konfiguration:

- Daten landen in `.data/db.json` (wird nicht eingecheckt).
- Der Organisator-Login akzeptiert im Entwicklungsmodus das Passwort `aram` (Rolle Administrator),
  solange weder `ORGANIZER_PASSWORD` noch `ADMIN_PASSWORD` gesetzt sind.

> Tipp: Vor 18:00 Uhr lässt sich ein Abend nicht starten – das ist Absicht (§ 6).

### Skripte

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver |
| `npm run build` / `npm start` | Produktions-Build / -Server |
| `npm test` | Unit-Tests der Spielregeln (Vitest) |
| `npm run typecheck` | TypeScript-Prüfung |
| `npm run lint` | ESLint |

## Supabase einrichten

1. Projekt auf <https://supabase.com> anlegen.
2. Im **SQL Editor** den Inhalt von [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) ausführen
   (oder mit der Supabase CLI: `supabase db push`).
3. Unter *Project Settings → API* die **Project URL** und den **service_role key** kopieren.
4. `.env.example` nach `.env.local` kopieren und ausfüllen:

```bash
SUPABASE_URL=https://xyz.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
ORGANIZER_PASSWORD=...        # Organisator-Login
ADMIN_PASSWORD=...            # Admin-Login (darf zusätzlich Abende löschen)
SESSION_SECRET=...            # node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
APP_TIMEZONE=Europe/Berlin
```

Sicherheit: Der Service-Role-Key wird nur serverseitig verwendet (`server-only`). Alle Tabellen haben Row Level
Security ohne Policies – mit dem öffentlichen Anon-Key ist kein Zugriff möglich.

## Deployment auf Vercel

1. Repository auf GitHub pushen.
2. Auf <https://vercel.com/new> das Repo importieren (Framework: Next.js wird erkannt).
3. Die Umgebungsvariablen aus `.env.example` unter *Settings → Environment Variables* eintragen.
4. Deployen. Jeder Push auf `main` deployt automatisch.

Wichtig: Auf Vercel ist das Dateisystem schreibgeschützt – **Supabase ist dort Pflicht**. Ohne `ORGANIZER_PASSWORD`/
`ADMIN_PASSWORD` und `SESSION_SECRET` ist der Organisator-Login in Produktion deaktiviert.

## Projektstruktur

```
src/
  app/                    Seiten (App Router) und Server Actions
    page.tsx              Dashboard
    abende/               Abend-Liste/Historie und Detailseite (Einschreibung, Gruppen, Ergebnisse)
    regeln/               Das AAA-Regelwerk
    statistik/            AAA-Statistik
    organisator/          Login und Abend-Planung
    actions.ts            Alle Mutationen (validiert mit Zod, rollengeprüft)
  components/             UI (Hero, Status-Karten, Gruppen, Spielerfassung …)
    ui/                   Basis-Komponenten im shadcn/ui-Stil
  lib/
    aaa.ts                Spielregeln als reine Funktionen (Serie, Gruppen, Abend-Status)
    time.ts               18-Uhr-Regel inkl. Zeitzone
    stats.ts              Statistik
    services.ts           Anwendungslogik (liest/schreibt über das Repository)
    auth.ts               Rollen, signierte Cookies
    validation.ts         Zod-Schemas
    db/                   Repository: Supabase oder lokale JSON-Datei
supabase/migrations/      Datenbankschema, Constraints, Trigger, RLS
```

## Wo die Regeln durchgesetzt werden

| Regel | UI | Server (`services.ts` / `aaa.ts`) | Datenbank |
| --- | --- | --- | --- |
| § 6 18-Uhr-Regel | Start-Button gesperrt, Hinweis | `checkAaaGate` beim Start **und** bei jedem Spiel | Trigger `enforce_evening_start` |
| § 2 Warm-ARAM zuerst | Anzeige „Nächstes Spiel“ | `nextGameType` | Check `games_first_is_warm` |
| § 1 bis zum Sieg / Abschluss | Buttons verschwinden nach Sieg | `gameRecordingError` | Unique-Index `games_one_aaa_win`, Trigger `enforce_game_insert` |
| Max. 5 pro Gruppe | Gruppenkarten | `assignGroups` | – (abgeleitet) |
| Keine doppelten Anmeldungen | Meldung | `signUp` | `unique (evening_id, player_id)`, `players.name_key unique` |

Siehe auch [SPECIFICATION.md](SPECIFICATION.md) für Datenmodell, Seiten und Roadmap.
