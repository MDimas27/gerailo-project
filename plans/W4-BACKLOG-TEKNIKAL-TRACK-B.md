# W4-BACKLOG-TEKNIKAL-TRACK-B — Backlog Teknis Track B (4 Item: 2 Fix Test/Komentar + 2 Evaluasi Tertulis)

> dibuat 24 Des 2026 · status: **SELESAI STAGING — REVIEW MERGE (24 Des 2026; TANPA production deploy/tag)**
> ACC GATE PREP: `ACC GRANTED — GATE PREP APPROVED (BACKLOG TEKNIS TRACK B)` (keputusan founder atas Q1–Q5, 24 Des 2026)
> Tag pola #75: **TIDAK ADA deploy `production.yml`, tag aplikasi, atau migrasi di cycle ini** — staging only (internal beta, CI `main`).
> Penulis tunggal serial: DeepSeek 4.1 Flash (Lane Suci).

---

## 1. Tujuan sesi + kondisi staging setelah selesai

Sesi ini menuntaskan **4 item utang teknis Track B** yang tercatat di `LESSONS-LEARNED.md` (#155-8, #148-4, #133-5/#128) pasca produksi internal beta Track B-3 Partial 24 Des (override soak). **Nol fitur baru, nol migrasi/RPC/RLS/jurnal/enum baru, nol perubahan UI/desain, nol `production.yml`/deploy Worker manual/tag aplikasi.** Dua item dieksekusi (test-only & comment-only), dua item **hanya evaluasi tertulis** sesuai ACC Q1(a)/Q3/Q4:

1. **Item 1 (execute, test-only)** — `tests/katalog-pelacakan-smoke.spec.ts:108-117`: ganti `srHeaders()` → `userHeaders()` untuk akses `bank_accounts` pada `enrichFixture()`, karena `0038_wib_revoke.sql:112-113` mencabut grant `service_role` (REVOKE `public`/`anon`/`service_role`, grant ulang `authenticated` select/insert/update RLS owner-only). JWT owner sudah tersedia di `jwt` (`jwtDariMagicLink(state.email)` di baris 122, `userHeaders()` di baris 50-52). **Kontrol ACC Q1(b)**: `products` di baris 95-105 tetap memakai `srHeaders()` (tidak terkena `0038`), **DIBIARKAN**.
2. **Item 2 (execute, comment-only)** — `apps/web/src/hooks/use-reports.ts:132-137`: hapus/perbarui komentar basi "view rekap mengelompokkan tanggal UTC; … perbaikan view = backlog forward-only" karena `0038_wib_revoke.sql` sudah menerapkan 3 view berbasis WIB (`timezone('Asia/Jakarta', jl.tanggal)::date`) di staging **dan** produksi (Track B-1 tag `track-b1-production-v1`). Logika query `journal_lines` WIB eksak tidak diubah.
3. **Item 3 (evaluasi tertulis saja, TIDAK fix)** — `apps/worker/src/index.ts:149,160,173,199`: evaluasi `ratelimitInMemory()` yang dipanggil inline di dalam handler tiap request (vs `:182` `ratelimitWorkOrderPublik` satu instance modul), menulis keputusan "fix atau tetap backlog" ke `docs/evidence/backlog-teknis-track-b/evaluasi-rate-limit.md`. **Sesuai ACC Q1(a)**: bila kelak founder menyetujui fix, **butuh ACC baru + `production.yml` terpisah** (source Worker berubah) → di cycle ini nol edit `apps/worker/src/**`.
4. **Item 4 (evaluasi tertulis saja, TIDAK fix)** — `tests/pwa-smoke.spec.ts:12`: evaluasi ketersediaan CDP (`adb reverse tcp:5173 tcp:5173` + raw CDP `9223`, `/json/version` memuat `Android-Package`), menulis catatan probe (apa yang gagal/berhasil) ke `docs/evidence/backlog-teknis-track-b/evaluasi-pwa-smoke.md`. **Tidak boleh diklaim lulus bila CDP tidak tersedia.**

**Kondisi staging setelah sesi selesai:**
- `tests/katalog-pelacakan-smoke.spec.ts` memakai JWT owner untuk `bank_accounts`; smoke **22/22 PASS** vs bundle staging live (tanpa perubahan bundle/staging source aplikasi).
- `apps/web/src/hooks/use-reports.ts` bersih dari komentar basi UTC; nol perubahan runtime/JS (comment-only → hash bundle staging tetap `index-CFfQ0gfN.js` bila tidak ada perubahan source lain).
- `apps/worker/src/index.ts` dan `tests/pwa-smoke.spec.ts` **tidak berubah**; Worker staging tetap `d4985cab-07da-4b05-a030-9ec6d3b52783`.
- CI `main` hijau 4/4; Vitest **610 (83 file)** · pgTAP **Files=37, Tests=1217** (kanonik tetap, nol migrasi baru) · regresi `probe-guard-publik-m1x` 10/10 + `smoke-tahap-c-ringan` 18/18.
- Evidence kanonik `docs/evidence/backlog-teknis-track-b/` lengkap + review **MERGE** (CEK1–CEK10); `AGENTS.md`, `LESSONS-LEARNED.md`, `ROADMAP.md` disinkron di commit penutup.

---

## 2. Konteks yang dibaca (checklist)

- [x] `AGENTS.md` (PROSES WAJIB, status proyek, ruling UI-FIRST BETA, Rule Refresh, konvensi CDP/ADB)
- [x] `sop/HARD-RULES.md` (§3 guard wajib RED probe, §5 angka pgTAP = CI hijau terakhir, §6 hash/Worker per deploy)
- [x] `LESSONS-LEARNED.md` (#50–#156, esp. #128, #133-5, #148-4, #155-8, #156)
- [x] `plans/W4-TRACK-B3-PARTIAL.md` (ACC terakhir; T0–T13; provenance produksi 24 Des)
- [x] `plans/W4-TRACK-B-DB.md` (Cycle B-1: `0038_wib_revoke.sql`)
- [x] `docs/MODULES/M9-DIGITAL-CATALOG.md` (katalog publik /toko/:slug, fixture S1–S20)
- [x] `docs/MODULES/M7-REPORTS.md` (laporan WIB, view `v_rekap_harian`)
- [x] `skills/ecc-core/SKILL.md`, `skills/m9-catalog/SKILL.md`, `skills/m7-reports/SKILL.md`
- [x] `rules/00-iron-rules.md` (§8 kredensial, §13 publik M8, §14 katalog M9); `rules/03-git-deploy-discipline.md`
- [x] `docs/DATA-MODEL.md` (`bank_accounts` grant `authenticated` + REVOKE `service_role` 0038; `v_rekap_harian` WIB)
- [x] `docs/API-CONTRACTS.md` (kontrak rate limit 30/menit endpoint publik)
- [x] `docs/ACCOUNTING-RULES.md` (view keuangan WIB pasca 0038)
- [x] `docs/ROADMAP.md` (Track B backlog + provenance B-3 Partial)
- [x] `plans/TEMPLATE-PLAN.md`, `sop/SWARM-DISCIPLINE.md`
- [x] `docs/evidence/README.md` (format `retest-results.json`: `stamp`/`shotDir`/`results[]`), `docs/evidence/opsi-custom/review.json` (format `review.json` MERGE)
- [x] Sumber primer: `tests/katalog-pelacakan-smoke.spec.ts:46-132`, `apps/web/src/hooks/use-reports.ts:105-179`, `apps/worker/src/index.ts:35-55,143-201`, `tests/pwa-smoke.spec.ts`, `packages/supabase/migrations/0038_wib_revoke.sql`, `docs/evidence/g8f2/staging/regresi-c-awal-sesi-kedaluwarsa/pwa-smoke.log`

---

## 3. Task berurutan (urutan beku — satu task satu commit)

> **Urutan serial mutlak:** T0 → T1 → T2 → T3 → T4 → T5. Penulis tunggal DeepSeek 4.1 Flash.
> Setiap task selesai & terverifikasi → `/ecc-laporan` ringkas → commit atomik `backlog-track-b: <task>`.

| # | Task | Jenis | File utama (kepemilikan) | Selesai |
|---|------|-------|--------------------------|---------|
| **T0** | Plan ini disetujui ACC GATE PLAN | docs | `plans/W4-BACKLOG-TEKNIKAL-TRACK-B.md` | [x] `3fba7cd` |
| **T1** | **Item 1 — RED probe dulu, lalu fixture JWT owner** | test-only | `tests/katalog-pelacakan-smoke.spec.ts:108-117`, `docs/evidence/backlog-teknis-track-b/red-run/*`, `green-run/retest-results.json` | [x] `d00c337` (RED = probe REST langsung ACC; GREEN 22/22) |
| **T2** | **Item 2 — hapus/perbarui komentar basi UTC** | comment-only | `apps/web/src/hooks/use-reports.ts:132-137`, `docs/evidence/backlog-teknis-track-b/item2-komentar.txt` | [x] `fe10650` |
| **T3** | **Item 3 — evaluasi tertulis rate-limit (TIDAK fix)** | evaluasi | `docs/evidence/backlog-teknis-track-b/evaluasi-rate-limit.md` | [x] `a09d4c7` |
| **T4** | **Item 4 — evaluasi tertulis probe CDP `pwa-smoke` (TIDAK fix)** | evaluasi | `docs/evidence/backlog-teknis-track-b/evaluasi-pwa-smoke.md` | [x] `7c44bba` |
| **T5** | **Evidence penutup + review MERGE CEK1–CEK10 + docs sync** | docs/evidence | `docs/evidence/backlog-teknis-track-b/{README.md,review.json,green-run/*}`, `AGENTS.md`, `LESSONS-LEARNED.md`, `docs/ROADMAP.md` | [x] T5 (CI `51553301179` @ `7c44bba` 4/4) |

### Detail eksekusi per task

**T1 — Item 1 (`tests/katalog-pelacakan-smoke.spec.ts`)**
- **RED sebelum edit**: jalankan `katalog-pelacakan-smoke` (22 CEK) dengan kode lama (`srHeaders()` di baris 108-116) terhadap staging pasca-`0038` (bundle `index-CFfQ0gfN.js`, `0038` ter-apply), fixture `docs/evidence/ui-stitch-katalog-pelacakan/before/state.json` + `scripts/capture-katalog-pelacakan.mjs`. Simpan log UTF-8 (`spawnSync(..., encoding:"utf8")` → `writeFileSync(..., 'utf8')`, **dilarang** redirect PowerShell `2>&1`/`>`). Kgagalan wajib terjadi di `bank_accounts` (`401`/`42501`) pada `enrichFixture()` → `test.beforeAll` gagal → 22 CEK tidak tercapai. **Jika RED tidak muncul, BERHENTI & LAPOR** (bisa berarti `0038` belum ter-apply di target).
- **Implementasi**: ubah **hanya** baris 109 & 114 (`headers: srHeaders()` → `headers: userHeaders()`, `headers: { ...srHeaders(), Prefer: "return=minimal" }` → `headers: { ...userHeaders(), Prefer: "return=minimal" }`) pada blok `// Rekening aktif (S12)`; komentar blok diperjelas alasannya (`0038` REVOKE `service_role`, grant `authenticated`, JWT owner). **Jangan sentuh** blok `store_profiles` (baris 75-93, sudah `userHeaders()`) maupun blok `products` (baris 95-105, tetap `srHeaders()` per ACC Q1(b)), dan jangan sentuh `jwtDariMagicLink()` yang memang butuh `srHeaders()` untuk `/auth/v1/admin/generate_link`.
- **GREEN**: jalankan ulang 22 CEK → **22/22 PASS**; `green-run/retest-results.json` memakai format `docs/evidence/README.md` (`stamp`, `shotDir`, `results[]` 22 entri S1–S20+S1b), screenshot CEK bila relevan, **sanitasi**: tidak ada `SMOKE_SERVICE_ROLE`/JWT/email asli di log/evidence (mask PII per `rules/00` §8).
- Commit: `backlog-track-b: item 1 fixture bank_accounts pakai JWT owner` (test-only).

**T2 — Item 2 (`apps/web/src/hooks/use-reports.ts`)**
- Hapus/koreksi 2 baris komentar usang (`:135-136`: "Catatan: view rekap mengelompokkan tanggal UTC; query ini memakai rentang WIB eksak tanpa migrasi (keputusan PLAN G2 §3; perbaikan view = backlog forward-only)") → ganti dengan catatan faktual: "View rekap (0038_wib_revoke.sql) sudah berbasis WIB (Asia/Jakarta); query ini memakai rentang WIB eksak untuk pendapatan hari ini." Pertahankan 2 baris pertama (`:133-134`: batas WIB + rumus akun identik `v_rekap_harian`).
- **Bukti**: `grep -c "view rekap mengelompokkan tanggal UTC" apps/web/src/hooks/use-reports.ts` = `0`; `git diff` hanya menyentuh blok komentar (0 perubahan baris kode/ekspresi); `pnpm check:mojibake` + `git diff --check` hijau. Simpan output ke `docs/evidence/backlog-teknis-track-b/item2-komentar.txt`.
- Commit: `backlog-track-b: item 2 perbarui komentar view rekap WIB` (comment-only).

**T3 — Item 3 (evaluasi tertulis, nol kode)**
- **Bukti statis**: kutip `apps/worker/src/index.ts:35-55` (`ratelimitInMemory` closure `Map` lokal), `:149`, `:160`, `:173`, `:199` (4 pemanggilan inline di dalam registration handler → limiter baru per request/isolate), `:182` (`ratelimitWorkOrderPublik` = satu instance modul, pola benar). Hubungkan dengan `LESSONS-LEARNED.md` #148-4 (uji ambang 30/menit wajib koneksi keep-alive) + `docs/API-CONTRACTS.md` (kontrak 30/menit per IP+token/slug).
- **Keputusan tertulis** di `evaluasi-rate-limit.md`: rekomendasi **TETAP BACKLOG / tidak di-fix di cycle ini** (sesuai ACC Q1(a)); jika kelak di-fix: angkat 4 limiter ke konstanta module-scope mengikuti `:182`, tambah unit test reuse limiter + probe keep-alive 429, lalu **ACC baru + `production.yml` terpisah** karena source Worker berubah. Nyatakan jujur: module-scope tetap **per-isolate**, tidak menggantikan binding Ratelimit Cloudflare.
- Commit: `backlog-track-b: item 3 evaluasi tertulis rate-limit Worker` (docs/evidence-only).

**T4 — Item 4 (evaluasi tertulis, nol kode)**
- **Probe CDP**: jalankan `adb devices`, `curl -s --max-time 3 http://127.0.0.1:9223/json/version`, `curl -s --max-time 3 http://127.0.0.1:9222/json/version` (port 9222 = Chrome headless Windows, **bukan** HP; wajib cek `Android-Package`), catat hasil nyata + kutip log lama `docs/evidence/g8f2/staging/regresi-c-awal-sesi-kedaluwarsa/pwa-smoke.log` (`connectOverCDP: connect ECONNREFUSED 127.0.0.1:9223`), `tests/pwa-smoke.spec.ts:3-15`, dan konvensi `AGENTS.md` (`adb reverse tcp:5173 tcp:5173`, `adb forward tcp:9223 localabstract:chrome_devtools_remote`, dilarang `adb shell input`/`uiautomator`).
- **Keputusan tertulis** di `evaluasi-pwa-smoke.md`: status **EVALUATED — TIDAK DIJALANKAN / TIDAK LULUS** bila CDP HP tidak tersedia; syarat menjalankan: HP `e8c955c3` terhubung, `adb reverse` + `adb forward`, `/json/version` memuat `Android-Package`, `PWA_BASE_URL` dev server `http://localhost:5173`; bukan regresi kode (#133-5/#128).
- Commit: `backlog-track-b: item 4 evaluasi tertulis probe CDP pwa-smoke` (docs/evidence-only).

**T5 — Penutup**
- Kumpulkan `docs/evidence/backlog-teknis-track-b/{README.md,review.json,red-run/,green-run/retest-results.json,item2-komentar.txt,evaluasi-rate-limit.md,evaluasi-pwa-smoke.md}`.
- Jalankan CI `main` (4/4) + regresi `probe-guard-publik-m1x` 10/10 + `smoke-tahap-c-ringan` 18/18 + `pnpm check:mojibake` + `git diff --check`; catat CI run id, commit, bundle staging (`index-CFfQ0gfN.js`), Worker (`d4985cab-07da-4b05-a030-9ec6d3b52783`).
- `review.json` verdict **MERGE** (CEK1–CEK10); sinkron `AGENTS.md` status, `LESSONS-LEARNED.md` entri baru (#157), `docs/ROADMAP.md` backlog. **Tidak ada tag / `production.yml`.**

---

## 4. Golden test matrix (WAJIB — ditetapkan di fase PLAN)

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara membuktikan gagal) | File |
|---|------|------------------------------|--------|------------------------------------|------|
| **BT-1** | RED `katalog-pelacakan-smoke` 22 CEK dengan `srHeaders()` lama pada `bank_accounts` | `docs/evidence/ui-stitch-katalog-pelacakan/before/state.json` (.email/.businessId/.slug), `scripts/capture-katalog-pelacakan.mjs`, `docs/DATA-MODEL.md` (`bank_accounts` REVOKE `service_role` 0038), `LESSONS-LEARNED.md` #155-8 | `enrichFixture()` gagal pada GET/POST `bank_accounts` → HTTP `401`/`42501`; total CEK lolos < 22 | Jalankan spec **sebelum** edit baris 109/114 vs staging pasca-`0038`; KEAGALAN `bank_accounts` wajib terlihat (bukan timeout browser/hash bundle). Bila lolos → STOP, verifikasi target | `tests/katalog-pelacakan-smoke.spec.ts`, `docs/evidence/backlog-teknis-track-b/red-run/` |
| **BT-2** | GREEN 22/22 dengan `userHeaders()` (JWT owner) untuk `bank_accounts` | Sama seperti BT-1; `jwt = await jwtDariMagicLink(state.email)` baris 122; grant `authenticated` select/insert/update `0038_wib_revoke.sql:112-113` | `results[]` 22 entri `lulus:true` (S1–S20 + S1b), termasuk **S12 rekening aktif**; bundle = CI `index-CFfQ0gfN.js` | Tidak ada FAIL; bila S12 gagal → `userHeaders()` belum berhak / RLS owner beda business_id | `tests/katalog-pelacakan-smoke.spec.ts`, `docs/evidence/backlog-teknis-track-b/green-run/retest-results.json` |
| **BT-3** | Kontrol negatif / non-regresi: `products` & `store_profiles` tetap perilaku lama; anon `bank_accounts` tetap ditolak | ACC Q1(b); `docs/DATA-MODEL.md`; `0038_wib_revoke.sql`; `probe-guard-publik-m1x` (10/10) | `git diff` hanya baris 108-117; `products` baris 95-105 masih `srHeaders()`; probe anon `bank_accounts` → `401`/`42501`; guard publik 10/10 | Edit menyentuh `products`/auth admin/guard → FAIL review CEK8/CEK9 | `git diff`, `docs/evidence/backlog-teknis-track-b/review.json` |
| **BT-4** | Item 2: komentar basi hilang, nil kode identik | `0038_wib_revoke.sql` (3 view WIB ter-apply staging+produksi), `docs/DATA-MODEL.md:39` | `grep -c "view rekap mengelompokkan tanggal UTC" apps/web/src/hooks/use-reports.ts` = `0`; `git diff` 0 perubahan non-komentar; `pnpm check:mojibake` hijau | Komentar masih ada atau diff menyentuh `usePendapatanHariIni` body → FAIL | `apps/web/src/hooks/use-reports.ts`, `item2-komentar.txt` |
| **BT-5** | Item 3: evaluasi tertulis rate-limit (bukan fix) | `apps/worker/src/index.ts:149,160,173,182,199`; `LESSONS-LEARNED.md` #148-4; `docs/API-CONTRACTS.md` | 4 pemanggilan inline teridentifikasi + `:182` module-scope sebagai kontras; keputusan "tetap backlog" tertulis + syarat ACC baru & `production.yml` bila fix; `git diff apps/worker/src/index.ts` kosong | File Worker berubah → STOP (melanggar ACC Q1(a)) | `docs/evidence/backlog-teknis-track-b/evaluasi-rate-limit.md` |
| **BT-6** | Item 4: probe CDP tertulis (tidak boleh diklaim lulus tanpa CDP) | `tests/pwa-smoke.spec.ts:3-15`; `AGENTS.md` konvensi ADB/CDP; `docs/evidence/g8f2/staging/regresi-c-awal-sesi-kedaluwarsa/pwa-smoke.log` | Catatan memuat hasil `adb devices`, `9223`/`9222`, cek `Android-Package`, status `EVALUATED / NOT RUN`, syarat HP `e8c955c3` + `adb reverse`/`forward`; `git diff tests/pwa-smoke.spec.ts` kosong | Klaim "pwa-smoke lulus" tanpa CDP → FAIL review CEK10 | `docs/evidence/backlog-teknis-track-b/evaluasi-pwa-smoke.md` |

---

## 5. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|------|-------|---------------|----------------|------|
| **Lane Suci (tunggal)** | DeepSeek 4.1 Flash | `tests/katalog-pelacakan-smoke.spec.ts`, `apps/web/src/hooks/use-reports.ts`, `docs/evidence/backlog-teknis-track-b/**`, `AGENTS.md`, `LESSONS-LEARNED.md`, `docs/ROADMAP.md`, `plans/W4-BACKLOG-TEKNIKAL-TRACK-B.md` | **Serial mutlak**: T0 → T1 → T2 → T3 → T4 → T5 (penulis tunggal, 1 task 1 commit) | Tiap task: bukti RED→GREEN / bukti statis, mask PII, `pnpm check:mojibake` + `git diff --check`, commit atomik |
| **Lane Aman (read-only)** | GLM 5.3 Flash (riset/review) | Tidak menulis apa pun sampai T5 selesai | Paralel read-only | Review MERGE CEK1–CEK10 di T5 |

**Area terlarang (nol sentuhan):** `packages/supabase/migrations/**`, `packages/supabase/types/**`, `apps/worker/src/**`, `tests/pwa-smoke.spec.ts`, `.github/workflows/production.yml`, `docs/SSOT/**`, `design/stitch/**`, `vite.config.ts`, `apps/web/src/components/**`, `apps/web/src/lib/**`, tag Git.
**Dirty di luar scope pada HEAD `4be1000` TIDAK di-commit/dihapus:** `?? LESSONS-155.md`, `?? plans/W4-TRACK-B3-BILLING.md` (stale), `?? supabase/`.

---

## 6. Definition of Done (semua wajib)

- [x] **Item 1**: RED `bank_accounts` `401/42501` terbukti lewat probe REST langsung (ACC atas deviasi suite 22/22) → GREEN **22/22** (`katalog-pelacakan-smoke`) dengan JWT owner; `products` (`srHeaders()`) tidak berubah.
- [x] **Item 2**: komentar basi UTC = 0 hit; `git diff` comment-only; komentar baru menyebut `0038_wib_revoke.sql` WIB.
- [x] **Item 3 & 4**: `evaluasi-rate-limit.md` dan `evaluasi-pwa-smoke.md` tertulis; **tidak ada klaim fix/lulus**; `pwa-smoke` dinyatakan tidak dijalankan bila CDP absen.
- [x] **Angka test kanonik tetap**: Vitest **610 (83 file)** · pgTAP **Files=37, Tests=1217** (CI `51553301179` @ `7c44bba`) · lint 0 error (9 warning pre-existing), typecheck, build, `check:mojibake` hijau · `git diff --check` 0.
- [x] **Regresi**: `probe-guard-publik-m1x` 10/10 · `smoke-tahap-c-ringan` 18/18 · CI `main` **4/4** (quality, db-tests, db-migrate-staging "up to date", deploy-staging).
- [x] **Review MERGE** CEK1–CEK10 di `docs/evidence/backlog-teknis-track-b/review.json` (format mengikuti `docs/evidence/opsi-custom/review.json`).
- [x] **Evidence kanonik**: `docs/evidence/backlog-teknis-track-b/{README.md,red-run/,green-run/retest-results.json,screenshot bila relevan,item2-komentar.txt,evaluasi-rate-limit.md,evaluasi-pwa-smoke.md,review.json}`; **nol** `service_role`/JWT/email asli/token publik penuh di log atau evidence.
- [x] **Provenance staging**: CI `51553301179` @ `7c44bba`, bundle `index-CFfQ0gfN.js`, Worker `a946032c-65b0-4daa-b983-8bcb068d06ba` (source Worker tak berubah); **nol `production.yml`, nol tag aplikasi, nol deploy manual**.
- [x] **Status updated**: `AGENTS.md`, `LESSONS-LEARNED.md` (#157), `docs/ROADMAP.md`; `/ecc-laporan` dijalankan.

---

## 7. Risiko + mitigasi + rollback

| Risiko | Mitigasi |
|--------|----------|
| RED tidak muncul karena target staging bukan pasca-`0038` atau `bank_accounts` sudah terisi rekening (branch `length === 0` di baris 111) | Cek `0038` di CI `db-migrate-staging`; bila rekening sudah ada, RED wajib dipaksa pada **GET** `bank_accounts` dengan `srHeaders()` (baris 108-110) yang tetap ditolak `401/42501` terlepas isi tabel; bila tetap lolos → STOP & LAPOR |
| `jwtDariMagicLink(state.email)` gagal (magic link/OTP custom 6 digit berubah pasca B-3 Partial) | `jwt` sudah dipakai `store_profiles` di baris 87; bila gagal, kegagalan terjadi sebelum `bank_accounts` → jangan klaim RED item 1; perbaiki fixture di luar scope? **STOP & tanya founder** |
| Kebocoran `service_role` / JWT / email uji ke evidence | Sanitasi log UTF-8; `grep` scan `SMOKE_SERVICE_ROLE`, `eyJ`, `sb_secret`, nomor telepon; `rules/00` §8 |
| Perubahan tak sengaja ke `products` (`srHeaders()`) atau Worker | `git diff --stat` wajib = 2 berkas kode/test + evidence/docs; area terlarang dicek di review CEK8 |
| Item 3 disalahartikan sebagai fix | ACC Q1(a) mengikat: **evaluasi tertulis saja**; nol edit `apps/worker/src/index.ts`; fix butuh ACC baru + `production.yml` terpisah |
| `pwa-smoke` diklaim lulus tanpa CDP | ACC Q5: status `EVALUATED / NOT RUN`, dilarang klaim lulus; `adb devices` kosong + `9223`/`9222` `ECONNREFUSED` dicatat jujur |
| Rollback | `git revert <commit>` per task (test-only / comment-only / docs-only); **nol migrasi & nol perubahan runtime** → rollback aman, Worker & bundle tidak berubah |

**BACKLOG (di luar scope cycle ini — dicatat, tidak dikerjakan):**
1. **Item 3 fix limiter module-scope** (`apps/worker/src/index.ts:149,160,173,199` mengikuti pola `:182`) + unit test reuse + probe keep-alive 429 → butuh ACC baru + `production.yml` terpisah; tetap per-isolate, tidak menggantikan binding Ratelimit Cloudflare.
2. **Item 4 jalankan `pwa-smoke`** saat HP `e8c955c3` & CDP `9223` tersedia (`adb reverse tcp:5173 tcp:5173` + `adb forward tcp:9223 localabstract:chrome_devtools_remote`).
3. **`.github/workflows/backup.yml:310,610`** langkah `counts-restored` menghitung `work_payments` dari `public.work_photos` (temuan read-only pra-ada dari PREP; bukan regresi cycle ini).
4. **`tests/katalog-pelacakan-smoke.spec.ts:135`** `stamp: "070740"` hardcoded di `afterAll` (test-only minor, tidak diubah agar diff tetap minimal).
5. **Verify manual founder HP produksi** V0–V4 OTP (`docs/evidence/otp-custom/verify-manual-founder.md`) + V0–V3 OPSI (`docs/evidence/opsi-custom/verify-manual-founder.md`) tetap terbuka; **Go-Publish Track D** gate terpisah; **Billing Gateway Midtrans/Xendit** ditunda total (`plans/W4-TRACK-B3-BILLING.md` = stale).

---

## 8. Ringkasan untuk GATE PLAN

- **Task**: 6 (T0 plan → T1 item 1 fixture JWT owner → T2 item 2 komentar basi → T3 item 3 evaluasi rate-limit → T4 item 4 evaluasi CDP → T5 evidence + review MERGE).
- **Golden test**: 6 matriks (BT-1 RED → BT-2 GREEN 22/22 → BT-3 kontrol negatif → BT-4 komentar → BT-5 evaluasi limiter → BT-6 evaluasi CDP).
- **Lane**: 1 Lane Suci serial, penulis tunggal DeepSeek 4.1 Flash; Lane Aman read-only.
- **Produksi**: TIDAK ADA (`production.yml`, tag, migrasi, deploy manual = nol).

`GATE PLAN: ACC 24 Des 2026 — SELESAI STAGING (review MERGE; tanpa production deploy/tag)`
