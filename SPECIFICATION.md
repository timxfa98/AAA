# Spezifikation – ARAM am Abend: The AAA Experience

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
| Abgeschlossen (Serie) | Letztes Spiel ist ein AAA-Sieg (`REQUIRED_AAA_WINS = 1`) und seitdem kam kein neuer Spieler in die Gruppe |
| Durchgang | Teil einer Serie bis zu einem AAA-Sieg. Ein neuer Spieler nach dem Sieg startet Durchgang 2, 3, … (§ 7) |

## 3. Fachregeln

1. **18-Uhr-Regel (§ 6):** Ein Abend kann erst gestartet werden, wenn in `APP_TIMEZONE` (Standard Europe/Berlin)
   das Datum des Abends erreicht und es mindestens 18:00 Uhr ist. Abende in der Vergangenheit dürfen gestartet
   werden (Nachträge), zukünftige nicht. Dieselbe Prüfung gilt bei jeder Spielerfassung.
2. **Warm-ARAM (§ 2):** Das erste Spiel einer Gruppe erhält automatisch Typ `warm`, alle weiteren `aaa`.
3. **AAA-Pflicht (§ 1):** Niederlagen lassen die Serie aktiv. Ein AAA-Sieg schließt sie ab; danach werden für
   diese Gruppe keine Spiele mehr angenommen – außer nach § 7.
3a. **Neue Spieler in der Lobby (§ 7):** Ist nach dem letzten AAA-Sieg ein Spieler in die Gruppe eingeteilt, der in
   der Aufstellung dieses Siegs (`games.player_ids`) nicht vorkam, ist die Serie wieder offen: neuer Durchgang
   (0 / 1), kein neues Warm-ARAM. Abmeldungen lösen keinen Neustart aus. Ein begonnener Durchgang muss auch dann
   bis zum Sieg gespielt werden, wenn der neue Spieler wieder geht. Für beendete Abende wird kein Neustart
   berechnet; die Einschreibung bleibt bis zum Beenden des Abends möglich.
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
              (player_ids wird beim Einfügen serverseitig auf die aktuelle Gruppe gesetzt)
```

SQL: `supabase/migrations/0001_init.sql` (Schema, RLS, Trigger für § 6) und `0002_neue_spieler_in_der_lobby.sql`
(§ 7: `group_roster()`, Spielsperre nach Abschluss mit Neustart bei neuen Spielern).

## 5. Rollen & Rechte

| Rolle | Identifikation | Rechte |
| --- | --- | --- |
| Gast | – | Dashboard, Abende, Regelwerk, Statistik ansehen |
| Spieler | Zufällige Geräte-ID im localStorage; in der DB nur als SHA-256-Hash (`player_devices`) | zusätzlich: sich selbst ein-/austragen, Status ändern (`sign_up`, `set_my_status`) |
| Organisator | Supabase-Auth-Konto mit Eintrag `staff.role = 'organizer'` | Abende anlegen/starten/beenden, Anmeldung öffnen/schließen, Spieler verwalten, Ergebnisse erfassen |
| Administrator | `staff.role = 'admin'` | wie Organisator + Abende löschen |

Die Rechte werden per Row Level Security erzwungen (Seite ist statisch, der Anon-Key öffentlich).

## 6. Seiten

| Route | Inhalt |
| --- | --- |
| `/` | Hero, nächster Abend (Spieler x/5, Fortschritt, Ein-Klick-Einschreibung), AAA-Status, Kennzahlen, Regeln, Bilanz |
| `/abende` | Alle Abende (kommend + Historie) |
| `/abend/?id=<uuid>` | Einschreibung, Gruppen, AAA-Status je Gruppe, Spielhistorie, Organisator-Werkzeuge |
| `/regeln` | Vollständiges Regelwerk § 1–8 |
| `/statistik` | Globale Kennzahlen, Erfolgsquote pro Spieler, Serienliste |
| `/organisator` | Login, Abend planen |

## 7. Aktionen & Datenbank-API

Die Seite ist ein statischer Export (GitHub Pages). Aktionen laufen im Browser
(`src/lib/data/commands.ts`): Zod-Validierung → Regelprüfung → Schreiben über Supabase → Neu laden.

| Aktion | Rolle | Datenbank-Zugriff |
| --- | --- | --- |
| Einschreiben | alle | RPC `sign_up(evening, name, status, device)` |
| Ein-Klick / Austragen | Spieler | RPC `set_my_status(evening, player, status, device)` |
| Login / Logout | Orga | Supabase Auth, Rolle über RPC `my_role()` |
| Abend anlegen / öffnen / schließen / starten / beenden | Orga | `evenings` insert/update (RLS `is_staff()`, Trigger § 6) |
| Abend löschen | Admin | `evenings` delete (RLS `is_admin()`) |
| Spieler hinzufügen | Orga | RPC `staff_add_player(evening, name, status)` |
| Status ändern / Spieler entfernen | Orga | `registrations` update/delete |
| Spiel erfassen / rückgängig | Orga | `games` insert (Trigger: gestartet, `seq` lückenlos, kein Spiel nach Sieg) / delete |

Ohne Supabase-Konfiguration nutzt die App eine Demo-Datenquelle im localStorage mit denselben Prüfungen.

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
- [x] Neuer Spieler nach dem Sieg → AAA beginnt für die Lobby von vorne (§ 7)
- [x] Regelwerk jederzeit einsehbar
- [x] Ergebnisse werden dauerhaft gespeichert (Supabase)
- [x] Erreichbar über GitHub Pages (automatisches Deployment per GitHub Actions)

Die Fachregeln sind in `src/lib/aaa.test.ts` abgedeckt (`npm test`).

## 10. Roadmap

**Phase 2 – Erweiterungen:** Spieler-Login und Benutzerprofile, Live-Updates per Supabase Realtime (Profilbild, persönliche Rekorde),
Administratorbereich (Spieler umbenennen/zusammenführen, Rollen vergeben), manuelle Gruppeneinteilung,
erweiterte Abend-Historie.

**Phase 3 – Community:** Achievements („Pentakill-Stealer“, „Relikt-Räuber“, „Flash für Heal“, „AAA-Marathon“),
Hall of Fame, Discord-Integration (Webhook bei vollständiger Gruppe / AAA-Sieg), Riot-API-Integration und automatische
Spielerstatistiken, erweiterte Auswertungen.
