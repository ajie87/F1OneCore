# Decision register dan gate

Status awal semua TBD. Usulan tidak otomatis menjadi approved. Untuk setiap keputusan catat versi, tanggal efektif, bukti, pemilik, approver, tanggal persetujuan dan dampak ke FR, test, migration. Hanya manusia berwenang mengubah status.

| ID | Keputusan | Owner | Bukti wajib | Status |
| --- | --- | --- | --- | --- |
| TBD-01 | Produk pilot, objek, tenor, eligibility, DP, batas nominal dan mata uang | Product Owner / Risk | SOP produk, contoh kontrak, daftar exception | TBD |
| TBD-02 | Basis pokok, metode bunga, konversi rate, day count, due date, grace, kalender, rounding | Finance / Risk | worksheet independen, golden schedules, kontrak | TBD |
| TBD-03 | Alokasi pembayaran, partial/advance, suspense, overpayment, refund dan waiver | Finance / Operations | policy allocation dan contoh mutasi | TBD |
| TBD-04 | Denda, definisi overdue/DPD/NPF, payoff, reschedule, restructure, write-off dan recovery | Finance / Risk | SOP servicing, quote, ageing dan event cases | TBD |
| TBD-05 | COA, pengakuan pendapatan, accrual, fee, journal events, reversal, tax, impairment | Accounting | COA, jurnal disetujui dan trial balance | TBD |
| TBD-06 | Role, approval tiers/limits, delegation, expiry, urutan aktivasi/pencairan | Risk / Operations | approval matrix dan SOP | TBD |
| TBD-07 | KYC, CDD/EDD, scoring, SLIK, AML, dokumen dan consent/dasar pemrosesan | Compliance / Risk | checklist, data contract, legal review | TBD |
| TBD-08 | Aturan kontak, PTP, dispute, legal recovery, custody/release, lelang | Legal / Collection | SOP, bukti legal, template surat | TBD |
| TBD-09 | Coverage, premi, polis, insurer, claim, refund, endorsement, timing aktivasi | Insurance / Finance | policy wording dan settlement examples | TBD |
| TBD-10 | PDC clearing/bounce/custody dan komisi accrual/payout/clawback | Treasury / Finance | bank SOP dan perjanjian komisi | TBD |
| TBD-11 | Bank, PJP, SLIK, eKYC, e-sign, insurer dan GL external API/format | IT / Operations | kontrak resmi, sandbox, retry rules | TBD |
| TBD-12 | Hosting, lokasi data, retention, akses support, DR, SLA, privacy dan security | IT / Security / Compliance | risk assessment, DPA, policies | TBD |
| TBD-13 | Format laporan, definisi KPI, kalender closing, CKPN/penurunan nilai | Accounting / Compliance | template resmi, aturan efektif, sign-off | TBD |
| TBD-14 | DDL legacy, hak komersial ERD, mapping, saldo awal, migration and cutover | Legal / IT / Finance | izin tertulis, DDL, profiling, reconciliation sign-off | TBD |

## Gate
- G0: hak referensi, scope pilot dan reviewer ditetapkan. Dokumentasi boleh dirancang sebelum G0, tetapi jangan unggah referensi ke cloud/AI lain sebelum hak penggunaan dan kebijakan data jelas.
- G1: arsitektur, IAM, environment, test strategy disetujui.
- G2: rules origination, KYC, approval, survey disetujui.
- G3: formula, accounting matrix, allocation dan lifecycle disetujui independen sebelum financial posting produksi.
- G4: servicing, collection, compliance, integration dan closing disetujui.
- G5: migration, reconciliation, security, UAT, DR, procurement sign-off.
- G6: pilot parallel run, daily reconciliation, exit approval.

Demo sintetis boleh memakai fixture yang diberi label DEMO ONLY, tanpa mengaktifkan posting nyata, callback nyata atau produksi. Tidak ada default terselubung untuk TBD.
