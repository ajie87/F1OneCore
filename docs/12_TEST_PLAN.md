# Test plan and UAT

All tests NOT_RUN; no app exists. Expected financial results are synthetic proposals, not approved client rules. Finance SME signs independent expected worksheet before implementation, QA reviews separately. Full FR coverage catalog in `tracking/test-cases.csv`. Use unit tests for pure decimal calculations, property tests for invariants, PostgreSQL integration tests with real transactions and parallel connections, contract tests, Playwright for workflow, k6 load and independent pentest. Test environments isolated, data synthetic, no real API. CI blocks merge on failure, no skip without approval. Evidence includes test ID, commit, command, exit code, environment/version, actual vs expected, failure and reviewer.

## Specific financial and negative tests
| ID | FR/NFR | Precondition | Steps | Expected |
| --- | --- | --- | --- | --- |
| FIN-01 | AGR-02 | P=12000000; i=0.01; n=12; flat, no fees | Calculate 12 rows | Each principal 1000000, interest 120000, payment 1120000, total 13440000; sum principal 12000000 |
| FIN-02 | AGR-02 | P=1000000; n=3; zero rate; demo final residual | Calculate | 333333,333333,333334; sum 1000000 |
| FIN-03 | PAY-01 | same provider ref/key/payload | Send twice | one receipt, one event and one journal set |
| FIN-04 | PAY-01 | P outstanding 12000000; interest due 120000; receipt 500000; demo interest first | Allocate | interest 120000; principal 380000; principal remaining 11620000 |
| FIN-05 | PAY-02 | FIN-04 with no intervening event | Approved reversal | compensating event; principal 12000000; original retained |
| FIN-06 | PAY-01 | remaining principal 1000000; no interest due; two simultaneous 800000 receipts; demo suspense | Post simultaneously | principal 0, 600000 unapplied, no lost update, both journals balanced |
| FIN-07 | ACC-03 | EOD run with 2+ contracts | Crash after committed checkpoint; resume | same accrual/ledger/saldo as single run |
| FIN-08 | MIG-01 | synthetic legacy snapshot with signed balances | dry run and reconcile | per contract and GL match; no unexplained delta |
| FIN-09 | AGR-02 | P=1200000; i=0.01; n=2; annuity; demo round each interest/payment to rupiah, final residual | Calculate | payment first 609015; first interest 12000 principal 597015, remaining 602985; second interest 6030 and payment 609015; total 1218030 |
| FIN-10 | PAY-01 | same idempotency key, different amount | retry | 409 conflict, unchanged ledger |
| FIN-11 | PAY-01 | throw after journal before outbox commit | post | all local effects rolled back |
| FIN-12 | DIS-01 | sandbox bank timeout and UNKNOWN status | attempt resend | blocked until verified; no duplicate bank request |
| FIN-13 | ACC-03 | closed accounting period | attempt post | rejected, no changes; reopen requires approval |
| SEC-01 | IAM-01 | user office A, record office B | read/write/export record by ID | denied; no existence or PII leak per policy |
| SEC-02 | IAM-02 | maker attempts approve own request | approve | denied and audited |
| SEC-03 | DOC-01 | benign antivirus test fixture in isolated lab | upload | quarantined; download denied |
| SEC-04 | INT-01 | callback invalid signature / replay | submit | invalid rejected; valid replay no duplicate |
| SEC-05 | AUD-01 | sensitive action, unauthorized audit edit | attempt edit and inspect logs | tamper controls, actor evidence, no raw PII |
| E2E-01 | AGR-01 PAY-01 ACC-01 | synthetic approved policy and customer | customer → submit → survey → approve → contract → disburse → receive → ledger → recon → close | all transitions legal and journals balanced; trace IDs visible |
| E2E-02 | COL-02 REC-01 | overdue and disputed case | attempt automatic recovery | blocked without independent legal clearance |
| E2E-03 | CFG-02 AGR-02 | active agreement v1; publish v2 | reload agreement schedule | v1 unchanged; new application uses applicable version |
| NFR-01 | NFR-01 | 100000 contracts; 200 concurrent users | representative CRUD/read mix | p95 ≤2s target, workload documented |
| NFR-02 | NFR-02 | staging/prod metrics under approved SLA | measure availability | 99.9% monthly target; not established by brief test |
| NFR-03 | NFR-03 NFR-09 | approved backup/PITR test | restore isolated DB | RPO ≤15m and RTO ≤4h targets; reconcile restored balances |
| NFR-04 | NFR-04 | 100000 synthetic contracts | run EOD and restart | ≤2h target and no duplicate posting |
| NFR-05 | NFR-05 NFR-06 NFR-07 NFR-08 | staging with synthetic data | pentest, SAST/SCA, logs, access, crypto | no unremediated critical findings; privacy and audit evidence |
| NFR-10 | NFR-10 | UTC vs Asia/Jakarta midnight, leap and holiday | compute business date | approved calendar and cutoff, deterministic |
| NFR-11 | NFR-11 | critical finance domain code | coverage and review | branch coverage ≥90% target plus independent edge tests |
| NFR-12 | NFR-12 | main workflows | keyboard, contrast, screen-reader check | WCAG 2.2 AA target and UAT |
| EDGE-01 | LMS-01 LMS-02 | grace, holiday, payoff expiry | compute after approval | TBD-04 expected signed by finance |
| EDGE-02 | LMS-03 ACC-04 | restructure, write-off, impairment | apply approved events | TBD-04/05/13 schedule bridge and expected journal |
| EDGE-03 | INS-03 PDC-01 COM-01 | refund/endorsement, PDC bounce, commission clawback | execute conditional paths | TBD-05/09/10 independent expected results |
| EDGE-04 | PAY-03 RPT-02 | duplicate file, invalid format, corrected report | import twice and validate export | no duplicate; invalid blocked; versioned correction |

## UAT gates
Operations signs end-to-end happy and exception paths; Risk signs approval/limits; Finance independently signs golden schedules, allocation, reversal, GL/reconciliation and closing; Compliance signs applicable rules and reporting format; IT/Security signs isolation, penetration, DR and load. Migration per contract and GL no unexplained differences. Pilot with parallel run and monitored closing cycle. No unresolved critical finance/security defects. Evidence folder restricted, no real data in AI workspace.
