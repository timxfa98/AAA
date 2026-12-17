# ARAM am Abend – The AAA Experience

> Ein Abend. Fünf Spieler. Ein Ziel. Der Sieg.

Webanwendung für eine private League-of-Legends-Freundesgruppe: ARAM-Abende planen, Spieler einschreiben,
Gruppen à fünf bilden, Warm-ARAM und AAA-Serie verfolgen – und das heilige AAA-Regelwerk durchsetzen.

**Live:** <https://timxfa98.github.io/AAA/> (GitHub Pages)

Inoffizielles Community-Projekt, nicht mit Riot Games verbunden. Alle Grafiken sind eigene SVG/CSS-Illustrationen.

## Funktionen (Phase 1 – MVP)

| Bereich | Umsetzung |
| --- | --- |
| Dashboard | Nächster Abend, AAA-Status `0 / 1`, Spieler `x / 5`, freie Plätze, 18-Uhr-Ampel, Spielmodus, Regel-Kurzfassung, AAA-Bilanz |
| Einschreibung | Summoner Name ohne Registrierung, Status *Angemeldet / Vielleicht / Abgemeldet*, Ein-Klick-Einschreibung auf bekannten Geräten, selbst ein- und austragen |
| Gruppen | Automatisch à 5 Spieler in Anmeldereihenfolge; ab dem 6. Spieler entsteht Gruppe 2 usw. |
| AAA-System | 1. Spiel = Warm-ARAM (Sieg zählt nicht), danach AAA-Serie bis zum ersten Sieg; Niederlagen beenden sie nicht. Kommt nach dem Sieg ein neuer Spieler in die Gruppe, beginnt das AAA für alle von vorne (§ 7) |
| 18-Uhr-Regel | Abend starten und Spiele erfassen erst ab 18:00 Uhr (Europe/Berlin) – in der Oberfläche **und** in der Datenbank |
| Ergebnisse | Sieg/Niederlage pro Gruppe, automatischer Abschluss nach AAA-Sieg, Rückgängig-Funktion, Spielhistorie pro Abend |
| Regelwerk | Eigene Seite, § 1–8, Kennzeichnung der technisch durchgesetzten Regeln |
| Statistik | Gespielte/erfolgreiche Abende, AAA-Siege, AAA-Partien, Warm-ARAMs, längste Niederlagenserie, Ø Niederlagen bis zum Sieg, Erfolgsquote pro Spieler |
| Rollen | Gast, Spieler (Geräte-ID), Organisator & Administrator (Supabase Auth) |

## Architektur

```
GitHub (main) ──push──▶ GitHub Actions ──next build (statischer Export)──▶ GitHub Pages
                                                                              │
                              Browser ◀──────── HTML/JS ──────────────────────┘
                                 │
                                 └──── supabase-js (Anon-Key) ────▶ Supabase (Postgres + Auth)
                                                                    RLS, Trigger, RPC-Funktionen
```

GitHub Pages liefert nur statische Dateien aus. Die App läuft komplett im Browser und spricht direkt mit Supabase.
Deshalb werden alle Rechte und Spielregeln **in der Datenbank** erzwungen (Row Level Security, Trigger,
`security definer`-Funktionen). Die Oberfläche prüft dieselben Regeln zusätzlich, für gute Fehlermeldungen.

**Ohne Supabase** läuft die Seite im **Demo-Modus**: alles funktioniert, die Daten liegen aber nur im
localStorage des jeweiligen Browsers (gut zum Ausprobieren, nicht für die Gruppe). Organisator-Passwort dort: `aram`.

Tech-Stack: Next.js 16 (App Router, `output: "export"`) · TypeScript · Tailwind CSS 4 · Komponenten im
shadcn/ui-Stil · Supabase (PostgreSQL + Auth) · Zod · Vitest · GitHub Actions + GitHub Pages

## Einrichtung

### 1. GitHub Pages aktivieren (einmalig)

Repository → **Settings → Pages → Build and deployment → Source: „GitHub Actions“**.
Danach deployt jeder Push auf `main` automatisch (Workflow `.github/workflows/deploy.yml`).
Bis hierhin läuft die Seite im Demo-Modus.

### 2. Supabase anbinden (damit alle dieselben Daten sehen)

1. Kostenloses Projekt auf <https://supabase.com> anlegen (Region z. B. Frankfurt).
2. **SQL Editor** → nacheinander den Inhalt von [`0001_init.sql`](supabase/migrations/0001_init.sql) und
   [`0002_neue_spieler_in_der_lobby.sql`](supabase/migrations/0002_neue_spieler_in_der_lobby.sql) einfügen → jeweils *Run*.
3. **Organisator-Konto anlegen:** *Authentication → Users → Add user* (E-Mail + Passwort, „Auto Confirm User“).
   Danach im SQL Editor:
   ```sql
   insert into public.staff (user_id, role)
   select id, 'admin' from auth.users where email = 'deine@mail.de';   -- oder 'organizer'
   ```
4. Empfohlen: *Authentication → Sign In / Providers* → „Allow new users to sign up“ **deaktivieren**.
5. *Project Settings → API* (bzw. *API Keys*): **Project URL** und **anon / publishable key** kopieren.
6. GitHub → Repository → **Settings → Secrets and variables → Actions → Variables** → *New repository variable*:
   - `SUPABASE_URL` = Project URL
   - `SUPABASE_ANON_KEY` = anon/publishable key
7. **Actions → „Deploy auf GitHub Pages“ → Run workflow** (oder einfach etwas pushen).

Der Anon-Key ist bewusst öffentlich (er steckt im ausgelieferten JavaScript). Geschützt wird über RLS:
Gäste dürfen nur lesen und sich über `sign_up`/`set_my_status` eintragen; alles andere erfordert ein
Konto in der Tabelle `staff`. Den **service_role**-Key niemals ins Repo oder in Variablen eintragen.

## Lokale Entwicklung

Voraussetzung: Node.js ≥ 20.9

```bash
npm install
npm run dev          # http://localhost:3000 (Demo-Modus, solange keine .env.local existiert)
```

Für Supabase lokal: `.env.example` nach `.env.local` kopieren und `NEXT_PUBLIC_SUPABASE_URL` /
`NEXT_PUBLIC_SUPABASE_ANON_KEY` eintragen.

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver |
| `npm run build` | Statischer Export nach `out/` (inkl. Nachbearbeitung für GitHub Pages) |
| `npm test` | Unit-Tests der Spielregeln (Vitest) |
| `npm run typecheck` | TypeScript-Prüfung |
| `npm run lint` | ESLint |

## Projektstruktur

```
src/
  app/                      Seiten (statisch exportiert)
    page.tsx                Dashboard
    abende/                 Alle Abende / Historie
    abend/                  Abend-Detail: /abend/?id=<uuid>
    regeln/  statistik/  organisator/
  components/
    data-provider.tsx       Lädt Daten im Browser, hält sie aktuell (Polling), stellt Befehle bereit
    views/                  Seiteninhalte (Client-Komponenten)
    ui/                     Basis-Komponenten im shadcn/ui-Stil
  lib/
    aaa.ts  time.ts         Spielregeln als reine Funktionen (getestet in aaa.test.ts)
    stats.ts  views.ts      Statistik und abgeleitete Ansichten
    validation.ts           Zod-Schemas
    data/
      commands.ts           Alle Aktionen (validieren → schreiben → neu laden)
      supabase.ts  demo.ts  Datenquellen
supabase/migrations/        Schema, RLS-Policies, Trigger, RPC-Funktionen
scripts/fix-static-export.mjs  Nachbearbeitung des Exports für GitHub Pages
.github/workflows/deploy.yml   Build & Deploy auf GitHub Pages
```

## Wo die Regeln durchgesetzt werden

| Regel | Oberfläche / `commands.ts` | Datenbank |
| --- | --- | --- |
| § 6 18-Uhr-Regel | Start-Button gesperrt, `checkAaaGate` beim Start und bei jedem Spiel | Trigger `enforce_evening_start` (Serverzeit, Europe/Berlin) |
| § 2 Warm-ARAM zuerst | `nextGameType` | Check `games_first_is_warm`, lückenlose `seq` per Trigger |
| § 1 bis zum Sieg / Abschluss | `gameRecordingError` | Trigger `enforce_game_insert` |
| § 7 Neustart bei neuen Spielern | `computeSeries(…, roster)` | Trigger `enforce_game_insert` + `group_roster()` |
| Max. 5 pro Gruppe | `assignGroups` | – (abgeleitet) |
| Keine doppelten Anmeldungen | Meldung vor dem Speichern | `unique (evening_id, player_id)`, `players.name_key unique`, `sign_up` |
| Rechte | Organisator-Bereich nur nach Login | RLS-Policies, `is_staff()` / `is_admin()` |

Siehe auch [SPECIFICATION.md](SPECIFICATION.md) für Datenmodell, Rollen und Roadmap.
