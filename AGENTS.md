<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Projekt: ARAM Night – The AAA Experience

- Verbindliche Fachspezifikation: `SPECIFICATION.md`; Installation/Betrieb: `README.md`.
- Spielregeln (18-Uhr-Regel, Warm-ARAM, AAA-Abschluss, Gruppen) liegen als reine Funktionen in `src/lib/aaa.ts` und
  `src/lib/time.ts` und sind in `src/lib/aaa.test.ts` getestet. Regeländerungen immer dort und mit Test.
- Mutationen nur über Server Actions in `src/app/actions.ts` (Zod-Validierung + Rollenprüfung).
- Datenzugriff nur über das Repository in `src/lib/db/` (Supabase oder lokale JSON-Datei); Schemaänderungen als neue
  Datei in `supabase/migrations/`.
- Vor dem Commit: `npm test`, `npm run lint`, `npm run build`.
