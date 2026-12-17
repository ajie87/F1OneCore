# Module prompt: agreement-assets

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: Kontrak, jadwal, aset dan jaminan. Dependencies: origination financial-engine insurance-basic. TBD blockers: TBD-02 TBD-03 TBD-06 TBD-08. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| AGR-01 | P0 | Agreement dari aplikasi approved, guarantor, aset, syarat dan kontrak PDF, checklist | Retry aktivasi tidak membuat kontrak ganda; perubahan kontrak melalui event resmi | R AGRMNT, AGRMNT_TC, AGRMNT_ASSET, AGRMNT_GUARANTOR |
| AGR-02 | P0 | Schedule angsuran, effective/flat sesuai produk, rounding dan final installment | Jadwal memenuhi golden cases finance; total pokok sama dengan pokok kontrak | R INST_SCHDL; T calculation engine |
| AST-01 | P0 | Asset type/category/master, serial/VIN, BPKB atau dokumen relevan, custody dan release | Dokumen/aset tidak dilepas tanpa kondisi yang disetujui dan otorisasi | R ASSET_TYPE, ASSET_CATEGORY, ASSET_MASTER, AGRMNT_ASSET_DOC |

## Work proposal
- Actions/UI and API candidates: prepare, activate, create schedule, custody, release.
- Required guards: approved application, checklist, total principal, release clearance.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
