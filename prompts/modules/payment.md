# Module prompt: payment

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: Receipt, allocation, reversal, rekonsiliasi. Dependencies: agreement-assets financial-engine disbursement integration. TBD blockers: TBD-03 TBD-04 TBD-05 TBD-11. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| PAY-01 | P0 | Receipt tunai/transfer, allocation pokok/bunga/fee/denda, partial/advance payment | Payment teralokasi penuh atau masuk unapplied fund, tidak membuat saldo negatif tanpa aturan | R PAY_HIST_H, PAY_HIST_D, REF_PAYMENT_ALLOC |
| PAY-02 | P0 | Reversal, correction, refund, suspense, settlement bank | Reversal dengan alasan dan approval membuat transaksi kompensasi dan jurnal, bukan delete | R PAY_HIST_H, CASH_BANK_H_TRX; T reversal |
| PAY-03 | P0 | Import mutasi bank, matching, unmatched queue, duplicate detection | File yang diimpor ulang tidak menambah receipt; mismatch dapat ditelusuri | T |
| PAY-04 | P1 | Virtual account, payment provider, callback, recon otomatis | Callback duplikat/terlambat/invalid tidak menghasilkan pembayaran ganda | T |

## Work proposal
- Actions/UI and API candidates: receive, validate, allocate, post, reverse, import, match.
- Required guards: no duplicate, atomic, suspense, closed period, reason/checker.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
