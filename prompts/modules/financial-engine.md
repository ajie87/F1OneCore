# Module prompt: financial-engine

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: Mesin kalkulasi dan posting atomik. Dependencies: foundation master-product. TBD blockers: TBD-02 TBD-03 TBD-04 TBD-05. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| LMS-01 | P0 | Outstanding, billing, statement, denda, days past due, account history | Hasil konsisten pada business date yang sama; aturan alokasi berversi | R AGRMNT_ACC_MNT, ACC_MNT_SCHM, CHARGE_RECEIVABLE |
| ACC-01 | P0 | COA, mapping jurnal berversi, double-entry GL/subledger atau GL adapter terverifikasi | Setiap posted event menghasilkan debit=kredit per currency; reference event unik | R ACC_PAYABLE, CASH_BANK_H_TRX; T GL |

## Work proposal
- Actions/UI and API candidates: quote, schedule, allocation, event posting, balance projection.
- Required guards: decimal, version, balanced journals, transactional outbox, immutable history.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
