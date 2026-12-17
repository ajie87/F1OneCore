# FinCore agent contract

Read `README.md`, `docs/00_DECISION_REGISTER.md`, `docs/01_REQUIREMENTS.md` and relevant documents before planning. Scope: Indonesian multifinance, modular monolith, separate DB per client, multi-office. This kit is draft, not approved business policy.

- Work on one requirement ID or agreed slice at a time. First return plan, affected files, risks, tests and TBDs. Wait for explicit implementation approval. No task may approve its own financial/production work.
- Distinguish reference facts, proposed architecture, demo fixture, approved policy. Never invent missing financial, legal or integration rules. Fail closed for unresolved production-critical decisions. No production access or deployment.
- Use decimal money, transactional posting + journal + outbox, immutable posted events, idempotency and concurrency safety. Do not change expected tests to mask defects.
- Enforce authorization on server, scope every read/write/export, maker-checker, privacy and audit. Synthetic data only. No secrets, customer data, production dumps, or real external APIs.
- Ask approval before installing dependencies, shell commands with material side effects, migration, deletion, network transfers or publishing. Never bypass sandbox, credentials or OS protections. Review source licensing before sending references externally.
- Use minimal diffs, typed API contracts, human review for finance, security and DB. Run actual tests and report commands, exit codes and failures. Never claim success without evidence.
- Update traceability, decision register and ADRs through reviewed change. Keep original SRS and ERD unchanged. See `.agents/rules/` for detailed constraints.
