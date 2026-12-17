# Software Requirements Specification (SRS) — Core Multifinance Platform

**Versi:** 0.1 (draft untuk discovery dan persetujuan)  
**Tanggal:** 15 Desember 2026  
**Target:** perusahaan pembiayaan menengah di Indonesia  
**Referensi primer:** `diagram_relasi_offline.html`  
**Status:** belum disetujui calon klien, bukan spesifikasi regulator atau jaminan kepatuhan.

## 1. Tujuan dan ruang lingkup

Produk B2B untuk mengelola siklus pembiayaan dari registrasi calon debitur, analisis dan persetujuan, pengikatan kontrak, pencairan, servicing, pembayaran, penagihan, pelunasan, sampai akuntansi dan pelaporan. Sistem berbasis web, multi-cabang, dengan konfigurasi produk dan workflow per perusahaan. Keputusan kredit dan transaksi material tetap berada pada petugas berwenang, bukan AI.

### 1.1 Asumsi perencanaan (harus divalidasi)

- Rilis awal: pembiayaan konvensional kendaraan atau aset dengan angsuran tetap dalam IDR, satu badan hukum per deployment, banyak cabang. Produk awal tepatnya belum dikonfirmasi.
- Pilot menggunakan satu perusahaan dan sejumlah cabang terbatas. Perencanaan kapasitas sementara: 20–50 cabang, 100–300 pengguna bersamaan, 100.000 kontrak aktif per instalasi. Angka bukan data pasar atau SLA terkonfirmasi.
- Arsitektur modular monolith terlebih dahulu, API-first, database terpisah per pelanggan, cloud privat atau on-premises sesuai penilaian risiko dan kontrak. Multi-company per deployment merupakan pengembangan opsional, bukan syarat pilot.
- Tidak termasuk penghimpunan dana publik, P2P lending, core banking, syariah, multicurrency aktif, marketplace konsumen atau AI autonomous credit decision dalam MVP.
- P0 = wajib untuk produksi pilot. P1 = ekspansi setelah pilot, kecuali proses yang dibutuhkan klien harus naik menjadi P0. P2 = opsional. Prototipe demo bukan pilot produksi.

### 1.2 Indikator hasil (target sementara)

- Seluruh kontrak pilot memiliki jadwal angsuran dan rekam persetujuan yang bisa direkonstruksi.
- Seluruh transaksi finansial posted mempunyai referensi sumber dan jurnal seimbang. Tidak ada pembayaran ganda akibat retry.
- Tidak ada selisih tanpa penjelasan pada rekonsiliasi kontrak, kas/bank, subledger dan GL ketika cutover.
- Waktu proses aplikasi, tingkat otomatisasi rekonsiliasi, dan penyelesaian penagihan diukur sebelum/sesudah pilot. Target bisnis disetujui setelah baseline tersedia.

## 2. Analisis sumber dan batasannya

Sumber memuat lima kelompok `DATA` dasar, dengan delapan tampilan turunan untuk subalur (customer, aplikasi, agreement, aset, polis, klaim, setup koleksi, recovery). Setelah deduplikasi lintas modul: 209 tabel unik, 371 relasi unik berdasarkan pasangan tabel/kolom dan 577 pasangan tabel/kolom unik. Tabel yang sama dapat memiliki daftar kolom berbeda pada setiap tampilan. Angka 577 hanya kolom yang terlihat, terutama key, bukan keseluruhan kolom database produksi.

| Kelompok | Tabel | Relasi | Cakupan |
|---|---:|---:|---|
| core | 56 | 65 | Customer, produk, kontrak, aset, pembayaran, supplier, komisi |
| asuransi | 78 | 105 | Polis, coverage, tagihan, klaim, refund, endorsement |
| koleksi | 67 | 140 | Bucket, collector, aktivitas, recovery, inventory, lelang |
| pdc | 32 | 40 | Cek/giro mundur, custody, alokasi, perubahan status |
| survey | 26 | 38 | Order, task, skema formulir, jawaban, hasil survey |

**Gap:** DDL, tipe data, nullability, unique constraints, indeks, trigger, stored procedure, rumus, transaksi atomik, field nominal, status, SLA, keamanan, aturan jurnal, API dan laporan tidak tersedia. `AGRMNT_ACC_MNT.AGRMNT_ID` ditandai PK pada kedua tampilan tetapi flag FK tidak konsisten. Verifikasi DDL asli bila tersedia. Jangan menyalin database referensi sebagai skema produksi tanpa peninjauan hak penggunaan dan desain ulang. Tidak ada bukti bahwa modul yang tidak tergambar tidak ada di sistem asal.

**Legenda traceability:** R = konsep/tabel terlihat pada ERD, T = kebutuhan tambahan yang diusulkan. Seluruh acceptance criteria di bawah adalah rancangan, bukan fakta yang berasal dari ERD.

## 3. Aktor dan kontrol akses

| Aktor | Kewenangan utama | Pembatasan |
|---|---|---|
| System administrator | User, role, konfigurasi teknis | Tidak otomatis boleh posting/approve transaksi |
| Branch admin/sales | Customer, draft aplikasi cabang | Tidak menyetujui pengajuan sendiri |
| Surveyor | Task dan formulir yang ditugaskan | Tidak mengubah keputusan kredit |
| Credit analyst | Analisis, rekomendasi, exception | Batas cabang/otorisasi |
| Credit approver/committee | Approve/reject sesuai limit | Maker tidak boleh menjadi checker |
| Operations | Kontrak, dokumen, pencairan request | Pencairan disetujui terpisah |
| Teller/cashier | Receipt, pembayaran, kas | Reversal dan adjustment perlu checker |
| Finance/accounting | AP, jurnal, rekonsiliasi, closing | Period lock, approval dan audit |
| Collection supervisor | Bucket, assignment, exception, laporan | Tidak memanipulasi saldo |
| Collector | Task dan hasil kunjungan miliknya | Akses PII minimum dan kebijakan penagihan |
| Recovery officer | Kasus legal, aset, inventory, lelang | Persetujuan legal dan bukti prasyarat |
| Insurance officer | Polis, premi, klaim | Batas cabang dan approval refund |
| Compliance/risk | KYC, AML, SLIK, complaint, kontrol | Approval sesuai mandat |
| Auditor | Read-only, bukti audit, export berizin | Tidak mengubah data bisnis |
| Management | KPI dan portfolio | Hak akses agregat/detail terpisah |

Setiap API harus memeriksa identity, company, office scope, permission, record ownership dan limit transaksi pada server. Deny by default. Delegasi, perubahan role dan akses darurat harus tercatat dan dibatasi waktu. Role dan permission granular wajib diuji.

## 4. Functional requirements dan acceptance criteria

Sistem **harus** memenuhi FR prioritas P0 sebelum pilot produksi. P1/P2 tidak boleh menghalangi kewajiban yang berlaku untuk produk pilot. Setiap ID adalah kandidat epic atau user story yang dapat dipecah menjadi task dan test.

| ID | Prioritas | Requirement | Kriteria penerimaan minimum | Trace ERD |
|---|---|---|---|---|
| IAM-01 | P0 | Login, MFA terutama akun berprivilege, RBAC, scope cabang, user lifecycle | User cabang A tidak dapat membaca/menulis kontrak cabang B tanpa grant eksplisit; disabled user ditolak | R REF_USER, REF_EMP; T roles |
| IAM-02 | P0 | Maker-checker, limit nominal, approval matrix bertingkat, delegation | Self-approval ditolak; keputusan, waktu dan alasan tersimpan | T |
| CFG-01 | P0 | Master office, supplier, bank, kalender, mata uang, reason, numbering | Nomor unik pada scope yang disepakati; kalender memengaruhi due date sesuai aturan | R REF_OFFICE, REF_CURR, SUPPL, REF_BANK |
| CFG-02 | P0 | Product offering, tenor, rate, fee, DP, penalti, insurance, allocation versioning | Kontrak aktif mempertahankan versi saat aktivasi meski konfigurasi berubah | R PROD, PROD_BRANCH, PROD_OFFERING, PROD_OFFERING_H |
| CUS-01 | P0 | Customer individu/badan usaha, alamat, identitas, kontak, guarantor, deduplikasi | Identitas dinormalisasi, konflik duplikat masuk review, data sensitif dimasking | R CUST, CUST_PERSONAL, CUST_COY, CUST_ADDR, AGRMNT_GUARANTOR |
| CUS-02 | P0 | KYC/CDD, beneficial owner, screening, dasar pemrosesan, dokumen | Kasus yang wajib diperiksa tidak dapat dilanjutkan tanpa clearance berwenang | T |
| DOC-01 | P0 | Upload dokumen, metadata, checklist, hash, versi, antivirus, akses terbatas | Dokumen berbahaya dikarantina; download lintas scope ditolak; versi lama terlacak | R AGRMNT_ASSET_DOC; T DMS |
| LOS-01 | P0 | Draft aplikasi, simulator pembiayaan, objek pembiayaan, fee, syarat, submit | Submit memvalidasi field wajib dan menyimpan snapshot penawaran | R APP, APP_FEE, APP_TC, APP_COMMISSION |
| LOS-02 | P0 | Credit analysis, income/expense, kemampuan bayar, hasil pemeriksaan debitur, scoring rules, exception | Keputusan menyimpan input, rule version, rekomendasi, alasan dan approver; manual override terotorisasi | T |
| SRV-01 | P0 | Survey order/task, form version, assignment, hasil, foto/dokumen, review | Surveyor melihat task sendiri; hasil submitted tidak ditimpa; rework berversi | R SRVY_ORDER, SRVY_TASK, SRVY_RESULT, SRVY_FORM_SCHM |
| LOS-03 | P0 | Workflow approve/reject/return, approval expiry | Aplikasi ditolak tidak bisa menjadi kontrak; keputusan kadaluarsa harus direview | T |
| AGR-01 | P0 | Agreement dari aplikasi approved, guarantor, aset, syarat dan kontrak PDF, checklist | Retry aktivasi tidak membuat kontrak ganda; perubahan kontrak melalui event resmi | R AGRMNT, AGRMNT_TC, AGRMNT_ASSET, AGRMNT_GUARANTOR |
| AGR-02 | P0 | Schedule angsuran, effective/flat sesuai produk, rounding dan final installment | Jadwal memenuhi golden cases finance; total pokok sama dengan pokok kontrak | R INST_SCHDL; T calculation engine |
| AST-01 | P0 | Asset type/category/master, serial/VIN, BPKB atau dokumen relevan, custody dan release | Dokumen/aset tidak dilepas tanpa kondisi yang disetujui dan otorisasi | R ASSET_TYPE, ASSET_CATEGORY, ASSET_MASTER, AGRMNT_ASSET_DOC |
| DIS-01 | P0 | Disbursement request, payable supplier, validasi rekening, approval, bukti bank, status | Pencairan pending tidak tercatat sebagai settled; duplicate request tidak menggandakan transfer | R SUPPL_BRANCH, ACC_PAYABLE, CASH_BANK_H_TRX; T disbursement |
| PAY-01 | P0 | Receipt tunai/transfer, allocation pokok/bunga/fee/denda, partial/advance payment | Payment teralokasi penuh atau masuk unapplied fund, tidak membuat saldo negatif tanpa aturan | R PAY_HIST_H, PAY_HIST_D, REF_PAYMENT_ALLOC |
| PAY-02 | P0 | Reversal, correction, refund, suspense, settlement bank | Reversal dengan alasan dan approval membuat transaksi kompensasi dan jurnal, bukan delete | R PAY_HIST_H, CASH_BANK_H_TRX; T reversal |
| PAY-03 | P0 | Import mutasi bank, matching, unmatched queue, duplicate detection | File yang diimpor ulang tidak menambah receipt; mismatch dapat ditelusuri | T |
| PAY-04 | P1 | Virtual account, payment provider, callback, recon otomatis | Callback duplikat/terlambat/invalid tidak menghasilkan pembayaran ganda | T |
| LMS-01 | P0 | Outstanding, billing, statement, denda, days past due, account history | Hasil konsisten pada business date yang sama; aturan alokasi berversi | R AGRMNT_ACC_MNT, ACC_MNT_SCHM, CHARGE_RECEIVABLE |
| LMS-02 | P0 | Early payoff quotation, settlement, clearance dan penutupan kontrak | Quote punya expiry; kontrak ditutup hanya setelah kewajiban diselesaikan atau disetujui | R AGRMNT_ACC_MNT; T payoff |
| LMS-03 | P0* | Restructure, reschedule, amendment, write-off terkendali | Jadwal lama tetap tersimpan, dampak jurnal dan saldo diuji, write-off berbeda dari penghapusan hak tagih | R AMENDMENT_HIST_TRX, WRITE_OFF_TRX |
| COL-01 | P0 | Bucket DPD, worklist desk/field collector, assignment, activity, promise to pay | Bucket berdasarkan tanggal bisnis; riwayat PTP dan hasil tidak hilang | R COLL_AGRMNT, COLL_BUCKET, COLLECTOR, COLL_ACTIVITY_HIST, COLL_PROMISE_TO_PAY_HIST |
| COL-02 | P0 | Reminder/surat, complaint, pembatasan kontak sesuai kebijakan hukum, bukti delivery | Kontak di luar aturan ditolak atau ditangani lewat pengecualian yang sah; audit mencatat tindakan | R COLL_REMINDER, COLL_WARN_LTR; T controls |
| COL-03 | P1* | Mobile PWA collection dan survey, offline queue, konflik sync | Data terenkripsi lokal, sync idempotent, scope tugas, foto/lokasi berdasarkan dasar pemrosesan | R FIELD_COLL_PLAN_HIST; T mobile |
| REC-01 | P1* | Review kasus, RAL, legal checklist, approval penarikan aset, inventory, release | Tidak dapat menerbitkan instruksi atau melakukan release tanpa prasyarat legal dan approval | R RAL, REPO_H, REPO_D, INVENTORY, COLL_ASSET_RELEASE_H |
| REC-02 | P1* | Lelang/penjualan aset, proceeds, biaya, settlement, kekurangan/kelebihan hasil | Penerimaan penjualan dan alokasi mengikuti kebijakan, audit dan jurnal dapat direkonsiliasi | R INV_AUCTION_ACT, INV_SELLING_TRX_H, AUCTION_COY |
| INS-01 | P0* | Polis dasar per aset, insurer, coverage, premi, masa berlaku, checklist | Status polis/dokumen memenuhi syarat aktivasi yang berlaku untuk produk | R AGRMNT_INS, INS_SPPA_POLICY, INS_ASSET_CUST, INSCO_BRANCH |
| INS-02 | P1* | Billing premi, pembayaran insurer, komisi, batch invoice | Nilai premi dan invoice dapat dicocokkan dengan kontrak dan AP | R INS_BILLING, INS_INVOICE_H, INS_BATCH_PAYMENT_H, INS_COMMISSION_FEE |
| INS-03 | P1* | Klaim, refund, endorsement, approval, histori dan dokumen | Klaim dapat dilacak; endorsement tidak menghilangkan polis sebelumnya | R INS_CLAIM, INS_REFUND, INS_ENDR, INS_CLAIM_DOC |
| PDC-01 | P2* | PDC receipt, alokasi, custody, transit, send, return, withdraw, cancel | Cek belum cair tidak dianggap dana settled; chain of custody utuh | R PDC, PDC_RECEIPT, PDC_AGRMNT_ALLOC, PDC_HIST |
| COM-01 | P1* | Komisi supplier/sales/insurer, accrual, payout, clawback | Nilai komisi mengikuti snapshot aturan dan kondisi pembayaran | R APP_COMMISSION, AGRMNT_COMMISSION, ACC_PAYABLE |
| ACC-01 | P0 | COA, mapping jurnal berversi, double-entry GL/subledger atau GL adapter terverifikasi | Setiap posted event menghasilkan debit=kredit per currency; reference event unik | R ACC_PAYABLE, CASH_BANK_H_TRX; T GL |
| ACC-02 | P0 | Trial balance, aging, kas/bank, AP/AR, rekonsiliasi, adjustment | Saldo sumber dapat ditelusuri ke ledger; selisih masuk exception queue | T |
| ACC-03 | P0 | EOD/EOM, accrual, business date, calendar, period lock, restart job | Rerun tidak menggandakan posting; period closed menolak posting kecuali reopen resmi | T |
| ACC-04 | P0* | Data staging CKPN/penurunan nilai, pemetaan standar akuntansi dan export/adapter | Perhitungan atau hasil impor divalidasi akuntan, dapat dilacak ke kontrak dan period | T |
| RPT-01 | P0 | Dashboard portfolio, outstanding, overdue, DPD, collection, disbursement, cash, NPF sesuai definisi | Agregat sama dengan sumber pada cut-off yang sama; filter scope berlaku | T |
| RPT-02 | P0 | SLIK dan laporan berkala regulator: staging, validasi format, approval, export, koreksi | Golden file valid, bukti pengiriman/hasil validasi tersimpan; tidak mengklaim koneksi API tanpa otorisasi | T |
| CMP-01 | P0 | Complaint handling, AML case, screening review, regulatory evidence register | SLA, assignment, status, bukti dan penyelesaian dapat dilacak | T |
| CMP-02 | P0 | Dasar pemrosesan, hak subjek data, retention, legal hold, pembatasan export | Permintaan dapat ditangani tanpa menghapus catatan yang wajib dipertahankan | T |
| AUD-01 | P0 | Audit event untuk perubahan, approval, akses sensitif, export dan konfigurasi | Actor, timestamp, action, object, reason, correlation ID dan perubahan terlacak; PII tidak bocor ke log | T |
| INT-01 | P0 | API versioning, outbox, import/export, retry dan integration monitoring | External failure tidak menyebabkan transaksi internal setengah jadi; queue failure terlihat | T |
| INT-02 | P1* | Integrasi vendor eKYC, e-sign, insurer, notifikasi dan payment | Sandbox dan kontrak resmi tersedia; data minimal; signature/callback divalidasi | T |
| OPS-01 | P0 | Monitoring, backup, restore, incident, batch control, admin support | Restore diuji; operasi support tidak membuka akses silang pelanggan | T |
| MIG-01 | P0 | Staging migration, mapping legacy, reconciliation, dry run, cutover dan rollback | Jumlah record, saldo per kontrak, jadwal, GL dan dokumen cocok dengan sumber yang disetujui | T |
| POR-01 | P2 | Portal debitur/dealer, statement, status aplikasi, ticket | Akses hanya ke objek sendiri; dokumen sensitif dan pembayaran memakai kontrol yang sesuai | T |

\* Prioritas bergantung produk dan proses klien. Jika PDC, repo, klaim, restrukturisasi atau komisi digunakan dalam cakupan pilot, fitur dan kontrol yang relevan harus siap sebelum go-live, atau ada proses eksternal yang disetujui, terintegrasi dan dapat diaudit. Tidak boleh diam-diam menonaktifkan kewajiban hukum.

## 5. Workflow dan state machine usulan

- Aplikasi: DRAFT → SUBMITTED → UNDER_REVIEW → SURVEY_PENDING/ANALYSIS → PENDING_APPROVAL → APPROVED/REJECTED/RETURNED. CANCELLED/EXPIRED adalah jalur terotorisasi. Returned menghasilkan revisi, bukan timpa histori.
- Kontrak: DRAFT → PENDING_ACTIVATION → ACTIVE → SETTLED → CLOSED. Status kredit (current/overdue/restructured/written-off) adalah dimensi terpisah dari lifecycle. Urutan aktivasi vs pencairan diputuskan sesuai kontrak dan finance policy.
- Disbursement: REQUESTED → APPROVED → SENT → SETTLED atau FAILED/UNKNOWN. UNKNOWN wajib direkonsiliasi sebelum retry yang dapat memindahkan dana.
- Payment: RECEIVED → VALIDATED → POSTED → RECONCILED. REJECTED, UNAPPLIED atau REVERSAL melalui jalur resmi. Reversal adalah event baru yang menunjuk transaksi asli.
- Collection: ASSIGNED → IN_PROGRESS → PTP/CONTACTED/NO_CONTACT → FOLLOW_UP/CLOSED. Bucket DPD dihitung terpisah dari status aktivitas.
- Recovery: CASE_REVIEW → LEGAL_CLEARANCE → APPROVED → RECOVERED → IN_INVENTORY → SOLD/RELEASED → SETTLED. Status dapat berhenti atau dipersengketakan. Sistem tidak menentukan sendiri legalitas eksekusi.
- EOD: PRECHECK → RUNNING → RECONCILIATION → APPROVAL/CLOSED atau FAILED. Lock, checkpoint, job idempotent dan prosedur recovery wajib.

Tidak boleh ada endpoint generik untuk mengubah status transaksi posted secara bebas. Tiap transisi mempunyai guard, permission, reason, audit dan side effect yang eksplisit.

## 6. Financial engine dan invariants

1. Gunakan decimal/fixed-point (PostgreSQL NUMERIC dan decimal library). Larang floating point biner untuk nominal dan rate. Tentukan precision, skala IDR, aturan rounding, hari kalender, time zone, effective date dan posting date.
2. Rumus kandidat simulator: flat interest per periode = P × r_periode, pokok per periode = P/n sebelum pembulatan. Anuitas dengan periode reguler: A = P × i / (1 − (1+i)^(-n)), jika i=0 maka A=P/n. Definisi P, rate conversion, DP, fee financed, grace, odd days dan final rounding wajib disepakati. Rumus bukan kebijakan final atau APR regulator.
3. Snapshot produk, rate, fee, penalti, kalender, allocation hierarchy, COA mapping dan model perhitungan saat transaksi relevan. Perubahan versi tidak boleh retrospektif tanpa event resmi.
4. Schedule dan allocation engine harus mendukung pembayaran penuh, parsial, lebih bayar, bayar lebih awal, terlambat, denda, waiver dan quote pelunasan. Tidak menentukan urutan alokasi sebelum persetujuan finance/legal.
5. Setiap event finansial posted atomik dengan jurnal/subledger dan outbox di database yang sama. Jika GL eksternal, posting lokal tetap seimbang dan pengiriman eksternal idempotent dengan reconciliation.
6. Jurnal posted append-only secara aplikasi. Koreksi melalui reversal/adjustment, reason, maker-checker. Saldo materialized diturunkan dari event dan dapat direkonsiliasi. Tidak ada delete/update nominal posted.
7. Idempotency key unik per perusahaan/operasi, hash request untuk mencegah penggunaan key dengan payload berbeda, unique event ref, locking/version check dan transactional constraints. Pembayaran serentak harus aman.
8. DPD sementara = maksimum(0, business date − tanggal jatuh tempo kewajiban tertua yang masih memenuhi definisi tunggakan). Grace, hari libur, bucket, NPF dan klasifikasi kualitas mengikuti kebijakan tervalidasi, bukan formula DPD saja.
9. Posting ke periode terkunci ditolak. Backdate hanya dengan otorisasi, audit, recomputation yang terdokumentasi dan pengaruh laporan yang disetujui.

### 6.1 Golden cases awal (fixture sintetis, bukan kontrak nyata)

| Test | Input dan expected |
|---|---|
| FIN-01 | Flat P=12.000.000, n=12, rate=1% per bulan, tanpa fee: pokok 1.000.000, bunga 120.000, installment 1.120.000, total 13.440.000 |
| FIN-02 | Rate 0, P=1.000.000, 3 periode, pembulatan rupiah: pokok 333.333 + 333.333 + 333.334 = 1.000.000 (aturan contoh) |
| FIN-03 | Dua callback dengan key/ref sama menghasilkan satu receipt dan satu set jurnal |
| FIN-04 | Partial payment 500.000 dengan allocation contoh bunga 120.000 dahulu: pokok 380.000, sisa pokok 11.620.000. Urutan nyata TBD |
| FIN-05 | Reverse FIN-04: jurnal kompensasi, outstanding kembali 12.000.000 dalam kondisi tanpa event lain; histori receipt tetap ada |
| FIN-06 | Two concurrent payments dengan saldo terbatas: tidak ada lost update; kelebihan masuk unapplied sesuai rule |
| FIN-07 | EOD crash dan rerun: saldo, accrual dan jurnal sama dengan satu successful run |
| FIN-08 | Rekonsiliasi migration: seluruh outstanding per kontrak dan saldo awal GL sesuai data sumber terotorisasi |

Tambahkan fixture anuitas, odd day, leap year, akhir bulan, holiday shift, rate effective, restructuring, write-off/recovery, fee waiver, payoff, refund, PDC bounce dan cut-off sesuai scope. Finance SME menandatangani expected result secara independen dari implementasi AI.

## 7. Arsitektur usulan

```mermaid
flowchart TD
  WEB[Web Backoffice] --> API[REST API / Auth]
  PWA[Mobile PWA optional] --> API
  API --> CORE[Modular Monolith: IAM, LOS, LMS, Payment, Collection, Accounting]
  CORE --> DB[(PostgreSQL per perusahaan)]
  CORE --> OBJ[Private Object Storage]
  DB --> W[Worker: Outbox, EOD, Reports]
  W --> EXT[Authorized External Integrations]
  CORE --> OBS[Audit and Observability]
  W --> OBS
```

Stack kandidat: Next.js/React + TypeScript untuk UI, NestJS + TypeScript untuk API, PostgreSQL, decimal.js (atau library decimal setara), Prisma atau SQL migration ter-review, Redis untuk cache/queue opsional, BullMQ bila Redis digunakan, S3-compatible object storage, OpenAPI, Docker, CI/CD, Playwright dan unit/integration test runner. OIDC identity provider yang mendukung MFA. Pilih versi supported dan kunci dependencies saat implementasi, bukan versi terbaru tanpa pengujian.

- Modular monolith: schema/module ownership, transaction boundary, service interface jelas. Modul tidak menulis tabel modul lain langsung tanpa kontrak domain.
- Worker terpisah untuk EOD, notification, report, integration retry. Redis bukan sumber saldo finansial.
- Single codebase untuk semua pelanggan, database dan object store namespace/key terpisah per pelanggan. Akses support melalui approval. Bila multi-tenant shared DB dipilih kemudian, wajib tenant constraints, isolation tests dan evaluasi risiko.
- Reporting melalui read model/snapshot, read replica bila perlu. Query berat tidak mengganggu posting.
- Environment dev, test, staging, UAT, production terisolasi. Data sintetis/anonimisasi tervalidasi di non-production.

### 7.1 Data model target (usulan, bukan DDL sumber)

| Domain | Entitas kandidat |
|---|---|
| Identity/config | company, office, user, role, permission, approval_matrix, product_version, business_calendar |
| Customer | customer, personal_profile, corporate_profile, address, beneficial_owner, kyc_case, document |
| Origination | application, application_revision, application_fee, survey_order, survey_result, credit_decision, approval_request |
| Contract | agreement, asset, collateral_document, installment_schedule, schedule_version, disbursement, payable |
| Payment | payment_receipt, payment_allocation, unapplied_fund, reconciliation_item, reversal_event |
| Servicing | account_event, account_balance, charge, payoff_quote, amendment, write_off |
| Accounting | chart_of_account, accounting_period, posting_rule_version, journal_header, journal_line, subledger_entry, daily_snapshot |
| Collection/recovery | collection_case, assignment, activity, promise_to_pay, legal_clearance, recovery_asset, auction_event |
| Insurance/PDC | policy, coverage, claim, endorsement, insurance_invoice, pdc, pdc_custody_event |
| Governance/integration | audit_event, outbox_event, idempotency_record, job_run, integration_attempt, complaint_case, regulatory_report_run |

Setiap tabel memiliki PK yang stabil, FK yang sesuai domain, unique constraint untuk business key, index berdasarkan query, actor/time metadata jika relevan. Tentukan legal retention per kategori, bukan satu aturan soft delete global. Field PII diberi klasifikasi dan kontrol. Data dictionary rinci (field, type, required, default, source, rule, owner, index, retention) harus dihasilkan dan disetujui sebelum coding domain. Lampiran A adalah inventory referensi, bukan DDL target.

## 8. API dan integrasi

Contoh endpoint kandidat (semua `/api/v1`, authorization server-side):

| Method dan path | Kontrol |
|---|---|
| POST /customers | Deduplikasi dan PII validation |
| POST /applications | Snapshot versi produk |
| POST /applications/{id}/submit | State guard |
| POST /applications/{id}/decisions | Maker-checker, reason, limit |
| POST /agreements/{id}/activate | Prasyarat dokumen, idempotency |
| POST /disbursements/{id}/approve | Approval, rekening verified |
| POST /payments | Decimal amount string, Idempotency-Key |
| POST /payments/{id}/reversals | Approval, original reference |
| GET /agreements/{id}/statement | Office/record scope |
| POST /collections/{id}/activities | Scope, policy checks |
| POST /closing-runs | Lock, checkpoint, authorization |
| POST /regulatory-reports | Period, format version, approval |

HTTP 401/403 untuk akses, 409 untuk konflik/idempotency mismatch, 422 untuk validasi domain, correlation ID untuk support, pagination dan filter allowlist. OpenAPI contract + contract tests. Callback signature dan replay protection, retry dengan backoff, dead-letter queue dan manual resolution. Integrasi bank/PJP/SLIK/Dukcapil/e-sign/insurer hanya melalui akses resmi perusahaan atau vendor berwenang. Jangan asumsikan API publik atau meminta credential produksi ke AI. Untuk pilot, import/export terkontrol dapat digunakan jika sesuai kewajiban.

## 9. UI, menu dan laporan

Backoffice desktop responsive: dashboard, task inbox, search customer/agreement, Customer 360, LOS queue, credit approval, survey, product setup, contract detail (schedule, payment, history, document, insurance, collection), disbursement, cashier, recon, collection worklist, recovery, accounting, closing, report center, compliance, admin. Tampilkan status, cabang, business date, nominal IDR, versi data, exception dan next permitted action. Confirm transaksi sensitif sebelum submit. Jangan menyembunyikan error finansial dengan toast sukses palsu.

Laporan minimum: aplikasi dan funnel, booking/disbursement, outstanding per produk/cabang, aging/DPD, NPF sesuai definisi disetujui, payment allocation, collection productivity, promise-to-pay, overdue trend, AP, cash/bank reconciliation, trial balance, GL detail, jurnal exception, audit/access, regulatory reports. Export CSV/XLSX/PDF dengan scope, masking, timestamp/as-of date dan audit. Definisi KPI dan sumber kolom harus disepakati.

## 10. Non-functional requirements (target proposal, ukur saat pilot)

| ID | Target | Metode verifikasi |
|---|---|---|
| NFR-01 | p95 API CRUD/read umum ≤2 detik pada 200 concurrent users, 100.000 kontrak aktif; tidak termasuk third-party/export besar | Load test dengan workload representatif |
| NFR-02 | Availability 99,9% bulanan untuk layanan produksi, definisi maintenance dan dependency disepakati | Monitoring dan SLA measurement |
| NFR-03 | RPO ≤15 menit, RTO ≤4 jam sebagai target awal | PITR backup dan disaster restore drill, sesuai hosting |
| NFR-04 | EOD ≤2 jam pada 100.000 kontrak aktif (target awal), tanpa duplicate posting | Benchmark + crash/restart |
| NFR-05 | TLS, encryption at rest, key management, MFA, least privilege, secret manager, secure session, rate limit | Security review dan penetration test |
| NFR-06 | Tidak ada critical/high security finding yang belum diperbaiki atau secara sah diterima sesuai kebijakan, critical tidak boleh diterima untuk pilot | SAST/SCA/DAST, pentest independen |
| NFR-07 | Audit log tamper-evident dan akses terbatas; retention sesuai klasifikasi hukum | Tamper/access test, audit review |
| NFR-08 | Tidak ada PII mentah di app logs, prompts AI, analytics atau test fixtures | Redaction/DLP review |
| NFR-09 | Backup terenkripsi, offsite/immutable sesuai kebutuhan, restore rutin dan monitoring | Restore evidence dan runbook |
| NFR-10 | Business date Asia/Jakarta sebagai default; timestamp UTC, office timezone configurable bila dibutuhkan | Date boundary tests |
| NFR-11 | Automated tests untuk semua aturan finansial kritis, target coverage branch domain kritis ≥90% sebagai indikator tambahan | CI + mutation/edge case review |
| NFR-12 | WCAG 2.2 AA sebagai sasaran UI utama, keyboard operation, contrast, Bahasa Indonesia | Accessibility check dan UAT |

## 11. Compliance baseline dan tanggung jawab

Register ini bukan legal opinion dan tidak exhaustif. Compliance klien harus mengecek naskah konsolidasi, ketentuan transisi, lampiran format, aturan khusus produk, ketentuan tahun 2026 dan setelahnya di JDIH OJK sebelum sign-off. Vendor menyediakan kontrol dan bukti, perusahaan pembiayaan bertanggung jawab atas kebijakan serta pelaporan dan otorisasi.

| Referensi | Implikasi desain yang harus diverifikasi |
|---|---|
| POJK 46/2024 sebagaimana diubah POJK 35/2025 | Produk, kontrak, proses bisnis, prudential controls |
| POJK 42/2024 | Risk management, exception, oversight, risk register |
| POJK 4/POJK.05/2021 | IT risk governance, security, continuity, vendor/hosting assessment |
| POJK 22/2023 | Transparansi, pengaduan, penagihan, perlindungan konsumen, bukti persetujuan |
| POJK 8/2023 | CDD/EDD, beneficial owner, screening, monitoring, escalation dan evidence |
| POJK 11/2024 dan SEOJK 11/SEOJK.01/2024 | SLIK data quality, authorized access, report workflow |
| PADK 45/PADK.06/2025 | Format, validasi, dan proses laporan bulanan perusahaan pembiayaan, verifikasi periode efektif |
| UU 27/2022 PDP | Dasar pemrosesan, minimisasi, rights handling, retensi, incident dan pemrosesan oleh vendor |

Tambahkan matriks per pasal, owner, requirement ID, evidence, effective date dan review date. Validasi standar akuntansi yang berlaku, termasuk penurunan nilai/CKPN dan metode pengakuan pendapatan oleh akuntan klien. Untuk penarikan jaminan, legal harus memverifikasi aturan fidusia, status wanprestasi, prosedur yang sah, sengketa dan putusan terkait. Jangan mengotomatiskan eksekusi penarikan hanya karena bucket DPD tertentu.

## 12. Pengembangan dengan AI vibe coding (spec-driven)

**Peran AI:** menghasilkan scaffolding, UI, CRUD, unit test, dokumentasi, migration proposal, code review awal dan refactor. **Peran manusia:** menetapkan requirement, rumus dan expected results, menyetujui desain/security, memeriksa migration, review PR, otorisasi deployment. AI tidak menerima PII pelanggan, data SLIK, secrets, credential atau dump produksi. Pastikan hak penggunaan kode dan lisensi dependency.

### 12.1 Roadmap indikatif

Estimasi untuk tim kecil 4–6 orang inti dengan SME finance/compliance paruh waktu. Bukan janji jadwal. Satu orang dengan AI dapat membuat demo, tetapi pilot finansial yang aman membutuhkan kapasitas review, QA, operasi dan domain expertise.

| Minggu | Tahap | Output/gate |
|---|---|---|
| 1–3 | Discovery | Design partner, SOP, product scope, DDL/data dictionary bila tersedia, legal gap, golden cases, SRS disetujui |
| 4–5 | Foundation | Repo, CI, environments, modular structure, IAM/RBAC, audit, migrations, demo data |
| 6–9 | Origination | Customer, product, LOS, survey, approval, UI end-to-end dengan data dummy |
| 10–14 | Financial core | Agreement, calculation, disbursement, payment, ledger dan test fixture; finance sign-off |
| 15–18 | Servicing | DPD, collection dasar, payoff, reconciliation, EOD/EOM, insurance dasar dan amendment sesuai scope |
| 19–22 | Reporting/integration | SLIK/export, regulatory staging, GL reconciliation, security, integration sandbox |
| 23–26 | UAT/pilot preparation | Migration rehearsals, pentest, load, restore, training, pilot approval |
| Setelah itu | Limited production pilot | Parallel run, daily reconciliation, incident support, exit criteria, perluasan bertahap |

Demo sintetis bisa ditargetkan setelah sekitar 6–9 minggu untuk alur aplikasi, dengan thin slice simulasi kontrak/payment jika tersedia. Demo tidak boleh diklaim sebagai production-ready. Pilot preparation sekitar 5–7 bulan pada asumsi tersebut, production hardening dan ekspansi modul dapat memerlukan 9–15 bulan total atau lebih, bergantung hasil pilot dan integrasi.

### 12.2 Struktur repository

```text
multifinance/
  AGENTS.md
  docs/
    REQUIREMENTS.md
    DOMAIN_RULES.md
    DATA_DICTIONARY.md
    STATE_MACHINES.md
    ACCOUNTING_MATRIX.md
    SECURITY.md
    COMPLIANCE_MATRIX.md
    TEST_PLAN.md
    adr/
  apps/web/
  apps/api/src/modules/
  apps/worker/
  packages/domain-finance/
  packages/contracts/
  database/migrations/
  tests/fixtures/
  tests/integration/
  tests/e2e/
  infra/
```

### 12.3 Siklus tiap task

1. Pilih satu requirement ID, tulis scope, acceptance criteria dan expected result. Tandai keputusan TBD, jangan mengarang.
2. AI membaca file konteks, mengusulkan plan serta risiko dan test. Manusia menyetujui plan.
3. Tulis test independen/golden fixture dulu. AI mengimplementasikan perubahan minimal pada branch.
4. Jalankan lint, typecheck, test unit/integration/e2e, migration dry run, secrets scan dan security checks.
5. Reviewer manusia memeriksa domain, SQL, authorization, financial invariants dan diff. AI review tambahan bukan pengganti.
6. Merge via PR dengan trace requirement dan evidence test. Deploy staging lalu UAT. Production deploy terpisah dengan approval dan rollback plan.

### 12.4 Prompt starter (untuk AI coding agent)

```text
Bertindak sebagai senior software engineer untuk Core Multifinance Indonesia.
Baca AGENTS.md, docs/REQUIREMENTS.md, DOMAIN_RULES.md, ACCOUNTING_MATRIX.md,
SECURITY.md dan ADR relevan sebelum menyentuh kode.
Kerjakan hanya requirement PAY-01 dan acceptance criteria terkait.
Jangan mengarang aturan alokasi atau nominal. Tandai TBD yang memblokir.
Gunakan decimal, DB transaction, idempotency, server-side authorization,
immutable posted entries, audit trail, dan outbox sesuai desain.
Gunakan data sintetis. Jangan akses production atau mengirim PII ke model.
Pertama tulis plan, perubahan schema, failure modes, dan test cases.
Setelah plan disetujui, implementasikan perubahan minimal dalam branch.
Jalankan checks dan laporkan hasil nyata, file yang berubah, migration risk,
serta hal yang belum selesai. Jangan mengubah expected fixture agar test lulus.
```

## 13. Pengujian, UAT, migration dan go-live

- Unit/property tests financial engine, rounding, allocation, amortization. Integration tests atomicity, lock, concurrency, unique idempotency, failure injection, outbox.
- E2E untuk customer → LOS → survey → approval → kontrak → disbursement → receipt → ledger → recon → EOD → collection → payoff. Negative tests scope silang cabang, self-approval, closed period, invalid signature, wrong states, duplicate callbacks.
- Security: threat modeling, access matrix test, OWASP ASVS checklist, dependency/license scanning, penetration test independen, secret rotation dan DR drill.
- Migration: data profiling, mapping, dedup, source-to-target keys, balances, historical journal/statement, docs, dry run, exception queue. Bandingkan jumlah dan nominal per kontrak/cabang/GL dengan data sumber. Persetujuan Finance dan IT. Simpan legacy read-only sesuai retensi. Freeze/cutover window dan rollback triggers disetujui; transaksi setelah cutover harus dapat direkonsiliasi, bukan restore sembarang.
- Pilot: cabang terbatas, parallel run dan daily reconciliation setidaknya satu siklus penutupan bulanan sesuai kesepakatan. Incident escalation, business owner dan rollback/containment siap.
- Gate go-live: P0 in-scope lulus UAT, tidak ada defect kritis finansial/security, seluruh selisih terjelaskan/disetujui, audit/RBAC lulus, compliance sign-off, restore/DR lulus, training dan support siap, data cutover signed off. Jangan go-live bila saldo/jurnal tidak cocok.

## 14. Tim, operasi dan strategi komersial

- Tim inti kandidat: product owner/business analyst, senior engineer/architect, 1–2 engineer fullstack, QA/test automation, DevOps/security (dapat shared). SME finance/accounting, credit/collection, compliance/legal dari design partner atau konsultan. Peran bisa tumpang tindih, tetapi review transaksi finansial harus independen.
- Paket penjualan kandidat: Core (LOS/LMS/payment/collection dasar/ledger/reporting) + add-on Advanced Collection & Recovery, Insurance, PDC, Mobile Field, Integrations. Jangan memisahkan kontrol keamanan/regulator yang wajib sebagai add-on.
- Model revenue: implementation/setup dan migration fee + annual license atau subscription per perusahaan dan band kontrak aktif/cabang + support/SLA + integrasi khusus. Hindari unlimited customization tanpa change order. Harga belum divalidasi pasar.
- Jual ke design partner pertama lewat demo sintetis, discovery berbayar, fit-gap, PoC, kontrak pilot, lalu rollout. Jangan menjanjikan semua 209 tabel atau kepatuhan otomatis. Ukur ROI dari proses nyata.
- Paket procurement: proposal, architecture/security overview, data processing agreement, SLA/support, hosting/data location assessment, DR/BCP, pentest summary, license/IP ownership, exit plan/data export, vendor/subprocessor list, onboarding/training dan change management.
- Pastikan hak komersial terhadap ERD referensi, kode, assets dan dependencies. Jangan mengadopsi IP klien/vendor lama tanpa izin. Single codebase, configuration over customization, versioned migrations dan compatibility policy.

## 15. Keputusan terbuka sebelum implementation freeze

| Keputusan | Owner yang menyetujui |
|---|---|
| Produk pertama, skala kontrak/cabang, SOP, in-scope exception | Business/operations |
| Formula, day count, rounding, payment allocation, penalty, payoff, restructure | Finance/risk |
| Pengakuan pendapatan, CKPN, COA, mapping jurnal, period close | Accounting |
| Approval limit, KYC, legal collection, insurance dan regulatory report format | Risk/compliance/legal |
| Hosting, lokasi data, vendor due diligence, retention, DR targets | IT/security/compliance |
| Hak penggunaan ERD dan akses DDL asli, data migration ownership | Legal/IT |
| Bank/SLIK/insurer/GL integration contracts, sandbox dan fallback | IT/operations |
| SLA, scope pilot, acceptance criteria final, commercial pricing | Sponsor/procurement |

## 16. Referensi resmi eksternal (ditelusuri 15 Desember 2026)

- [POJK 46 Tahun 2024](https://ojk.go.id/id/regulasi/Pages/POJK-46-Tahun-2024-Pengembangan-dan-Penguatan-Perusahaan-Pembiayaan-Perusahaan-Pembiayaan-Infrastruktur-dan-PMV.aspx)
- [POJK 35 Tahun 2025, perubahan POJK 46/2024](https://ojk.go.id/id/regulasi/Pages/POJK-35-Tahun-2025-Perubahan-POJK-46-Tahun-2024.aspx)
- [POJK 42 Tahun 2024, manajemen risiko](https://ojk.go.id/id/regulasi/Pages/POJK-42-Tahun-2024-Penerapan-Manajemen-Risiko-bagi-Lembaga-Pembiayaan-PMV-LKM-LJK-Lainnya.aspx)
- [POJK 4/POJK.05/2021, risiko teknologi informasi LJKNB](https://ojk.go.id/id/regulasi/Pages/Penerapan-Manajemen-Risiko-dalam-Penggunaan-Teknologi-Informasi-oleh-Lembaga-Jasa-Keuangan-Nonbank.aspx)
- [POJK 22 Tahun 2023, pelindungan konsumen](https://ojk.go.id/id/regulasi/Pages/Pelindungan-Konsumen-dan-Masyarakat-di-Sektor-Jasa-Keuangan.aspx)
- [POJK 8 Tahun 2023, APU PPT PPPSPM](https://ojk.go.id/id/regulasi/Pages/POJK-APU-PPT-dan-PPPSPM-di-SJK.aspx)
- [POJK 11 Tahun 2024, SLIK](https://ojk.go.id/id/regulasi/Pages/Perubahan-Kedua-POJK-Nomor-18-2017-tentang-Pelaporan-dan-Permintaan-Informasi-Debitur-melalui-SLIK.aspx)
- [SEOJK 11/SEOJK.01/2024, SLIK](https://ojk.go.id/id/regulasi/Pages/Pelaporan-dan-Permintaan-Informasi-Debitur-Melalui-Sistem-Layanan-Informasi-Keuangan-11-SEOJK01-2024.aspx)
- [PADK 45/PADK.06/2025, laporan bulanan](https://ojk.go.id/id/regulasi/Pages/PADK-45-PADK06-2025-Laporan-Bulanan-Perusahaan-Pembiayaan-dan-Perusahaan-Pembiayaan-Syariah.aspx)
- [UU 27 Tahun 2022, Pelindungan Data Pribadi](https://jdih.komdigi.go.id/produk_hukum/view/id/832/t/crc32/)
- [OWASP Application Security Verification Standard](https://owasp.org/www-project-application-security-verification-standard/)

## Lampiran A. Inventory tabel ERD asli

Nama tabel persis dari lima kelompok DATA dasar. Tabel berulang antar kelompok memang muncul di sumber. Daftar ini untuk traceability dan discovery, bukan perintah membuat seluruh tabel pada MVP.

### core (56 tabel, 65 relasi)

`CUST`, `APP`, `AGRMNT`, `CUST_PERSONAL`, `CUST_COY`, `CUST_ADDR`, `CUST_INITIAL`, `AGRMNT_GUARANTOR`, `REF_CURR`, `REF_OFFICE`, `APP_FEE`, `APP_TC`, `APP_COMMISSION`, `PROD`, `PROD_BRANCH`, `PROD_OFFERING`, `PROD_OFFERING_H`, `AGRMNT_ASSET`, `AGRMNT_TC`, `AGRMNT_FEE`, `INST_SCHDL`, `AGRMNT_ACC_MNT`, `AGRMNT_COMMISSION`, `AGRMNT_INS`, `COLL_AGRMNT`, `ASSET_TYPE`, `ASSET_CATEGORY`, `ASSET_MASTER`, `AGRMNT_ASSET_DOC`, `ACC_MNT_SCHM`, `PAY_HIST_H`, `CHARGE_RECEIVABLE`, `WRITE_OFF_TRX`, `AMENDMENT_HIST_TRX`, `CASH_BANK_H_TRX`, `PAY_HIST_D`, `REF_PAYMENT_ALLOC`, `SUPPL`, `SUPPL_BRANCH`, `SUPPL_BRANCH_EMP`, `ACC_PAYABLE`, `REF_ACC_PAYABLE_TYPE`, `INS_ASSET_CUST`, `INSCO_BRANCH`, `INSCO_HO`, `INS_ASSET_CUST_H`, `COLL_ACTIVITY_HIST`, `COLLECTOR`, `COLL_GRP`, `COLL_BUCKET`, `COLL_GRP_COLLECTOR`, `RAL`, `REPO_H`, `REF_EMP`, `REF_USER`, `EMP_POSITION`

### asuransi (78 tabel, 105 relasi)

`AGRMNT`, `AGRMNT_INS`, `APP`, `APP_INS`, `INS_ASSET_CUST`, `AGRMNT_ASSET`, `INS_SPPA_POLICY`, `INSCO_BRANCH`, `INS_POLICY_CHKLST`, `INS_ASSET_CUST_H`, `INS_ASSET_CUST_EXT`, `INS_ASSET_CUST_FEE`, `INS_ASSET_CUST_ACCESSORY`, `ASSET_ACCESSORY`, `INS_ASSET_CUST_D`, `REF_MAIN_CVG_TYPE`, `REF_ADD_CVG_TYPE`, `INS_BILLING`, `INS_PAY_HIST`, `PAY_HIST_D`, `APP_INS_REFUND`, `INS_ASSET_INSCO`, `INS_POLICY_ASSET_CHKLST`, `INS_ASSET_INSCO_H`, `INS_ASSET_INSCO_FEE`, `INS_ASSET_INSCO_D`, `ACC_PAYABLE`, `INS_POLICY_CVG_H_CHKLST`, `INS_POLICY_CVG_D_CHKLST`, `INS_POLICY_ACCESSORY_CHKLST`, `INS_POLICY_ATTR_CHKLST`, `ASSET_ATTR`, `INS_CLAIM`, `INS_REFUND`, `REF_REASON`, `INS_CLAIM_DOC`, `INS_ASSET_CLAIM_CUST`, `REF_BANK`, `INS_ASSET_CLAIM_INSCO`, `INS_CLAIM_INV_IN`, `INS_CLAIM_INV_OUT`, `INS_ASSET_TMNT_CUST`, `OFFICE_BANK_ACC`, `REF_WOP`, `INS_INVOICE_H`, `INS_INVOICE_D`, `INS_COMMISSION_FEE`, `INS_BATCH_PAYMENT_H`, `INS_BATCH_PAYMENT_D`, `REF_OFFICE`, `REF_USER`, `INS_ENDR`, `INS_CUST_ENDR`, `INS_CUST_H_ENDR`, `INS_CUST_FEE_ENDR`, `INS_CUST_D_ENDR`, `INS_INSCO_ENDR`, `INS_INSCO_H_ENDR`, `INS_INSCO_FEE_ENDR`, `INS_INSCO_D_ENDR`, `INS_INFO_ENDR`, `INFO_ENDR_ACCESSORY`, `INFO_ENDR_ATTR`, `INS_CUST_SCHM`, `INS_MAIN_CVG_CUST`, `INS_ADD_CVG_CUST`, `INS_FEE_CUST`, `INS_CUST_SCHM_BRANCH`, `INS_ASSET_CATEGORY`, `INS_MAIN_CVG_INSCO`, `INS_ADD_CVG_INSCO`, `INS_FEE_INSCO`, `INS_SUM_INSURED`, `REF_ASSET_CONDITION`, `INS_B2B_SETTING`, `INSCO_HO`, `INSCO_BRANCH_MEMBER`, `INSCO_DISTRIBUTION_HIST`

### koleksi (67 tabel, 140 relasi)

`AGRMNT`, `COLL_AGRMNT`, `CUST`, `REF_CURR`, `REF_OFFICE`, `REF_USER`, `REF_WOP`, `COLL_ACTION`, `COLL_RESULT`, `COLL_BUCKET`, `COLL_CASE`, `COLL_GRP`, `COLL_SCHM`, `COLL_TYPE`, `COLL_ZIPCODE_AREA_H`, `COLLECTOR`, `COLL_ACTIVITY_HIST`, `AGRMNT_ASSET`, `RAL`, `INV_AUCTION_ACT`, `INV_SELLING_TRX_H`, `COLL_PROMISE_TO_PAY_HIST`, `FIELD_COLL_PLAN_HIST`, `COLLECTOR_ACTIVITY_HIST`, `CONTINUE_CREDIT`, `REF_REASON`, `COLL_SCHM_BUCKET`, `COLLECTOR_ASSISTANT`, `COLLECTOR_BUCKET`, `EXTERNAL_COLLECTOR`, `COLL_GRP_COLLECTOR`, `CENTER_GRP`, `REF_EMP`, `REF_ZIPCODE`, `COLL_ZIPCODE_AREA_D`, `FIELD_COLL_GRP_OFFICE`, `DESK_COLL_GRP_OFFICE`, `COLL_REMINDER`, `COLL_REMINDING_LTR`, `COLL_RMNDG_PRINT_HIST`, `COLL_RMNDG_RETURN_HIST`, `COLL_WARN_LTR`, `COLL_WRN_LTR_PRINT_HIST`, `COLL_WRN_LTR_RETURN_HIST`, `COLL_FOLLOW_UP_TELE_GREET`, `COLL_BLOCK_HIST`, `COLL_PDC_REQ`, `REM_DEAL_TRX`, `COLL_EXPENSE`, `ACC_PAYABLE`, `CHARGE_RECEIVABLE_TRX`, `REF_BANK`, `RAL_CHG_EXECUTOR_HIST`, `RAL_EXTEND_HIST`, `RAL_HIST`, `REPO_H`, `REPO_D`, `COLL_ASSET_CHECK_LIST`, `ASSET_CATEGORY`, `COLL_ASSET_RELEASE_H`, `COLL_ASSET_RELEASE_D`, `AUCTION_COY`, `INV_SELLING_TRX_D`, `INVENTORY`, `CHG_INV_EXPECTED_DT_HIST`, `CASE_ANALYSIS_FORM_H`, `CASE_ANALYSIS_FORM_D`

### pdc (32 tabel, 40 relasi)

`PDC_RECEIPT`, `PDC`, `REF_BANK`, `REF_OFFICE`, `OFFICE_BANK_ACC`, `REF_PDC_CUSTODY`, `PAY_RCV_D_TRX`, `AGRMNT_ACC_MNT`, `PDC_AGRMNT`, `PDC_AGRMNT_ALLOC`, `REF_PAYMENT_ALLOC`, `AGRMNT`, `COLL_PDC_REQ`, `REF_USER`, `RECEIPT_FORM`, `PDC_RECEIPT_HIST`, `PDC_HIST`, `REF_REASON`, `PDC_CANCEL_H`, `PDC_CANCEL_D`, `PDC_RETURN_H`, `PDC_RETURN_D`, `PDC_SEND_H`, `PDC_SEND_D`, `PDC_TRANSIT_H`, `PDC_TRANSIT_D`, `PDC_WITHDRAW_H`, `PDC_WITHDRAW_D`, `REF_PDC_CUSTODY_FEE`, `REF_CURR`, `PAY_RCV_H_TRX`, `PAY_HIST_H`

### survey (26 tabel, 38 relasi)

`SRVY_ORDER`, `SRVY_TASK`, `REF_OFFICE`, `REF_USER`, `CUST`, `RETURN_HANDLING`, `SURVEYOR`, `REF_CUST_MODEL`, `SRVY_FORM_SCHM`, `REF_REASON`, `SRVY_RESULT`, `SRVY_QUEST_GROUP`, `SRVY_QUEST_MASTER`, `SRVY_ANSWER_OPTION`, `SRVY_FORM_SCHM_MBR`, `CENTER_GRP_TYPE`, `CENTER_GRP`, `CENTER_GRP_OFFICE_MBR`, `SURVEYOR_SCHM`, `SURVEYOR_SCHM_MBR`, `APP`, `MOU`, `AGRMNT_TRF_TRX`, `AGRMNT_TRF_TRX_GUARANTOR`, `AGRMNT`, `RETURN_HANDLING_SURVEY`

---
**End of SRS draft.** Setiap perubahan scope, aturan keuangan atau regulasi harus melalui versioning dan sign-off.
