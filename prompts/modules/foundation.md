# Module prompt: foundation

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: Identitas, otorisasi, audit dan operasional. Dependencies: G0. TBD blockers: TBD-06 TBD-12. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| IAM-01 | P0 | Login, MFA terutama akun berprivilege, RBAC, scope cabang, user lifecycle | User cabang A tidak dapat membaca/menulis kontrak cabang B tanpa grant eksplisit; disabled user ditolak | R REF_USER, REF_EMP; T roles |
| IAM-02 | P0 | Maker-checker, limit nominal, approval matrix bertingkat, delegation | Self-approval ditolak; keputusan, waktu dan alasan tersimpan | T |
| AUD-01 | P0 | Audit event untuk perubahan, approval, akses sensitif, export dan konfigurasi | Actor, timestamp, action, object, reason, correlation ID dan perubahan terlacak; PII tidak bocor ke log | T |
| OPS-01 | P0 | Monitoring, backup, restore, incident, batch control, admin support | Restore diuji; operasi support tidak membuka akses silang pelanggan | T |

## Work proposal
- Actions/UI and API candidates: login/MFA, role grant, cabang, maker-checker, audit, health check.
- Required guards: deny by default, scope server-side, actor berbeda, audit tanpa PII.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
