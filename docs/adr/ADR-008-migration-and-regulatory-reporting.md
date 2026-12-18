# ADR-008 | Database Migrations and OJK Regulatory Reporting Staging (SLIK & SILARAS)
Status: PROPOSED. Date: 2026-12-17. Owner: Engineering / Compliance / Accounting. Related FR/TBD: MIG-01, RPT-02 / TBD-13, TBD-14.

## Context
Production databases require zero-downtime-safe schema evolution, zero-delta legacy migration reconciliation, and auditable regulatory reporting for OJK.

## Options and tradeoffs
1. **Ad-hoc `db push` and manual Excel exports:** High risk of data loss, silent drift, and OJK reporting rejection.
2. **Expand/Contract Reviewed SQL Migrations + Versioned Regulatory Staging (Selected):** Deterministic, testable on disposable DBs, and fully auditable.

## Proposed decision
- Use versioned expand/contract migrations tested on disposable PostgreSQL; prohibit `prisma db push` in staging/production.
- Map legacy keys via `legacy_id_map` and enforce per-contract and Trial Balance GL reconciliation (`delta = 0`) before cutover.
- **Regulatory Reporting (`RPT-02`):** Provide versioned staging, schema/format validation, maker-checker approval, export, correction versioning, and acknowledgment archiving for both **SLIK OJK (`POJK 11/2024` / `SEOJK 11/2024`)** and **Laporan Bulanan Perusahaan Pembiayaan via SILARAS / APOLO (`PADK 45/PADK.06/2025`)**. Exact official column templates and code tables remain gated by `TBD-13` (no fabricated formats).

## Consequences and failure modes
- Invalid golden format blocks report export; missing `TBD-13` schema keeps production export fail-closed.

## Tests and migration/rollback
- `FIN-08` (migration reconciliation), `EDGE-04` (invalid format blocked, versioned correction), `TC-RPT-02`.

## Evidence and human approvals
Pending G1/G4/G5 sign-off. Do not mark accepted without explicit authorized sign-off.
