# Module prompt: recovery

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: Legal recovery, inventory dan lelang. Dependencies: collection servicing financial-engine. TBD blockers: TBD-05 TBD-08. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| REC-01 | P1* | Review kasus, RAL, legal checklist, approval penarikan aset, inventory, release | Tidak dapat menerbitkan instruksi atau melakukan release tanpa prasyarat legal dan approval | R RAL, REPO_H, REPO_D, INVENTORY, COLL_ASSET_RELEASE_H |
| REC-02 | P1* | Lelang/penjualan aset, proceeds, biaya, settlement, kekurangan/kelebihan hasil | Penerimaan penjualan dan alokasi mengikuti kebijakan, audit dan jurnal dapat direkonsiliasi | R INV_AUCTION_ACT, INV_SELLING_TRX_H, AUCTION_COY |

## Work proposal
- Actions/UI and API candidates: case review, legal clearance, RAL, custody, sell/release, proceeds.
- Required guards: tidak otomatis karena DPD, legal sign-off, proceeds reconciliation.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
