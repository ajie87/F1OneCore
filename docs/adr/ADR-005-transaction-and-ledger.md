# ADR-005 | Atomic Financial Events, Ledger, and Subledger
Status: PROPOSED. Date: 2026-12-17. Owner: Accounting / Engineering. Related FR/TBD: ACC-01, PAY-01, PAY-02 / TBD-05.

## Context
Operational balances and General Ledger entries must never diverge, and posted financial history must be immutable for auditability.

## Options and tradeoffs
1. **Async eventual-consistency ledger:** Risks orphaned payments without journals and hard-to-debug trial balance discrepancies.
2. **Single-transaction atomic posting via Financial Service (Selected):** `financial_event`, `journal_header`, `journal_line`, `balance_projection`, and `outbox` commit or roll back together in one PostgreSQL transaction.

## Proposed decision
- No domain module mutates financial balances directly; all mutations flow through `FinancialService`.
- Posted `financial_event` and `journal_*` rows are **immutable** (`ON DELETE RESTRICT`); corrections use explicit reversal/compensating events (`AC-26`) with checker approval.
- Enforce `SUM(debit) = SUM(credit)` per `journal_header` and currency before commit.

## Consequences and failure modes
- Any error between journal insert and outbox insert rolls back all local changes (`FIN-11`).

## Tests and migration/rollback
- `FIN-05`, `FIN-06`, `FIN-11`, `FIN-13` on disposable PostgreSQL.

## Evidence and human approvals
Pending G1/G3 sign-off. Do not mark accepted without explicit authorized sign-off.
