# Panduan instalasi dan penggunaan Antigravity

Checklist percakapan menunjukkan Anda telah menandai enam tools terinstal. Verifikasi lokal tetap diperlukan. Panduan mengasumsikan Windows PowerShell, macOS/Linux dapat memakai terminal setara. Jangan menjalankan sebagai administrator kecuali instalasi resmi memerlukan.

## 1. Ekstrak dan cek tools
Ekstrak ZIP ke `D:\Projects\FinCore-Multifinance` atau `~/Projects/FinCore-Multifinance`. Buka folder yang langsung berisi README dan AGENTS.md, bukan folder induknya. Pastikan `.agents` tidak tersembunyi/terlewat.

```powershell
node --version
npm --version
git --version
docker --version
docker compose version
Get-ChildItem -Force
```
Gunakan Node LTS yang didukung stack, versi aktual dicatat dalam ADR setelah kompatibilitas diuji. Jalankan Docker Desktop bila diperlukan. DBeaver opsional. Jangan membuat akun cloud/DB produksi sekarang.

## 2. Git lokal
Di terminal root yang tepat, cek `git status` dahulu. Jika belum repo, jalankan `git init -b main`. Periksa `.gitignore`, hak atas file dan isi staging dengan `git status`/`git diff --cached`. Jangan commit ERD asli atau hasil ekstraksinya ke remote sebelum izin tertulis. Tambahkan file dokumentasi yang diizinkan secara selektif, commit baseline lokal, lalu buat branch `chore/foundation-plan`. Repo remote harus private, akses minimal, tidak ada token di URL. Jangan push sebelum legal/IP dan data policy disetujui.

## 3. Buka Antigravity
Buka aplikasi/IDE Antigravity, sign in, pilih project/workspace lokal pada root. Di panel agent pilih Customizations/Rules (nama menu tergantung versi). Periksa `AGENTS.md` dan enam rule file dengan trigger `always_on`. Pada App, gunakan Customizations > Installed > Skills & Rules atau Settings > Projects > Customizations. Pada IDE, menu panel agent > Customizations > Rules. Cek rules global yang bertentangan. Aktifkan persetujuan sebelum shell/file changes yang berisiko dan sandbox bila ada. Jangan gunakan mode unrestricted. Tutup project lain dan jangan mount production credentials. Rules adalah instruksi, bukan security boundary.

## 4. Prompt pertama
Buka `prompts/00_MASTER_PROMPT.md`, salin isinya ke chat Antigravity. Agent harus hanya menghasilkan plan. Minta daftar file yang dibaca, requirement IDs, konflik, TBD dan risiko. Jika ia membuat source code atau menjalankan migration, hentikan dan review diff. Jangan masukkan ERD proprietary ke layanan AI sebelum izin.

## 5. Setelah plan disetujui
Gunakan `prompts/01_FOUNDATION_PLAN.md`. Agent mengusulkan versi Node/package manager, monorepo, workspace scripts, local DB dan CI. Review manifest, dependencies, license, perintah dan diff sebelum eksekusi. Setelah scaffold terbuat, jalankan command yang benar-benar tercantum di README hasil scaffold. Kit ini belum punya package.json, Docker Compose atau database migration, jadi `npm install` dan `docker compose up` belum dapat dijalankan untuk FinCore.

## 6. Siklus kerja
Ambil item backlog, resolve TBD yang memblokir atau tandai DEMO ONLY, review plan, tulis expected tests, implementasikan satu slice, jalankan tests, review PR, commit. Gunakan `prompts/02_TASK_TEMPLATE.md`, `prompts/03_REVIEW.md` dan prompt domain terkait. Agent tidak boleh mengubah expected fixtures hanya agar lulus. Catat command, exit code, evidence dan batas pengujian.

## 7. Berhenti sebelum produksi
Tidak ada deployment nyata, payment API nyata, customer PII, SLIK, atau DB produksi dalam kit. Setelah G3/G4 dan G5 disetujui, staging dan pilot terbatas dijalankan oleh tim berwenang. Jangan menganggap demo sama dengan produk siap jual.

Dokumentasi resmi: https://antigravity.google/docs/rules/ dan https://antigravity.google/docs/agent-settings/ serta https://antigravity.google/docs/getting-started/ (dicek 15 Desember 2026).
