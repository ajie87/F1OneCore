# Module prompt: servicing

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: Pelunasan, amendment, restructure dan write-off. Dependencies: payment financial-engine. TBD blockers: TBD-03 TBD-04 TBD-05 TBD-08. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| LMS-02 | P0 | Early payoff quotation, settlement, clearance dan penutupan kontrak | Quote punya expiry; kontrak ditutup hanya setelah kewajiban diselesaikan atau disetujui | R AGRMNT_ACC_MNT; T payoff |
| LMS-03 | P0* | Restructure, reschedule, amendment, write-off terkendali | Jadwal lama tetap tersimpan, dampak jurnal dan saldo diuji, write-off berbeda dari penghapusan hak tagih | R AMENDMENT_HIST_TRX, WRITE_OFF_TRX |

## Work proposal
- Actions/UI and API candidates: quote, approve, settle, reschedule, write-off, recover.
- Required guards: quote expiry, history versions, legal rights separate, no negative principal.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
