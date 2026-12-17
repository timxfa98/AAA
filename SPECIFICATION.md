# Spezifikation – ARAM Night: The AAA Experience

Verbindliche Projektspezifikation, abgeleitet aus der Anforderungsliste. Dient Menschen und KI-Coding-Agenten
als Referenz. Die README beschreibt Installation und Betrieb.

## 1. Ziel

Private Webanwendung, um ARAM-Abende einer Freundesgruppe zu organisieren, Spieler vorab einzutragen, Gruppen à fünf
zu bilden und das humorvolle, aber verbindliche AAA-Regelwerk festzuhalten **und technisch durchzusetzen**.

## 2. Begriffe

| Begriff | Bedeutung |
| --- | --- |
| Abend | Geplanter Termin (Datum, Startzeit ≥ 18:00) |
| Gruppe | Bis zu 5 angemeldete Spieler eines Abends, gebildet in Anmeldereihenfolge |
| Warm-ARAM | Erstes Spiel einer Gruppe an einem Abend. Zählt nie als AAA-Sieg |
| AAA-Serie | Alle Spiele einer Gruppe nach dem Warm-ARAM. Läuft bis zum ersten Sieg |
| Abgeschlossen (Serie) | Die Serie hat ≥ 1 AAA-Sieg (`REQUIRED_AAA_WINS = 1`) |

## 3. Fachregeln

1. **18-Uhr-Regel (§ 6):** Ein Abend kann erst gestartet werden, wenn in `APP_TIMEZONE` (Standard Europe/Berlin)
   das Datum des Abends erreicht und es mindestens 18:00 Uhr ist. Abende in der Vergangenheit dürfen gestartet
   werden (Nachträge), zukünftige nicht. Dieselbe Prüfung gilt bei jeder Spielerfassung.
2. **Warm-ARAM (§ 2):** Das erste Spiel einer Gruppe erhält automatisch Typ `warm`, alle weiteren `aaa`.
3. **AAA-Pflicht (§ 1):** Niederlagen lassen die Serie aktiv. Der erste AAA-Sieg schließt sie ab; danach werden für
   diese Gruppe keine Spiele mehr angenommen.
4. **Gruppen:** Angemeldete Spieler werden nach Zeitpunkt der (letzten) Statusänderung auf „angemeldet“ sortiert und in
   Blöcke à 5 geteilt. „Vielleicht“/„Abgemeldet“ zählen nicht.
5. **Abend-Status:** `abgeschlossen` (beendet oder alle Gruppen-Serien gewonnen) › `aktiv` (gestartet) ›
   `anmeldung_offen` › `geplant`.
6. **Doppelte Anmeldungen:** Ein Spielername (case-insensitive) existiert einmal; pro Abend gibt es pro Spieler genau
   eine Anmeldung. Fremde Namen kann nur der Organisator ändern.
7. **Korrektur:** Der Organisator kann das letzte Spiel einer Gruppe rückgängig machen.

## 4. Datenmodell

```
evenings      id, date (unique), start_time (>= '18:00'), title, notes,
              registration_open, started_at, closed_at, created_at
players       id, name, name_key (= lower(trim(name)), unique), created_at
registrations id, evening_id → evenings, player_id → players,
              status ∈ {angemeldet, vielleicht, abgemeldet}, created_at, updated_at,
              unique(evening_id, player_id)
games         id, evening_id → evenings, group_no, seq, type ∈ {warm, aaa}, result ∈ {win, loss},
              player_ids uuid[] (Schnappschuss der Gruppe), created_at,
              unique(evening_id, group_no, seq), check((seq = 1) = (type = 'warm')),
              unique index: ein AAA-Sieg pro (evening_id, group_no)
```

SQL: `supabase/migrations/0001_init.sql` (inkl. Trigger für § 6 und Spielsperre nach Abschluss, RLS ohne Policies).

## 5. Rollen & Rechte

| Rolle | Identifikation | Rechte |
| --- | --- | --- |
| Gast | – | Dashboard, Abende, Regelwerk, Statistik ansehen |
| Spieler | Signiertes Cookie nach Einschreibung | zusätzlich: sich selbst ein-/austragen, Status ändern |
| Organisator | Passwort `ORGANIZER_PASSWORD` | Abende anlegen/starten/beenden, Anmeldung öffnen/schließen, Spieler verwalten, Ergebnisse erfassen |
| Administrator | Passwort `ADMIN_PASSWORD` | wie Organisator + Abende löschen |

Cookies sind HMAC-signiert (`SESSION_SECRET`), `httpOnly`, `sameSite=lax`, in Produktion `secure`.

## 6. Seiten

| Route | Inhalt |
| --- | --- |
| `/` | Hero, nächster Abend (Spieler x/5, Fortschritt, Ein-Klick-Einschreibung), AAA-Status, Kennzahlen, Regeln, Bilanz |
| `/abende` | Alle Abende (kommend + Historie) |
| `/abende/[id]` | Einschreibung, Gruppen, AAA-Status je Gruppe, Spielhistorie, Organisator-Werkzeuge |
| `/regeln` | Vollständiges Regelwerk § 1–7 |
| `/statistik` | Globale Kennzahlen, Erfolgsquote pro Spieler, Serienliste |
| `/organisator` | Login, Abend planen |

## 7. Server Actions (API)

Alle Mutationen sind Server Actions in `src/app/actions.ts`, validiert mit Zod (`src/lib/validation.ts`) und liefern
`{ ok, message }`.

| Action | Rolle | Wirkung |
| --- | --- | --- |
| `signUpAction` | alle | Name + Status eintragen, Spieler-Cookie setzen |
| `quickJoinAction` | Spieler | eigenen Status setzen (Ein-Klick) |
| `forgetMeAction` | Spieler | Spieler-Cookie löschen |
| `loginAction` / `logoutAction` | – | Organisator-Sitzung |
| `createEveningAction` | Orga | Abend anlegen (Datum ≥ heute, Start ≥ 18:00, ein Abend pro Datum) |
| `toggleRegistrationAction` | Orga | Anmeldung öffnen/schließen |
| `startEveningAction` | Orga | Abend starten (18-Uhr-Regel) |
| `recordGameAction` | Orga | Sieg/Niederlage für Gruppe erfassen; Typ automatisch |
| `undoLastGameAction` | Orga | letztes Spiel einer Gruppe löschen |
| `addPlayerAction` / `setPlayerStatusAction` / `removePlayerAction` | Orga | Spieler verwalten |
| `closeEveningAction` / `reopenEveningAction` | Orga | Abend beenden / wieder öffnen |
| `deleteEveningAction` | Admin | Abend inkl. Daten löschen |

## 8. Design

Dark Mode; Grundfarben Dunkelblau/Schwarz (`abyss-*`), Akzente Eisblau/Türkis (`ice-*`, `hextech-*`), Gold für
Hervorhebungen (`gold-*`). Überschriften in Cinzel, Text in Inter. Gold-gerahmte Karten im Stil des LoL-Clients,
dezente Hover-Glows, Schneefall-Overlay (deaktiviert bei `prefers-reduced-motion`), responsive bis 375 px.

## 9. Abnahmekriterien (Phase 1)

- [x] Erreichbar über eine Webadresse (Vercel-Deployment vorbereitet)
- [x] Design erinnert an League of Legends ARAM / Howling Abyss
- [x] Spieler können sich für einen Abend eintragen
- [x] Angemeldete Spieler sind für alle sichtbar
- [x] Gruppen mit jeweils fünf Spielern
- [x] Erstes Spiel wird als Warm-ARAM markiert
- [x] Warm-ARAM-Sieg zählt nicht als AAA-Sieg
- [x] AAA kann vor 18:00 Uhr nicht gestartet werden
- [x] AAA bleibt nach Niederlagen aktiv
- [x] AAA wird nach einem Sieg abgeschlossen
- [x] Regelwerk jederzeit einsehbar
- [x] Ergebnisse werden dauerhaft gespeichert (Supabase)

Die Fachregeln sind in `src/lib/aaa.test.ts` abgedeckt (`npm test`).

## 10. Roadmap

**Phase 2 – Erweiterungen:** Login mit Supabase Auth und Benutzerprofile (Profilbild, persönliche Rekorde),
Administratorbereich (Spieler umbenennen/zusammenführen, Rollen vergeben), manuelle Gruppeneinteilung,
erweiterte Abend-Historie.

**Phase 3 – Community:** Achievements („Pentakill-Stealer“, „Relikt-Räuber“, „Flash für Heal“, „AAA-Marathon“),
Hall of Fame, Discord-Integration (Webhook bei vollständiger Gruppe / AAA-Sieg), Riot-API-Integration und automatische
Spielerstatistiken, erweiterte Auswertungen.
