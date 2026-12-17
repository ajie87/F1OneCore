# Module prompt: disbursement

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: Pencairan dan konfirmasi bank. Dependencies: agreement-assets financial-engine integration. TBD blockers: TBD-05 TBD-06 TBD-11. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| DIS-01 | P0 | Disbursement request, payable supplier, validasi rekening, approval, bukti bank, status | Pencairan pending tidak tercatat sebagai settled; duplicate request tidak menggandakan transfer | R SUPPL_BRANCH, ACC_PAYABLE, CASH_BANK_H_TRX; T disbursement |

## Work proposal
- Actions/UI and API candidates: request, approve, send sandbox, settle, reconcile unknown.
- Required guards: rekening verified, no resend unknown, idempotency, jurnal sesuai event.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
