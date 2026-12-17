# Data dictionary | reference vs target

Status: draft. Source facts below are extracted from `references/diagram_relasi_offline.html`, const DATA. No SQL executed. 209 unique tables, 577 unique table-column pairs, 371 distinct parent-column to child-column edges. `one` is original diagram flag, not verified cardinality. Types, nullability, defaults, non-key fields, indexes, triggers, actual constraints and composite key semantics remain TBD. No DDL generation from this inventory alone.

| Group | Tables | Edges |
| --- | --- | --- |
| core | 56 | 65 |
| asuransi | 78 | 105 |
| koleksi | 67 | 140 |
| pdc | 32 | 40 |
| survey | 26 | 38 |

## Conflicting key flags
| Table | Column | Observed |
| --- | --- | --- |
| AGRMNT_ACC_MNT | AGRMNT_ID | [('core', 1, 1), ('pdc', 1, 0)] |

## Relation endpoints not listed among visible columns
None across merged inventory. This does not prove DDL validity.

## Proposed target schema (not source facts)
Use PostgreSQL separate DB per client. Proposed UUID internal IDs, legacy keys as explicit mapping, `office_id` where office-owned, UTC timestamps and business_date DATE, money NUMERIC(24, 6) candidate and rate NUMERIC(24, 12) candidate, final currency quantization TBD-02. No float. Status via validated transition service. FK and deletion policy explicit; posted events restrict delete. Unique source event references, idempotency scope, and indexes reviewed by query plan. Encrypt sensitive identifiers and documents, hash only for approved matching. All actual field constraints are proposals requiring ADR.

| Owner | Proposed entities | Constraints / purpose |
| --- | --- | --- |
| iam | user, role, permission, user_office, approval_policy | unique identity subject; permission grants scoped; no password storage if OIDC |
| master | office, product, offering_version, holiday, supplier, bank_account | version immutable after publish; verified bank account |
| customer | customer, customer_personal, customer_company, address, kyc_case, document | dedup review; document hash/storage reference; legal hold |
| origination | application, application_revision, decision, survey_order, survey_result | application_version and decision references, assigned user |
| contract | agreement, agreement_version, asset, collateral_custody, installment | unique agreement number scope TBD; schedule version + installment_no unique |
| finance | financial_event, journal_header, journal_line, balance_projection, payment, allocation, unapplied_fund | event_ref unique; debit/credit balanced at posting; lock agreement; amount decimal |
| operations | disbursement, bank_statement_line, reconciliation_match, closing_run, outbox | external reference unique per provider, run checkpoint, outbox event id |
| collection | collection_case, activity, promise_to_pay, recovery_case, inventory, auction_sale | case history append-only; legal clearance reference |
| insurance | policy, policy_version, claim, insurer_invoice | effective period, coverage history, AP ref |
| compliance | complaint, aml_case, report_run, data_rights_case, audit_event | scoped immutable evidence, approval and export record |
| migration | legacy_id_map, staging_row, migration_exception, reconciliation_snapshot | source system + source key unique; immutable batch provenance |

## Complete source inventory
For each table, flags shown per group. PK/FK 1 = marked; 0 = not marked in that view. All types/constraints TBD. CSV companions include each edge and each field.

### ACC_MNT_SCHM
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ACC_MNT_SCHM_ID | core: 1/0 | TBD / TBD |

Edges: ACC_MNT_SCHM.ACC_MNT_SCHM_ID → AGRMNT_ACC_MNT.ACC_MNT_SCHM_ID.

### ACC_PAYABLE
Groups: core, asuransi, koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ACC_PAYABLE_ID | core: 1/0, asuransi: 1/0, koleksi: 1/0 | TBD / TBD |
| AGRMNT_ID | core: 0/1 | TBD / TBD |
| REF_ACC_PAYABLE_TYPE_ID | core: 0/1 | TBD / TBD |

Edges: ACC_PAYABLE.ACC_PAYABLE_ID → AGRMNT_COMMISSION.COMMISSION_PAYABLE_ID; REF_ACC_PAYABLE_TYPE.REF_ACC_PAYABLE_TYPE_ID → ACC_PAYABLE.REF_ACC_PAYABLE_TYPE_ID; AGRMNT.AGRMNT_ID → ACC_PAYABLE.AGRMNT_ID; ACC_PAYABLE.ACC_PAYABLE_ID → INS_ASSET_INSCO_H.ACC_PAYABLE_ID; ACC_PAYABLE.ACC_PAYABLE_ID → COLL_EXPENSE.EXPENSE_ACC_PAYABLE_ID; ACC_PAYABLE.ACC_PAYABLE_ID → COLL_EXPENSE.TAX_ACC_PAYABLE_ID.

### AGRMNT
Groups: core, asuransi, koleksi, pdc, survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | core: 1/0, asuransi: 1/0, koleksi: 1/0, pdc: 1/0, survey: 1/0 | TBD / TBD |
| APP_ID | core: 0/1 | TBD / TBD |
| CUST_ID | core: 0/1 | TBD / TBD |
| PROD_OFFERING_H_ID | core: 0/1 | TBD / TBD |
| REF_OFFICE_ID | core: 0/1 | TBD / TBD |

Edges: CUST.CUST_ID → AGRMNT.CUST_ID; REF_OFFICE.REF_OFFICE_ID → AGRMNT.REF_OFFICE_ID; APP.APP_ID → AGRMNT.APP_ID; PROD_OFFERING_H.PROD_OFFERING_H_ID → AGRMNT.PROD_OFFERING_H_ID; AGRMNT.AGRMNT_ID → AGRMNT_ASSET.AGRMNT_ID; AGRMNT.AGRMNT_ID → AGRMNT_GUARANTOR.AGRMNT_ID; AGRMNT.AGRMNT_ID → AGRMNT_TC.AGRMNT_ID; AGRMNT.AGRMNT_ID → AGRMNT_FEE.AGRMNT_ID; AGRMNT.AGRMNT_ID → INST_SCHDL.AGRMNT_ID; AGRMNT.AGRMNT_ID → AGRMNT_ACC_MNT.AGRMNT_ID; AGRMNT.AGRMNT_ID → AGRMNT_COMMISSION.AGRMNT_ID; AGRMNT.AGRMNT_ID → AGRMNT_INS.AGRMNT_ID; AGRMNT.AGRMNT_ID → COLL_AGRMNT.AGRMNT_ID; AGRMNT.AGRMNT_ID → ACC_PAYABLE.AGRMNT_ID; AGRMNT.AGRMNT_ID → INS_BILLING.AGRMNT_ID; AGRMNT.AGRMNT_ID → COLL_REMINDER.AGRMNT_ID; AGRMNT.AGRMNT_ID → COLL_REMINDING_LTR.AGRMNT_ID; AGRMNT.AGRMNT_ID → COLL_FOLLOW_UP_TELE_GREET.AGRMNT_ID; AGRMNT.AGRMNT_ID → COLL_BLOCK_HIST.AGRMNT_ID; AGRMNT.AGRMNT_ID → COLL_PDC_REQ.AGRMNT_ID; AGRMNT.AGRMNT_ID → RETURN_HANDLING.AGRMNT_ID.

### AGRMNT_ACC_MNT
Groups: core, pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ACC_MNT_SCHM_ID | core: 0/1 | TBD / TBD |
| AGRMNT_ID | core: 1/1, pdc: 1/0 | TBD / TBD |

Edges: AGRMNT.AGRMNT_ID → AGRMNT_ACC_MNT.AGRMNT_ID; ACC_MNT_SCHM.ACC_MNT_SCHM_ID → AGRMNT_ACC_MNT.ACC_MNT_SCHM_ID; AGRMNT_ACC_MNT.AGRMNT_ID → PAY_HIST_H.AGRMNT_ID; AGRMNT_ACC_MNT.AGRMNT_ID → CHARGE_RECEIVABLE.AGRMNT_ID; AGRMNT_ACC_MNT.AGRMNT_ID → WRITE_OFF_TRX.AGRMNT_ID; AGRMNT_ACC_MNT.AGRMNT_ID → AMENDMENT_HIST_TRX.AGRMNT_ID; AGRMNT_ACC_MNT.AGRMNT_ID → PDC_AGRMNT.AGRMNT_ID.

### AGRMNT_ASSET
Groups: core, asuransi, koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ASSET_ID | core: 1/0, asuransi: 1/0, koleksi: 1/0 | TBD / TBD |
| AGRMNT_ID | core: 0/1 | TBD / TBD |
| ASSET_MASTER_ID | core: 0/1 | TBD / TBD |

Edges: AGRMNT.AGRMNT_ID → AGRMNT_ASSET.AGRMNT_ID; ASSET_MASTER.ASSET_MASTER_ID → AGRMNT_ASSET.ASSET_MASTER_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → AGRMNT_ASSET_DOC.AGRMNT_ASSET_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → INS_ASSET_CUST.AGRMNT_ASSET_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → INS_ASSET_INSCO.AGRMNT_ASSET_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → INS_CLAIM_INV_IN.AGRMNT_ASSET_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → INS_CUST_ENDR.AGRMNT_ASSET_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → INS_INFO_ENDR.AGRMNT_ASSET_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → COLL_ACTIVITY_HIST.AGRMNT_ASSET_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → RAL.AGRMNT_ASSET_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → REPO_H.AGRMNT_ASSET_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → COLL_ASSET_RELEASE_H.AGRMNT_ASSET_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → CASE_ANALYSIS_FORM_D.AGRMNT_ASSET_ID.

### AGRMNT_ASSET_DOC
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ASSET_DOC_ID | core: 1/0 | TBD / TBD |
| AGRMNT_ASSET_ID | core: 0/1 | TBD / TBD |

Edges: AGRMNT_ASSET.AGRMNT_ASSET_ID → AGRMNT_ASSET_DOC.AGRMNT_ASSET_ID.

### AGRMNT_COMMISSION
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_COMMISSION_ID | core: 1/0 | TBD / TBD |
| AGRMNT_ID | core: 0/1 | TBD / TBD |
| COMMISSION_PAYABLE_ID | core: 0/1 | TBD / TBD |
| SUPPL_BRANCH_EMP_ID | core: 0/1 | TBD / TBD |
| SUPPL_BRANCH_ID | core: 0/1 | TBD / TBD |

Edges: AGRMNT.AGRMNT_ID → AGRMNT_COMMISSION.AGRMNT_ID; SUPPL_BRANCH.SUPPL_BRANCH_ID → AGRMNT_COMMISSION.SUPPL_BRANCH_ID; SUPPL_BRANCH_EMP.SUPPL_BRANCH_EMP_ID → AGRMNT_COMMISSION.SUPPL_BRANCH_EMP_ID; ACC_PAYABLE.ACC_PAYABLE_ID → AGRMNT_COMMISSION.COMMISSION_PAYABLE_ID.

### AGRMNT_FEE
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_FEE_ID | core: 1/0 | TBD / TBD |
| AGRMNT_ID | core: 0/1 | TBD / TBD |

Edges: AGRMNT.AGRMNT_ID → AGRMNT_FEE.AGRMNT_ID.

### AGRMNT_GUARANTOR
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_GUARANTOR_ID | core: 1/0 | TBD / TBD |
| AGRMNT_ID | core: 0/1 | TBD / TBD |
| CUST_ID | core: 0/1 | TBD / TBD |

Edges: CUST.CUST_ID → AGRMNT_GUARANTOR.CUST_ID; AGRMNT.AGRMNT_ID → AGRMNT_GUARANTOR.AGRMNT_ID.

### AGRMNT_INS
Groups: core, asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | core: 0/1, asuransi: 0/1 | TBD / TBD |
| AGRMNT_INS_ID | core: 1/0, asuransi: 1/0 | TBD / TBD |
| APP_ID | asuransi: 0/1 | TBD / TBD |

Edges: AGRMNT.AGRMNT_ID → AGRMNT_INS.AGRMNT_ID; AGRMNT_INS.AGRMNT_INS_ID → INS_ASSET_CUST.AGRMNT_INS_ID; APP.APP_ID → AGRMNT_INS.APP_ID; AGRMNT_INS.AGRMNT_INS_ID → INS_CUST_ENDR.AGRMNT_INS_ID.

### AGRMNT_TC
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | core: 0/1 | TBD / TBD |
| AGRMNT_TC_ID | core: 1/0 | TBD / TBD |

Edges: AGRMNT.AGRMNT_ID → AGRMNT_TC.AGRMNT_ID.

### AGRMNT_TRF_TRX
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_TRF_TRX_ID | survey: 1/0 | TBD / TBD |
| CUST_SRVY_ORDER_ID | survey: 0/1 | TBD / TBD |
| SPOUSE_SRVY_ORDER_ID | survey: 0/1 | TBD / TBD |

Edges: SRVY_ORDER.SRVY_ORDER_ID → AGRMNT_TRF_TRX.CUST_SRVY_ORDER_ID; SRVY_ORDER.SRVY_ORDER_ID → AGRMNT_TRF_TRX.SPOUSE_SRVY_ORDER_ID.

### AGRMNT_TRF_TRX_GUARANTOR
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_TRF_TRX_GUARANTOR_ID | survey: 1/0 | TBD / TBD |
| SRVY_ORDER_ID | survey: 0/1 | TBD / TBD |

Edges: SRVY_ORDER.SRVY_ORDER_ID → AGRMNT_TRF_TRX_GUARANTOR.SRVY_ORDER_ID.

### AMENDMENT_HIST_TRX
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | core: 0/1 | TBD / TBD |
| AMENDMENT_HIST_TRX_ID | core: 1/0 | TBD / TBD |

Edges: AGRMNT_ACC_MNT.AGRMNT_ID → AMENDMENT_HIST_TRX.AGRMNT_ID.

### APP
Groups: core, asuransi, survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| APP_ID | core: 1/0, asuransi: 1/0, survey: 1/0 | TBD / TBD |
| CUST_ID | core: 0/1 | TBD / TBD |
| NEW_APP_SRVY_ORDER_ID | survey: 0/1 | TBD / TBD |
| PROD_OFFERING_H_ID | core: 0/1 | TBD / TBD |
| REF_CURR_ID | core: 0/1 | TBD / TBD |
| REF_OFFICE_ID | core: 0/1 | TBD / TBD |

Edges: CUST.CUST_ID → APP.CUST_ID; REF_CURR.REF_CURR_ID → APP.REF_CURR_ID; REF_OFFICE.REF_OFFICE_ID → APP.REF_OFFICE_ID; APP.APP_ID → AGRMNT.APP_ID; APP.APP_ID → APP_FEE.APP_ID; APP.APP_ID → APP_TC.APP_ID; APP.APP_ID → APP_COMMISSION.APP_ID; PROD_OFFERING_H.PROD_OFFERING_H_ID → APP.PROD_OFFERING_H_ID; APP.APP_ID → AGRMNT_INS.APP_ID; APP.APP_ID → APP_INS.APP_ID; APP.APP_ID → INSCO_DISTRIBUTION_HIST.APP_ID; SRVY_ORDER.SRVY_ORDER_ID → APP.NEW_APP_SRVY_ORDER_ID; APP.APP_ID → RETURN_HANDLING.APP_ID.

### APP_COMMISSION
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| APP_COMMISSION_ID | core: 1/0 | TBD / TBD |
| APP_ID | core: 0/1 | TBD / TBD |

Edges: APP.APP_ID → APP_COMMISSION.APP_ID.

### APP_FEE
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| APP_FEE_ID | core: 1/0 | TBD / TBD |
| APP_ID | core: 0/1 | TBD / TBD |

Edges: APP.APP_ID → APP_FEE.APP_ID.

### APP_INS
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| APP_ID | asuransi: 0/1 | TBD / TBD |
| APP_INS_ID | asuransi: 1/0 | TBD / TBD |

Edges: APP.APP_ID → APP_INS.APP_ID; APP_INS.APP_INS_ID → INS_ASSET_CUST.APP_INS_ID.

### APP_INS_REFUND
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| APP_INS_REFUND_ID | asuransi: 1/0 | TBD / TBD |
| INS_ASSET_CUST_H_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_ASSET_CUST_H.INS_ASSET_CUST_H_ID → APP_INS_REFUND.INS_ASSET_CUST_H_ID.

### APP_TC
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| APP_ID | core: 0/1 | TBD / TBD |
| APP_TC_ID | core: 1/0 | TBD / TBD |

Edges: APP.APP_ID → APP_TC.APP_ID.

### ASSET_ACCESSORY
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ASSET_ACCESSORY_ID | asuransi: 1/0 | TBD / TBD |

Edges: ASSET_ACCESSORY.ASSET_ACCESSORY_ID → INS_ASSET_CUST_ACCESSORY.ASSET_ACCESSORY_ID; ASSET_ACCESSORY.ASSET_ACCESSORY_ID → INS_POLICY_ACCESSORY_CHKLST.ASSET_ACCESSORY_ID.

### ASSET_ATTR
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ASSET_ATTR_ID | asuransi: 1/0 | TBD / TBD |

Edges: ASSET_ATTR.ASSET_ATTR_ID → INS_POLICY_ATTR_CHKLST.ASSET_ATTR_ID.

### ASSET_CATEGORY
Groups: core, koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ASSET_CATEGORY_ID | core: 1/0, koleksi: 1/0 | TBD / TBD |
| ASSET_TYPE_ID | core: 0/1 | TBD / TBD |

Edges: ASSET_TYPE.ASSET_TYPE_ID → ASSET_CATEGORY.ASSET_TYPE_ID; ASSET_CATEGORY.ASSET_CATEGORY_ID → ASSET_MASTER.ASSET_CATEGORY_ID; ASSET_CATEGORY.ASSET_CATEGORY_ID → COLL_ASSET_CHECK_LIST.ASSET_CATEGORY_ID.

### ASSET_MASTER
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ASSET_CATEGORY_ID | core: 0/1 | TBD / TBD |
| ASSET_MASTER_ID | core: 1/0 | TBD / TBD |

Edges: ASSET_CATEGORY.ASSET_CATEGORY_ID → ASSET_MASTER.ASSET_CATEGORY_ID; ASSET_MASTER.ASSET_MASTER_ID → AGRMNT_ASSET.ASSET_MASTER_ID.

### ASSET_TYPE
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ASSET_TYPE_ID | core: 1/0 | TBD / TBD |

Edges: ASSET_TYPE.ASSET_TYPE_ID → ASSET_CATEGORY.ASSET_TYPE_ID.

### AUCTION_COY
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AUCTION_COY_ID | koleksi: 1/0 | TBD / TBD |

Edges: AUCTION_COY.AUCTION_COY_ID → INV_AUCTION_ACT.AUCTION_COY_ID.

### CASE_ANALYSIS_FORM_D
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ASSET_ID | koleksi: 0/1 | TBD / TBD |
| CASE_ANALYSIS_FORM_D_ID | koleksi: 1/0 | TBD / TBD |
| CASE_ANALYSIS_FORM_H_ID | koleksi: 0/1 | TBD / TBD |

Edges: CASE_ANALYSIS_FORM_H.CASE_ANALYSIS_FORM_H_ID → CASE_ANALYSIS_FORM_D.CASE_ANALYSIS_FORM_H_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → CASE_ANALYSIS_FORM_D.AGRMNT_ASSET_ID.

### CASE_ANALYSIS_FORM_H
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CASE_ANALYSIS_FORM_H_ID | koleksi: 1/0 | TBD / TBD |
| COLL_AGRMNT_ID | koleksi: 0/1 | TBD / TBD |
| COLL_GRP_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_AGRMNT.COLL_AGRMNT_ID → CASE_ANALYSIS_FORM_H.COLL_AGRMNT_ID; COLL_GRP.COLL_GRP_ID → CASE_ANALYSIS_FORM_H.COLL_GRP_ID; CASE_ANALYSIS_FORM_H.CASE_ANALYSIS_FORM_H_ID → CASE_ANALYSIS_FORM_D.CASE_ANALYSIS_FORM_H_ID.

### CASH_BANK_H_TRX
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CASH_BANK_H_TRX_ID | core: 1/0 | TBD / TBD |

Edges: CASH_BANK_H_TRX.CASH_BANK_H_TRX_ID → PAY_HIST_H.CASH_BANK_H_TRX_ID.

### CENTER_GRP
Groups: koleksi, survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CENTER_GRP_ID | koleksi: 1/0, survey: 1/0 | TBD / TBD |
| CENTER_GRP_TYPE_ID | survey: 0/1 | TBD / TBD |

Edges: CENTER_GRP.CENTER_GRP_ID → COLL_GRP.CENTER_GRP_ID; CENTER_GRP_TYPE.CENTER_GRP_TYPE_ID → CENTER_GRP.CENTER_GRP_TYPE_ID; CENTER_GRP.CENTER_GRP_ID → CENTER_GRP_OFFICE_MBR.CENTER_GRP_ID; CENTER_GRP.CENTER_GRP_ID → SURVEYOR_SCHM.CENTER_GRP_ID.

### CENTER_GRP_OFFICE_MBR
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CENTER_GRP_ID | survey: 0/1 | TBD / TBD |
| CENTER_GRP_OFFICE_MBR_ID | survey: 1/0 | TBD / TBD |
| REF_OFFICE_ID | survey: 0/1 | TBD / TBD |

Edges: CENTER_GRP.CENTER_GRP_ID → CENTER_GRP_OFFICE_MBR.CENTER_GRP_ID; REF_OFFICE.REF_OFFICE_ID → CENTER_GRP_OFFICE_MBR.REF_OFFICE_ID.

### CENTER_GRP_TYPE
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CENTER_GRP_TYPE_ID | survey: 1/0 | TBD / TBD |

Edges: CENTER_GRP_TYPE.CENTER_GRP_TYPE_ID → CENTER_GRP.CENTER_GRP_TYPE_ID.

### CHARGE_RECEIVABLE
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | core: 0/1 | TBD / TBD |
| CHARGE_RECEIVABLE_ID | core: 1/0 | TBD / TBD |

Edges: AGRMNT_ACC_MNT.AGRMNT_ID → CHARGE_RECEIVABLE.AGRMNT_ID.

### CHARGE_RECEIVABLE_TRX
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CHARGE_RECEIVABLE_TRX_ID | koleksi: 1/0 | TBD / TBD |

Edges: CHARGE_RECEIVABLE_TRX.CHARGE_RECEIVABLE_TRX_ID → COLL_EXPENSE.CHARGE_RECEIVABLE_TRX_ID.

### CHG_INV_EXPECTED_DT_HIST
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CHG_INV_EXPECTED_DT_HIST_ID | koleksi: 1/0 | TBD / TBD |
| REPO_H_ID | koleksi: 0/1 | TBD / TBD |

Edges: REPO_H.REPO_H_ID → CHG_INV_EXPECTED_DT_HIST.REPO_H_ID.

### COLLECTOR
Groups: core, koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLLECTOR_ID | core: 1/0, koleksi: 1/0 | TBD / TBD |
| COLL_TYPE_ID | koleksi: 0/1 | TBD / TBD |
| REF_USER_ID | core: 0/1, koleksi: 0/1 | TBD / TBD |
| SUPERVISOR_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLLECTOR.COLLECTOR_ID → COLL_AGRMNT.CURRENT_COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → COLL_GRP_COLLECTOR.COLLECTOR_ID; REF_USER.REF_USER_ID → COLLECTOR.REF_USER_ID; COLLECTOR.COLLECTOR_ID → COLL_AGRMNT.PREV_COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → COLL_ACTIVITY_HIST.CURR_COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → COLL_ACTIVITY_HIST.PREV_COLLECTOR_ID; COLL_TYPE.COLL_TYPE_ID → COLLECTOR.COLL_TYPE_ID; COLLECTOR.COLLECTOR_ID → COLLECTOR.SUPERVISOR_ID; COLLECTOR.COLLECTOR_ID → COLLECTOR_ASSISTANT.COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → COLLECTOR_ASSISTANT.ASSISTANT_ID; COLLECTOR.COLLECTOR_ID → COLLECTOR_BUCKET.COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → EXTERNAL_COLLECTOR.COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → COLL_REMINDER.CURR_COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → COLL_REMINDER.PREV_COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → COLL_WARN_LTR.COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → REM_DEAL_TRX.DEAL_BY_COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → RAL.COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → RAL_CHG_EXECUTOR_HIST.NEW_COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → RAL_CHG_EXECUTOR_HIST.OLD_COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → RAL_HIST.COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → REPO_H.COLLECTOR_ID.

### COLLECTOR_ACTIVITY_HIST
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLLECTOR_ACTIVITY_HIST_ID | koleksi: 1/0 | TBD / TBD |
| COLL_AGRMNT_ID | koleksi: 0/1 | TBD / TBD |
| COLL_BUCKET_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_AGRMNT.COLL_AGRMNT_ID → COLLECTOR_ACTIVITY_HIST.COLL_AGRMNT_ID; COLL_BUCKET.COLL_BUCKET_ID → COLLECTOR_ACTIVITY_HIST.COLL_BUCKET_ID.

### COLLECTOR_ASSISTANT
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ASSISTANT_ID | koleksi: 0/1 | TBD / TBD |
| COLLECTOR_ASSISTANT_ID | koleksi: 1/0 | TBD / TBD |
| COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLLECTOR.COLLECTOR_ID → COLLECTOR_ASSISTANT.COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → COLLECTOR_ASSISTANT.ASSISTANT_ID.

### COLLECTOR_BUCKET
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLLECTOR_BUCKET_ID | koleksi: 1/0 | TBD / TBD |
| COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| COLL_BUCKET_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLLECTOR.COLLECTOR_ID → COLLECTOR_BUCKET.COLLECTOR_ID; COLL_BUCKET.COLL_BUCKET_ID → COLLECTOR_BUCKET.COLL_BUCKET_ID.

### COLL_ACTION
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_ACTION_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLL_ACTION.COLL_ACTION_ID → COLL_AGRMNT.LAST_COLL_ACTION_ID; COLL_ACTION.COLL_ACTION_ID → COLL_AGRMNT.NEXT_PLAN_COLL_ACTION_ID; COLL_ACTION.COLL_ACTION_ID → COLL_ACTIVITY_HIST.COLL_ACTION_ID; COLL_ACTION.COLL_ACTION_ID → COLL_ACTIVITY_HIST.NEXT_PLAN_COLL_ACTION_ID; COLL_ACTION.COLL_ACTION_ID → FIELD_COLL_PLAN_HIST.NEXT_PLAN_COLL_ACTION_ID; COLL_ACTION.COLL_ACTION_ID → COLL_RESULT.COLL_ACTION_ID; COLL_ACTION.COLL_ACTION_ID → COLL_FOLLOW_UP_TELE_GREET.COLL_ACTION_ID.

### COLL_ACTIVITY_HIST
Groups: core, koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ASSET_ID | koleksi: 0/1 | TBD / TBD |
| COLL_ACTION_ID | koleksi: 0/1 | TBD / TBD |
| COLL_ACTIVITY_HIST_ID | core: 1/0, koleksi: 1/0 | TBD / TBD |
| COLL_AGRMNT_ID | core: 0/1, koleksi: 0/1 | TBD / TBD |
| COLL_CASE_ID | koleksi: 0/1 | TBD / TBD |
| COLL_PROMISE_TO_PAY_HIST_ID | koleksi: 0/1 | TBD / TBD |
| COLL_RESULT_ID | koleksi: 0/1 | TBD / TBD |
| COLL_TYPE_ID | koleksi: 0/1 | TBD / TBD |
| CURR_COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| CURR_COLL_BUCKET_ID | koleksi: 0/1 | TBD / TBD |
| CURR_COLL_GRP_ID | koleksi: 0/1 | TBD / TBD |
| ESCALATE_TO_COLL_BUCKET_ID | koleksi: 0/1 | TBD / TBD |
| INV_AUCTION_ACT_ID | koleksi: 0/1 | TBD / TBD |
| INV_SELLING_TRX_H_ID | koleksi: 0/1 | TBD / TBD |
| NEW_COLL_GRP_ID | koleksi: 0/1 | TBD / TBD |
| NEXT_PLAN_COLL_ACTION_ID | koleksi: 0/1 | TBD / TBD |
| PREV_COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| RAL_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_AGRMNT.COLL_AGRMNT_ID → COLL_ACTIVITY_HIST.COLL_AGRMNT_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → COLL_ACTIVITY_HIST.AGRMNT_ASSET_ID; COLL_ACTION.COLL_ACTION_ID → COLL_ACTIVITY_HIST.COLL_ACTION_ID; COLL_ACTION.COLL_ACTION_ID → COLL_ACTIVITY_HIST.NEXT_PLAN_COLL_ACTION_ID; COLL_RESULT.COLL_RESULT_ID → COLL_ACTIVITY_HIST.COLL_RESULT_ID; COLL_BUCKET.COLL_BUCKET_ID → COLL_ACTIVITY_HIST.CURR_COLL_BUCKET_ID; COLL_BUCKET.COLL_BUCKET_ID → COLL_ACTIVITY_HIST.ESCALATE_TO_COLL_BUCKET_ID; COLL_CASE.COLL_CASE_ID → COLL_ACTIVITY_HIST.COLL_CASE_ID; COLL_GRP.COLL_GRP_ID → COLL_ACTIVITY_HIST.CURR_COLL_GRP_ID; COLL_GRP.COLL_GRP_ID → COLL_ACTIVITY_HIST.NEW_COLL_GRP_ID; COLL_TYPE.COLL_TYPE_ID → COLL_ACTIVITY_HIST.COLL_TYPE_ID; COLLECTOR.COLLECTOR_ID → COLL_ACTIVITY_HIST.CURR_COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → COLL_ACTIVITY_HIST.PREV_COLLECTOR_ID; RAL.RAL_ID → COLL_ACTIVITY_HIST.RAL_ID; INV_AUCTION_ACT.INV_AUCTION_ACT_ID → COLL_ACTIVITY_HIST.INV_AUCTION_ACT_ID; INV_SELLING_TRX_H.INV_SELLING_TRX_H_ID → COLL_ACTIVITY_HIST.INV_SELLING_TRX_H_ID; COLL_PROMISE_TO_PAY_HIST.COLL_PROMISE_TO_PAY_HIST_ID → COLL_ACTIVITY_HIST.COLL_PROMISE_TO_PAY_HIST_ID.

### COLL_AGRMNT
Groups: core, koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | core: 0/1, koleksi: 0/1 | TBD / TBD |
| COLL_AGRMNT_ID | core: 1/0, koleksi: 1/0 | TBD / TBD |
| COLL_BUCKET_ID | core: 0/1, koleksi: 0/1 | TBD / TBD |
| COLL_CASE_ID | koleksi: 0/1 | TBD / TBD |
| COLL_GRP_ID | core: 0/1, koleksi: 0/1 | TBD / TBD |
| COLL_SCHM_ID | koleksi: 0/1 | TBD / TBD |
| COLL_TYPE_ID | koleksi: 0/1 | TBD / TBD |
| COLL_ZIPCODE_AREA_H_ID | koleksi: 0/1 | TBD / TBD |
| CURRENT_COLLECTOR_ID | core: 0/1, koleksi: 0/1 | TBD / TBD |
| CUST_ID | koleksi: 0/1 | TBD / TBD |
| INV_EXEC_REF_USER_ID | koleksi: 0/1 | TBD / TBD |
| LAST_COLL_ACTION_ID | koleksi: 0/1 | TBD / TBD |
| LAST_COLL_RESULT_ID | koleksi: 0/1 | TBD / TBD |
| LAST_REF_WOP_CODE | koleksi: 0/1 | TBD / TBD |
| NEXT_PLAN_COLL_ACTION_ID | koleksi: 0/1 | TBD / TBD |
| PREV_COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| REF_CURR_ID | koleksi: 0/1 | TBD / TBD |
| REF_OFFICE_ID | koleksi: 0/1 | TBD / TBD |

Edges: AGRMNT.AGRMNT_ID → COLL_AGRMNT.AGRMNT_ID; COLL_AGRMNT.COLL_AGRMNT_ID → COLL_ACTIVITY_HIST.COLL_AGRMNT_ID; COLLECTOR.COLLECTOR_ID → COLL_AGRMNT.CURRENT_COLLECTOR_ID; COLL_GRP.COLL_GRP_ID → COLL_AGRMNT.COLL_GRP_ID; COLL_BUCKET.COLL_BUCKET_ID → COLL_AGRMNT.COLL_BUCKET_ID; COLL_AGRMNT.COLL_AGRMNT_ID → RAL.COLL_AGRMNT_ID; CUST.CUST_ID → COLL_AGRMNT.CUST_ID; REF_CURR.REF_CURR_ID → COLL_AGRMNT.REF_CURR_ID; REF_OFFICE.REF_OFFICE_ID → COLL_AGRMNT.REF_OFFICE_ID; REF_USER.REF_USER_ID → COLL_AGRMNT.INV_EXEC_REF_USER_ID; REF_WOP.REF_WOP_CODE → COLL_AGRMNT.LAST_REF_WOP_CODE; COLL_ACTION.COLL_ACTION_ID → COLL_AGRMNT.LAST_COLL_ACTION_ID; COLL_ACTION.COLL_ACTION_ID → COLL_AGRMNT.NEXT_PLAN_COLL_ACTION_ID; COLL_RESULT.COLL_RESULT_ID → COLL_AGRMNT.LAST_COLL_RESULT_ID; COLL_CASE.COLL_CASE_ID → COLL_AGRMNT.COLL_CASE_ID; COLL_SCHM.COLL_SCHM_ID → COLL_AGRMNT.COLL_SCHM_ID; COLL_TYPE.COLL_TYPE_ID → COLL_AGRMNT.COLL_TYPE_ID; COLL_ZIPCODE_AREA_H.COLL_ZIPCODE_AREA_H_ID → COLL_AGRMNT.COLL_ZIPCODE_AREA_H_ID; COLLECTOR.COLLECTOR_ID → COLL_AGRMNT.PREV_COLLECTOR_ID; COLL_AGRMNT.COLL_AGRMNT_ID → COLL_PROMISE_TO_PAY_HIST.COLL_AGRMNT_ID; COLL_AGRMNT.COLL_AGRMNT_ID → FIELD_COLL_PLAN_HIST.COLL_AGRMNT_ID; COLL_AGRMNT.COLL_AGRMNT_ID → COLLECTOR_ACTIVITY_HIST.COLL_AGRMNT_ID; COLL_AGRMNT.COLL_AGRMNT_ID → CONTINUE_CREDIT.COLL_AGRMNT_ID; COLL_AGRMNT.COLL_AGRMNT_ID → REM_DEAL_TRX.COLL_AGRMNT_ID; COLL_AGRMNT.COLL_AGRMNT_ID → COLL_EXPENSE.COLL_AGRMNT_ID; COLL_AGRMNT.COLL_AGRMNT_ID → REPO_H.COLL_AGRMNT_ID; COLL_AGRMNT.COLL_AGRMNT_ID → COLL_ASSET_RELEASE_H.COLL_AGRMNT_ID; COLL_AGRMNT.COLL_AGRMNT_ID → INVENTORY.COLL_AGRMNT_ID; COLL_AGRMNT.COLL_AGRMNT_ID → CASE_ANALYSIS_FORM_H.COLL_AGRMNT_ID.

### COLL_ASSET_CHECK_LIST
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ASSET_CATEGORY_ID | koleksi: 0/1 | TBD / TBD |
| COLL_ASSET_CHECK_LIST_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLL_ASSET_CHECK_LIST.COLL_ASSET_CHECK_LIST_ID → REPO_D.COLL_ASSET_CHECK_LIST_ID; ASSET_CATEGORY.ASSET_CATEGORY_ID → COLL_ASSET_CHECK_LIST.ASSET_CATEGORY_ID.

### COLL_ASSET_RELEASE_D
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_ASSET_RELEASE_D_ID | koleksi: 1/0 | TBD / TBD |
| COLL_ASSET_RELEASE_H_ID | koleksi: 0/1 | TBD / TBD |
| REPO_D_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_ASSET_RELEASE_H.COLL_ASSET_RELEASE_H_ID → COLL_ASSET_RELEASE_D.COLL_ASSET_RELEASE_H_ID; REPO_D.REPO_D_ID → COLL_ASSET_RELEASE_D.REPO_D_ID.

### COLL_ASSET_RELEASE_H
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ASSET_ID | koleksi: 0/1 | TBD / TBD |
| COLL_AGRMNT_ID | koleksi: 0/1 | TBD / TBD |
| COLL_ASSET_RELEASE_H_ID | koleksi: 1/0 | TBD / TBD |
| RELEASE_BY_REF_USER_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_ASSET_RELEASE_H.COLL_ASSET_RELEASE_H_ID → COLL_ASSET_RELEASE_D.COLL_ASSET_RELEASE_H_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → COLL_ASSET_RELEASE_H.AGRMNT_ASSET_ID; COLL_AGRMNT.COLL_AGRMNT_ID → COLL_ASSET_RELEASE_H.COLL_AGRMNT_ID; REF_USER.REF_USER_ID → COLL_ASSET_RELEASE_H.RELEASE_BY_REF_USER_ID.

### COLL_BLOCK_HIST
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | koleksi: 0/1 | TBD / TBD |
| COLL_BLOCK_HIST_ID | koleksi: 1/0 | TBD / TBD |
| REF_USER_ID | koleksi: 0/1 | TBD / TBD |

Edges: AGRMNT.AGRMNT_ID → COLL_BLOCK_HIST.AGRMNT_ID; REF_USER.REF_USER_ID → COLL_BLOCK_HIST.REF_USER_ID.

### COLL_BUCKET
Groups: core, koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_BUCKET_ID | core: 1/0, koleksi: 1/0 | TBD / TBD |
| COLL_TYPE_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_BUCKET.COLL_BUCKET_ID → COLL_AGRMNT.COLL_BUCKET_ID; COLL_BUCKET.COLL_BUCKET_ID → COLL_ACTIVITY_HIST.CURR_COLL_BUCKET_ID; COLL_BUCKET.COLL_BUCKET_ID → COLL_ACTIVITY_HIST.ESCALATE_TO_COLL_BUCKET_ID; COLL_BUCKET.COLL_BUCKET_ID → COLLECTOR_ACTIVITY_HIST.COLL_BUCKET_ID; COLL_TYPE.COLL_TYPE_ID → COLL_BUCKET.COLL_TYPE_ID; COLL_BUCKET.COLL_BUCKET_ID → COLL_SCHM_BUCKET.COLL_BUCKET_ID; COLL_BUCKET.COLL_BUCKET_ID → COLLECTOR_BUCKET.COLL_BUCKET_ID; COLL_BUCKET.COLL_BUCKET_ID → COLL_FOLLOW_UP_TELE_GREET.COLL_BUCKET_ID.

### COLL_CASE
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_CASE_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLL_CASE.COLL_CASE_ID → COLL_AGRMNT.COLL_CASE_ID; COLL_CASE.COLL_CASE_ID → COLL_ACTIVITY_HIST.COLL_CASE_ID.

### COLL_EXPENSE
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CHARGE_RECEIVABLE_TRX_ID | koleksi: 0/1 | TBD / TBD |
| COLL_AGRMNT_ID | koleksi: 0/1 | TBD / TBD |
| COLL_EXPENSE_ID | koleksi: 1/0 | TBD / TBD |
| COLL_GRP_ID | koleksi: 0/1 | TBD / TBD |
| EXPENSE_ACC_PAYABLE_ID | koleksi: 0/1 | TBD / TBD |
| REQ_BY_REF_USER_ID | koleksi: 0/1 | TBD / TBD |
| REQ_REF_REASON_ID | koleksi: 0/1 | TBD / TBD |
| REVERSE_BY_REF_USER_ID | koleksi: 0/1 | TBD / TBD |
| REVERSE_REF_REASON_ID | koleksi: 0/1 | TBD / TBD |
| TAX_ACC_PAYABLE_ID | koleksi: 0/1 | TBD / TBD |
| TRF_TO_REF_BANK_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_AGRMNT.COLL_AGRMNT_ID → COLL_EXPENSE.COLL_AGRMNT_ID; COLL_GRP.COLL_GRP_ID → COLL_EXPENSE.COLL_GRP_ID; ACC_PAYABLE.ACC_PAYABLE_ID → COLL_EXPENSE.EXPENSE_ACC_PAYABLE_ID; ACC_PAYABLE.ACC_PAYABLE_ID → COLL_EXPENSE.TAX_ACC_PAYABLE_ID; CHARGE_RECEIVABLE_TRX.CHARGE_RECEIVABLE_TRX_ID → COLL_EXPENSE.CHARGE_RECEIVABLE_TRX_ID; REF_BANK.REF_BANK_ID → COLL_EXPENSE.TRF_TO_REF_BANK_ID; REF_REASON.REF_REASON_ID → COLL_EXPENSE.REQ_REF_REASON_ID; REF_REASON.REF_REASON_ID → COLL_EXPENSE.REVERSE_REF_REASON_ID; REF_USER.REF_USER_ID → COLL_EXPENSE.REQ_BY_REF_USER_ID; REF_USER.REF_USER_ID → COLL_EXPENSE.REVERSE_BY_REF_USER_ID.

### COLL_FOLLOW_UP_TELE_GREET
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | koleksi: 0/1 | TBD / TBD |
| COLL_ACTION_ID | koleksi: 0/1 | TBD / TBD |
| COLL_BUCKET_ID | koleksi: 0/1 | TBD / TBD |
| COLL_FOLLOW_UP_TELE_GREET_ID | koleksi: 1/0 | TBD / TBD |
| COLL_GRP_ID | koleksi: 0/1 | TBD / TBD |
| COLL_RESULT_ID | koleksi: 0/1 | TBD / TBD |

Edges: AGRMNT.AGRMNT_ID → COLL_FOLLOW_UP_TELE_GREET.AGRMNT_ID; COLL_ACTION.COLL_ACTION_ID → COLL_FOLLOW_UP_TELE_GREET.COLL_ACTION_ID; COLL_BUCKET.COLL_BUCKET_ID → COLL_FOLLOW_UP_TELE_GREET.COLL_BUCKET_ID; COLL_GRP.COLL_GRP_ID → COLL_FOLLOW_UP_TELE_GREET.COLL_GRP_ID; COLL_RESULT.COLL_RESULT_ID → COLL_FOLLOW_UP_TELE_GREET.COLL_RESULT_ID.

### COLL_GRP
Groups: core, koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CENTER_GRP_ID | koleksi: 0/1 | TBD / TBD |
| COLL_GRP_ID | core: 1/0, koleksi: 1/0 | TBD / TBD |
| GRP_HEAD_REF_EMP_ID | koleksi: 0/1 | TBD / TBD |
| REF_ZIPCODE_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_GRP.COLL_GRP_ID → COLL_AGRMNT.COLL_GRP_ID; COLL_GRP.COLL_GRP_ID → COLL_GRP_COLLECTOR.COLL_GRP_ID; COLL_GRP.COLL_GRP_ID → COLL_ACTIVITY_HIST.CURR_COLL_GRP_ID; COLL_GRP.COLL_GRP_ID → COLL_ACTIVITY_HIST.NEW_COLL_GRP_ID; CENTER_GRP.CENTER_GRP_ID → COLL_GRP.CENTER_GRP_ID; REF_EMP.REF_EMP_ID → COLL_GRP.GRP_HEAD_REF_EMP_ID; REF_ZIPCODE.REF_ZIPCODE_ID → COLL_GRP.REF_ZIPCODE_ID; COLL_GRP.COLL_GRP_ID → FIELD_COLL_GRP_OFFICE.COLL_GRP_ID; COLL_GRP.COLL_GRP_ID → DESK_COLL_GRP_OFFICE.COLL_GRP_ID; COLL_GRP.COLL_GRP_ID → COLL_REMINDER.COLL_GRP_ID; COLL_GRP.COLL_GRP_ID → COLL_FOLLOW_UP_TELE_GREET.COLL_GRP_ID; COLL_GRP.COLL_GRP_ID → REM_DEAL_TRX.COLL_GRP_ID; COLL_GRP.COLL_GRP_ID → COLL_EXPENSE.COLL_GRP_ID; COLL_GRP.COLL_GRP_ID → RAL.COLL_GRP_ID; COLL_GRP.COLL_GRP_ID → REPO_H.COLL_GRP_ID; COLL_GRP.COLL_GRP_ID → CASE_ANALYSIS_FORM_H.COLL_GRP_ID.

### COLL_GRP_COLLECTOR
Groups: core, koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLLECTOR_ID | core: 0/1, koleksi: 0/1 | TBD / TBD |
| COLL_GRP_COLLECTOR_ID | core: 1/0, koleksi: 1/0 | TBD / TBD |
| COLL_GRP_ID | core: 0/1, koleksi: 0/1 | TBD / TBD |

Edges: COLL_GRP.COLL_GRP_ID → COLL_GRP_COLLECTOR.COLL_GRP_ID; COLLECTOR.COLLECTOR_ID → COLL_GRP_COLLECTOR.COLLECTOR_ID.

### COLL_PDC_REQ
Groups: koleksi, pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | koleksi: 0/1, pdc: 0/1 | TBD / TBD |
| COLL_PDC_REQ_ID | koleksi: 1/0, pdc: 1/0 | TBD / TBD |
| PRINTED_BY_REF_USER_ID | pdc: 0/1 | TBD / TBD |

Edges: AGRMNT.AGRMNT_ID → COLL_PDC_REQ.AGRMNT_ID; REF_USER.REF_USER_ID → COLL_PDC_REQ.PRINTED_BY_REF_USER_ID.

### COLL_PROMISE_TO_PAY_HIST
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_AGRMNT_ID | koleksi: 0/1 | TBD / TBD |
| COLL_PROMISE_TO_PAY_HIST_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLL_PROMISE_TO_PAY_HIST.COLL_PROMISE_TO_PAY_HIST_ID → COLL_ACTIVITY_HIST.COLL_PROMISE_TO_PAY_HIST_ID; COLL_AGRMNT.COLL_AGRMNT_ID → COLL_PROMISE_TO_PAY_HIST.COLL_AGRMNT_ID.

### COLL_REMINDER
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | koleksi: 0/1 | TBD / TBD |
| CALL_REMIND_BY_REF_USER_ID | koleksi: 0/1 | TBD / TBD |
| COLL_GRP_ID | koleksi: 0/1 | TBD / TBD |
| COLL_REMINDER_ID | koleksi: 1/0 | TBD / TBD |
| CURR_COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| CUST_ID | koleksi: 0/1 | TBD / TBD |
| PREV_COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| PRINTED_BY_REF_USER_ID | koleksi: 0/1 | TBD / TBD |
| REF_OFFICE_ID | koleksi: 0/1 | TBD / TBD |

Edges: AGRMNT.AGRMNT_ID → COLL_REMINDER.AGRMNT_ID; COLL_GRP.COLL_GRP_ID → COLL_REMINDER.COLL_GRP_ID; COLLECTOR.COLLECTOR_ID → COLL_REMINDER.CURR_COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → COLL_REMINDER.PREV_COLLECTOR_ID; CUST.CUST_ID → COLL_REMINDER.CUST_ID; REF_OFFICE.REF_OFFICE_ID → COLL_REMINDER.REF_OFFICE_ID; REF_USER.REF_USER_ID → COLL_REMINDER.PRINTED_BY_REF_USER_ID; REF_USER.REF_USER_ID → COLL_REMINDER.CALL_REMIND_BY_REF_USER_ID.

### COLL_REMINDING_LTR
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | koleksi: 0/1 | TBD / TBD |
| COLL_REMINDING_LTR_ID | koleksi: 1/0 | TBD / TBD |

Edges: AGRMNT.AGRMNT_ID → COLL_REMINDING_LTR.AGRMNT_ID; COLL_REMINDING_LTR.COLL_REMINDING_LTR_ID → COLL_RMNDG_PRINT_HIST.COLL_REMINDING_LETTER_ID; COLL_REMINDING_LTR.COLL_REMINDING_LTR_ID → COLL_RMNDG_RETURN_HIST.COLL_REMINDING_LETTER_ID.

### COLL_RESULT
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_ACTION_ID | koleksi: 0/1 | TBD / TBD |
| COLL_RESULT_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLL_RESULT.COLL_RESULT_ID → COLL_AGRMNT.LAST_COLL_RESULT_ID; COLL_RESULT.COLL_RESULT_ID → COLL_ACTIVITY_HIST.COLL_RESULT_ID; COLL_ACTION.COLL_ACTION_ID → COLL_RESULT.COLL_ACTION_ID; COLL_RESULT.COLL_RESULT_ID → COLL_FOLLOW_UP_TELE_GREET.COLL_RESULT_ID.

### COLL_RMNDG_PRINT_HIST
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_REMINDING_LETTER_ID | koleksi: 0/1 | TBD / TBD |
| COLL_RMNDG_PRINT_HIST_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLL_REMINDING_LTR.COLL_REMINDING_LTR_ID → COLL_RMNDG_PRINT_HIST.COLL_REMINDING_LETTER_ID.

### COLL_RMNDG_RETURN_HIST
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_REMINDING_LETTER_ID | koleksi: 0/1 | TBD / TBD |
| COLL_RMNDG_RETURN_HIST_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLL_REMINDING_LTR.COLL_REMINDING_LTR_ID → COLL_RMNDG_RETURN_HIST.COLL_REMINDING_LETTER_ID.

### COLL_SCHM
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_SCHM_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLL_SCHM.COLL_SCHM_ID → COLL_AGRMNT.COLL_SCHM_ID; COLL_SCHM.COLL_SCHM_ID → COLL_SCHM_BUCKET.COLL_SCHM_ID.

### COLL_SCHM_BUCKET
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_BUCKET_ID | koleksi: 0/1 | TBD / TBD |
| COLL_SCHM_BUCKET_ID | koleksi: 1/0 | TBD / TBD |
| COLL_SCHM_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_SCHM.COLL_SCHM_ID → COLL_SCHM_BUCKET.COLL_SCHM_ID; COLL_BUCKET.COLL_BUCKET_ID → COLL_SCHM_BUCKET.COLL_BUCKET_ID.

### COLL_TYPE
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_TYPE_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLL_TYPE.COLL_TYPE_ID → COLL_AGRMNT.COLL_TYPE_ID; COLL_TYPE.COLL_TYPE_ID → COLL_ACTIVITY_HIST.COLL_TYPE_ID; COLL_TYPE.COLL_TYPE_ID → COLL_BUCKET.COLL_TYPE_ID; COLL_TYPE.COLL_TYPE_ID → COLLECTOR.COLL_TYPE_ID.

### COLL_WARN_LTR
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| COLL_WARN_LTR_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLLECTOR.COLLECTOR_ID → COLL_WARN_LTR.COLLECTOR_ID; COLL_WARN_LTR.COLL_WARN_LTR_ID → COLL_WRN_LTR_PRINT_HIST.COLL_WRN_LTR_ID; COLL_WARN_LTR.COLL_WARN_LTR_ID → COLL_WRN_LTR_RETURN_HIST.COLL_WARN_LTR_ID.

### COLL_WRN_LTR_PRINT_HIST
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_WRN_LTR_ID | koleksi: 0/1 | TBD / TBD |
| COLL_WRN_LTR_PRINT_HIST_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLL_WARN_LTR.COLL_WARN_LTR_ID → COLL_WRN_LTR_PRINT_HIST.COLL_WRN_LTR_ID.

### COLL_WRN_LTR_RETURN_HIST
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_WARN_LTR_ID | koleksi: 0/1 | TBD / TBD |
| COLL_WRN_LTR_RETURN_HIST_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLL_WARN_LTR.COLL_WARN_LTR_ID → COLL_WRN_LTR_RETURN_HIST.COLL_WARN_LTR_ID.

### COLL_ZIPCODE_AREA_D
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_ZIPCODE_AREA_D_ID | koleksi: 1/0 | TBD / TBD |
| COLL_ZIPCODE_AREA_H_ID | koleksi: 0/1 | TBD / TBD |
| REF_ZIPCODE_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_ZIPCODE_AREA_H.COLL_ZIPCODE_AREA_H_ID → COLL_ZIPCODE_AREA_D.COLL_ZIPCODE_AREA_H_ID; REF_ZIPCODE.REF_ZIPCODE_ID → COLL_ZIPCODE_AREA_D.REF_ZIPCODE_ID.

### COLL_ZIPCODE_AREA_H
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_ZIPCODE_AREA_H_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLL_ZIPCODE_AREA_H.COLL_ZIPCODE_AREA_H_ID → COLL_AGRMNT.COLL_ZIPCODE_AREA_H_ID; COLL_ZIPCODE_AREA_H.COLL_ZIPCODE_AREA_H_ID → COLL_ZIPCODE_AREA_D.COLL_ZIPCODE_AREA_H_ID.

### CONTINUE_CREDIT
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_AGRMNT_ID | koleksi: 0/1 | TBD / TBD |
| CONTINUE_CREDIT_ID | koleksi: 1/0 | TBD / TBD |
| REVERSE_BY_REF_USER_ID | koleksi: 0/1 | TBD / TBD |
| REVERSE_REF_REASON_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_AGRMNT.COLL_AGRMNT_ID → CONTINUE_CREDIT.COLL_AGRMNT_ID; REF_REASON.REF_REASON_ID → CONTINUE_CREDIT.REVERSE_REF_REASON_ID; REF_USER.REF_USER_ID → CONTINUE_CREDIT.REVERSE_BY_REF_USER_ID.

### CUST
Groups: core, koleksi, survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CUST_ID | core: 1/0, koleksi: 1/0, survey: 1/0 | TBD / TBD |

Edges: CUST.CUST_ID → APP.CUST_ID; CUST.CUST_ID → AGRMNT.CUST_ID; CUST.CUST_ID → CUST_PERSONAL.CUST_ID; CUST.CUST_ID → CUST_COY.CUST_ID; CUST.CUST_ID → CUST_ADDR.CUST_ID; CUST.CUST_ID → CUST_INITIAL.CUST_ID; CUST.CUST_ID → AGRMNT_GUARANTOR.CUST_ID; CUST.CUST_ID → COLL_AGRMNT.CUST_ID; CUST.CUST_ID → COLL_REMINDER.CUST_ID; CUST.CUST_ID → SRVY_ORDER.CUST_ID.

### CUST_ADDR
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CUST_ADDR_ID | core: 1/0 | TBD / TBD |
| CUST_ID | core: 0/1 | TBD / TBD |

Edges: CUST.CUST_ID → CUST_ADDR.CUST_ID.

### CUST_COY
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CUST_ID | core: 1/1 | TBD / TBD |

Edges: CUST.CUST_ID → CUST_COY.CUST_ID.

### CUST_INITIAL
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CUST_ID | core: 0/1 | TBD / TBD |
| CUST_INITIAL_ID | core: 1/0 | TBD / TBD |

Edges: CUST.CUST_ID → CUST_INITIAL.CUST_ID.

### CUST_PERSONAL
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CUST_ID | core: 1/1 | TBD / TBD |

Edges: CUST.CUST_ID → CUST_PERSONAL.CUST_ID.

### DESK_COLL_GRP_OFFICE
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_GRP_ID | koleksi: 0/1 | TBD / TBD |
| DESK_COLL_GRP_OFFICE_ID | koleksi: 1/0 | TBD / TBD |
| REF_OFFICE_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_GRP.COLL_GRP_ID → DESK_COLL_GRP_OFFICE.COLL_GRP_ID; REF_OFFICE.REF_OFFICE_ID → DESK_COLL_GRP_OFFICE.REF_OFFICE_ID.

### EMP_POSITION
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| EMP_POSITION_ID | core: 1/0 | TBD / TBD |
| REF_EMP_ID | core: 0/1 | TBD / TBD |
| REF_OFFICE_ID | core: 0/1 | TBD / TBD |

Edges: REF_EMP.REF_EMP_ID → EMP_POSITION.REF_EMP_ID; REF_OFFICE.REF_OFFICE_ID → EMP_POSITION.REF_OFFICE_ID.

### EXTERNAL_COLLECTOR
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| EXTERNAL_COLLECTOR_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLLECTOR.COLLECTOR_ID → EXTERNAL_COLLECTOR.COLLECTOR_ID; EXTERNAL_COLLECTOR.EXTERNAL_COLLECTOR_ID → RAL_HIST.EXTERNAL_COLLECTOR_ID.

### FIELD_COLL_GRP_OFFICE
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_GRP_ID | koleksi: 0/1 | TBD / TBD |
| FIELD_COLL_GRP_OFFICE_ID | koleksi: 1/0 | TBD / TBD |
| REF_OFFICE_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_GRP.COLL_GRP_ID → FIELD_COLL_GRP_OFFICE.COLL_GRP_ID; REF_OFFICE.REF_OFFICE_ID → FIELD_COLL_GRP_OFFICE.REF_OFFICE_ID.

### FIELD_COLL_PLAN_HIST
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_AGRMNT_ID | koleksi: 0/1 | TBD / TBD |
| FIELD_COLL_PLAN_HIST_ID | koleksi: 1/0 | TBD / TBD |
| NEXT_PLAN_COLL_ACTION_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_AGRMNT.COLL_AGRMNT_ID → FIELD_COLL_PLAN_HIST.COLL_AGRMNT_ID; COLL_ACTION.COLL_ACTION_ID → FIELD_COLL_PLAN_HIST.NEXT_PLAN_COLL_ACTION_ID.

### INFO_ENDR_ACCESSORY
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INFO_ENDR_ACCESSORY_ID | asuransi: 1/0 | TBD / TBD |
| INS_INFO_ENDR_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_INFO_ENDR.INS_INFO_ENDR_ID → INFO_ENDR_ACCESSORY.INS_INFO_ENDR_ID.

### INFO_ENDR_ATTR
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INFO_ENDR_ATTR_ID | asuransi: 1/0 | TBD / TBD |
| INS_INFO_ENDR_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_INFO_ENDR.INS_INFO_ENDR_ID → INFO_ENDR_ATTR.INS_INFO_ENDR_ID.

### INSCO_BRANCH
Groups: core, asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INSCO_BRANCH_ID | core: 1/0, asuransi: 1/0 | TBD / TBD |
| INSCO_HO_ID | core: 0/1, asuransi: 0/1 | TBD / TBD |
| REF_BANK_ID | asuransi: 0/1 | TBD / TBD |

Edges: INSCO_BRANCH.INSCO_BRANCH_ID → INS_ASSET_CUST.INSCO_BRANCH_ID; INSCO_HO.INSCO_HO_ID → INSCO_BRANCH.INSCO_HO_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_ASSET_INSCO.INSCO_BRANCH_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_ASSET_CLAIM_INSCO.INSCO_BRANCH_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_INVOICE_D.INSCO_BRANCH_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_CUST_ENDR.INSCO_BRANCH_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_CUST_SCHM_BRANCH.INSCO_BRANCH_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_MAIN_CVG_INSCO.INSCO_BRANCH_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_ADD_CVG_INSCO.INSCO_BRANCH_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_FEE_INSCO.INSCO_BRANCH_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_SUM_INSURED.INSCO_BRANCH_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_B2B_SETTING.INSCO_BRANCH_ID; REF_BANK.REF_BANK_ID → INSCO_BRANCH.REF_BANK_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INSCO_BRANCH_MEMBER.INSCO_BRANCH_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INSCO_DISTRIBUTION_HIST.INSCO_BRANCH_ID.

### INSCO_BRANCH_MEMBER
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INSCO_BRANCH_ID | asuransi: 0/1 | TBD / TBD |
| INSCO_BRANCH_MEMBER_ID | asuransi: 1/0 | TBD / TBD |
| REF_OFFICE_ID | asuransi: 0/1 | TBD / TBD |

Edges: INSCO_BRANCH.INSCO_BRANCH_ID → INSCO_BRANCH_MEMBER.INSCO_BRANCH_ID; REF_OFFICE.REF_OFFICE_ID → INSCO_BRANCH_MEMBER.REF_OFFICE_ID.

### INSCO_DISTRIBUTION_HIST
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| APP_ID | asuransi: 0/1 | TBD / TBD |
| INSCO_BRANCH_ID | asuransi: 0/1 | TBD / TBD |
| INSCO_DISTRIBUTION_HIST_ID | asuransi: 1/0 | TBD / TBD |

Edges: INSCO_BRANCH.INSCO_BRANCH_ID → INSCO_DISTRIBUTION_HIST.INSCO_BRANCH_ID; APP.APP_ID → INSCO_DISTRIBUTION_HIST.APP_ID.

### INSCO_HO
Groups: core, asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INSCO_HO_ID | core: 1/0, asuransi: 1/0 | TBD / TBD |

Edges: INSCO_HO.INSCO_HO_ID → INSCO_BRANCH.INSCO_HO_ID.

### INST_SCHDL
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | core: 0/1 | TBD / TBD |
| INST_SCHDL_ID | core: 1/0 | TBD / TBD |

Edges: AGRMNT.AGRMNT_ID → INST_SCHDL.AGRMNT_ID.

### INS_ADD_CVG_CUST
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_ADD_CVG_CUST_ID | asuransi: 1/0 | TBD / TBD |
| INS_CUST_SCHM_ID | asuransi: 0/1 | TBD / TBD |
| REF_ADD_CVG_TYPE_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_CUST_SCHM.INS_CUST_SCHM_ID → INS_ADD_CVG_CUST.INS_CUST_SCHM_ID; REF_ADD_CVG_TYPE.REF_ADD_CVG_TYPE_ID → INS_ADD_CVG_CUST.REF_ADD_CVG_TYPE_ID.

### INS_ADD_CVG_INSCO
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INSCO_BRANCH_ID | asuransi: 0/1 | TBD / TBD |
| INS_ADD_CVG_INSCO_ID | asuransi: 1/0 | TBD / TBD |

Edges: INSCO_BRANCH.INSCO_BRANCH_ID → INS_ADD_CVG_INSCO.INSCO_BRANCH_ID.

### INS_ASSET_CATEGORY
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_ASSET_CATEGORY_ID | asuransi: 1/0 | TBD / TBD |

Edges: INS_ASSET_CATEGORY.INS_ASSET_CATEGORY_ID → INS_MAIN_CVG_CUST.INS_ASSET_CATEGORY_ID; INS_ASSET_CATEGORY.INS_ASSET_CATEGORY_ID → INS_SUM_INSURED.INS_ASSET_CATEGORY_ID.

### INS_ASSET_CLAIM_CUST
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_ASSET_CLAIM_CUST_ID | asuransi: 1/0 | TBD / TBD |
| INS_ASSET_CUST_ID | asuransi: 0/1 | TBD / TBD |
| REF_BANK_ID | asuransi: 0/1 | TBD / TBD |
| REF_REASON_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_ASSET_CUST.INS_ASSET_CUST_ID → INS_ASSET_CLAIM_CUST.INS_ASSET_CUST_ID; REF_REASON.REF_REASON_ID → INS_ASSET_CLAIM_CUST.REF_REASON_ID; REF_BANK.REF_BANK_ID → INS_ASSET_CLAIM_CUST.REF_BANK_ID; INS_ASSET_CLAIM_CUST.INS_ASSET_CLAIM_CUST_ID → INS_ASSET_CLAIM_INSCO.INS_ASSET_CLAIM_CUST_ID.

### INS_ASSET_CLAIM_INSCO
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INSCO_BRANCH_ID | asuransi: 0/1 | TBD / TBD |
| INS_ASSET_CLAIM_CUST_ID | asuransi: 0/1 | TBD / TBD |
| INS_ASSET_CLAIM_INSCO_ID | asuransi: 1/0 | TBD / TBD |
| INS_REFUND_ID | asuransi: 0/1 | TBD / TBD |
| REJECT_REASON_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_ASSET_CLAIM_CUST.INS_ASSET_CLAIM_CUST_ID → INS_ASSET_CLAIM_INSCO.INS_ASSET_CLAIM_CUST_ID; INS_REFUND.INS_REFUND_ID → INS_ASSET_CLAIM_INSCO.INS_REFUND_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_ASSET_CLAIM_INSCO.INSCO_BRANCH_ID; REF_REASON.REF_REASON_ID → INS_ASSET_CLAIM_INSCO.REJECT_REASON_ID.

### INS_ASSET_CUST
Groups: core, asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ASSET_ID | core: 0/1, asuransi: 0/1 | TBD / TBD |
| AGRMNT_INS_ID | core: 0/1, asuransi: 0/1 | TBD / TBD |
| APP_INS_ID | asuransi: 0/1 | TBD / TBD |
| INSCO_BRANCH_ID | core: 0/1, asuransi: 0/1 | TBD / TBD |
| INS_ASSET_CUST_ID | core: 1/0, asuransi: 1/0 | TBD / TBD |
| INS_SPPA_POLICY_ID | asuransi: 0/1 | TBD / TBD |

Edges: AGRMNT_INS.AGRMNT_INS_ID → INS_ASSET_CUST.AGRMNT_INS_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → INS_ASSET_CUST.AGRMNT_ASSET_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_ASSET_CUST.INSCO_BRANCH_ID; INS_ASSET_CUST.INS_ASSET_CUST_ID → INS_ASSET_CUST_H.INS_ASSET_CUST_ID; APP_INS.APP_INS_ID → INS_ASSET_CUST.APP_INS_ID; INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_ASSET_CUST.INS_SPPA_POLICY_ID; INS_ASSET_CUST.INS_ASSET_CUST_ID → INS_ASSET_CUST_EXT.INS_ASSET_CUST_ID; INS_ASSET_CUST.INS_ASSET_CUST_ID → INS_ASSET_CUST_FEE.INS_ASSET_CUST_ID; INS_ASSET_CUST.INS_ASSET_CUST_ID → INS_ASSET_CUST_ACCESSORY.INS_ASSET_CUST_ID; INS_ASSET_CUST.INS_ASSET_CUST_ID → INS_ASSET_INSCO.INS_ASSET_CUST_ID; INS_ASSET_CUST.INS_ASSET_CUST_ID → INS_CLAIM.INS_ASSET_CUST_ID; INS_ASSET_CUST.INS_ASSET_CUST_ID → INS_ASSET_CLAIM_CUST.INS_ASSET_CUST_ID.

### INS_ASSET_CUST_ACCESSORY
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ASSET_ACCESSORY_ID | asuransi: 0/1 | TBD / TBD |
| INS_ASSET_CUST_ACCESSORY_ID | asuransi: 1/0 | TBD / TBD |
| INS_ASSET_CUST_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_ASSET_CUST.INS_ASSET_CUST_ID → INS_ASSET_CUST_ACCESSORY.INS_ASSET_CUST_ID; ASSET_ACCESSORY.ASSET_ACCESSORY_ID → INS_ASSET_CUST_ACCESSORY.ASSET_ACCESSORY_ID.

### INS_ASSET_CUST_D
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_ASSET_CUST_D_ID | asuransi: 1/0 | TBD / TBD |
| INS_ASSET_CUST_H_ID | asuransi: 0/1 | TBD / TBD |
| REF_ADD_CVG_TYPE_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_ASSET_CUST_H.INS_ASSET_CUST_H_ID → INS_ASSET_CUST_D.INS_ASSET_CUST_H_ID; REF_ADD_CVG_TYPE.REF_ADD_CVG_TYPE_ID → INS_ASSET_CUST_D.REF_ADD_CVG_TYPE_ID.

### INS_ASSET_CUST_EXT
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_ASSET_CUST_EXT_ID | asuransi: 1/0 | TBD / TBD |
| INS_ASSET_CUST_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_ASSET_CUST.INS_ASSET_CUST_ID → INS_ASSET_CUST_EXT.INS_ASSET_CUST_ID.

### INS_ASSET_CUST_FEE
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_ASSET_CUST_FEE_ID | asuransi: 1/0 | TBD / TBD |
| INS_ASSET_CUST_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_ASSET_CUST.INS_ASSET_CUST_ID → INS_ASSET_CUST_FEE.INS_ASSET_CUST_ID.

### INS_ASSET_CUST_H
Groups: core, asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_ASSET_CUST_H_ID | core: 1/0, asuransi: 1/0 | TBD / TBD |
| INS_ASSET_CUST_ID | core: 0/1, asuransi: 0/1 | TBD / TBD |
| REF_MAIN_CVG_TYPE_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_ASSET_CUST.INS_ASSET_CUST_ID → INS_ASSET_CUST_H.INS_ASSET_CUST_ID; INS_ASSET_CUST_H.INS_ASSET_CUST_H_ID → INS_ASSET_CUST_D.INS_ASSET_CUST_H_ID; REF_MAIN_CVG_TYPE.REF_MAIN_CVG_TYPE_ID → INS_ASSET_CUST_H.REF_MAIN_CVG_TYPE_ID; INS_ASSET_CUST_H.INS_ASSET_CUST_H_ID → INS_BILLING.INS_ASSET_CUST_H_ID; INS_ASSET_CUST_H.INS_ASSET_CUST_H_ID → INS_PAY_HIST.INS_ASSET_CUST_H_ID; INS_ASSET_CUST_H.INS_ASSET_CUST_H_ID → APP_INS_REFUND.INS_ASSET_CUST_H_ID.

### INS_ASSET_INSCO
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ASSET_ID | asuransi: 0/1 | TBD / TBD |
| INSCO_BRANCH_ID | asuransi: 0/1 | TBD / TBD |
| INS_ASSET_CUST_ID | asuransi: 0/1 | TBD / TBD |
| INS_ASSET_INSCO_ID | asuransi: 1/0 | TBD / TBD |
| INS_POLICY_ASSET_CHKLST_ID | asuransi: 0/1 | TBD / TBD |
| INS_SPPA_POLICY_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_ASSET_CUST.INS_ASSET_CUST_ID → INS_ASSET_INSCO.INS_ASSET_CUST_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → INS_ASSET_INSCO.AGRMNT_ASSET_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_ASSET_INSCO.INSCO_BRANCH_ID; INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_ASSET_INSCO.INS_SPPA_POLICY_ID; INS_POLICY_ASSET_CHKLST.INS_POLICY_ASSET_CHKLST_ID → INS_ASSET_INSCO.INS_POLICY_ASSET_CHKLST_ID; INS_ASSET_INSCO.INS_ASSET_INSCO_ID → INS_ASSET_INSCO_H.INS_ASSET_INSCO_ID; INS_ASSET_INSCO.INS_ASSET_INSCO_ID → INS_ASSET_INSCO_FEE.INS_ASSET_INSCO_ID.

### INS_ASSET_INSCO_D
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_ASSET_INSCO_D_ID | asuransi: 1/0 | TBD / TBD |
| INS_ASSET_INSCO_H_ID | asuransi: 0/1 | TBD / TBD |
| REF_ADD_CVG_TYPE_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_ASSET_INSCO_H.INS_ASSET_INSCO_H_ID → INS_ASSET_INSCO_D.INS_ASSET_INSCO_H_ID; REF_ADD_CVG_TYPE.REF_ADD_CVG_TYPE_ID → INS_ASSET_INSCO_D.REF_ADD_CVG_TYPE_ID.

### INS_ASSET_INSCO_FEE
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_ASSET_INSCO_FEE_ID | asuransi: 1/0 | TBD / TBD |
| INS_ASSET_INSCO_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_ASSET_INSCO.INS_ASSET_INSCO_ID → INS_ASSET_INSCO_FEE.INS_ASSET_INSCO_ID.

### INS_ASSET_INSCO_H
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ACC_PAYABLE_ID | asuransi: 0/1 | TBD / TBD |
| INS_ASSET_INSCO_H_ID | asuransi: 1/0 | TBD / TBD |
| INS_ASSET_INSCO_ID | asuransi: 0/1 | TBD / TBD |
| REF_MAIN_CVG_TYPE_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_ASSET_INSCO.INS_ASSET_INSCO_ID → INS_ASSET_INSCO_H.INS_ASSET_INSCO_ID; INS_ASSET_INSCO_H.INS_ASSET_INSCO_H_ID → INS_ASSET_INSCO_D.INS_ASSET_INSCO_H_ID; ACC_PAYABLE.ACC_PAYABLE_ID → INS_ASSET_INSCO_H.ACC_PAYABLE_ID; REF_MAIN_CVG_TYPE.REF_MAIN_CVG_TYPE_ID → INS_ASSET_INSCO_H.REF_MAIN_CVG_TYPE_ID.

### INS_ASSET_TMNT_CUST
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_ASSET_TMNT_CUST_ID | asuransi: 1/0 | TBD / TBD |
| INS_REFUND_ID | asuransi: 0/1 | TBD / TBD |
| INS_SPPA_POLICY_ID | asuransi: 0/1 | TBD / TBD |
| REF_REASON_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_REFUND.INS_REFUND_ID → INS_ASSET_TMNT_CUST.INS_REFUND_ID; INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_ASSET_TMNT_CUST.INS_SPPA_POLICY_ID; REF_REASON.REF_REASON_ID → INS_ASSET_TMNT_CUST.REF_REASON_ID.

### INS_B2B_SETTING
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INSCO_BRANCH_ID | asuransi: 0/1 | TBD / TBD |
| INS_B2B_SETTING_ID | asuransi: 1/0 | TBD / TBD |

Edges: INSCO_BRANCH.INSCO_BRANCH_ID → INS_B2B_SETTING.INSCO_BRANCH_ID.

### INS_BATCH_PAYMENT_D
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_BATCH_PAYMENT_D_ID | asuransi: 1/0 | TBD / TBD |
| INS_BATCH_PAYMENT_H_ID | asuransi: 0/1 | TBD / TBD |
| INS_INVOICE_H_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_BATCH_PAYMENT_H.INS_BATCH_PAYMENT_H_ID → INS_BATCH_PAYMENT_D.INS_BATCH_PAYMENT_H_ID; INS_INVOICE_H.INS_INVOICE_H_ID → INS_BATCH_PAYMENT_D.INS_INVOICE_H_ID.

### INS_BATCH_PAYMENT_H
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_BATCH_PAYMENT_H_ID | asuransi: 1/0 | TBD / TBD |
| REF_OFFICE_ID | asuransi: 0/1 | TBD / TBD |
| REF_USER_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_BATCH_PAYMENT_H.INS_BATCH_PAYMENT_H_ID → INS_BATCH_PAYMENT_D.INS_BATCH_PAYMENT_H_ID; REF_OFFICE.REF_OFFICE_ID → INS_BATCH_PAYMENT_H.REF_OFFICE_ID; REF_USER.REF_USER_ID → INS_BATCH_PAYMENT_H.REF_USER_ID.

### INS_BILLING
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | asuransi: 0/1 | TBD / TBD |
| INS_ASSET_CUST_H_ID | asuransi: 0/1 | TBD / TBD |
| INS_BILLING_ID | asuransi: 1/0 | TBD / TBD |

Edges: INS_ASSET_CUST_H.INS_ASSET_CUST_H_ID → INS_BILLING.INS_ASSET_CUST_H_ID; AGRMNT.AGRMNT_ID → INS_BILLING.AGRMNT_ID.

### INS_CLAIM
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_ASSET_CUST_ID | asuransi: 0/1 | TBD / TBD |
| INS_CLAIM_ID | asuransi: 1/0 | TBD / TBD |
| INS_REFUND_ID | asuransi: 0/1 | TBD / TBD |
| REF_REASON_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_ASSET_CUST.INS_ASSET_CUST_ID → INS_CLAIM.INS_ASSET_CUST_ID; INS_REFUND.INS_REFUND_ID → INS_CLAIM.INS_REFUND_ID; REF_REASON.REF_REASON_ID → INS_CLAIM.REF_REASON_ID; INS_CLAIM.INS_CLAIM_ID → INS_CLAIM_DOC.INS_CLAIM_ID.

### INS_CLAIM_DOC
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_CLAIM_DOC_ID | asuransi: 1/0 | TBD / TBD |
| INS_CLAIM_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_CLAIM.INS_CLAIM_ID → INS_CLAIM_DOC.INS_CLAIM_ID.

### INS_CLAIM_INV_IN
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ASSET_ID | asuransi: 0/1 | TBD / TBD |
| INS_CLAIM_INV_IN_ID | asuransi: 1/0 | TBD / TBD |

Edges: AGRMNT_ASSET.AGRMNT_ASSET_ID → INS_CLAIM_INV_IN.AGRMNT_ASSET_ID; INS_CLAIM_INV_IN.INS_CLAIM_INV_IN_ID → INS_CLAIM_INV_OUT.INS_CLAIM_INV_IN_ID.

### INS_CLAIM_INV_OUT
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_CLAIM_INV_IN_ID | asuransi: 0/1 | TBD / TBD |
| INS_CLAIM_INV_OUT_ID | asuransi: 1/0 | TBD / TBD |

Edges: INS_CLAIM_INV_IN.INS_CLAIM_INV_IN_ID → INS_CLAIM_INV_OUT.INS_CLAIM_INV_IN_ID.

### INS_COMMISSION_FEE
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_COMMISSION_FEE_ID | asuransi: 1/0 | TBD / TBD |
| INS_INVOICE_H_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_INVOICE_H.INS_INVOICE_H_ID → INS_COMMISSION_FEE.INS_INVOICE_H_ID.

### INS_CUST_D_ENDR
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_CUST_D_ENDR_ID | asuransi: 1/0 | TBD / TBD |
| INS_CUST_H_ENDR_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_CUST_H_ENDR.INS_CUST_H_ENDR_ID → INS_CUST_D_ENDR.INS_CUST_H_ENDR_ID.

### INS_CUST_ENDR
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ASSET_ID | asuransi: 0/1 | TBD / TBD |
| AGRMNT_INS_ID | asuransi: 0/1 | TBD / TBD |
| INSCO_BRANCH_ID | asuransi: 0/1 | TBD / TBD |
| INS_CUST_ENDR_ID | asuransi: 1/0 | TBD / TBD |
| INS_ENDR_ID | asuransi: 0/1 | TBD / TBD |
| INS_SPPA_POLICY_ID | asuransi: 0/1 | TBD / TBD |

Edges: AGRMNT_INS.AGRMNT_INS_ID → INS_CUST_ENDR.AGRMNT_INS_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → INS_CUST_ENDR.AGRMNT_ASSET_ID; INS_ENDR.INS_ENDR_ID → INS_CUST_ENDR.INS_ENDR_ID; INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_CUST_ENDR.INS_SPPA_POLICY_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_CUST_ENDR.INSCO_BRANCH_ID; INS_CUST_ENDR.INS_CUST_ENDR_ID → INS_CUST_H_ENDR.INS_CUST_ENDR_ID; INS_CUST_ENDR.INS_CUST_ENDR_ID → INS_CUST_FEE_ENDR.INS_CUST_ENDR_ID; INS_CUST_ENDR.INS_CUST_ENDR_ID → INS_INSCO_ENDR.INS_CUST_ENDR_ID.

### INS_CUST_FEE_ENDR
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_CUST_ENDR_ID | asuransi: 0/1 | TBD / TBD |
| INS_CUST_FEE_ENDR_ID | asuransi: 1/0 | TBD / TBD |

Edges: INS_CUST_ENDR.INS_CUST_ENDR_ID → INS_CUST_FEE_ENDR.INS_CUST_ENDR_ID.

### INS_CUST_H_ENDR
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_CUST_ENDR_ID | asuransi: 0/1 | TBD / TBD |
| INS_CUST_H_ENDR_ID | asuransi: 1/0 | TBD / TBD |

Edges: INS_CUST_ENDR.INS_CUST_ENDR_ID → INS_CUST_H_ENDR.INS_CUST_ENDR_ID; INS_CUST_H_ENDR.INS_CUST_H_ENDR_ID → INS_CUST_D_ENDR.INS_CUST_H_ENDR_ID.

### INS_CUST_SCHM
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_CUST_SCHM_ID | asuransi: 1/0 | TBD / TBD |

Edges: INS_CUST_SCHM.INS_CUST_SCHM_ID → INS_MAIN_CVG_CUST.INS_CUST_SCHM_ID; INS_CUST_SCHM.INS_CUST_SCHM_ID → INS_ADD_CVG_CUST.INS_CUST_SCHM_ID; INS_CUST_SCHM.INS_CUST_SCHM_ID → INS_FEE_CUST.INS_CUST_SCHM_ID; INS_CUST_SCHM.INS_CUST_SCHM_ID → INS_CUST_SCHM_BRANCH.INS_CUST_SCHM_ID.

### INS_CUST_SCHM_BRANCH
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INSCO_BRANCH_ID | asuransi: 0/1 | TBD / TBD |
| INS_CUST_SCHM_BRANCH_ID | asuransi: 1/0 | TBD / TBD |
| INS_CUST_SCHM_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_CUST_SCHM.INS_CUST_SCHM_ID → INS_CUST_SCHM_BRANCH.INS_CUST_SCHM_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_CUST_SCHM_BRANCH.INSCO_BRANCH_ID.

### INS_ENDR
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_ENDR_ID | asuransi: 1/0 | TBD / TBD |
| INS_SPPA_POLICY_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_ENDR.INS_SPPA_POLICY_ID; INS_ENDR.INS_ENDR_ID → INS_CUST_ENDR.INS_ENDR_ID; INS_ENDR.INS_ENDR_ID → INS_INFO_ENDR.INS_ENDR_ID.

### INS_FEE_CUST
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_CUST_SCHM_ID | asuransi: 0/1 | TBD / TBD |
| INS_FEE_CUST_ID | asuransi: 1/0 | TBD / TBD |

Edges: INS_CUST_SCHM.INS_CUST_SCHM_ID → INS_FEE_CUST.INS_CUST_SCHM_ID.

### INS_FEE_INSCO
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INSCO_BRANCH_ID | asuransi: 0/1 | TBD / TBD |
| INS_FEE_INSCO_ID | asuransi: 1/0 | TBD / TBD |

Edges: INSCO_BRANCH.INSCO_BRANCH_ID → INS_FEE_INSCO.INSCO_BRANCH_ID.

### INS_INFO_ENDR
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ASSET_ID | asuransi: 0/1 | TBD / TBD |
| INS_ENDR_ID | asuransi: 0/1 | TBD / TBD |
| INS_INFO_ENDR_ID | asuransi: 1/0 | TBD / TBD |

Edges: AGRMNT_ASSET.AGRMNT_ASSET_ID → INS_INFO_ENDR.AGRMNT_ASSET_ID; INS_ENDR.INS_ENDR_ID → INS_INFO_ENDR.INS_ENDR_ID; INS_INFO_ENDR.INS_INFO_ENDR_ID → INFO_ENDR_ACCESSORY.INS_INFO_ENDR_ID; INS_INFO_ENDR.INS_INFO_ENDR_ID → INFO_ENDR_ATTR.INS_INFO_ENDR_ID.

### INS_INSCO_D_ENDR
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_INSCO_D_ENDR_ID | asuransi: 1/0 | TBD / TBD |
| INS_INSCO_H_ENDR_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_INSCO_H_ENDR.INS_INSCO_H_ENDR_ID → INS_INSCO_D_ENDR.INS_INSCO_H_ENDR_ID.

### INS_INSCO_ENDR
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_CUST_ENDR_ID | asuransi: 0/1 | TBD / TBD |
| INS_INSCO_ENDR_ID | asuransi: 1/0 | TBD / TBD |

Edges: INS_CUST_ENDR.INS_CUST_ENDR_ID → INS_INSCO_ENDR.INS_CUST_ENDR_ID; INS_INSCO_ENDR.INS_INSCO_ENDR_ID → INS_INSCO_H_ENDR.INS_INSCO_ENDR_ID; INS_INSCO_ENDR.INS_INSCO_ENDR_ID → INS_INSCO_FEE_ENDR.INS_INSCO_ENDR_ID.

### INS_INSCO_FEE_ENDR
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_INSCO_ENDR_ID | asuransi: 0/1 | TBD / TBD |
| INS_INSCO_FEE_ENDR_ID | asuransi: 1/0 | TBD / TBD |

Edges: INS_INSCO_ENDR.INS_INSCO_ENDR_ID → INS_INSCO_FEE_ENDR.INS_INSCO_ENDR_ID.

### INS_INSCO_H_ENDR
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_INSCO_ENDR_ID | asuransi: 0/1 | TBD / TBD |
| INS_INSCO_H_ENDR_ID | asuransi: 1/0 | TBD / TBD |

Edges: INS_INSCO_ENDR.INS_INSCO_ENDR_ID → INS_INSCO_H_ENDR.INS_INSCO_ENDR_ID; INS_INSCO_H_ENDR.INS_INSCO_H_ENDR_ID → INS_INSCO_D_ENDR.INS_INSCO_H_ENDR_ID.

### INS_INVOICE_D
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INSCO_BRANCH_ID | asuransi: 0/1 | TBD / TBD |
| INS_INVOICE_D_ID | asuransi: 1/0 | TBD / TBD |
| INS_INVOICE_H_ID | asuransi: 0/1 | TBD / TBD |
| INS_SPPA_POLICY_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_INVOICE_H.INS_INVOICE_H_ID → INS_INVOICE_D.INS_INVOICE_H_ID; INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_INVOICE_D.INS_SPPA_POLICY_ID; INSCO_BRANCH.INSCO_BRANCH_ID → INS_INVOICE_D.INSCO_BRANCH_ID.

### INS_INVOICE_H
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_INVOICE_H_ID | asuransi: 1/0 | TBD / TBD |

Edges: INS_INVOICE_H.INS_INVOICE_H_ID → INS_INVOICE_D.INS_INVOICE_H_ID; INS_INVOICE_H.INS_INVOICE_H_ID → INS_COMMISSION_FEE.INS_INVOICE_H_ID; INS_INVOICE_H.INS_INVOICE_H_ID → INS_BATCH_PAYMENT_D.INS_INVOICE_H_ID.

### INS_MAIN_CVG_CUST
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_ASSET_CATEGORY_ID | asuransi: 0/1 | TBD / TBD |
| INS_CUST_SCHM_ID | asuransi: 0/1 | TBD / TBD |
| INS_MAIN_CVG_CUST_ID | asuransi: 1/0 | TBD / TBD |
| REF_MAIN_CVG_TYPE_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_CUST_SCHM.INS_CUST_SCHM_ID → INS_MAIN_CVG_CUST.INS_CUST_SCHM_ID; INS_ASSET_CATEGORY.INS_ASSET_CATEGORY_ID → INS_MAIN_CVG_CUST.INS_ASSET_CATEGORY_ID; REF_MAIN_CVG_TYPE.REF_MAIN_CVG_TYPE_ID → INS_MAIN_CVG_CUST.REF_MAIN_CVG_TYPE_ID.

### INS_MAIN_CVG_INSCO
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INSCO_BRANCH_ID | asuransi: 0/1 | TBD / TBD |
| INS_MAIN_CVG_INSCO_ID | asuransi: 1/0 | TBD / TBD |

Edges: INSCO_BRANCH.INSCO_BRANCH_ID → INS_MAIN_CVG_INSCO.INSCO_BRANCH_ID.

### INS_PAY_HIST
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_ASSET_CUST_H_ID | asuransi: 0/1 | TBD / TBD |
| INS_PAY_HIST_ID | asuransi: 1/0 | TBD / TBD |
| PAY_HIST_D_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_ASSET_CUST_H.INS_ASSET_CUST_H_ID → INS_PAY_HIST.INS_ASSET_CUST_H_ID; PAY_HIST_D.PAY_HIST_D_ID → INS_PAY_HIST.PAY_HIST_D_ID.

### INS_POLICY_ACCESSORY_CHKLST
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ASSET_ACCESSORY_ID | asuransi: 0/1 | TBD / TBD |
| INS_POLICY_ACCESSORY_CHKLST_ID | asuransi: 1/0 | TBD / TBD |
| INS_SPPA_POLICY_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_POLICY_ACCESSORY_CHKLST.INS_SPPA_POLICY_ID; ASSET_ACCESSORY.ASSET_ACCESSORY_ID → INS_POLICY_ACCESSORY_CHKLST.ASSET_ACCESSORY_ID.

### INS_POLICY_ASSET_CHKLST
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_POLICY_ASSET_CHKLST_ID | asuransi: 1/0 | TBD / TBD |

Edges: INS_POLICY_ASSET_CHKLST.INS_POLICY_ASSET_CHKLST_ID → INS_ASSET_INSCO.INS_POLICY_ASSET_CHKLST_ID.

### INS_POLICY_ATTR_CHKLST
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ASSET_ATTR_ID | asuransi: 0/1 | TBD / TBD |
| INS_POLICY_ATTR_CHKLST_ID | asuransi: 1/0 | TBD / TBD |
| INS_SPPA_POLICY_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_POLICY_ATTR_CHKLST.INS_SPPA_POLICY_ID; ASSET_ATTR.ASSET_ATTR_ID → INS_POLICY_ATTR_CHKLST.ASSET_ATTR_ID.

### INS_POLICY_CHKLST
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_POLICY_CHKLST_ID | asuransi: 1/0 | TBD / TBD |

Edges: INS_POLICY_CHKLST.INS_POLICY_CHKLST_ID → INS_SPPA_POLICY.INS_POLICY_CHKLST_ID.

### INS_POLICY_CVG_D_CHKLST
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_POLICY_CVG_D_CHKLST_ID | asuransi: 1/0 | TBD / TBD |
| INS_POLICY_CVG_H_CHKLST_ID | asuransi: 0/1 | TBD / TBD |
| REF_ADD_CVG_TYPE_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_POLICY_CVG_H_CHKLST.INS_POLICY_CVG_H_CHKLST_ID → INS_POLICY_CVG_D_CHKLST.INS_POLICY_CVG_H_CHKLST_ID; REF_ADD_CVG_TYPE.REF_ADD_CVG_TYPE_ID → INS_POLICY_CVG_D_CHKLST.REF_ADD_CVG_TYPE_ID.

### INS_POLICY_CVG_H_CHKLST
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_POLICY_CVG_H_CHKLST_ID | asuransi: 1/0 | TBD / TBD |
| INS_SPPA_POLICY_ID | asuransi: 0/1 | TBD / TBD |
| REF_MAIN_CVG_TYPE_ID | asuransi: 0/1 | TBD / TBD |

Edges: INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_POLICY_CVG_H_CHKLST.INS_SPPA_POLICY_ID; REF_MAIN_CVG_TYPE.REF_MAIN_CVG_TYPE_ID → INS_POLICY_CVG_H_CHKLST.REF_MAIN_CVG_TYPE_ID; INS_POLICY_CVG_H_CHKLST.INS_POLICY_CVG_H_CHKLST_ID → INS_POLICY_CVG_D_CHKLST.INS_POLICY_CVG_H_CHKLST_ID.

### INS_REFUND
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_REFUND_ID | asuransi: 1/0 | TBD / TBD |
| OFFICE_BANK_ACC_ID | asuransi: 0/1 | TBD / TBD |
| REF_WOP_CODE | asuransi: 0/1 | TBD / TBD |

Edges: INS_REFUND.INS_REFUND_ID → INS_CLAIM.INS_REFUND_ID; INS_REFUND.INS_REFUND_ID → INS_ASSET_CLAIM_INSCO.INS_REFUND_ID; INS_REFUND.INS_REFUND_ID → INS_ASSET_TMNT_CUST.INS_REFUND_ID; OFFICE_BANK_ACC.OFFICE_BANK_ACC_ID → INS_REFUND.OFFICE_BANK_ACC_ID; REF_WOP.REF_WOP_CODE → INS_REFUND.REF_WOP_CODE.

### INS_SPPA_POLICY
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INS_POLICY_CHKLST_ID | asuransi: 0/1 | TBD / TBD |
| INS_SPPA_POLICY_ID | asuransi: 1/0 | TBD / TBD |

Edges: INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_ASSET_CUST.INS_SPPA_POLICY_ID; INS_POLICY_CHKLST.INS_POLICY_CHKLST_ID → INS_SPPA_POLICY.INS_POLICY_CHKLST_ID; INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_ASSET_INSCO.INS_SPPA_POLICY_ID; INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_POLICY_CVG_H_CHKLST.INS_SPPA_POLICY_ID; INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_POLICY_ACCESSORY_CHKLST.INS_SPPA_POLICY_ID; INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_POLICY_ATTR_CHKLST.INS_SPPA_POLICY_ID; INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_ASSET_TMNT_CUST.INS_SPPA_POLICY_ID; INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_INVOICE_D.INS_SPPA_POLICY_ID; INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_ENDR.INS_SPPA_POLICY_ID; INS_SPPA_POLICY.INS_SPPA_POLICY_ID → INS_CUST_ENDR.INS_SPPA_POLICY_ID.

### INS_SUM_INSURED
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INSCO_BRANCH_ID | asuransi: 0/1 | TBD / TBD |
| INS_ASSET_CATEGORY_ID | asuransi: 0/1 | TBD / TBD |
| INS_SUM_INSURED_ID | asuransi: 1/0 | TBD / TBD |
| REF_ASSET_CONDITION_ID | asuransi: 0/1 | TBD / TBD |

Edges: INSCO_BRANCH.INSCO_BRANCH_ID → INS_SUM_INSURED.INSCO_BRANCH_ID; INS_ASSET_CATEGORY.INS_ASSET_CATEGORY_ID → INS_SUM_INSURED.INS_ASSET_CATEGORY_ID; REF_ASSET_CONDITION.REF_ASSET_CONDITION_ID → INS_SUM_INSURED.REF_ASSET_CONDITION_ID.

### INVENTORY
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_AGRMNT_ID | koleksi: 0/1 | TBD / TBD |
| INVENTORY_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLL_AGRMNT.COLL_AGRMNT_ID → INVENTORY.COLL_AGRMNT_ID.

### INV_AUCTION_ACT
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AUCTION_COY_ID | koleksi: 0/1 | TBD / TBD |
| INV_AUCTION_ACT_ID | koleksi: 1/0 | TBD / TBD |
| INV_SELLING_TRX_H_ID | koleksi: 0/1 | TBD / TBD |
| REPO_H_ID | koleksi: 0/1 | TBD / TBD |

Edges: INV_AUCTION_ACT.INV_AUCTION_ACT_ID → COLL_ACTIVITY_HIST.INV_AUCTION_ACT_ID; REPO_H.REPO_H_ID → INV_AUCTION_ACT.REPO_H_ID; INV_SELLING_TRX_H.INV_SELLING_TRX_H_ID → INV_AUCTION_ACT.INV_SELLING_TRX_H_ID; AUCTION_COY.AUCTION_COY_ID → INV_AUCTION_ACT.AUCTION_COY_ID.

### INV_SELLING_TRX_D
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INV_SELLING_TRX_D_ID | koleksi: 1/0 | TBD / TBD |
| INV_SELLING_TRX_H_ID | koleksi: 0/1 | TBD / TBD |

Edges: INV_SELLING_TRX_H.INV_SELLING_TRX_H_ID → INV_SELLING_TRX_D.INV_SELLING_TRX_H_ID.

### INV_SELLING_TRX_H
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| INV_SELLING_TRX_H_ID | koleksi: 1/0 | TBD / TBD |
| REPO_H_ID | koleksi: 0/1 | TBD / TBD |

Edges: INV_SELLING_TRX_H.INV_SELLING_TRX_H_ID → COLL_ACTIVITY_HIST.INV_SELLING_TRX_H_ID; INV_SELLING_TRX_H.INV_SELLING_TRX_H_ID → INV_AUCTION_ACT.INV_SELLING_TRX_H_ID; REPO_H.REPO_H_ID → INV_SELLING_TRX_H.REPO_H_ID; INV_SELLING_TRX_H.INV_SELLING_TRX_H_ID → INV_SELLING_TRX_D.INV_SELLING_TRX_H_ID.

### MOU
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| MOU_ID | survey: 1/0 | TBD / TBD |
| SRVY_ORDER_ID | survey: 0/1 | TBD / TBD |

Edges: SRVY_ORDER.SRVY_ORDER_ID → MOU.SRVY_ORDER_ID.

### OFFICE_BANK_ACC
Groups: asuransi, pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| OFFICE_BANK_ACC_ID | asuransi: 1/0, pdc: 1/0 | TBD / TBD |

Edges: OFFICE_BANK_ACC.OFFICE_BANK_ACC_ID → INS_REFUND.OFFICE_BANK_ACC_ID; OFFICE_BANK_ACC.OFFICE_BANK_ACC_ID → PDC.OFFICE_BANK_ACC_ID; OFFICE_BANK_ACC.OFFICE_BANK_ACC_ID → PDC_HIST.OFFICE_BANK_ACC_ID.

### PAY_HIST_D
Groups: core, asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PAY_HIST_D_ID | core: 1/0, asuransi: 1/0 | TBD / TBD |
| PAY_HIST_H_ID | core: 0/1 | TBD / TBD |
| REF_PAYMENT_ALLOC_ID | core: 0/1 | TBD / TBD |

Edges: PAY_HIST_H.PAY_HIST_H_ID → PAY_HIST_D.PAY_HIST_H_ID; REF_PAYMENT_ALLOC.REF_PAYMENT_ALLOC_ID → PAY_HIST_D.REF_PAYMENT_ALLOC_ID; PAY_HIST_D.PAY_HIST_D_ID → INS_PAY_HIST.PAY_HIST_D_ID.

### PAY_HIST_H
Groups: core, pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | core: 0/1 | TBD / TBD |
| CASH_BANK_H_TRX_ID | core: 0/1 | TBD / TBD |
| PAY_HIST_H_ID | core: 1/0, pdc: 1/0 | TBD / TBD |
| REF_OFFICE_ID | core: 0/1 | TBD / TBD |

Edges: AGRMNT_ACC_MNT.AGRMNT_ID → PAY_HIST_H.AGRMNT_ID; CASH_BANK_H_TRX.CASH_BANK_H_TRX_ID → PAY_HIST_H.CASH_BANK_H_TRX_ID; REF_OFFICE.REF_OFFICE_ID → PAY_HIST_H.REF_OFFICE_ID; PAY_HIST_H.PAY_HIST_H_ID → PAY_HIST_D.PAY_HIST_H_ID; PAY_HIST_H.PAY_HIST_H_ID → PAY_RCV_D_TRX.PAY_HIST_H_ID.

### PAY_RCV_D_TRX
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PAY_HIST_H_ID | pdc: 0/1 | TBD / TBD |
| PAY_RCV_D_TRX_ID | pdc: 1/0 | TBD / TBD |
| PAY_RCV_H_TRX_ID | pdc: 0/1 | TBD / TBD |
| RECIPIENT_OFFICE_ID | pdc: 0/1 | TBD / TBD |

Edges: PAY_RCV_D_TRX.PAY_RCV_D_TRX_ID → PDC.PAY_RCV_D_ID; PAY_RCV_H_TRX.PAY_RCV_H_TRX_ID → PAY_RCV_D_TRX.PAY_RCV_H_TRX_ID; PAY_HIST_H.PAY_HIST_H_ID → PAY_RCV_D_TRX.PAY_HIST_H_ID; REF_OFFICE.REF_OFFICE_ID → PAY_RCV_D_TRX.RECIPIENT_OFFICE_ID.

### PAY_RCV_H_TRX
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PAY_RCV_H_TRX_ID | pdc: 1/0 | TBD / TBD |

Edges: PAY_RCV_H_TRX.PAY_RCV_H_TRX_ID → PAY_RCV_D_TRX.PAY_RCV_H_TRX_ID.

### PDC
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| OFFICE_BANK_ACC_ID | pdc: 0/1 | TBD / TBD |
| PAY_RCV_D_ID | pdc: 0/1 | TBD / TBD |
| PDC_ID | pdc: 1/0 | TBD / TBD |
| PDC_RECEIPT_ID | pdc: 0/1 | TBD / TBD |
| REF_BANK_ID | pdc: 0/1 | TBD / TBD |
| REF_OFFICE_ID | pdc: 0/1 | TBD / TBD |
| REF_PDC_CUSTODY_ID | pdc: 0/1 | TBD / TBD |

Edges: PDC_RECEIPT.PDC_RECEIPT_ID → PDC.PDC_RECEIPT_ID; REF_BANK.REF_BANK_ID → PDC.REF_BANK_ID; REF_OFFICE.REF_OFFICE_ID → PDC.REF_OFFICE_ID; OFFICE_BANK_ACC.OFFICE_BANK_ACC_ID → PDC.OFFICE_BANK_ACC_ID; REF_PDC_CUSTODY.REF_PDC_CUSTODY_ID → PDC.REF_PDC_CUSTODY_ID; PAY_RCV_D_TRX.PAY_RCV_D_TRX_ID → PDC.PAY_RCV_D_ID; PDC.PDC_ID → PDC_AGRMNT.PDC_ID; PDC.PDC_ID → PDC_HIST.PDC_ID; PDC.PDC_ID → PDC_CANCEL_D.PDC_ID; PDC.PDC_ID → PDC_RETURN_D.PDC_ID; PDC.PDC_ID → PDC_SEND_D.PDC_ID; PDC.PDC_ID → PDC_TRANSIT_D.PDC_ID; PDC.PDC_ID → PDC_WITHDRAW_D.PDC_ID.

### PDC_AGRMNT
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | pdc: 0/1 | TBD / TBD |
| PDC_AGRMNT_ID | pdc: 1/0 | TBD / TBD |
| PDC_ID | pdc: 0/1 | TBD / TBD |

Edges: AGRMNT_ACC_MNT.AGRMNT_ID → PDC_AGRMNT.AGRMNT_ID; PDC.PDC_ID → PDC_AGRMNT.PDC_ID; PDC_AGRMNT.PDC_AGRMNT_ID → PDC_AGRMNT_ALLOC.PDC_AGRMNT_ID.

### PDC_AGRMNT_ALLOC
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PDC_AGRMNT_ALLOC_ID | pdc: 1/0 | TBD / TBD |
| PDC_AGRMNT_ID | pdc: 0/1 | TBD / TBD |
| REF_PAYMENT_ALLOC_ID | pdc: 0/1 | TBD / TBD |

Edges: PDC_AGRMNT.PDC_AGRMNT_ID → PDC_AGRMNT_ALLOC.PDC_AGRMNT_ID; REF_PAYMENT_ALLOC.REF_PAYMENT_ALLOC_ID → PDC_AGRMNT_ALLOC.REF_PAYMENT_ALLOC_ID.

### PDC_CANCEL_D
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PDC_CANCEL_D_ID | pdc: 1/0 | TBD / TBD |
| PDC_CANCEL_H_ID | pdc: 0/1 | TBD / TBD |
| PDC_ID | pdc: 0/1 | TBD / TBD |

Edges: PDC_CANCEL_H.PDC_CANCEL_H_ID → PDC_CANCEL_D.PDC_CANCEL_H_ID; PDC.PDC_ID → PDC_CANCEL_D.PDC_ID.

### PDC_CANCEL_H
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PDC_CANCEL_H_ID | pdc: 1/0 | TBD / TBD |

Edges: PDC_CANCEL_H.PDC_CANCEL_H_ID → PDC_CANCEL_D.PDC_CANCEL_H_ID.

### PDC_HIST
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| OFFICE_BANK_ACC_ID | pdc: 0/1 | TBD / TBD |
| PDC_HIST_ID | pdc: 1/0 | TBD / TBD |
| PDC_ID | pdc: 0/1 | TBD / TBD |
| REF_OFFICE_ID | pdc: 0/1 | TBD / TBD |
| REF_REASON_ID | pdc: 0/1 | TBD / TBD |

Edges: PDC.PDC_ID → PDC_HIST.PDC_ID; OFFICE_BANK_ACC.OFFICE_BANK_ACC_ID → PDC_HIST.OFFICE_BANK_ACC_ID; REF_OFFICE.REF_OFFICE_ID → PDC_HIST.REF_OFFICE_ID; REF_REASON.REF_REASON_ID → PDC_HIST.REF_REASON_ID.

### PDC_RECEIPT
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| LAST_RECEIVE_BY_REF_USER_ID | pdc: 0/1 | TBD / TBD |
| PDC_RECEIPT_ID | pdc: 1/0 | TBD / TBD |
| RECEIPT_FORM_ID | pdc: 0/1 | TBD / TBD |
| REF_OFFICE_ID | pdc: 0/1 | TBD / TBD |

Edges: PDC_RECEIPT.PDC_RECEIPT_ID → PDC.PDC_RECEIPT_ID; REF_OFFICE.REF_OFFICE_ID → PDC_RECEIPT.REF_OFFICE_ID; REF_USER.REF_USER_ID → PDC_RECEIPT.LAST_RECEIVE_BY_REF_USER_ID; RECEIPT_FORM.RECEIPT_FORM_ID → PDC_RECEIPT.RECEIPT_FORM_ID; PDC_RECEIPT.PDC_RECEIPT_ID → PDC_RECEIPT_HIST.PDC_RECEIPT_ID.

### PDC_RECEIPT_HIST
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PDC_RECEIPT_HIST_ID | pdc: 1/0 | TBD / TBD |
| PDC_RECEIPT_ID | pdc: 0/1 | TBD / TBD |
| RECEIVE_BY_REF_USER_ID | pdc: 0/1 | TBD / TBD |

Edges: PDC_RECEIPT.PDC_RECEIPT_ID → PDC_RECEIPT_HIST.PDC_RECEIPT_ID; REF_USER.REF_USER_ID → PDC_RECEIPT_HIST.RECEIVE_BY_REF_USER_ID.

### PDC_RETURN_D
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PDC_ID | pdc: 0/1 | TBD / TBD |
| PDC_RETURN_D_ID | pdc: 1/0 | TBD / TBD |
| PDC_RETURN_H_ID | pdc: 0/1 | TBD / TBD |

Edges: PDC_RETURN_H.PDC_RETURN_H_ID → PDC_RETURN_D.PDC_RETURN_H_ID; PDC.PDC_ID → PDC_RETURN_D.PDC_ID.

### PDC_RETURN_H
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PDC_RETURN_H_ID | pdc: 1/0 | TBD / TBD |

Edges: PDC_RETURN_H.PDC_RETURN_H_ID → PDC_RETURN_D.PDC_RETURN_H_ID.

### PDC_SEND_D
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PDC_ID | pdc: 0/1 | TBD / TBD |
| PDC_SEND_D_ID | pdc: 1/0 | TBD / TBD |
| PDC_SEND_H_ID | pdc: 0/1 | TBD / TBD |

Edges: PDC_SEND_H.PDC_SEND_H_ID → PDC_SEND_D.PDC_SEND_H_ID; PDC.PDC_ID → PDC_SEND_D.PDC_ID.

### PDC_SEND_H
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PDC_SEND_H_ID | pdc: 1/0 | TBD / TBD |
| REF_PDC_CUSTODY_ID | pdc: 0/1 | TBD / TBD |

Edges: PDC_SEND_H.PDC_SEND_H_ID → PDC_SEND_D.PDC_SEND_H_ID; REF_PDC_CUSTODY.REF_PDC_CUSTODY_ID → PDC_SEND_H.REF_PDC_CUSTODY_ID.

### PDC_TRANSIT_D
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PDC_ID | pdc: 0/1 | TBD / TBD |
| PDC_TRANSIT_D_ID | pdc: 1/0 | TBD / TBD |
| PDC_TRANSIT_H_ID | pdc: 0/1 | TBD / TBD |

Edges: PDC_TRANSIT_H.PDC_TRANSIT_H_ID → PDC_TRANSIT_D.PDC_TRANSIT_H_ID; PDC.PDC_ID → PDC_TRANSIT_D.PDC_ID.

### PDC_TRANSIT_H
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PDC_TRANSIT_H_ID | pdc: 1/0 | TBD / TBD |
| REF_OFFICE_ID_FROM_REF_OFFICE_ID | pdc: 0/1 | TBD / TBD |
| REF_OFFICE_ID_TO_REF_OFFICE_ID | pdc: 0/1 | TBD / TBD |

Edges: PDC_TRANSIT_H.PDC_TRANSIT_H_ID → PDC_TRANSIT_D.PDC_TRANSIT_H_ID; REF_OFFICE.REF_OFFICE_ID → PDC_TRANSIT_H.REF_OFFICE_ID_FROM_REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → PDC_TRANSIT_H.REF_OFFICE_ID_TO_REF_OFFICE_ID.

### PDC_WITHDRAW_D
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PDC_ID | pdc: 0/1 | TBD / TBD |
| PDC_WITHDRAW_D_ID | pdc: 1/0 | TBD / TBD |
| PDC_WITHDRAW_H_ID | pdc: 0/1 | TBD / TBD |

Edges: PDC_WITHDRAW_H.PDC_WITHDRAW_H_ID → PDC_WITHDRAW_D.PDC_WITHDRAW_H_ID; PDC.PDC_ID → PDC_WITHDRAW_D.PDC_ID.

### PDC_WITHDRAW_H
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PDC_WITHDRAW_H_ID | pdc: 1/0 | TBD / TBD |
| REF_PDC_CUSTODY_ID | pdc: 0/1 | TBD / TBD |

Edges: PDC_WITHDRAW_H.PDC_WITHDRAW_H_ID → PDC_WITHDRAW_D.PDC_WITHDRAW_H_ID; REF_PDC_CUSTODY.REF_PDC_CUSTODY_ID → PDC_WITHDRAW_H.REF_PDC_CUSTODY_ID.

### PROD
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PROD_ID | core: 1/0 | TBD / TBD |

Edges: PROD.PROD_ID → PROD_BRANCH.PROD_ID.

### PROD_BRANCH
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PROD_BRANCH_ID | core: 1/0 | TBD / TBD |
| PROD_ID | core: 0/1 | TBD / TBD |

Edges: PROD.PROD_ID → PROD_BRANCH.PROD_ID; PROD_BRANCH.PROD_BRANCH_ID → PROD_OFFERING.PROD_BRANCH_ID.

### PROD_OFFERING
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PROD_BRANCH_ID | core: 0/1 | TBD / TBD |
| PROD_OFFERING_ID | core: 1/0 | TBD / TBD |

Edges: PROD_BRANCH.PROD_BRANCH_ID → PROD_OFFERING.PROD_BRANCH_ID; PROD_OFFERING.PROD_OFFERING_ID → PROD_OFFERING_H.PROD_OFFERING_ID.

### PROD_OFFERING_H
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PROD_OFFERING_H_ID | core: 1/0 | TBD / TBD |
| PROD_OFFERING_ID | core: 0/1 | TBD / TBD |

Edges: PROD_OFFERING.PROD_OFFERING_ID → PROD_OFFERING_H.PROD_OFFERING_ID; PROD_OFFERING_H.PROD_OFFERING_H_ID → AGRMNT.PROD_OFFERING_H_ID; PROD_OFFERING_H.PROD_OFFERING_H_ID → APP.PROD_OFFERING_H_ID.

### RAL
Groups: core, koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ASSET_ID | koleksi: 0/1 | TBD / TBD |
| APV_BY_REF_USER_ID | koleksi: 0/1 | TBD / TBD |
| BAST_PRINTED_BY_REF_USER_ID | koleksi: 0/1 | TBD / TBD |
| COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| COLL_AGRMNT_ID | core: 0/1, koleksi: 0/1 | TBD / TBD |
| COLL_GRP_ID | koleksi: 0/1 | TBD / TBD |
| RAL_ID | core: 1/0, koleksi: 1/0 | TBD / TBD |
| RAL_PRINTED_BY_REF_USER_ID | koleksi: 0/1 | TBD / TBD |
| RELEASE_REF_REASON_ID | koleksi: 0/1 | TBD / TBD |
| REQ_BY_REF_USER_ID | koleksi: 0/1 | TBD / TBD |
| SIGNER_ID | koleksi: 0/1 | TBD / TBD |

Edges: COLL_AGRMNT.COLL_AGRMNT_ID → RAL.COLL_AGRMNT_ID; RAL.RAL_ID → REPO_H.RAL_ID; RAL.RAL_ID → COLL_ACTIVITY_HIST.RAL_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → RAL.AGRMNT_ASSET_ID; COLL_GRP.COLL_GRP_ID → RAL.COLL_GRP_ID; COLLECTOR.COLLECTOR_ID → RAL.COLLECTOR_ID; REF_EMP.REF_EMP_ID → RAL.SIGNER_ID; REF_REASON.REF_REASON_ID → RAL.RELEASE_REF_REASON_ID; REF_USER.REF_USER_ID → RAL.APV_BY_REF_USER_ID; REF_USER.REF_USER_ID → RAL.BAST_PRINTED_BY_REF_USER_ID; REF_USER.REF_USER_ID → RAL.RAL_PRINTED_BY_REF_USER_ID; REF_USER.REF_USER_ID → RAL.REQ_BY_REF_USER_ID; RAL.RAL_ID → RAL_CHG_EXECUTOR_HIST.RAL_ID; RAL.RAL_ID → RAL_EXTEND_HIST.RAL_ID.

### RAL_CHG_EXECUTOR_HIST
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| NEW_COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| OLD_COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| RAL_CHG_EXECUTOR_HIST_ID | koleksi: 1/0 | TBD / TBD |
| RAL_ID | koleksi: 0/1 | TBD / TBD |

Edges: RAL.RAL_ID → RAL_CHG_EXECUTOR_HIST.RAL_ID; COLLECTOR.COLLECTOR_ID → RAL_CHG_EXECUTOR_HIST.NEW_COLLECTOR_ID; COLLECTOR.COLLECTOR_ID → RAL_CHG_EXECUTOR_HIST.OLD_COLLECTOR_ID.

### RAL_EXTEND_HIST
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| RAL_EXTEND_HIST_ID | koleksi: 1/0 | TBD / TBD |
| RAL_ID | koleksi: 0/1 | TBD / TBD |

Edges: RAL.RAL_ID → RAL_EXTEND_HIST.RAL_ID.

### RAL_HIST
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| EXTERNAL_COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| RAL_HIST_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLLECTOR.COLLECTOR_ID → RAL_HIST.COLLECTOR_ID; EXTERNAL_COLLECTOR.EXTERNAL_COLLECTOR_ID → RAL_HIST.EXTERNAL_COLLECTOR_ID.

### RECEIPT_FORM
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| RECEIPT_FORM_ID | pdc: 1/0 | TBD / TBD |

Edges: RECEIPT_FORM.RECEIPT_FORM_ID → PDC_RECEIPT.RECEIPT_FORM_ID.

### REF_ACC_PAYABLE_TYPE
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_ACC_PAYABLE_TYPE_ID | core: 1/0 | TBD / TBD |

Edges: REF_ACC_PAYABLE_TYPE.REF_ACC_PAYABLE_TYPE_ID → ACC_PAYABLE.REF_ACC_PAYABLE_TYPE_ID.

### REF_ADD_CVG_TYPE
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_ADD_CVG_TYPE_ID | asuransi: 1/0 | TBD / TBD |

Edges: REF_ADD_CVG_TYPE.REF_ADD_CVG_TYPE_ID → INS_ASSET_CUST_D.REF_ADD_CVG_TYPE_ID; REF_ADD_CVG_TYPE.REF_ADD_CVG_TYPE_ID → INS_ASSET_INSCO_D.REF_ADD_CVG_TYPE_ID; REF_ADD_CVG_TYPE.REF_ADD_CVG_TYPE_ID → INS_POLICY_CVG_D_CHKLST.REF_ADD_CVG_TYPE_ID; REF_ADD_CVG_TYPE.REF_ADD_CVG_TYPE_ID → INS_ADD_CVG_CUST.REF_ADD_CVG_TYPE_ID.

### REF_ASSET_CONDITION
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_ASSET_CONDITION_ID | asuransi: 1/0 | TBD / TBD |

Edges: REF_ASSET_CONDITION.REF_ASSET_CONDITION_ID → INS_SUM_INSURED.REF_ASSET_CONDITION_ID.

### REF_BANK
Groups: asuransi, koleksi, pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_BANK_ID | asuransi: 1/0, koleksi: 1/0, pdc: 1/0 | TBD / TBD |

Edges: REF_BANK.REF_BANK_ID → INS_ASSET_CLAIM_CUST.REF_BANK_ID; REF_BANK.REF_BANK_ID → INSCO_BRANCH.REF_BANK_ID; REF_BANK.REF_BANK_ID → COLL_EXPENSE.TRF_TO_REF_BANK_ID; REF_BANK.REF_BANK_ID → PDC.REF_BANK_ID.

### REF_CURR
Groups: core, koleksi, pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_CURR_ID | core: 1/0, koleksi: 1/0, pdc: 1/0 | TBD / TBD |

Edges: REF_CURR.REF_CURR_ID → APP.REF_CURR_ID; REF_CURR.REF_CURR_ID → COLL_AGRMNT.REF_CURR_ID; REF_CURR.REF_CURR_ID → REF_PDC_CUSTODY_FEE.REF_CURR_ID.

### REF_CUST_MODEL
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_CUST_MODEL_ID | survey: 1/0 | TBD / TBD |

Edges: REF_CUST_MODEL.REF_CUST_MODEL_ID → SRVY_TASK.REF_CUST_MODEL_ID.

### REF_EMP
Groups: core, koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_EMP_ID | core: 1/0, koleksi: 1/0 | TBD / TBD |

Edges: REF_EMP.REF_EMP_ID → REF_USER.REF_EMP_ID; REF_EMP.REF_EMP_ID → EMP_POSITION.REF_EMP_ID; REF_EMP.REF_EMP_ID → COLL_GRP.GRP_HEAD_REF_EMP_ID; REF_EMP.REF_EMP_ID → RAL.SIGNER_ID.

### REF_MAIN_CVG_TYPE
Groups: asuransi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_MAIN_CVG_TYPE_ID | asuransi: 1/0 | TBD / TBD |

Edges: REF_MAIN_CVG_TYPE.REF_MAIN_CVG_TYPE_ID → INS_ASSET_CUST_H.REF_MAIN_CVG_TYPE_ID; REF_MAIN_CVG_TYPE.REF_MAIN_CVG_TYPE_ID → INS_ASSET_INSCO_H.REF_MAIN_CVG_TYPE_ID; REF_MAIN_CVG_TYPE.REF_MAIN_CVG_TYPE_ID → INS_POLICY_CVG_H_CHKLST.REF_MAIN_CVG_TYPE_ID; REF_MAIN_CVG_TYPE.REF_MAIN_CVG_TYPE_ID → INS_MAIN_CVG_CUST.REF_MAIN_CVG_TYPE_ID.

### REF_OFFICE
Groups: core, asuransi, koleksi, pdc, survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_OFFICE_ID | core: 1/0, asuransi: 1/0, koleksi: 1/0, pdc: 1/0, survey: 1/0 | TBD / TBD |

Edges: REF_OFFICE.REF_OFFICE_ID → APP.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → AGRMNT.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → PAY_HIST_H.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → EMP_POSITION.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → INS_BATCH_PAYMENT_H.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → INSCO_BRANCH_MEMBER.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → COLL_AGRMNT.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → FIELD_COLL_GRP_OFFICE.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → DESK_COLL_GRP_OFFICE.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → COLL_REMINDER.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → PDC.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → PDC_RECEIPT.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → PDC_HIST.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → PDC_TRANSIT_H.REF_OFFICE_ID_FROM_REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → PDC_TRANSIT_H.REF_OFFICE_ID_TO_REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → PAY_RCV_D_TRX.RECIPIENT_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → SRVY_ORDER.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → SRVY_FORM_SCHM_MBR.REF_OFFICE_ID; REF_OFFICE.REF_OFFICE_ID → CENTER_GRP_OFFICE_MBR.REF_OFFICE_ID.

### REF_PAYMENT_ALLOC
Groups: core, pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_PAYMENT_ALLOC_ID | core: 1/0, pdc: 1/0 | TBD / TBD |

Edges: REF_PAYMENT_ALLOC.REF_PAYMENT_ALLOC_ID → PAY_HIST_D.REF_PAYMENT_ALLOC_ID; REF_PAYMENT_ALLOC.REF_PAYMENT_ALLOC_ID → PDC_AGRMNT_ALLOC.REF_PAYMENT_ALLOC_ID.

### REF_PDC_CUSTODY
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_PDC_CUSTODY_ID | pdc: 1/0 | TBD / TBD |

Edges: REF_PDC_CUSTODY.REF_PDC_CUSTODY_ID → PDC.REF_PDC_CUSTODY_ID; REF_PDC_CUSTODY.REF_PDC_CUSTODY_ID → PDC_SEND_H.REF_PDC_CUSTODY_ID; REF_PDC_CUSTODY.REF_PDC_CUSTODY_ID → PDC_WITHDRAW_H.REF_PDC_CUSTODY_ID; REF_PDC_CUSTODY.REF_PDC_CUSTODY_ID → REF_PDC_CUSTODY_FEE.REF_PDC_CUSTODY_ID.

### REF_PDC_CUSTODY_FEE
Groups: pdc

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_CURR_ID | pdc: 0/1 | TBD / TBD |
| REF_PDC_CUSTODY_FEE_ID | pdc: 1/0 | TBD / TBD |
| REF_PDC_CUSTODY_ID | pdc: 0/1 | TBD / TBD |

Edges: REF_PDC_CUSTODY.REF_PDC_CUSTODY_ID → REF_PDC_CUSTODY_FEE.REF_PDC_CUSTODY_ID; REF_CURR.REF_CURR_ID → REF_PDC_CUSTODY_FEE.REF_CURR_ID.

### REF_REASON
Groups: asuransi, koleksi, pdc, survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_REASON_ID | asuransi: 1/0, koleksi: 1/0, pdc: 1/0, survey: 1/0 | TBD / TBD |

Edges: REF_REASON.REF_REASON_ID → INS_CLAIM.REF_REASON_ID; REF_REASON.REF_REASON_ID → INS_ASSET_CLAIM_CUST.REF_REASON_ID; REF_REASON.REF_REASON_ID → INS_ASSET_CLAIM_INSCO.REJECT_REASON_ID; REF_REASON.REF_REASON_ID → INS_ASSET_TMNT_CUST.REF_REASON_ID; REF_REASON.REF_REASON_ID → CONTINUE_CREDIT.REVERSE_REF_REASON_ID; REF_REASON.REF_REASON_ID → COLL_EXPENSE.REQ_REF_REASON_ID; REF_REASON.REF_REASON_ID → COLL_EXPENSE.REVERSE_REF_REASON_ID; REF_REASON.REF_REASON_ID → RAL.RELEASE_REF_REASON_ID; REF_REASON.REF_REASON_ID → PDC_HIST.REF_REASON_ID; REF_REASON.REF_REASON_ID → SRVY_TASK.REF_REASON_ID.

### REF_USER
Groups: core, asuransi, koleksi, pdc, survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_EMP_ID | core: 0/1 | TBD / TBD |
| REF_USER_ID | core: 1/0, asuransi: 1/0, koleksi: 1/0, pdc: 1/0, survey: 1/0 | TBD / TBD |

Edges: REF_EMP.REF_EMP_ID → REF_USER.REF_EMP_ID; REF_USER.REF_USER_ID → COLLECTOR.REF_USER_ID; REF_USER.REF_USER_ID → INS_BATCH_PAYMENT_H.REF_USER_ID; REF_USER.REF_USER_ID → COLL_AGRMNT.INV_EXEC_REF_USER_ID; REF_USER.REF_USER_ID → CONTINUE_CREDIT.REVERSE_BY_REF_USER_ID; REF_USER.REF_USER_ID → COLL_REMINDER.PRINTED_BY_REF_USER_ID; REF_USER.REF_USER_ID → COLL_REMINDER.CALL_REMIND_BY_REF_USER_ID; REF_USER.REF_USER_ID → COLL_BLOCK_HIST.REF_USER_ID; REF_USER.REF_USER_ID → COLL_EXPENSE.REQ_BY_REF_USER_ID; REF_USER.REF_USER_ID → COLL_EXPENSE.REVERSE_BY_REF_USER_ID; REF_USER.REF_USER_ID → RAL.APV_BY_REF_USER_ID; REF_USER.REF_USER_ID → RAL.BAST_PRINTED_BY_REF_USER_ID; REF_USER.REF_USER_ID → RAL.RAL_PRINTED_BY_REF_USER_ID; REF_USER.REF_USER_ID → RAL.REQ_BY_REF_USER_ID; REF_USER.REF_USER_ID → COLL_ASSET_RELEASE_H.RELEASE_BY_REF_USER_ID; REF_USER.REF_USER_ID → COLL_PDC_REQ.PRINTED_BY_REF_USER_ID; REF_USER.REF_USER_ID → PDC_RECEIPT.LAST_RECEIVE_BY_REF_USER_ID; REF_USER.REF_USER_ID → PDC_RECEIPT_HIST.RECEIVE_BY_REF_USER_ID; REF_USER.REF_USER_ID → SRVY_ORDER.REQ_BY_REF_USER_ID; REF_USER.REF_USER_ID → SRVY_ORDER.ASSIGN_BY_REF_USER_ID; REF_USER.REF_USER_ID → SRVY_ORDER.SUBMIT_BY_REF_USER_ID; REF_USER.REF_USER_ID → SRVY_TASK.REVIEW_BY_REF_USER_ID; REF_USER.REF_USER_ID → SURVEYOR.REF_USER_ID.

### REF_WOP
Groups: asuransi, koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_WOP_CODE | asuransi: 1/0, koleksi: 1/0 | TBD / TBD |

Edges: REF_WOP.REF_WOP_CODE → INS_REFUND.REF_WOP_CODE; REF_WOP.REF_WOP_CODE → COLL_AGRMNT.LAST_REF_WOP_CODE.

### REF_ZIPCODE
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_ZIPCODE_ID | koleksi: 1/0 | TBD / TBD |

Edges: REF_ZIPCODE.REF_ZIPCODE_ID → COLL_GRP.REF_ZIPCODE_ID; REF_ZIPCODE.REF_ZIPCODE_ID → COLL_ZIPCODE_AREA_D.REF_ZIPCODE_ID.

### REM_DEAL_TRX
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_AGRMNT_ID | koleksi: 0/1 | TBD / TBD |
| COLL_GRP_ID | koleksi: 0/1 | TBD / TBD |
| DEAL_BY_COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| REM_DEAL_TRX_ID | koleksi: 1/0 | TBD / TBD |

Edges: COLL_AGRMNT.COLL_AGRMNT_ID → REM_DEAL_TRX.COLL_AGRMNT_ID; COLL_GRP.COLL_GRP_ID → REM_DEAL_TRX.COLL_GRP_ID; COLLECTOR.COLLECTOR_ID → REM_DEAL_TRX.DEAL_BY_COLLECTOR_ID.

### REPO_D
Groups: koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| COLL_ASSET_CHECK_LIST_ID | koleksi: 0/1 | TBD / TBD |
| REPO_D_ID | koleksi: 1/0 | TBD / TBD |
| REPO_H_ID | koleksi: 0/1 | TBD / TBD |

Edges: REPO_H.REPO_H_ID → REPO_D.REPO_H_ID; COLL_ASSET_CHECK_LIST.COLL_ASSET_CHECK_LIST_ID → REPO_D.COLL_ASSET_CHECK_LIST_ID; REPO_D.REPO_D_ID → COLL_ASSET_RELEASE_D.REPO_D_ID.

### REPO_H
Groups: core, koleksi

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ASSET_ID | koleksi: 0/1 | TBD / TBD |
| COLLECTOR_ID | koleksi: 0/1 | TBD / TBD |
| COLL_AGRMNT_ID | koleksi: 0/1 | TBD / TBD |
| COLL_GRP_ID | koleksi: 0/1 | TBD / TBD |
| RAL_ID | core: 0/1, koleksi: 0/1 | TBD / TBD |
| REPO_H_ID | core: 1/0, koleksi: 1/0 | TBD / TBD |

Edges: RAL.RAL_ID → REPO_H.RAL_ID; AGRMNT_ASSET.AGRMNT_ASSET_ID → REPO_H.AGRMNT_ASSET_ID; COLL_AGRMNT.COLL_AGRMNT_ID → REPO_H.COLL_AGRMNT_ID; COLL_GRP.COLL_GRP_ID → REPO_H.COLL_GRP_ID; COLLECTOR.COLLECTOR_ID → REPO_H.COLLECTOR_ID; REPO_H.REPO_H_ID → REPO_D.REPO_H_ID; REPO_H.REPO_H_ID → INV_AUCTION_ACT.REPO_H_ID; REPO_H.REPO_H_ID → INV_SELLING_TRX_H.REPO_H_ID; REPO_H.REPO_H_ID → CHG_INV_EXPECTED_DT_HIST.REPO_H_ID.

### RETURN_HANDLING
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | survey: 0/1 | TBD / TBD |
| APP_ID | survey: 0/1 | TBD / TBD |
| RETURN_HANDLING_ID | survey: 1/0 | TBD / TBD |

Edges: RETURN_HANDLING.RETURN_HANDLING_ID → SRVY_ORDER.RETURN_HANDLING_ID; AGRMNT.AGRMNT_ID → RETURN_HANDLING.AGRMNT_ID; APP.APP_ID → RETURN_HANDLING.APP_ID; RETURN_HANDLING.RETURN_HANDLING_ID → RETURN_HANDLING_SURVEY.RETURN_HANDLING_ID.

### RETURN_HANDLING_SURVEY
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| RETURN_HANDLING_ID | survey: 0/1 | TBD / TBD |
| RETURN_HANDLING_SURVEY_ID | survey: 1/0 | TBD / TBD |

Edges: RETURN_HANDLING.RETURN_HANDLING_ID → RETURN_HANDLING_SURVEY.RETURN_HANDLING_ID.

### SRVY_ANSWER_OPTION
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| SRVY_ANSWER_OPTION_ID | survey: 1/0 | TBD / TBD |
| SRVY_QUEST_MASTER_ID | survey: 0/1 | TBD / TBD |

Edges: SRVY_ANSWER_OPTION.SRVY_ANSWER_OPTION_ID → SRVY_RESULT.SRVY_ANSWER_OPTION_ID; SRVY_QUEST_MASTER.SRVY_QUEST_MASTER_ID → SRVY_ANSWER_OPTION.SRVY_QUEST_MASTER_ID.

### SRVY_FORM_SCHM
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| SRVY_FORM_SCHM_ID | survey: 1/0 | TBD / TBD |

Edges: SRVY_FORM_SCHM.SRVY_FORM_SCHM_ID → SRVY_TASK.SRVY_FORM_SCHM_ID; SRVY_FORM_SCHM.SRVY_FORM_SCHM_ID → SRVY_FORM_SCHM_MBR.SRVY_FORM_SCHM_ID.

### SRVY_FORM_SCHM_MBR
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_OFFICE_ID | survey: 0/1 | TBD / TBD |
| SRVY_FORM_SCHM_ID | survey: 0/1 | TBD / TBD |
| SRVY_FORM_SCHM_MBR_ID | survey: 1/0 | TBD / TBD |
| SRVY_QUEST_GROUP_ID | survey: 0/1 | TBD / TBD |

Edges: SRVY_FORM_SCHM.SRVY_FORM_SCHM_ID → SRVY_FORM_SCHM_MBR.SRVY_FORM_SCHM_ID; SRVY_QUEST_GROUP.SRVY_QUEST_GROUP_ID → SRVY_FORM_SCHM_MBR.SRVY_QUEST_GROUP_ID; REF_OFFICE.REF_OFFICE_ID → SRVY_FORM_SCHM_MBR.REF_OFFICE_ID.

### SRVY_ORDER
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| ASSIGN_BY_REF_USER_ID | survey: 0/1 | TBD / TBD |
| CUST_ID | survey: 0/1 | TBD / TBD |
| REF_OFFICE_ID | survey: 0/1 | TBD / TBD |
| REQ_BY_REF_USER_ID | survey: 0/1 | TBD / TBD |
| RETURN_HANDLING_ID | survey: 0/1 | TBD / TBD |
| SRVY_ORDER_ID | survey: 1/0 | TBD / TBD |
| SUBMIT_BY_REF_USER_ID | survey: 0/1 | TBD / TBD |

Edges: SRVY_ORDER.SRVY_ORDER_ID → SRVY_TASK.SRVY_ORDER_ID; REF_OFFICE.REF_OFFICE_ID → SRVY_ORDER.REF_OFFICE_ID; REF_USER.REF_USER_ID → SRVY_ORDER.REQ_BY_REF_USER_ID; REF_USER.REF_USER_ID → SRVY_ORDER.ASSIGN_BY_REF_USER_ID; REF_USER.REF_USER_ID → SRVY_ORDER.SUBMIT_BY_REF_USER_ID; CUST.CUST_ID → SRVY_ORDER.CUST_ID; RETURN_HANDLING.RETURN_HANDLING_ID → SRVY_ORDER.RETURN_HANDLING_ID; SRVY_ORDER.SRVY_ORDER_ID → APP.NEW_APP_SRVY_ORDER_ID; SRVY_ORDER.SRVY_ORDER_ID → MOU.SRVY_ORDER_ID; SRVY_ORDER.SRVY_ORDER_ID → AGRMNT_TRF_TRX.CUST_SRVY_ORDER_ID; SRVY_ORDER.SRVY_ORDER_ID → AGRMNT_TRF_TRX.SPOUSE_SRVY_ORDER_ID; SRVY_ORDER.SRVY_ORDER_ID → AGRMNT_TRF_TRX_GUARANTOR.SRVY_ORDER_ID.

### SRVY_QUEST_GROUP
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| SRVY_QUEST_GROUP_ID | survey: 1/0 | TBD / TBD |

Edges: SRVY_QUEST_GROUP.SRVY_QUEST_GROUP_ID → SRVY_RESULT.SRVY_QUEST_GROUP_ID; SRVY_QUEST_GROUP.SRVY_QUEST_GROUP_ID → SRVY_QUEST_MASTER.SRVY_QUEST_GROUP_ID; SRVY_QUEST_GROUP.SRVY_QUEST_GROUP_ID → SRVY_FORM_SCHM_MBR.SRVY_QUEST_GROUP_ID.

### SRVY_QUEST_MASTER
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| SRVY_QUEST_GROUP_ID | survey: 0/1 | TBD / TBD |
| SRVY_QUEST_MASTER_ID | survey: 1/0 | TBD / TBD |

Edges: SRVY_QUEST_MASTER.SRVY_QUEST_MASTER_ID → SRVY_RESULT.SRVY_QUEST_MASTER_ID; SRVY_QUEST_GROUP.SRVY_QUEST_GROUP_ID → SRVY_QUEST_MASTER.SRVY_QUEST_GROUP_ID; SRVY_QUEST_MASTER.SRVY_QUEST_MASTER_ID → SRVY_ANSWER_OPTION.SRVY_QUEST_MASTER_ID.

### SRVY_RESULT
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| SRVY_ANSWER_OPTION_ID | survey: 0/1 | TBD / TBD |
| SRVY_QUEST_GROUP_ID | survey: 0/1 | TBD / TBD |
| SRVY_QUEST_MASTER_ID | survey: 0/1 | TBD / TBD |
| SRVY_RESULT_ID | survey: 1/0 | TBD / TBD |
| SRVY_TASK_ID | survey: 0/1 | TBD / TBD |

Edges: SRVY_TASK.SRVY_TASK_ID → SRVY_RESULT.SRVY_TASK_ID; SRVY_QUEST_GROUP.SRVY_QUEST_GROUP_ID → SRVY_RESULT.SRVY_QUEST_GROUP_ID; SRVY_QUEST_MASTER.SRVY_QUEST_MASTER_ID → SRVY_RESULT.SRVY_QUEST_MASTER_ID; SRVY_ANSWER_OPTION.SRVY_ANSWER_OPTION_ID → SRVY_RESULT.SRVY_ANSWER_OPTION_ID.

### SRVY_TASK
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| PREV_SURVEYOR_ID | survey: 0/1 | TBD / TBD |
| REF_CUST_MODEL_ID | survey: 0/1 | TBD / TBD |
| REF_REASON_ID | survey: 0/1 | TBD / TBD |
| REVIEW_BY_REF_USER_ID | survey: 0/1 | TBD / TBD |
| SRVY_FORM_SCHM_ID | survey: 0/1 | TBD / TBD |
| SRVY_ORDER_ID | survey: 0/1 | TBD / TBD |
| SRVY_TASK_ID | survey: 1/0 | TBD / TBD |
| SURVEYOR_ID | survey: 0/1 | TBD / TBD |

Edges: SRVY_ORDER.SRVY_ORDER_ID → SRVY_TASK.SRVY_ORDER_ID; SURVEYOR.SURVEYOR_ID → SRVY_TASK.SURVEYOR_ID; SURVEYOR.SURVEYOR_ID → SRVY_TASK.PREV_SURVEYOR_ID; REF_USER.REF_USER_ID → SRVY_TASK.REVIEW_BY_REF_USER_ID; REF_CUST_MODEL.REF_CUST_MODEL_ID → SRVY_TASK.REF_CUST_MODEL_ID; SRVY_FORM_SCHM.SRVY_FORM_SCHM_ID → SRVY_TASK.SRVY_FORM_SCHM_ID; REF_REASON.REF_REASON_ID → SRVY_TASK.REF_REASON_ID; SRVY_TASK.SRVY_TASK_ID → SRVY_RESULT.SRVY_TASK_ID.

### SUPPL
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| SUPPL_ID | core: 1/0 | TBD / TBD |

Edges: SUPPL.SUPPL_ID → SUPPL_BRANCH.SUPPL_ID.

### SUPPL_BRANCH
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| SUPPL_BRANCH_ID | core: 1/0 | TBD / TBD |
| SUPPL_ID | core: 0/1 | TBD / TBD |

Edges: SUPPL.SUPPL_ID → SUPPL_BRANCH.SUPPL_ID; SUPPL_BRANCH.SUPPL_BRANCH_ID → SUPPL_BRANCH_EMP.SUPPL_BRANCH_ID; SUPPL_BRANCH.SUPPL_BRANCH_ID → AGRMNT_COMMISSION.SUPPL_BRANCH_ID.

### SUPPL_BRANCH_EMP
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| SUPPL_BRANCH_EMP_ID | core: 1/0 | TBD / TBD |
| SUPPL_BRANCH_ID | core: 0/1 | TBD / TBD |

Edges: SUPPL_BRANCH.SUPPL_BRANCH_ID → SUPPL_BRANCH_EMP.SUPPL_BRANCH_ID; SUPPL_BRANCH_EMP.SUPPL_BRANCH_EMP_ID → AGRMNT_COMMISSION.SUPPL_BRANCH_EMP_ID.

### SURVEYOR
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| REF_USER_ID | survey: 0/1 | TBD / TBD |
| SURVEYOR_ID | survey: 1/0 | TBD / TBD |

Edges: SURVEYOR.SURVEYOR_ID → SRVY_TASK.SURVEYOR_ID; SURVEYOR.SURVEYOR_ID → SRVY_TASK.PREV_SURVEYOR_ID; REF_USER.REF_USER_ID → SURVEYOR.REF_USER_ID; SURVEYOR.SURVEYOR_ID → SURVEYOR_SCHM.LAST_ASSIGN_SURVEYOR_ID; SURVEYOR.SURVEYOR_ID → SURVEYOR_SCHM_MBR.SURVEYOR_ID.

### SURVEYOR_SCHM
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| CENTER_GRP_ID | survey: 0/1 | TBD / TBD |
| LAST_ASSIGN_SURVEYOR_ID | survey: 0/1 | TBD / TBD |
| SURVEYOR_SCHM_ID | survey: 1/0 | TBD / TBD |

Edges: CENTER_GRP.CENTER_GRP_ID → SURVEYOR_SCHM.CENTER_GRP_ID; SURVEYOR.SURVEYOR_ID → SURVEYOR_SCHM.LAST_ASSIGN_SURVEYOR_ID; SURVEYOR_SCHM.SURVEYOR_SCHM_ID → SURVEYOR_SCHM_MBR.SURVEYOR_SCHM_ID.

### SURVEYOR_SCHM_MBR
Groups: survey

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| SURVEYOR_ID | survey: 0/1 | TBD / TBD |
| SURVEYOR_SCHM_ID | survey: 0/1 | TBD / TBD |
| SURVEYOR_SCHM_MBR_ID | survey: 1/0 | TBD / TBD |

Edges: SURVEYOR_SCHM.SURVEYOR_SCHM_ID → SURVEYOR_SCHM_MBR.SURVEYOR_SCHM_ID; SURVEYOR.SURVEYOR_ID → SURVEYOR_SCHM_MBR.SURVEYOR_ID.

### WRITE_OFF_TRX
Groups: core

| Visible column | Group: PK/FK | Type / nullability |
| --- | --- | --- |
| AGRMNT_ID | core: 0/1 | TBD / TBD |
| WRITE_OFF_TRX_ID | core: 1/0 | TBD / TBD |

Edges: AGRMNT_ACC_MNT.AGRMNT_ID → WRITE_OFF_TRX.AGRMNT_ID.
