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
