# API specification | candidate REST v1

All paths under `/api/v1`. OpenAPI generated after implementation review. No integration endpoint is assumed available. Auth OIDC, branch scope server side. JSON decimal strings, ISO dates, explicit business_date. Mutations use correlation id, resource version and idempotency where applicable. Return 401 unauthenticated, 403 denied (or 404 to avoid existence leak per security policy), 409 state/version/key conflict, 422 domain validation. Pagination cursor, allowlisted filters, stable sort. Error body `{code,message,correlationId,fieldErrors}` without PII. No generic status endpoint.

| Method/path | FR | Input / output | Guard |
| --- | --- | --- | --- |
| POST /customers | CUS-01 | identity and profile → id, version | dedup review + scope |
| POST /customers/{id}/kyc-cases | CUS-02 | evidence → case | authorized reviewer |
| POST /documents | DOC-01 | upload metadata → quarantine id | scan, scoped access |
| POST /offerings/{id}/publish | CFG-02 | version, effective date → published version | checker |
| POST /applications | LOS-01 | customer, offering version, amount string → draft | valid scope |
| POST /applications/{id}/submit | LOS-01 | version, checklist → submitted revision | snapshot |
| POST /surveys/{id}/submit | SRV-01 | form version, answers → result version | assigned user |
| POST /applications/{id}/decisions | LOS-03 | decision, reason, version → decision id | maker-checker and limit |
| POST /agreements/{id}/activate | AGR-01 | version, checklist → agreement, schedule | idempotent, ordering TBD |
| POST /disbursements | DIS-01 | agreement, amount, destination ref → request | verified scope |
| POST /disbursements/{id}/approve | DIS-01 | version, reason → approved | checker |
| POST /payments | PAY-01 | external ref, amount string, currency, effective date → receipt, allocations | idempotency; approved rules |
| POST /payments/{id}/reversals | PAY-02 | reason, version → compensating event | checker, period policy |
| POST /reconciliation/imports | PAY-03 | file ref, format version → batch | hash, quarantine, no duplicate |
| GET /agreements/{id}/statement | LMS-01 | asOf → statement | scope, balance snapshot |
| POST /agreements/{id}/payoff-quotes | LMS-02 | asOf → quote id, amount, expiry | policy version |
| POST /collections/{id}/activities | COL-01 | result, evidence, date → activity id | assigned case + legal policy |
| POST /closing-runs | ACC-03 | business date → run id | lock and checkpoint |
| POST /regulatory-reports | RPT-02 | period, schema version → report run | authorized format |
| POST /integrations/{provider}/callbacks | INT-01 | signed provider payload → ack | signature, replay and idempotency |

Example synthetic receipt JSON: `{"agreementId":"demo-a1","amount":"500000","currency":"IDR","effectiveDate":"2026-01-15","externalRef":"DEMO-R001"}` and `Idempotency-Key: demo-r001`. On retry same key+canonical payload return original receipt, different payload conflict. Actual schema and policy TBD. Contract tests include unauthorized scope, invalid state, malformed decimal, duplicate, timeout and unknown. Integration secrets in secret store, not repo.
