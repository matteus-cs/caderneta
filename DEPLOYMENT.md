# Database setup

The application uses Turso in deployed environments and a local SQLite file during development. Unit tests use a separate SQLite file per Vitest worker. Database credentials are read only by server code.

## Local development

No Turso account is needed for local development. The app uses `file:data/caderneta.db` unless `LOCAL_DATABASE_URL` is set. Initialize the schema and indexes explicitly before starting the app:

```sh
npm run db:init
npm run dev
```

The initialization command is repeatable. `npm run seed` also initializes the schema before creating its sample admin and clients. Do not use the sample admin credentials outside local development.

## Turso

Create a Turso database and database auth token, then configure these server-only environment variables in the deployment platform and in a local `.env.local` when needed:

```dotenv
TURSO_DATABASE_URL=libsql://your-database-your-org.turso.io
TURSO_AUTH_TOKEN=your-database-token
SESSION_SECRET=a-long-random-secret
```

Keep Preview and Production credentials separate. Do not add real values to `.env.example`, source control, browser-prefixed environment variables, or client components.

## Vercel

Import the Git repository into Vercel with the project root set to the directory containing `package.json`. Keep the detected **Next.js** framework preset, `npm install` install command, and `.next` output directory. Set the build command to `npm run vercel-build` (equivalent to `next build`). Do not set a custom output directory or enable static export: the app needs server-side rendering, Server Actions, route handlers, and a server-only database connection.

In Project Settings → Environment Variables, add these server-only variables separately for **Preview** and **Production**:

- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`
- `SESSION_SECRET` (use a distinct, randomly generated value per environment)

Use a dedicated non-production Turso database and token for Preview. Do not copy Production secrets into Preview. Redeploy after changing environment variables. Before the first deployment to each database, run `npm run db:init` locally with that environment's Turso URL and token; do not run schema changes from the Vercel build command or application startup.

The application uses the Node.js runtime with `@libsql/client`; do not switch database-backed routes to the Edge runtime. Vercel automatically detects Next.js routes and functions, so this project does not need a custom `vercel.json` or custom routing/build output configuration.

The `vercel-build` script uses the normal Next.js build and intentionally does not require database credentials. Vercel can therefore build Preview or Production artifacts without contacting or mutating Turso; database access is required only when a server request uses the application.

### First deployment checklist

1. Create separate Turso databases/tokens for Preview and Production.
2. Run `npm run db:init` against each database before deploying to it.
3. Import the repository into Vercel and confirm the root directory and Next.js framework preset.
4. Add all three environment variables to the matching Vercel environments.
5. Deploy Preview and verify sign-in, client creation, purchase/payment recording, and the public statement using test data.
6. Deploy Production only after Preview succeeds; repeat the critical flows with a controlled production account.

Vercel provides deployment rollback for application code. Database schema changes are not automatically reversed; keep schema changes additive and take a Turso backup before any data migration.

Run the schema command against the intended database before deploying application code:

```sh
npm run db:init
```

It applies the canonical schema from `src/lib/schema.sql` and safe additive indexes. It does not import `data/caderneta.db`. Legacy databases whose `clients.phone` column is `NOT NULL` are rejected with a clear error; review and back up such data before planning a conversion.

## Non-production smoke check

Use a dedicated disposable Turso database and its token, not Production:

1. Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in a temporary local environment.
2. Run `npm run db:init` twice; both runs should succeed.
3. Run `npm run seed` only if sample records are desired.
4. Start `npm run dev`, sign in, create a test client, register a purchase, record a payment, and confirm its balance and public statement.
5. Delete the disposable database when finished.

Application startup and Vercel builds never initialize or migrate the database automatically.
