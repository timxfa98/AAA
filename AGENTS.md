<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Projekt: ARAM am Abend – The AAA Experience

- Reine Regelwerk-Seite (eine Seite: Titelbild + Regelwerk), statischer Export für GitHub Pages
  (`output: "export"`, `basePath` aus `PAGES_BASE_PATH`). Keine Server-Features, keine Datenbank.
- Regeltexte stehen ausschließlich in `src/lib/rules.ts`; die letzte Regel ist immer „Allgemeine Gültigkeit“.
- Vor dem Commit: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`.
