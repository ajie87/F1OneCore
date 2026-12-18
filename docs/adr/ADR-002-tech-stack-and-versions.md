# ADR-002 | Pure Open Source Tech Stack and Pinned Versions
Status: PROPOSED. Date: 2026-12-17. Owner: Engineering / Architecture. Related FR/TBD: OPS-01, INT-01 / TBD-12.

## Context
FinCore requires end-to-end type safety, shared decimal calculation logic between backend and future offline Field PWA, and zero commercial software license fees.

## Options and tradeoffs
1. **Laravel (PHP) + Filament:** Fast backoffice CRUD, but requires duplicating financial math in JS/TS for offline Field PWA and reworking the kit's rules/prompts.
2. **TypeScript Monorepo (Next.js + NestJS + PostgreSQL) with 100% Permissive Open Source Stack (Selected):** Single language across `web`, `api`, `worker`, and `domain-finance`; avoids Redis SSPL/AGPL, MinIO AGPL, and Docker Desktop commercial thresholds.

## Proposed decision
- **Runtime & Package Manager:** Node.js `24.x` LTS (verified `v24.22.1`), `pnpm` v10 via Corepack (`MIT`), TypeScript `5.x` strict (`Apache-2.0`).
- **Frontend:** Next.js + React + Tailwind CSS + shadcn/ui (`MIT`).
- **Backend & Finance Engine:** NestJS (`MIT`), Zod (`MIT`), `decimal.js` (`MIT`), Prisma + reviewed SQL (`Apache-2.0`).
- **Data & Infra:** PostgreSQL (`PostgreSQL License`), **Keycloak** (`Apache-2.0`), **SeaweedFS** (`Apache-2.0`), **Valkey** (`BSD-3-Clause`, optional queue), **Podman / Docker Engine Linux** (`Apache-2.0`).
- **QA:** Vitest (`MIT`), Playwright (`Apache-2.0`).

## Consequences and failure modes
- Zero commercial license lock-in; all transitive dependencies must be checked during CI license/audit scans.

## Tests and migration/rollback
- `pnpm typecheck`, `pnpm lint`, `pnpm test:unit`, `pnpm audit` in CI.

## Evidence and human approvals
Pending G1 sign-off. Do not mark accepted without explicit authorized sign-off.
