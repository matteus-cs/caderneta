# Capability Map: Deploy readiness

| Module id | Responsibility | Depends on |
|---|---|---|
| `turso-database` | Adapt database access, schema setup, and tests for Turso Cloud while retaining the agreed local development workflow. | — |
| `vercel-deployment` | Prepare the Next.js application configuration, environment variables, and deployment instructions for Vercel. | `turso-database` |

Build order: `turso-database` → `vercel-deployment`.
