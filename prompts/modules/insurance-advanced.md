# Module prompt: insurance-advanced

Role: senior FinCore engineer. Read AGENTS.md, docs/00_DECISION_REGISTER.md, docs/01_REQUIREMENTS.md, docs/02_DOMAIN_RULES.md, docs/05_STATE_MACHINES.md, docs/06_ARCHITECTURE.md, docs/09_SECURITY.md, docs/12_TEST_PLAN.md and relevant domain files. For financial impact read docs/04_ACCOUNTING_MATRIX.md; for data read docs/03_DATA_DICTIONARY.md, and API docs/07. No application code until plan approved.

Purpose: Billing insurer, klaim, refund, endorsement. Dependencies: insurance-basic payment financial-engine. TBD blockers: TBD-05 TBD-09. Check whether decisions approved by humans. Unresolved production rules fail closed; demo-only synthetic implementation requires explicit label and gate.

## Exact SRS requirements
| ID | Priority | Requirement | Acceptance | Trace |
| --- | --- | --- | --- | --- |
| INS-02 | P1* | Billing premi, pembayaran insurer, komisi, batch invoice | Nilai premi dan invoice dapat dicocokkan dengan kontrak dan AP | R INS_BILLING, INS_INVOICE_H, INS_BATCH_PAYMENT_H, INS_COMMISSION_FEE |
| INS-03 | P1* | Klaim, refund, endorsement, approval, histori dan dokumen | Klaim dapat dilacak; endorsement tidak menghilangkan polis sebelumnya | R INS_CLAIM, INS_REFUND, INS_ENDR, INS_CLAIM_DOC |

## Work proposal
- Actions/UI and API candidates: invoice, payment, claim, refund, endorse.
- Required guards: reconcile AP, approval, coverage history.
- Propose module-owned schema, DTOs, explicit commands, permission matrix, transaction boundaries, audit/outbox and UI loading/empty/error states. Do not invent DDL from ERD. For financial events, balance journal and event atomicity, idempotency, concurrency and reversal tests.
- Test each listed FR using TC-ID in tracking/test-cases.csv and relevant FIN/SEC/E2E tests. Include unauthorized actor, invalid transition and applicable duplicate/failure scenario. Explain how to verify acceptance and list evidence. No real integration credentials.
- Output plan, files, schema/API impact, open decisions, test cases, risks and reviewer. Stop until explicit approval. After approval implement one chosen FR slice, execute actual checks, show diff and remaining issues. No merge or deployment automatically.
