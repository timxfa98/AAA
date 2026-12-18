# Spezifikation – ARAM am Abend: The AAA Experience

## 1. Ziel

Eine öffentlich erreichbare Seite, auf der das verbindliche AAA-Regelwerk der ARAM-Freundesgruppe jederzeit
nachgelesen werden kann. Das Regelwerk ist das Wichtigste und steht direkt auf der Startseite.

## 2. Umfang

| Bereich | Inhalt |
| --- | --- |
| Startseite | Titelbild „The AAA Experience“ (Howling Abyss, eigene SVG-Illustration), darunter das vollständige Regelwerk |
| Regelwerk | § 1 Die AAA-Pflicht · § 2 Das Warm-ARAM · § 3 Die Pentakill-Steal-Pflicht · § 4 Aufgabe ist keine Option · § 5 Die heiligen Heal-Relikte · § 6 Die 18-Uhr-Regel · § 7 Neue Spieler in der Lobby · § 8 Die AAA-Session · § 9 Allgemeine Gültigkeit · Motto „Möge der Bessere stealen.“ |
| 404-Seite | Hinweis mit Link zurück zum Regelwerk |
| Favicon | „AAA“ in Gold auf dunklem Grund (SVG; PNG für Apple-Geräte) |

Nicht (mehr) Teil des Projekts: Abend-Planung, Einschreibung, Gruppen, Ergebniserfassung, Statistik,
Organisator-Bereich, Datenbank. Diese Funktionen sind in der Git-Historie erhalten (Commit `2833971`).

## 3. § 7 – Neue Spieler in der Lobby

Tritt ein neuer Spieler der AAA-Lobby bei und entscheidet sich zu spielen, nimmt er automatisch am AAA teil und
muss es bis zum Sieg zu Ende spielen. Hat seine Lobby ihr AAA bereits abgeschlossen, beginnt das AAA für die ganze
Lobby von vorne – gemeinsam mit ihm. Vorher braucht der neue Spieler sein Warm-ARAM: entweder spielt er es allein,
oder die ganze Lobby spielt gemeinsam ein neues. Auch dieses Warm-ARAM zählt nicht.

## 3a. § 8 – Die AAA-Session

Das AAA ist an die Session (den Abend) gebunden. Solange eine AAA-Session läuft, hat das AAA Vorrang; ARAM nur zum
Spaß ist erst erlaubt, wenn das AAA abgeschlossen ist.

## 4. Technik

- Next.js 16 (App Router), statischer Export (`output: "export"`), `basePath` = `/<Repo-Name>`
- TypeScript, Tailwind CSS 4, Schriften Cinzel (Überschriften) und Inter
- Deployment: GitHub Actions → GitHub Pages bei jedem Push auf `main`
- Tests (Vitest): Regelwerk lückenlos nummeriert, endet mit „Allgemeine Gültigkeit“, enthält die Kernregeln

## 5. Design

Dunkles LoL-/Howling-Abyss-Design: Abyss-Blau (`#010a13`), Hextech-Türkis, Gold (`#c8aa6e`), Eis-Weiß,
Schneefall-Animation (respektiert `prefers-reduced-motion`), mobil optimiert.
