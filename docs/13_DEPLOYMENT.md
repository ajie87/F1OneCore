# Deployment and operations plan

No actual infrastructure provided. Stage 1 design before build. Environments: local disposable synthetic DB, CI ephemeral DB, staging isolated sandbox, production client-specific private cloud/on-prem subject to TBD-12. No cloud resources or external integration credentials in this kit.

1. Approve versions, license, environment diagram and threat model. Provision dedicated DB/storage, network restrictions, TLS, secrets, OIDC and monitored backups. Separate service accounts. Use versioned deployment manifest and signed/reviewed artifact.
2. CI: install locked dependencies, typecheck, lint, unit/integration/E2E, migration dry run, dependency/security scan. Store results and release notes. Require review before merge, promotion only approved artifact.
3. Staging: seed synthetic fixtures, test migration and rollback, load, EOD crash recovery, payment duplicate, audit isolation, restore. Test integration sandbox, no real money.
4. Production readiness: G5 signatures, data migration runbook, maintenance window, tested restore, client support roster, approved SLA and monitoring. Deploy with approved operator, smoke tests, reconciliation and incident escalation.
5. Rollback: stop new postings/integrations when integrity at risk, preserve event history, assess migration compatibility, reconcile events after cutover, no blind restore over new transactions. Finance/IT decide containment and recovery.
6. Operations: monitor p95/availability, DB capacity, queue lag, failed posting/outbox, EOD checkpoint, reconciliation exceptions, backup age and restore drills. Runbooks: payment unknown, EOD failure, security incident, data restore, report rejection. RPO/RTO per SRS targets need evidence.
