# ADR-004 | Money Representation, Rates, and Rounding
Status: PROPOSED. Date: 2026-12-17. Owner: Finance / Engineering. Related FR/TBD: AGR-02, PAY-01, LMS-01 / TBD-02, TBD-03, TBD-04.

## Context
Binary floating-point arithmetic (`number` / `FLOAT`) introduces rounding drift unacceptable in loan schedules, allocations, and General Ledger balances.

## Options and tradeoffs
1. **Integer minor units only:** Breaks fractional interest rates and intermediate precision.
2. **Decimal strings at API + `decimal.js` + PostgreSQL `NUMERIC` (Selected):** Preserves exact precision across API, calculation engine, and DB.

## Proposed decision
- Serialize all monetary amounts and rates as **decimal strings** at REST API boundaries; include explicit `currency` (`IDR`) and `business_date` (`Asia/Jakarta`).
- Store money as `NUMERIC(24, 6)` and rates as `NUMERIC(24, 12)` in PostgreSQL (final quantization per `TBD-02`).
- Keep pure calculation functions in `packages/domain-finance`. Until Finance approves `TBD-02..04`, any calculation runs only under explicit `DEMO ONLY` gating.

## Consequences and failure modes
- Malformed decimal strings are rejected with `422`.

## Tests and migration/rollback
- Independent golden tests `FIN-01`, `FIN-02`, `FIN-04`, `FIN-09` before G3.

## Evidence and human approvals
Pending G1/G3 sign-off. Do not mark accepted without explicit authorized sign-off.
