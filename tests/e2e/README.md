# tests/e2e

Playwright E2E for the Gate G1 backoffice shell (`g1-foundation.spec.ts`).

Prerequisites (local, synthetic data only):

1. Disposable PostgreSQL running (e.g. `podman run --name fincore-pg-dev -p 5434:5432 -e POSTGRES_USER=fincore -e POSTGRES_PASSWORD=fincore_dev_only_change_me -e POSTGRES_DB=fincore_dev --tmpfs /var/lib/postgresql/data postgres:17-alpine`).
2. `pnpm db:migrate:test` and `pnpm db:seed:demo` with `DATABASE_URL` pointing to that database.
3. API (`pnpm dev:api`) with `OIDC_MOCK_MODE=true` on port 3001 and Web (`pnpm dev:web`) on port 3000.
4. `pnpm exec playwright install chromium` once, then `pnpm test:e2e`.
