# Module prompt: customer-document

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: Customer individu/badan, KYC dan dokumen. Dependencies: foundation master-product. TBD blockers: TBD-07 TBD-12. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| CUS-01 | P0 | Customer individu/badan usaha, alamat, identitas, kontak, guarantor, deduplikasi | Identitas dinormalisasi, konflik duplikat masuk review, data sensitif dimasking | R CUST, CUST_PERSONAL, CUST_COY, CUST_ADDR, AGRMNT_GUARANTOR |
| CUS-02 | P0 | KYC/CDD, beneficial owner, screening, dasar pemrosesan, dokumen | Kasus yang wajib diperiksa tidak dapat dilanjutkan tanpa clearance berwenang | T |
| DOC-01 | P0 | Upload dokumen, metadata, checklist, hash, versi, antivirus, akses terbatas | Dokumen berbahaya dikarantina; download lintas scope ditolak; versi lama terlacak | R AGRMNT_ASSET_DOC; T DMS |

## Work proposal
- Actions/UI and API candidates: create, dedup review, screening review, upload quarantine, authorized download.
- Required guards: clearance wajib, scope cabang, legal hold, scan sebelum akses.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
