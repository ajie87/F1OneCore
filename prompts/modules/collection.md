# Module prompt: collection

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: Penagihan dasar. Dependencies: payment financial-engine. TBD blockers: TBD-04 TBD-08. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| COL-01 | P0 | Bucket DPD, worklist desk/field collector, assignment, activity, promise to pay | Bucket berdasarkan tanggal bisnis; riwayat PTP dan hasil tidak hilang | R COLL_AGRMNT, COLL_BUCKET, COLLECTOR, COLL_ACTIVITY_HIST, COLL_PROMISE_TO_PAY_HIST |
| COL-02 | P0 | Reminder/surat, complaint, pembatasan kontak sesuai kebijakan hukum, bukti delivery | Kontak di luar aturan ditolak atau ditangani lewat pengecualian yang sah; audit mencatat tindakan | R COLL_REMINDER, COLL_WARN_LTR; T controls |

## Work proposal
- Actions/UI and API candidates: DPD bucket, assignment, contact log, PTP, reminder, dispute.
- Required guards: legal contact policy, scope, evidence, stop on dispute as approved.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
