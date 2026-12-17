# UI/UX specification | backoffice

Proposed desktop-first responsive ERP. Bahasa Indonesia primary, English optional; business date and branch always visible. Use accessible contrast, keyboard navigation, labels and meaningful error text, target WCAG 2.2 AA. No PII in demo. Design system tokens TBD. Use table filters, saved views subject to scope, pagination, sort, detail tabs, task inbox. Avoid hiding errors or optimistic success on financial mutation.

| Screen | Key elements | Actions / guard |
| --- | --- | --- |
| Identitas, otorisasi, audit dan operasional | login/MFA, role grant, cabang, maker-checker, audit, health check | deny by default, scope server-side, actor berbeda, audit tanpa PII |
| Master data dan produk berversi | office, supplier, bank, calendar, product, offering draft/publish | versi terbit immutable, nomor unik, perubahan memerlukan checker |
| Customer individu/badan, KYC dan dokumen | create, dedup review, screening review, upload quarantine, authorized download | clearance wajib, scope cabang, legal hold, scan sebelum akses |
| Pengajuan dan keputusan kredit | draft, simulate, submit, analyze, approve/reject/return | snapshot offering, approval limit, tidak self-approve, expiry |
| Survei berversi dan review | order, assign, answer, submit, review, rework | hanya tugas sendiri, form version, evidence, tidak overwrite hasil |
| Kontrak, jadwal, aset dan jaminan | prepare, activate, create schedule, custody, release | approved application, checklist, total principal, release clearance |
| Mesin kalkulasi dan posting atomik | quote, schedule, allocation, event posting, balance projection | decimal, version, balanced journals, transactional outbox, immutable history |
| Pencairan dan konfirmasi bank | request, approve, send sandbox, settle, reconcile unknown | rekening verified, no resend unknown, idempotency, jurnal sesuai event |
| Receipt, allocation, reversal, rekonsiliasi | receive, validate, allocate, post, reverse, import, match | no duplicate, atomic, suspense, closed period, reason/checker |
| Pelunasan, amendment, restructure dan write-off | quote, approve, settle, reschedule, write-off, recover | quote expiry, history versions, legal rights separate, no negative principal |
| Penagihan dasar | DPD bucket, assignment, contact log, PTP, reminder, dispute | legal contact policy, scope, evidence, stop on dispute as approved |
| Legal recovery, inventory dan lelang | case review, legal clearance, RAL, custody, sell/release, proceeds | tidak otomatis karena DPD, legal sign-off, proceeds reconciliation |
| Polis dan coverage dasar | record coverage, policy checklist, expiry, link asset | prasyarat aktivasi sesuai produk; snapshot policy |
| Billing insurer, klaim, refund, endorsement | invoice, payment, claim, refund, endorse | reconcile AP, approval, coverage history |
| Cek/giro mundur | receive, custody, transit, send, clear, return/cancel/withdraw | uncleared bukan settled cash, custody evidence, bounce compensation |
| Komisi dan clawback | calculate, accrue, approve payout, reverse/clawback | snapshot version, payable reconciliation, approval |
| GL/subledger, rekonsiliasi, closing dan impairment | trial balance, match, EOD/EOM, lock, reopen, impairment import | checkpoint, balanced, no duplicate, approved COA and period |
| KPI, pelaporan, AML, complaint dan hak data | as-of reports, staging, validate, approve export, complaint, rights case | source reconciliation, privacy, authorized channel, no fabricated formats |
| Outbox, adapter dan integrasi resmi | sandbox, import/export, signed callback, retry, dead letter | no real credentials, dedup, reconciliation before retry |
| PWA petugas lapangan | assigned tasks, offline encrypted queue, sync, evidence | minimal PII, revoke, dedup sync, conflicts manual |
| Portal customer/dealer | own statement, tracking, complaint, document request | ownership, MFA/risk controls, rate limit, no internal data |
| Migrasi, rekonsiliasi dan cutover | staging, map IDs, dry run, reconcile, freeze, cutover | no production until approved, balances per contract/GL, rollback with replay |

Dashboard: outstanding principal, contracts, disbursement, aging, NPF only after definition approved; as-of date and scope displayed. Customer 360: identity masked, contracts, docs, complaint. Agreement detail: overview, schedule, allocation, ledger, documents, insurance, collection and history. Cashier: amount, currency, receipt source, preview allocation and confirmation; show actual posted result or unknown, never fake success. Approval inbox: before/after, reason, policy and maker, checker action. Closing: job checkpoint and exception detail. Reports: definition/version, as-of, export permission and audit. Empty/loading/error/denied states mandatory. Field PWA offline access restricted and revocable; exact policy TBD-12. UX sign-off by operations and accessibility review.
