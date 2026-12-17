# State machines | proposed

SRS §5 is baseline. All status codes and transitions are proposed, not extracted from ERD. Approval limits and ordering TBD-06; other guards refer to decision register. All commands validate server-side permissions, current version, scope, reason, state, policy version; audit old/new state, actor, correlation ID. Atomic local transition and side effects, external action via outbox. Reject invalid transitions with conflict. Never expose arbitrary status PATCH.

| Aggregate | From → To | Command / actor | Guard / side effect |
| --- | --- | --- | --- |
| Application | DRAFT → SUBMITTED | submit / maker | required fields, offering snapshot, immutable submitted revision |
| Application | SUBMITTED → UNDER_REVIEW | assign / supervisor | KYC checklist; assigned reviewer |
| Application | UNDER_REVIEW → SURVEY_PENDING → ANALYSIS | request/review survey / analyst | reviewed result if required; each transition separate |
| Application | UNDER_REVIEW → ANALYSIS | skip survey / authorized analyst | approved policy permits, reason recorded |
| Application | ANALYSIS → PENDING_APPROVAL | recommend / analyst | risk evidence, policy version |
| Application | PENDING_APPROVAL → APPROVED/REJECTED/RETURNED | decide / checker | no self approve, limits, reason, expiry |
| Application | RETURNED → DRAFT | revise / maker | new revision, old immutable |
| Application | eligible pre-contract → CANCELLED/EXPIRED | cancel/expire / authorized | reason; exact allowed source states TBD |
| Survey | REQUESTED → ASSIGNED → IN_PROGRESS → SUBMITTED | assign/start/submit | assigned surveyor, versioned answers and evidence |
| Survey | SUBMITTED → REVIEWED/REWORK | review / supervisor | checker; rework creates new revision, returns ASSIGNED |
| Agreement | DRAFT → PENDING_ACTIVATION → ACTIVE | prepare/activate / operations + checker | approved application, checklist, snapshot, schedule; disbursement sequence TBD |
| Agreement | ACTIVE → SETTLED → CLOSED | settle/close / finance + checker | reconciled obligations, pending events resolved; collateral clearance separate |
| Disbursement | REQUESTED → APPROVED → SENT | request/approve/dispatch | verified account, separate checker; unique transfer reference |
| Disbursement | SENT → SETTLED/FAILED/UNKNOWN | confirm / authorized adapter or finance | evidence required; journal only approved event |
| Disbursement | UNKNOWN → SETTLED/FAILED | reconcile / finance | bank verification; never blind retry |
| Disbursement | FAILED → REQUESTED | retry / authorized | confirmed no transfer; new attempt linked to original |
| Payment | RECEIVED → VALIDATED → POSTED → RECONCILED | validate/post/match | dedup, decimal, allocation and balanced journal atomically |
| Payment | RECEIVED/VALIDATED → REJECTED | reject / authorized | no posted entry; reason |
| Payment | POSTED → new reversal event | reverse / separate checker | original preserved; reversal status derived, journal compensation |
| Collection case | ASSIGNED → IN_PROGRESS → FOLLOW_UP/CLOSED | activity / collector or supervisor | policy contact limits, dispute gate, result and PTP separate |
| Recovery | CASE_REVIEW → LEGAL_CLEARANCE → APPROVED | review/clear/approve / legal + checker | documented legal right, consent/dispute handling per policy |
| Recovery | APPROVED → RECOVERED → IN_INVENTORY | record custody / authorized | actual evidence; no automated enforcement |
| Recovery | IN_INVENTORY → SOLD/RELEASED → SETTLED | record sale/release / checker | legal clearance, proceeds reconciliation |
| Recovery | any eligible → ON_HOLD/DISPUTED | hold / legal | freeze enforcement until authorized resolution |
| Insurance | DRAFT → PENDING → ACTIVE → EXPIRED/CANCELLED | confirm policy / insurer evidence | coverage, effective date, version; endorsement new version |
| Claim | REQUESTED → REVIEW → APPROVED/REJECTED → SETTLED | review/approve/confirm | only approved claims settle, evidence and journals |
| PDC | RECEIVED → IN_CUSTODY → IN_TRANSIT → PRESENTED → CLEARED/RETURNED | custody and bank confirm | handover log; no settled cash before clear |
| PDC | eligible pre-clear → CANCELLED/WITHDRAWN | authorize / checker | custody and reason; return compensation if posted |
| Closing | PRECHECK → RUNNING → RECONCILIATION → APPROVAL → CLOSED | start/run/reconcile/approve | checkpoint, idempotent accrual, no unresolved differences |
| Closing | RUNNING/RECONCILIATION → FAILED → RUNNING | fail/resume / authorized | resume same run checkpoints, do not duplicate |
| Period | OPEN → LOCKED → CLOSED | close / finance checker | reconcile; reopen only approved reason and audit |
| Report | DRAFT → VALIDATED → APPROVED → EXPORTED → ACKNOWLEDGED | validate/approve/export/ack | authorized schema and channel, correction new version |

## Orthogonal statuses
Lifecycle of agreement is not quality classification, DPD bucket or collection case. Payment unapplied balance is not payment lifecycle; a receipt can be posted with suspense only under approved rule. Survey, insurance, disbursement and custody states remain independent. Define explicit terminal and reversible transitions, exact permissions, SLA and legal exceptions during sign-off. Every allowed and denied edge receives tests. UI displays next permitted actions from server; no client-side approval enforcement alone.
