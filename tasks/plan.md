# Implementation Plan: Turso Cloud database readiness

## Overview

Adapt Cadernate's database layer from synchronous `node:sqlite` access to a server-side asynchronous client that can connect to Turso Cloud, while retaining a credential-free local workflow and the current ledger/auth behavior. Keep schema setup explicit and repeatable. This plan covers only the approved `turso-database` module; Vercel deployment preparation follows after this module is completed.

## Architecture Decisions

- Use the official `@libsql/client` package with the remote Turso URL and auth token held in server-only environment variables. The Turso TypeScript quickstart documents `createClient({ url, authToken })` and `execute()` for remote SQL. [Turso TypeScript quickstart](https://docs.turso.tech/sdk/ts/quickstart)
- Centralize the asynchronous SQL surface in `src/lib/db.ts`; keep parameterized SQL and the existing `src/lib/schema.sql` as the source of schema truth.
- Make database consumers async end to end: domain functions, server actions, route handlers, and server-rendered pages must await their data operations.
- Keep the current `node:sqlite` path for credential-free tests and local use, behind a compatible adapter or test setup. Choose the smallest maintainable approach after validating driver API compatibility and SQLite feature support in the first implementation slice.
- Move schema initialization and migrations to an explicit command. Vercel build and request startup must not mutate production schema or rely on writable local disk.
- Do not import `data/caderneta.db` automatically. Any real data import is a separately reviewed, backed-up operation.

## Dependency Graph

```text
Database client contract + local test strategy
                 │
                 ├── Schema initialization and migration command
                 │
                 └── Async domain functions
                       ├── Ledger and public client flows
                       ├── Admin authentication and server actions
                       └── Pages and route handlers
                                  │
                                  └── Full verification and Turso smoke check
```

## Task List

Detailed acceptance criteria, file lists, and verification commands will be recorded in `tasks/todo.md` after this plan is approved.

### Phase 1: Database foundation

1. Confirm the client API and define the local/remote database interface with isolated tests.
2. Add explicit, repeatable schema initialization and migration tooling with safe configuration checks.

### Checkpoint: Database foundation

- Local tests run without Turso credentials or network access.
- Schema setup is repeatable and never runs implicitly during build or a request.
- Verify supported SQL/transaction behavior against a dedicated non-production Turso database before depending on it in domain code.

### Phase 2: Application data flows

3. Convert ledger and public-client operations to async, preserving purchase, payment allocation, balance, and sorting behavior.
4. Convert admin database operations and authentication actions to async.
5. Await database-backed pages and route handlers, including admin deletion and client detail/public views.

### Checkpoint: Application flows

- Existing ledger, public-client, authentication, and route behavior is covered by credential-free tests.
- No synchronous `node:sqlite` database operation remains on production code paths.

### Phase 3: Validation and handoff

6. Run the complete test, typecheck, lint, and build commands; resolve migration regressions.
7. Document local setup, required Turso environment variables, schema command, and a safe non-production smoke check.

### Checkpoint: Module complete

- `npm run test`, `npm run tsc`, `npm run lint`, and `npm run build` pass.
- A documented smoke check succeeds against a non-production Turso database.
- `vercel-deployment` can consume the database module's configuration contract.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Existing domain and UI call sites assume synchronous results. | High: behavior and types may break across the server-rendered app. | Convert in vertical slices; use current tests as behavior contracts and typecheck all consumers after each slice. |
| Driver transaction and SQL support differ from `node:sqlite`. | High: payments and allocations could become inconsistent or migrations could fail. | Validate transaction, foreign-key, `PRAGMA`, and result typing behavior against a disposable Turso database before broad conversion; add focused tests for transaction rollback and allocation. |
| Local and production implementations drift. | Medium: tests may pass while Turso behavior differs. | Share SQL and behavior tests where practical and keep a documented remote smoke check. |
| Turso credentials or initialization run in the wrong context. | High: secret exposure or accidental schema mutation. | Validate environment server-side, document server-only variables, and run migrations only through an explicit command against the intended database. |
| Existing local data is expected in production. | High: deployment may appear successful with an empty database. | Keep import out of automatic deploy; make the initial import an explicit operational decision with backup and reconciliation steps. |

## Open Questions

- No blocker remains for planning. The agreed spec assumes no automatic import of local database contents.
- Turso driver feature compatibility must be confirmed during the first implementation task against a dedicated non-production database.
- The Vercel module must later define environment scopes for Preview and Production and the deployment workflow.
