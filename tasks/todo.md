# Turso database readiness

## Foundation

- [x] Add `@libsql/client` and configure a server-side Turso client with local SQLite fallback.
- [x] Add explicit, repeatable schema initialization command (`npm run db:init`).
- [x] Add credential-free SQLite test database setup and migration coverage.

## Application data flows

- [x] Convert ledger reads, writes, and transaction boundaries to async libSQL operations.
- [x] Convert authentication/admin database operations to async.
- [x] Await database access in server actions, pages, and route handlers.
- [x] Migrate domain tests to asynchronous local libSQL behavior.

## Validation and handoff

- [x] Document local setup, Turso environment variables, Vercel configuration, and non-production smoke check.
- [x] Run tests, typecheck, and lint.
- [ ] Complete a Turso smoke check with a disposable non-production database and credentials.
- [ ] Complete production build after resolving the local Next.js compiler failure.
