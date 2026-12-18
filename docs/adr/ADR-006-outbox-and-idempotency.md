# ADR-006 | Transactional Outbox, Idempotency, and Concurrency
Status: PROPOSED. Date: 2026-12-17. Owner: Engineering / Operations. Related FR/TBD: INT-01, PAY-01, DIS-01 / TBD-11.

## Context
Network retries, duplicate payment callbacks, and concurrent cashier requests must never produce double postings or duplicate bank transfers.

## Options and tradeoffs
1. **In-memory/Redis-only queue:** Risks message loss on restart and split-brain between DB and queue.
2. **PostgreSQL Transactional Outbox + Idempotency Hash + Row Locks (Selected):** Durable source of truth in PostgreSQL; Valkey/BullMQ is strictly optional and disposable.

## Proposed decision
- All mutating financial/integration endpoints require `Idempotency-Key` stored with a canonical SHA256 `payload_hash` (same key + same hash returns original result; different hash returns `409 Conflict`).
- Write `outbox` records in the same DB transaction as domain state changes; `apps/worker` dispatches with backoff and dead-letter visibility.
- Disbursement `UNKNOWN` status blocks automated resend until bank reconciliation (`FIN-12`).

## Consequences and failure modes
- Requires explicit reconciliation runbooks for dead-letter and `UNKNOWN` items.

## Tests and migration/rollback
- `FIN-03`, `FIN-06`, `FIN-10`, `FIN-12`, `SEC-04`.

## Evidence and human approvals
Pending G1 sign-off. Do not mark accepted without explicit authorized sign-off.
