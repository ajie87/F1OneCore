# Module prompt: accounting-closing

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: GL/subledger, rekonsiliasi, closing dan impairment. Dependencies: financial-engine payment. TBD blockers: TBD-05 TBD-13. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| ACC-02 | P0 | Trial balance, aging, kas/bank, AP/AR, rekonsiliasi, adjustment | Saldo sumber dapat ditelusuri ke ledger; selisih masuk exception queue | T |
| ACC-03 | P0 | EOD/EOM, accrual, business date, calendar, period lock, restart job | Rerun tidak menggandakan posting; period closed menolak posting kecuali reopen resmi | T |
| ACC-04 | P0* | Data staging CKPN/penurunan nilai, pemetaan standar akuntansi dan export/adapter | Perhitungan atau hasil impor divalidasi akuntan, dapat dilacak ke kontrak dan period | T |

## Work proposal
- Actions/UI and API candidates: trial balance, match, EOD/EOM, lock, reopen, impairment import.
- Required guards: checkpoint, balanced, no duplicate, approved COA and period.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
