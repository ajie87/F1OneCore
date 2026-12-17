# FinCore Multifinance | Antigravity Development Kit

Versi 0.1, 15 Desember 2026. Paket spesifikasi dan workspace awal, bukan aplikasi runnable atau sertifikasi kepatuhan. Target perusahaan pembiayaan menengah Indonesia. Single codebase, satu badan hukum per instalasi, multi-cabang. Produk awal usulan: pembiayaan konvensional kendaraan/aset IDR.

## Mulai di sini
1. Baca `START_HERE.md` dan `docs/00_DECISION_REGISTER.md`.
2. Baca SRS asli `docs/01_REQUIREMENTS.md`. File ini dipertahankan tanpa perubahan.
3. Pastikan hak penggunaan ERD sebelum membagikan ke agent/cloud. Gunakan data sintetis.
4. Buka root folder ini di Antigravity dan pastikan `AGENTS.md` serta `.agents/rules/` aktif.
5. Jalankan prompt `prompts/00_MASTER_PROMPT.md` dalam sesi planning, lalu `prompts/01_FOUNDATION_PLAN.md` setelah persetujuan.
6. Kerjakan satu backlog item per branch. Jangan melompati gate.

## Indeks
- `docs/02_DOMAIN_RULES.md`: proses, aturan, formula kandidat dan exception.
- `docs/03_DATA_DICTIONARY.md` dan `references/extracted/`: inventaris ERD faktual; bukan DDL.
- `docs/04_ACCOUNTING_MATRIX.md`: event dan jurnal kandidat, bukan policy.
- `docs/05_STATE_MACHINES.md`: transisi, guard, side effect dan audit.
- `docs/06_ARCHITECTURE.md` hingga `docs/14_DATA_MIGRATION.md`: desain, API, UX, security, compliance, backlog, test, deployment, migration.
- `prompts/modules/`: prompt per domain dengan requirement ID asli.
- `tests/fixtures/`: golden case sintetis untuk review independen.
- `tracking/`: CSV backlog, traceability, test cases, keputusan.
- `apps/`, `packages/`, `database/`, `infra/`: placeholder folder, bukan kode aplikasi.

## Sumber dan prioritas
SRS dan ERD merupakan baseline. SRS juga berstatus draft. Keputusan manusia tervalidasi harus didokumentasikan, tidak boleh menimpa sumber diam-diam. Bila konflik, hentikan bagian terdampak dan ajukan keputusan. Lihat `docs/15_SOURCE_NOTES.md`.
