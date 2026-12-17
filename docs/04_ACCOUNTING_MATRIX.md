# Accounting matrix | candidate only

SRS ACC-01–04 and financial invariants. All account aliases, event timing, accrual recognition, taxes, treatment of fee/discount, CKPN and COA mapping are **TBD-05/TBD-13**. Not an accounting policy. Illustrations assume IDR, simplified cases, no taxes and no prior accrual unless indicated. Require accountant approval on every row and effective date before enabling real posting.

| Event | Debit alias | Credit alias | Trigger / amount | Guard and reconciliation |
| --- | --- | --- | --- | --- |
| AC-01 funding | Financing receivable | Bank / supplier payable | Principal on approved recognition event | No double recognition if payable then bank paid |
| AC-02 settle supplier payable | Supplier payable | Bank | Confirmed cash settlement | Match bank reference to approved payable |
| AC-03 interest accrual | Accrued interest receivable | Interest income | Approved effective yield/recognition | Accrual run unique by contract/period |
| AC-04 receipt principal | Bank / cash clearing | Financing receivable | Principal allocation | Receipt and allocation reconciled |
| AC-05 receipt accrued interest | Bank / cash clearing | Accrued interest receivable | Interest allocated previously accrued | Do not recognize revenue again |
| AC-06 receipt unaccrued interest | Bank / cash clearing | Interest income | Only if accounting policy recognizes at receipt | Alternative to AC-05, never both |
| AC-07 unapplied funds | Bank / cash clearing | Unapplied receipts liability | Excess or unidentified receipt | Refund/reallocation checker |
| AC-08 apply suspense | Unapplied receipts liability | Receivable(s) / approved income | Approved allocation | Link original receipt; no second bank debit |
| AC-09 refund suspense | Unapplied receipts liability | Bank | Confirmed refund | Check available refundable balance |
| AC-10 fee receivable | Fee receivable | Fee income / deferred fee | Approved recognition basis | No assumption of immediate income |
| AC-11 penalty accrual | Penalty receivable | Penalty income / other approved alias | If recognition policy permits | Denda cap/waiver and reversals |
| AC-12 waiver | Approved expense / contra income | Relevant receivable | Approved waiver | No unauthorized write-off |
| AC-13 insurance premium payable | Insurance receivable / expense / other approved alias | Insurer payable | Approved premium treatment | Policy invoice and financed component reconciled |
| AC-14 insurer settlement | Insurer payable | Bank | Confirmed payment | Invoice matching |
| AC-15 commission accrual | Commission expense / deferred cost | Commission payable | Approved vesting | Snapshot commission policy |
| AC-16 commission payment | Commission payable | Bank | Confirmed payout | No duplicate payout |
| AC-17 PDC receipt | No GL cash movement candidate | No GL cash movement candidate | Custody event | Posting at clearing per approved rule |
| AC-18 PDC clear | Bank / clearing | Receivable or suspense | Confirmed cleared and allocated | Return/bounce uses approved reversal |
| AC-19 impairment | Impairment expense | Allowance for impairment | Approved model or imported result | CKPN staging version, reconcile contract/period |
| AC-20 write-off | Allowance / approved expense | Financing receivable | Approved write-off | Legal collection status separate |
| AC-21 recovery after write-off | Bank | Approved recovery income / receivable | Confirmed recovery | Legal and accounting approval |
| AC-22 auction proceeds | Bank | Proceeds clearing liability | Confirmed sale cash | Allocate costs/receivable/excess per approved rules |
| AC-23 auction allocation | Proceeds clearing liability | Receivable / approved payable / other | Approved allocation | Settlement bridge and customer rights |
| AC-24 restructure | TBD | TBD | Delta of approved old/new carrying amount | No generic journal; accountant specifies event |
| AC-25 payoff | Bank | Principal / accrued receivable / approved income | Confirmed allocation against valid quote | Closure only after clearance |
| AC-26 reversal | Original credits | Original debits | Exact compensating entries or approved correction | Link original event, prevent duplicate, current period rules |

## Posting contract
`financial_event(event_id, source_type, source_id, event_type, idempotency_key, payload_hash, business_date, effective_date, posting_date, policy_version, status)`; `journal_header(event_id UNIQUE, mapping_version, currency, period, reversal_of, posted_at)`; `journal_line(header_id, line_no, account_id, debit_decimal, credit_decimal, office_id, agreement_id?)`. Proposed names only. Line debit or credit strictly positive, not both. Sum debit=credit per header/currency. Use transaction service and DB constraints/validated posting procedure; cross-row balance verified at posting. No journal if financial event rollback. Outbox inserted in same transaction. External GL delivery deduplicates by event_id; pending/rejected integration visible, not treated as reconciled.

## Demo journal cases
- Disbursement Rp100,000,000: Dr financing receivable, Cr bank same amount, only if direct bank settlement and recognition coincide.
- Receipt Rp3,500,000: Dr bank 3,500,000; Cr receivable 2,500,000; Cr interest receivable 1,000,000 if already accrued (otherwise appropriate approved income treatment). Reverse with opposite lines, original retained.
- Trial balance: sum debit/credit, subledger principal bridge opening + recognition - principal receipts - write-offs ± approved adjustments = closing, compare bank statement, suspense and GL separately. Any unexplained difference blocks closing/cutover.

## Accounting sign-off worksheet
For each AC event: policy version, COA code, event timing, currency, tax, recognition, rounding, reversal, closed period behavior, example expected journal, approver, effective date. All rows currently TBD. Do not use demo aliases as production COA.
