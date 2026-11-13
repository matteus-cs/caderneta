# AGENTS.md

## Commands
- **Dev server:** `npm run dev` (Next.js 16)
- **Build:** `npm run build`
- **Typecheck:** `npm run tsc` (`tsc --noEmit`)
- **Lint:** `npm run lint` (`next lint`)
- **Test:** `npm run test` (`vitest run`)
- **Seed DB:** `npm run seed` (`npx tsx scripts/seed.ts`)

## Architecture & Stack
- **Framework:** Next.js 16 (App Router), React 19, Tailwind CSS v4 (`@tailwindcss/postcss`).
- **Database:** SQLite (`data/caderneta.db`), managed via `src/lib/db.ts` with schema in `src/lib/schema.sql`.
- **Core Domain Logic:**
  - `src/lib/money.ts`: Currency/monetary value formatting & calculations.
  - `src/lib/dates.ts`: Date handling and utilities.
  - `src/lib/ledger.ts`: Core ledger operations and transactions.

## Testing & Quality
- Run single test: `npx vitest run path/to/test.ts`
- Tests are run via Vitest (`vitest run`).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
