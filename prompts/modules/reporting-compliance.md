# Module prompt: reporting-compliance

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: KPI, pelaporan, AML, complaint dan hak data. Dependencies: accounting-closing customer-document collection. TBD blockers: TBD-07 TBD-08 TBD-12 TBD-13. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| RPT-01 | P0 | Dashboard portfolio, outstanding, overdue, DPD, collection, disbursement, cash, NPF sesuai definisi | Agregat sama dengan sumber pada cut-off yang sama; filter scope berlaku | T |
| RPT-02 | P0 | SLIK dan laporan berkala regulator: staging, validasi format, approval, export, koreksi | Golden file valid, bukti pengiriman/hasil validasi tersimpan; tidak mengklaim koneksi API tanpa otorisasi | T |
| CMP-01 | P0 | Complaint handling, AML case, screening review, regulatory evidence register | SLA, assignment, status, bukti dan penyelesaian dapat dilacak | T |
| CMP-02 | P0 | Dasar pemrosesan, hak subjek data, retention, legal hold, pembatasan export | Permintaan dapat ditangani tanpa menghapus catatan yang wajib dipertahankan | T |

## Work proposal
- Actions/UI and API candidates: as-of reports, staging, validate, approve export, complaint, rights case.
- Required guards: source reconciliation, privacy, authorized channel, no fabricated formats.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
