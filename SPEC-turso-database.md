# Spec: `turso-database`

## Objective

Prepare Cadernate's database layer for production use with Turso Cloud. Keep the SQLite-compatible schema and existing ledger behavior, and define a repeatable way to initialize and validate the remote database. Preserve a useful local development and test workflow without requiring production credentials.

Success means application data operations can use Turso from the deployment runtime, schema initialization is repeatable, and tests can exercise database behavior without contacting a real Turso account.

## Assumptions

1. Turso Cloud is the production database; local development and unit tests must not require a Turso account.
2. The application remains on Next.js 16 / React 19 and keeps SQLite-compatible SQL.
3. Because the current `node:sqlite` API is synchronous and Turso's remote client API is asynchronous, migrating production access may require converting consumers and tests to async database operations.
4. Use the official `@libsql/client` package for remote Turso access unless review identifies a compatibility reason to choose another documented TypeScript client.
5. Existing local database contents are not automatically copied to Turso by deployment. A deliberate import process is outside this module unless added after review.

## Tech Stack

- Next.js `16.4`, React `19.3`, TypeScript `5.7`.
- Turso Cloud with the official TypeScript `@libsql/client` package.
- SQLite-compatible schema in `src/lib/schema.sql`.
- Vitest `5.0` and `node:sqlite` for isolated local tests where appropriate.

## Commands

- Development: `npm run dev`
- Build: `npm run build`
- Typecheck: `npm run tsc`
- Lint: `npm run lint`
- Test suite: `npm run test`
- Single test: `npx vitest run src/lib/db.test.ts`
- Seed local database: `npm run seed`

## Project Structure

- `src/lib/db.ts` — database client selection and shared database interface.
- `src/lib/schema.sql` — canonical SQL schema.
- `src/lib/*.ts` — ledger, auth, and client operations migrated to the selected async interface as required.
- `src/app/**` — server-side routes and pages that consume database operations.
- `scripts/` — explicit schema initialization and/or local seed tooling.
- `tests/` and colocated `src/lib/*.test.ts` — isolated database behavior tests.
- `.env.example` — names and safe placeholders for required runtime configuration.

## Code Style

Use the repository's TypeScript conventions, single quotes, semicolons, and named async functions where I/O is involved. Keep database operations parameterized and make transaction boundaries explicit.

```ts
export async function findClientByToken(token: string) {
  const result = await db.execute({
    sql: 'SELECT id FROM clients WHERE public_token = ?',
    args: [token.trim()],
  });

  return result.rows[0];
}
```

## Testing Strategy

- Keep unit tests independent of production Turso credentials and network access.
- Cover schema creation, repeatable initialization, migration behavior, foreign keys, and representative ledger/auth flows.
- Run `npm run test`, `npm run tsc`, `npm run lint`, and `npm run build` after implementation.
- Include a documented manual check using a non-production Turso database to verify configured credentials and remote schema initialization.
- Never run destructive migration checks against a production database.

## Boundaries

- **Always:** Keep secrets out of the repository; validate required Turso configuration on the server; use parameterized SQL; preserve ledger invariants and foreign key behavior; keep local tests credential-free.
- **Ask first:** Importing the existing local database into Turso; destructive or data-rewriting migrations; changing the data model; adding dependencies beyond the Turso client; changing CI configuration.
- **Never:** Expose the auth token to browser code; silently create or mutate production data as part of a build; remove existing tests to accommodate the migration.

## Success Criteria

1. Production database operations use Turso Cloud through server-only credentials `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
2. Local development has a documented path that does not require production secrets.
3. Schema setup can be run repeatedly without duplicating tables, indexes, or data.
4. Existing ledger, authentication, and public-client behavior is covered by credential-free tests and remains correct.
5. No application database operation depends on a writable persistent filesystem in the Vercel runtime.
6. Configuration errors are actionable and do not leak secrets.
7. The documented checks (`npm run test`, `npm run tsc`, `npm run lint`, `npm run build`) pass.

## Open Questions

- Confirm the proposed client package and async conversion scope. Turso's TypeScript documentation currently describes `@libsql/client` for remote Turso/libSQL access and documents a separate `@tursodatabase/serverless` package for serverless runtimes.
- Should database schema initialization run as a dedicated command before deploy, or as a guarded application startup step? The initial recommendation is a dedicated, repeatable command to keep schema changes out of Vercel build/runtime startup.
- Is an existing `data/caderneta.db` expected to be imported into the first Turso database? This spec assumes no automatic import and recommends treating any import as a separately reviewed, backed-up operation.
