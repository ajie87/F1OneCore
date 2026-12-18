# ADR-009 | Backup, DR, Observability, and CI/CD
Status: PROPOSED. Date: 2026-12-17. Owner: IT / Security / DevOps. Related FR/TBD: OPS-01, AUD-01 / TBD-12.

## Context
Financial systems require verifiable recovery targets (planning targets: RPO ≤ 15m, RTO ≤ 4h, availability 99.9%) and automated quality/security gates before any merge.

## Options and tradeoffs
1. **Manual deployment and ad-hoc nightly dumps:** High RPO risk and unverified restores.
2. **Encrypted PITR Backups + Redacted Structured Observability + Strict CI Pipeline (Selected):** Verifiable recovery drills and automated defect prevention.

## Proposed decision
- Configure encrypted PostgreSQL WAL archiving / Point-in-Time Recovery (PITR) and periodic isolated restore drills. Never perform blind restores over newly posted transactions.
- Emit structured JSON logs (`pino`) with mandatory `correlationId` and PII redaction; keep `audit_event` append-only and access-restricted.
- Enforce CI checks on every PR: locked dependency install, `typecheck`, `lint`, `test:unit`, `db:migrate:test`, `test:integration`, dependency/license audit, and secret scanning.

## Consequences and failure modes
- CI blocks merge on any failing check; skipped checks must be reported explicitly.

## Tests and migration/rollback
- `NFR-03` (restore drill), `NFR-05` (SAST/SCA/pentest), `SEC-05` (audit tamper & PII redaction).

## Evidence and human approvals
Pending G1/G5 sign-off. Do not mark accepted without explicit authorized sign-off.
