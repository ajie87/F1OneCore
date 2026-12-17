# Module prompt: master-product

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: Master data dan produk berversi. Dependencies: foundation. TBD blockers: TBD-01 TBD-02 TBD-06. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| CFG-01 | P0 | Master office, supplier, bank, kalender, mata uang, reason, numbering | Nomor unik pada scope yang disepakati; kalender memengaruhi due date sesuai aturan | R REF_OFFICE, REF_CURR, SUPPL, REF_BANK |
| CFG-02 | P0 | Product offering, tenor, rate, fee, DP, penalti, insurance, allocation versioning | Kontrak aktif mempertahankan versi saat aktivasi meski konfigurasi berubah | R PROD, PROD_BRANCH, PROD_OFFERING, PROD_OFFERING_H |

## Work proposal
- Actions/UI and API candidates: office, supplier, bank, calendar, product, offering draft/publish.
- Required guards: versi terbit immutable, nomor unik, perubahan memerlukan checker.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
