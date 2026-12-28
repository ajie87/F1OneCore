# ADR-001 | Tenancy and Deployment Isolation
Status: PROPOSED. Date: 2026-12-17. Owner: Architecture / IT. Related FR/TBD: OPS-01, IAM-01 / TBD-12.

## Context
FinCore targets medium-sized Indonesian multifinance companies (20–50 branches, up to 100,000 active contracts per legal entity). Cross-client data leakage is an unacceptable regulatory and commercial risk under POJK 4/2021 and UU 27/2022 PDP.

## Options and tradeoffs
1. **Shared multi-tenant DB with `company_id`:** Lower baseline infra cost, but high blast radius on query/migration mistakes and stricter client procurement resistance.
2. **Single codebase, dedicated PostgreSQL DB & S3 bucket per client, multi-branch (`office_id`) inside each client (Selected):** Strong physical isolation per legal entity while keeping one modular monolith codebase and uniform migrations.

## Proposed decision
Deploy a **Modular Monolith** with a **dedicated PostgreSQL database and dedicated private SeaweedFS (S3-compatible) bucket per client**, using **Podman / Docker Engine (Linux)** containers. Multi-branch isolation within a client is enforced server-side via `office_id`.

## Consequences and failure modes
- Requires per-client migration automation and isolated credentials/secrets per deployment.
- Eliminates cross-client SQL/export leakage by construction.

## Tests and migration/rollback
- `SEC-01` cross-branch denial tests and deployment credential isolation review.
- Rollback requires event-preserving containment, never blind DB overwrite.

## Evidence and human approvals
Pending G1 sign-off. Do not mark accepted without explicit authorized sign-off.
