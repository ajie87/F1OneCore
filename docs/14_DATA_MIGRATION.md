# Migration and cutover plan

TBD-14. No DDL or real data provided. ERD extracted keys are not a source-to-target mapping. Use only synthetic data in agent workspace. Legacy access by authorized client staff in controlled environment.

1. Inventory source tables, actual DDL, volume, currency, time zone, data lineage, legal retention. Agree scope: customer, agreements, schedule, payments, outstanding, fee/denda, docs, insurance, PDC, collection, GL and suspense. Assign source owner.
2. Profile duplicates, orphan keys, nulls, status mappings, inconsistent dates, rounding, trial balance. Do not fix silently; exception queue with owner and approval.
3. Map each source field to target, type, transform, validation, default policy, reference lookup and owner. Maintain stable legacy ID mapping. Stage batch with checksum, source cutoff, version and idempotent import. Record rejected rows separately.
4. Dry run with synthetic data, then approved protected environment; reconcile record counts, contract principal/interest/fees/suspense, schedule rows, total GL/trial balance, bank balances, asset custody, policy and document checksums. Per-contract and aggregate comparisons both required. Explain and approve every difference; no arbitrary tolerance.
5. Freeze or controlled delta capture, snapshot, final delta, run validated import and compare signed reports. Maintain legacy read-only and audit according to retention. Verify opening balances and next due dates. Parallel run at least agreed closing cycle.
6. Rollback decision: stop writes and outbound payments; preserve new transaction events, reconcile with source, replay or compensate according to approved plan. Do not restore over untracked transactions. Sponsor, finance and IT sign cutover and exit.

Mapping template: source_table, source_column, target_entity, target_field, data_type, transform, required, validation, owner, evidence, status TBD. See `tracking/migration-mapping-template.csv`.
