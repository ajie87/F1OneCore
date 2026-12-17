# Module prompt: origination

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: Pengajuan dan keputusan kredit. Dependencies: customer-document master-product survey. TBD blockers: TBD-01 TBD-02 TBD-06 TBD-07. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| LOS-01 | P0 | Draft aplikasi, simulator pembiayaan, objek pembiayaan, fee, syarat, submit | Submit memvalidasi field wajib dan menyimpan snapshot penawaran | R APP, APP_FEE, APP_TC, APP_COMMISSION |
| LOS-02 | P0 | Credit analysis, income/expense, kemampuan bayar, hasil pemeriksaan debitur, scoring rules, exception | Keputusan menyimpan input, rule version, rekomendasi, alasan dan approver; manual override terotorisasi | T |
| LOS-03 | P0 | Workflow approve/reject/return, approval expiry | Aplikasi ditolak tidak bisa menjadi kontrak; keputusan kadaluarsa harus direview | T |

## Work proposal
- Actions/UI and API candidates: draft, simulate, submit, analyze, approve/reject/return.
- Required guards: snapshot offering, approval limit, tidak self-approve, expiry.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
