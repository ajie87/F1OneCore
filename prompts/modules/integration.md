# Module prompt: integration

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: Outbox, adapter dan integrasi resmi. Dependencies: foundation. TBD blockers: TBD-11 TBD-12. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| INT-01 | P0 | API versioning, outbox, import/export, retry dan integration monitoring | External failure tidak menyebabkan transaksi internal setengah jadi; queue failure terlihat | T |
| INT-02 | P1* | Integrasi vendor eKYC, e-sign, insurer, notifikasi dan payment | Sandbox dan kontrak resmi tersedia; data minimal; signature/callback divalidasi | T |

## Work proposal
- Actions/UI and API candidates: sandbox, import/export, signed callback, retry, dead letter.
- Required guards: no real credentials, dedup, reconciliation before retry.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
