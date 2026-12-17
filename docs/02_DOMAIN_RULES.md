# Domain rules and end-to-end process

Draft. Sources: SRS §§4–6 and ERD. Every business rule below is a candidate, not validated policy. `TBD-xx` references `00_DECISION_REGISTER.md`. Controls (decimal, idempotency, authorization) are mandatory design requirements, but implementation needs review. Examples are DEMO ONLY.

## Process map
```mermaid
flowchart TD
 A[Product offering version] --> B[Customer KYC]
 B --> C[Application draft and submit]
 C --> D[Survey and credit analysis]
 D --> E{Human decision}
 E -->|Return| C
 E -->|Reject| X[Archive decision]
 E -->|Approve| F[Agreement preparation and checklist]
 F --> G[Activation and disbursement per approved ordering]
 G --> H[Billing and payment allocation]
 H --> I[Reconciliation and closing]
 H --> J[Overdue worklist and complaint checks]
 J --> K[Restructure or legal review if authorized]
 H --> L[Payoff quotation and settlement]
 K --> L
 L --> M[Close and collateral release clearance]
```
Insurance, PDC, commission and recovery are conditional paths based on scope. Accounting and audit span all events. SRS §5 does not resolve activation vs disbursement order.

## Rule catalog
| Rule | FR | Proposed rule / guard | Exception / test | Decision |
| --- | --- | --- | --- | --- |
| BR-01 | CFG-01/02 | Publish effective-dated offering only after checker approval. Snapshot version on application and agreement. | Change rate after activation: prior schedule unchanged. | TBD-01/02/06 |
| BR-02 | CUS-01/02 DOC-01 | Normalize identifiers; flag potential duplicates for review, not automatic merge. KYC clearance and safe documents before progressing when required. | Duplicate, missing beneficial owner, malware, expired verification. | TBD-07/12 |
| BR-03 | LOS-01 | Submit with mandatory fields, signed-off terms and simulation snapshot. | Stale offering or missing fee rule blocks submit. | TBD-01/02 |
| BR-04 | SRV-01 | Assign eligible surveyor; version form and result; submitted evidence not overwritten. | Rework creates new result version. | TBD-06/07 |
| BR-05 | LOS-02/03 | Risk rules versioned, human final approval with limits, reason, expiry. | Reject self-approve, expired approval or unauthorized override. | TBD-06/07 |
| BR-06 | AGR-01/02 AST-01 | Create agreement from approved revision, verify assets and checklist; immutable schedule version. | Retry same activation returns existing result. | TBD-02/06/08/09 |
| BR-07 | DIS-01 | Separate request and checker; validate supplier account; only confirmed settlement records bank settlement. | Unknown status requires reconciliation, never blind resend. | TBD-05/06/11 |
| BR-08 | PAY-01/02/03 | Validate receipt, deduplicate, allocate by approved version; excess to approved suspense path; reversal compensates. | Partial/overpayment, duplicate callback, concurrent requests, closed period. | TBD-03/05/11 |
| BR-09 | LMS-01 COL-01 | Compute overdue and bucket as of business date using approved definition. | Grace, holiday, dispute and partial amounts checked. | TBD-04 |
| BR-10 | LMS-02 | Quote payoff as-of with expiry, settle confirmed obligations, close only after clearance. | Stale quote, pending receipt, unresolved collateral. | TBD-04/08 |
| BR-11 | LMS-03 | Amend/restructure with approved version and delta journal; write-off separate from legal discharge. | Original schedule accessible; no silent history changes. | TBD-04/05 |
| BR-12 | COL-02 REC-01/02 | Apply authorized contact and dispute rules, legal clearance before recovery, audited inventory and sale proceeds. | No automatic repossession based on DPD. | TBD-08 |
| BR-13 | INS-01/02/03 | Policy coverage, premium and endorsement effective dates; AP and claims reconciled. | Expired policy, refund duplicate, coverage change. | TBD-05/09 |
| BR-14 | PDC-01 | Track custody; un-cleared instrument not settled cash. | Bounce, cancel, withdraw, transit; approved compensation. | TBD-03/05/10 |
| BR-15 | COM-01 | Commission based on snapshot, vesting and approved payout. | Clawback on cancellation according to policy. | TBD-05/10 |
| BR-16 | ACC-01/02/03/04 | Atomic event+journal+outbox, balanced entries, period lock, repeatable close. | Crash, restart, late event, external GL failure. | TBD-05/13 |
| BR-17 | RPT-01/02 CMP-01/02 | Reports as-of from reconciled data; approved definitions; complaints, AML, rights case evidence. | Invalid file blocks export; legal hold prevents unauthorized purge. | TBD-07/08/12/13 |
| BR-18 | IAM-01/02 AUD-01 INT-01/02 | Every sensitive operation verifies identity, scope, permission, limit and audit; authorized adapters only. | Cross-office and replay rejected. | TBD-06/11/12 |

## Financial calculation candidates (TBD-02/03/04/05)
P = approved financed principal, n = number of regular periods, i = per-period rate. Principal composition (asset price minus DP plus financed fees/premiums), annual conversion, day-count convention, taxes, rounding and holiday rules all TBD. Never assume these are approved by client.
- Flat regular: principal each period P/n before rounding, interest P*i, payment sum. Example P=12,000,000, n=12, i=0.01 monthly: principal 1,000,000, interest 120,000, installment 1,120,000, total 13,440,000.
- Annuity regular: A=P*i/(1-(1+i)^(-n)); i=0 uses P/n. Interest = opening outstanding * i; principal = A-interest; final row absorbs residual under approved rounding. Not a regulator APR formula.
- Effective equal principal candidate: principal P/n, interest opening outstanding*i; payments decline. Odd periods, floating rate and calendar treatment TBD, not implemented by default.
- Zero-rate example: P=1,000,000 over 3 with demo round-to-rupiah/final residual = 333,333 + 333,333 + 333,334.
- Allocation example only: receipt 500,000, due interest 120,000, demo interest-first leaves 380,000 principal reduction, new principal 11,620,000. Actual hierarchy and waiver TBD. Receipt = allocated components + unapplied + refund if applicable. No hidden rounding loss.
- DPD candidate: max(0, business_date - oldest qualifying unpaid due date); if no qualifying overdue then zero. Eligibility, grace, holiday, minimum balance, NPF regulatory classification TBD.
- Payoff candidate component worksheet: principal outstanding + eligible accrued interest + approved fees/denda - approved credits/waivers. Timing and discounts TBD, no actual quote without policy.
- Restructure: snapshot old schedule, approved effective date, explicit capitalization/waiver/new principal and reconciliation bridge. Write-off is accounting event, not automatic legal forgiveness.

## Date, monetary and concurrency invariants
Use UTC timestamps plus business_date and effective/posting dates. IDR rounding policy explicit; decimal strings across API. Reject negative or non-finite amounts where not allowed. Principal sum equals financed principal. No double allocation. No silently reopened periods. Use idempotency key and canonical payload hash; same key/same payload returns original result, mismatch conflict. Transaction lock/version prevents lost update. Failed event rolls back all local effects. External unknown status reconciled before resend. Journal balanced per currency; posted history cannot be overwritten. Finance must independently approve all expected results before G3.
