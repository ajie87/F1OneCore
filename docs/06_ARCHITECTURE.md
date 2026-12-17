# Architecture | proposed ADR baseline

Modular monolith, API-first, single codebase, separate DB/storage per client, multiple branches per client. SRS §7. No cross-client query or shared production credentials. Multi-company in one deployment and microservices deferred.

```mermaid
flowchart TD
 UI[Next.js backoffice] --> API[NestJS REST API + OIDC/RBAC]
 API --> D[Domain modules and financial service]
 D --> DB[(PostgreSQL per client)]
 D --> OBJ[Private S3-compatible object storage]
 DB --> W[Worker: outbox, EOD, reporting]
 W --> EXT[Authorized adapters]
 W --> OBS[Monitoring and audit]
 API --> OBS
```
- TypeScript strict, Next.js/React, Tailwind/shadcn, NestJS, PostgreSQL, Prisma with reviewed SQL where needed, decimal.js, Redis/BullMQ optional queue (not financial source of truth), object storage, OIDC/MFA, OpenAPI, Docker, Playwright, unit/integration runner. Versions TBD after compatibility/license check. Use one package manager and lockfile. No dependency installation in planning.
- Domain modules own tables and commands. Read via interfaces/projections. Financial service owns event/journal; call through transactional orchestration with same database transaction. No module creates independent financial balances. Worker consumes durable outbox, idempotent external adapter. No distributed transaction assumption.
- Request pipeline: correlation id, authentication, scope and permission, DTO validation, domain guard, transaction, audit/outbox, response. Use row locks or optimistic version with retry strategy. API money serialized decimal strings; no JS Number for arithmetic.
- Deployment: separate dev/test/staging/prod; dedicated client DB and storage credentials/key; no shared customer data. Private network, TLS, backups and PITR. Infrastructure as code after sign-off. Redis disposable; durable checkpoints in DB. Observability via redacted logs/metrics, audit restricted.
- DB migrations expand/contract, forward-compatible, tested on restored synthetic database; rollback strategy per change; destructive migration approval. Never use schema push in production.
- Target NFR per SRS: 100k active contracts, 200 concurrent users, CRUD p95 ≤2s, EOD ≤2h, availability 99.9%, RPO ≤15m, RTO ≤4h. All are planning targets, not measured. Verify per client workload before contract SLA.

## Module dependency order
Foundation → master/customer → survey → origination → financial-engine + insurance-basic → agreement/assets → disbursement → payment → servicing/collection → accounting-closing/reporting → migration. Integration foundation can start after IAM, but adapters gated by approved contracts. Advanced insurance, recovery, PDC, commission, mobile and portal conditional. Module details in backlog. Avoid circular dependencies through interfaces and events.

## ADRs to approve
ADR-001 tenancy and deployment, 002 stack versions, 003 identity/permission, 004 money/rounding, 005 transaction/ledger, 006 outbox/idempotency, 007 documents/retention, 008 migration, 009 backup/DR. Each records context, options, decision, consequences, review and approvers. All open.
