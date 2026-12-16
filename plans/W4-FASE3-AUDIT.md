# W4-FASE3-AUDIT — Audit Read-Only Seluruh Route vs Stitch Aktif (Modul 2: Fase 3 Sisa)

> Dibuat oleh `/ecc-plan` pada 16 Des 2026 · status: **SELESAI STAGING — REVIEW MERGE 16 Des 2026 (audit read-only; bukan implementasi)**
> Prasyarat: **GATE PREP ACC founder 16 Des 2026** (Q1–Q5 mengikat, lihat §Keputusan founder).
> Konvensi cycle: **`fase-3-audit`** · Folder evidence: `docs/evidence/fase-3-audit/`.
> Sifat sesi: **AUDIT READ-ONLY** — tanpa implementasi, tanpa kode, tanpa migrasi, tanpa test baru, tanpa deploy produksi.
> Catatan kepatuhan: file plan ini adalah **satu-satunya tulisan sebelum GATE PLAN ACC** (output `/ecc-plan`). Tidak ada penulisan ke `docs/SSOT/`, `AGENTS.md`, `LESSONS-LEARNED.md`, `docs/evidence/**`, kode, atau DB sebelum gate ini ACC.

## Keputusan founder yang mengikat (ACC PREP 16 Des 2026)

| # | Keputusan |
|---|---|
| **Q1 — Scope** | **"Fase 3 Sisa" = Audit Read-Only Seluruh Route vs Stitch Aktif.** Sesi ini audit murni, tanpa implementasi. Cakupan: semua `apps/web/src/routes/*.tsx` vs project Stitch aktif **`9722280792257201400`** (23 layar) + `docs/evidence/ui-stitch-rebaseline/delta-map.json` (7 Des: 13 unchanged + 7 baru). Klasifikasi **per elemen visual** (bukan per halaman): **GAP / FITUR-BARU / visual parity**. **Dipotong eksplisit (tidak masuk audit):** `detail_produk_publik`, `konfirmasi_pesanan_ke_whatsapp`, `template_pesan_wa` (FITUR-BARU backlog C — `STITCH-DESIGN.md` §gap-list); `form_tambah_produk_layanan_hpp` (sudah diklasifikasi Audit Fase 2); halaman auth/onboarding/publik (sudah di-sweep G8f-2 Tahap A+B, 0 token lama); Landing v4, Work Mode, Pusat Notifikasi (backlog C terpisah, butuh ACC/amendemen blueprint). Output audit = dokumen terstruktur Q4, bukan implementasi. |
| **Q2 — Data & Safety** | **Disetujui keras.** Nol migrasi/RPC/jurnal/RLS/`money.ts`/Worker/`index.css`/komponen shared/routing/`vite.config.ts` di sesi audit. Temuan GAP butuh backend / FITUR-BARU → otomatis **backlog B/C + stop condition** (bukan dikerjakan cycle ini). Penulis tunggal bila nanti migrasi = sama dengan sesi sebelumnya (serial; GLM 5.3 Flash untuk PREP/PLAN/test). |
| **Q3 — Golden Test** | **Tidak ada test baru di fase audit** (read-only, nol golden test baru). Implementasi nanti (cycle berikutnya) golden test diturunkan dari: (1) `design/stitch/*/code.html` project aktif; (2) `docs/evidence/ui-stitch-rebaseline/delta-map.json`; (3) `apps/web/src/index.css @theme` (token Stitch 53 warna + mapping legacy); (4) **RED-first wajib vs bundle pra-implementasi (CEK0 hash)**. |
| **Q4 — Bukti Wajib** | `docs/evidence/fase-3-audit/` — `audit-map.json` (route × layar Stitch × klasifikasi GAP/FITUR-BARU/visual parity), `delta-vs-stitch.json` (kutipan `file:line` desain vs implementasi — hanya delta), `prioritas-rekomendasi.json` (prioritas + rekomendasi module berikutnya), `screenshots/` (opsional bila ada drift signifikan), `README.md` (ringkasan + metodologi). Konvensi nama cycle: `fase-3-audit`. |
| **Q5 — Risiko & Stop Condition Tambahan (MENGIKAT)** | (1) **Batas waktu audit: maksimal 2 hari kerja dari ACC PREP** (target selesai 18 Des 2026 WIB; tidak boleh melebar; lewat batas → lapor founder, bukan menambah scope). (2) **Verifikasi project Stitch aktif wajib `get_project` ke `9722280792257201400` di awal sesi** (RULE-REFRESH §2) — dicatat di `audit-map.json`; gagal → STOP laporkan founder (jangan memakai project retired `8938791381969893546`). (3) **Tidak membuka file terlarang**: `@theme`/`index.css`/`components/**`/`LaporanShell`/shared — hanya baca `routes/*.tsx` + Stitch assets (+ dokumen/evidence yang diizinkan). (4) **Tidak menulis ke `docs/SSOT/` / `AGENTS.md` / `LESSONS-LEARNED.md` / `plans/` sebelum GATE PLAN ACC** — hanya `docs/evidence/fase-3-audit/` (pengecualian: file plan ini sebagai output `/ecc-plan`). |

## Tujuan sesi

Menghasilkan **peta audit read-only** seluruh route aplikasi terhadap Stitch project aktif
`9722280792257201400` + delta-map 7 Des, dengan klasifikasi **per elemen visual**
(GAP / FITUR-BARU / visual parity) beserta kutipan `file:line` desain vs implementasi,
sehingga founder dapat memilih module implementasi berikutnya secara berbukti — **tanpa
mengubah kode, DB, konfigurasi, test, staging, atau produksi**.

Kondisi setelah sesi selesai:

- **Kode aplikasi, DB, build, bundle staging/produksi tidak berubah** (staging tetap
  `index-D_nHq2_U.js`; produksi tetap `index-CW0VtQ-J.js`; audit tidak memicu deploy
  produksi/tag; push docs ke `main` dapat memicu CI staging docs-only — bundle tetap,
  Worker Version ID dapat berubah dan dicatat jujur bila terjadi).
- **Artefak baru hanya** `docs/evidence/fase-3-audit/{audit-map.json, delta-vs-stitch.json,
  prioritas-rekomendasi.json, README.md}` (+ `screenshots/` hanya bila drift signifikan).
- **Rekomendasi module berikutnya** tersedia sebagai bahan keputusan founder (bukan
  implementasi, bukan amendemen blueprint, bukan perubahan SSOT).
- Angka kanonik tidak berubah: pgTAP `Files=32, Tests=942` · Vitest `548` (76 file) —
  tidak ada test baru di sesi audit.

## Konteks yang dibaca

- [x] `AGENTS.md` (PROSES WAJIB + status produksi Modul 1 + Ruling UI-FIRST BETA)
- [x] `sop/HARD-RULES.md` (§3 RED probe, §5 angka kanonik, §6 provenance)
- [x] `LESSONS-LEARNED.md` #50–#134 (kunci: #75 tag-before-docs, #84/#87/#109 edit tool,
      #101 evidence kanonik, #102 append-only, #104 project aktif, #105 stop condition,
      #118-6 sanitasi log, #119 token exact, #122 Lucide only, #124 device reload,
      #128 test refresh/no-fabrication, #129 approval JSON integer, #133/#134 Tahap C)
- [x] `rules/00-iron-rules.md` (scope freeze, jurnal, RLS, BIGINT, kredensial, §13–§14)
- [x] `rules/03-git-deploy-discipline.md` · `rules/01-accounting-safety.md` · `rules/02-parser-safety.md`
- [x] `docs/ROADMAP.md` (§Ruling UI-FIRST BETA — urutan modul; Fase 3 sisa)
- [x] `docs/STITCH-DESIGN.md` (project aktif `9722280792257201400`; peta layar; divergensi
      mengikat; gap list; 23 layar + ekspor lokal 15 Des; larangan keranjang/angka stok/
      rating/Estimasi Tiba/HPP/Bukti; ikon Lucide)
- [x] `docs/UI-UX.md` (§1–§11, termasuk §11 audit UI/UX global + gap list lama)
- [x] `docs/evidence/ui-stitch-rebaseline/delta-map.json` (delta 7 Des: 13 unchanged + 7 baru)
- [x] `docs/evidence/g8f2/audit-fase-2.json` (klasifikasi 3 layar — tidak diaudit ulang)
- [x] `plans/W4-G8F2-SWEEP.md` (Tahap C selesai produksi; backlog; pola RED/evidence)
- [x] `plans/W4-AUDIT-UIUX.md` (metodologi audit route vs Stitch 1 Des — referensi)
- [x] `docs/MODULES/M1-ONBOARDING.md`, `M2-PRODUCTS.md`, `M9-DIGITAL-CATALOG.md`
- [x] `docs/DATA-MODEL.md` · `docs/API-CONTRACTS.md` · `docs/ACCOUNTING-RULES.md`
      (dibaca untuk memastikan **tidak ada** perubahan DB/RPC/jurnal; N/A untuk ditulis)
- [x] `skills/ecc-core/SKILL.md` (sop ECC) · `sop/SWARM-DISCIPLINE.md`
- [x] `plans/TEMPLATE-PLAN.md` · `docs/evidence/README.md` (format evidence kanonik #101)

## Inventaris objek audit (baseline PLAN 16 Des 2026)

> **Rekonsiliasi jumlah file (penting — dicatat jujur di audit-map T1):** brief founder
> menyebut **31 file** (angka baseline `ukuran-sweep.json` G8f-2); namun aktual
> `apps/web/src/routes/*.tsx` per 16 Des 2026 = **33 file** (selisih 2:
> **`auth-verify.tsx`** dan **`onboarding-cepat.tsx`**, ditambahkan setelah baseline 31 —
> M1 Auth/Extended/W4-0033). T1 wajib mencatat SEMUA 33 file; 2 file tambahan masuk
> **dipotong eksplisit** karena termasuk halaman auth/onboarding (Q1).

### File route aktual — 33 file (`apps/web/src/routes/*.tsx`, di luar `katalog-icons.test.ts`)

**A. Masuk audit elemen — 23 file (21 seller + 2 admin internal status-saja):**

| Kelompok | File |
|---|---|
| Beranda | `home.tsx` |
| Pesanan | `orders.tsx`, `orders-new.tsx`, `orders-detail.tsx` |
| Smart Paste | `paste.tsx`, `paste-confirm.tsx` |
| Produk & Stok | `products.tsx`, `product-form.tsx`, `stock.tsx`, `stock-adjust.tsx` |
| Pelanggan | `customers.tsx`, `customers-detail.tsx` |
| Keuangan & Laporan | `reports-daily.tsx`, `reports-pnl.tsx`, `reports-cashflow.tsx`, `reports-receivables.tsx`, `tab-arus-kas.tsx`, `tab-laba-rugi.tsx`, `tab-piutang-ump.tsx`, `tab-rekap-harian.tsx` |
| Pengaturan | `settings.tsx` |
| Internal/admin (status-saja, tanpa usulan gap — pola audit 1 Des) | `admin-billing.tsx`, `admin-parser.tsx` |

**B. Dipotong eksplisit (tidak diaudit) — 10 file:**

| File | Alasan potong (Q1) |
|---|---|
| `auth.tsx`, `auth-callback.tsx`, `auth-verify.tsx` | Halaman auth — sudah di-sweep G8f-2 Tahap A+B (0 token lama) |
| `onboarding.tsx`, `onboarding-cepat.tsx` | Halaman onboarding — sudah di-sweep G8f-2 Tahap A+B / M1 Extended (0 token lama) |
| `katalog-toko.tsx`, `transaction.tsx`, `share.tsx`, `mulai.tsx`, `legal.tsx` | Halaman publik/berbagi/legal — sudah di-sweep G8f-2 Tahap A+B (0 token lama) |

> Excluded file tetap **dicatat sebagai entri** di `audit-map.json` dengan
> `status_cakupan: "dipotong"` + alasan Q1 — bukan dihapus dari inventaris. T1
> mengonfirmasi ulang daftar ini; bila founder menghendaki salah satu file masuk
> audit, perubahan scope harus ACC eksplisit (tidak boleh diam-diam).

### Layar/aset Stitch acuan

- **Project aktif** `9722280792257201400` "GERAILO WhatsApp Business Ops Platform"
  (23 layar DESIGN_V2; project lama `8938791381969893546` RETIRED — dilarang dipakai).
- **Delta-map 7 Des**: 13 unchanged (`beranda_operasional`, `kelola_pesanan`,
  `smart_paste_whatsapp`, `detail_order_pembayaran`, `keuangan_sederhana`,
  `catat_uang_keluar`, `produk_stok`, `pengaturan_usaha`, `pelacakan_pesanan_pembeli`,
  `katalog_produk_publik`, `template_pesan_wa`, `pesanan_sukses_delivered`,
  `konfirmasi_selesai_pembukuan`) + 7 baru (`rating_ulasan_pembeli`,
  `pelacakan_pekerjaan_work_mode`, `katalog_layanan_work_mode`,
  `detail_progres_pekerjaan`, `pekerjaan_selesai_serah_terima`,
  `onboarding_cepat_30_detik`, `landing_page_v4`).
- **Ekspor lokal 15 Des** (di `design/stitch/`): `halaman_masuk_login`,
  `halaman_daftar_akun_register`, `verifikasi_kode_otp_email`,
  `empty_state_toko_baru`, `detail_produk_publik`, `konfirmasi_pesanan_ke_whatsapp`,
  `form_tambah_produk_layanan_hpp`, `detail_layanan_quick_brief_wa`,
  `detail_update_progres_pekerjaan`, `landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm`,
  `template_pesan_whatsapp_operasional`, aset brand, dokumen referensi.
- **Dipotong dari audit / backlog C** (Q1): `detail_produk_publik`,
  `konfirmasi_pesanan_ke_whatsapp`, `template_pesan_wa`/`template_pesan_whatsapp_operasional`,
  `form_tambah_produk_layanan_hpp`, `landing_page_v4`,
  `pelacakan_pekerjaan_work_mode`, `katalog_layanan_work_mode`,
  `detail_progres_pekerjaan`, `pekerjaan_selesai_serah_terima`, `pusat_notifikasi`,
  `rating_ulasan_pembeli` (non-kanonik §7.4.10 — DITOLAK, tetap aset tersimpan).
- **Divergensi mengikat tetap berlaku** (tidak boleh dibalik audit): katalog tanpa
  keranjang/angka stok/rating; tanpa "Estimasi Tiba"; tanpa HPP/Bukti di halaman publik;
  ikon Lucide (bukan Material Symbols); timeline buyer 9 langkah; bottom-nav 5 tujuan;
  header notifikasi berangka = ditolak/tunda.

## Task berurutan (urutan beku — serial, 1 task 1 commit)

> Semua task **read-only terhadap aplikasi/DB**. Penulisan hanya ke
> `docs/evidence/fase-3-audit/` (T1–T5) + penutup (T6). Satu task satu commit
> `fase-3: T<n> <ringkas>`. Tidak ada task migrasi/gen types/test/kode/UI/deploy.

| # | Task | Jenis | File utama | Commit | Selesai |
|---|---|---|---|---|---|
| 0 | **PLAN** — file `plans/W4-FASE3-AUDIT.md` ini disetujui founder (GATE PLAN ACC). Tidak ada perubahan kode/evidence sebelum ACC. | docs/gate | `plans/W4-FASE3-AUDIT.md` | (plan; commit setelah ACC bersama T1 atau terpisah) | [x] |
| 1 | **T1 — Verifikasi project Stitch aktif + rekonsiliasi inventaris 33 route + kerangka `audit-map.json`** — panggil `get_project` ke `9722280792257201400`; catat metadata (id, nama, updateTime, jumlah layar/instance) di `audit-map.json.meta.stitch`; bila gagal → STOP. Enumerasi `apps/web/src/routes/*.tsx` aktual (**33 file**, rekonsiliasi brief 31 + 2 tambahan `auth-verify.tsx`, `onboarding-cepat.tsx`); daftar semua entri dengan `status_cakupan`: `audit` (21 seller), `admin-status-saja` (2), `dipotong` (10 file) = 33 + alasan Q1; daftar layar Stitch acuan + timestamp delta-map 7 Des; simpan kerangka `audit-map.json` (metadata + inventaris route/layar, belum klasifikasi elemen). | audit/evidence | `docs/evidence/fase-3-audit/audit-map.json` | `fase-3: T1 verifikasi Stitch + inventaris route` | [x] |
| 2 | **T2 — Audit elemen per route (23 file in-scope)** — baca setiap file route in-scope + `design/stitch/**/code.html` + `delta-map.json` (hanya file yang diizinkan; **DILARANG** membuka `index.css`/`@theme`/`components/**`/`LaporanShell`/shared/hooks/lib/worker/packages). Untuk setiap route: petakan layar Stitch (atau tandai `tidak-ada-layar-stitch` — gap list); catat elemen visual **per elemen** (bukan per halaman): nama elemen, kutipan/kelas desain + baris, implementasi `file:line`, klasifikasi `GAP` / `FITUR-BARU` / `visual parity` / `sesuai` / `tidak-ada-layar-stitch` / `dipotong`, status (ada/berbeda/belum), catatan; admin internal = `status-saja` tanpa usulan gap; verifikasi tidak ada klaim tanpa `file:line`. Update `audit-map.json`. | audit/evidence | `docs/evidence/fase-3-audit/audit-map.json` | `fase-3: T2 audit elemen route` | [x] |
| 3 | **T3 — `delta-vs-stitch.json` (hanya delta)** — turunkan daftar delta dari `audit-map.json`: hanya elemen yang berbeda/belum ada (GAP / FITUR-BARU / visual parity) + daftar skema `dipotong` Q1 + layar Stitch tanpa route yang memang backlog; tiap delta wajib memuat id, route `file:line`, desain `file:line`, elemen, kategori, status, dasar dokumen (`STITCH-DESIGN.md`/`UI-UX.md`/blueprint read-only), usulan backlog (B/C/none), catatan; **tanpa solusi implementasi**. JSON valid, nol PII/secret. | evidence | `docs/evidence/fase-3-audit/delta-vs-stitch.json` | `fase-3: T3 delta vs Stitch` | [x] |
| 4 | **T4 — `prioritas-rekomendasi.json`** — susun prioritas berbukti: (a) **GAP visual parity** yang data/fungsinya sudah ada dan **tidak butuh DB/enum** (kandidat implementasi module berikutnya), (b) **GAP-logic/backlog B** (butuh state/filter/alur — triage), (c) **FITUR-BARU/backlog C** (butuh amendemen blueprint/ACC); sertakan route, elemen, alasan prioritas, dependensi (DB? none?), estimasi S/M/L, risiko/stop condition, dan **rekomendasi module berikutnya** (1 kandidat utama + alternatif) yang diserahkan kepada founder — bukan keputusan otomatis. Daftar potong Q1 tidak dihitung. | evidence | `docs/evidence/fase-3-audit/prioritas-rekomendasi.json` | `fase-3: T4 prioritas dan rekomendasi` | [x] |
| 5 | **T5 — `README.md` + verifikasi output audit** — tulis ringkasan + metodologi + sumber + waktu audit + metadata `get_project` + rekonsiliasi 33 vs 31 + definisi klasifikasi + batasan (audit statis, tanpa runtime/device; screenshot opsional hanya bila drift signifikan) + cara verifikasi; validasi 3 JSON parse; cek semua 33 route tercatat (21 seller audit + 2 admin-status-saja + 10 dipotong), tiap delta punya `file:line` dua sisi, nol PII/secret; cek `git diff --name-only` hanya evidence (nol `apps/`, `packages/`, `supabase`, `index.css`, `components`, `LaporanShell`, `main.tsx`, `vite.config`, `.github`); catat CI docs-only bila push. Screenshots hanya jika drift signifikan (mask PII). | evidence | `docs/evidence/fase-3-audit/README.md`, `screenshots/` (opsional) | `fase-3: T5 README dan verifikasi evidence` | [x] |
| 6 | **T6 — Review ringan + penutup `/ecc-laporan` (setelah T5)** — `/ecc-review` docs-only: evidence lengkap, nol perubahan kode/DB/test; verdict MERGE dicatat di `README.md` (tanpa file review terpisah bila tidak diperlukan); `/ecc-laporan`: tandai checkbox plan `[x]`, update `AGENTS.md` status singkat, tambah entri `LESSONS-LEARNED.md` append-only (nomor berikutnya setelah #134 — cek grep terakhir), **tanpa** mengubah `docs/SSOT/Gerailo_Blueprint.md`/blueprint (audit tidak mengubah SSoT; rekomendasi = bahan keputusan). Tidak ada tag/deploy produksi. | docs/close | `plans/W4-FASE3-AUDIT.md`, `AGENTS.md`, `LESSONS-LEARNED.md` | `docs(fase-3): T6 penutup audit` | [x] |

> **Urutan beku**: T1 → T2 → T3 → T4 → T5 → T6, serial. Tidak ada task implementasi.
> Bila T1 menemukan project Stitch tidak dapat diverifikasi / bukan project aktif →
> **STOP**, laporkan founder; jangan lanjut memakai aset tanpa verifikasi.
> Bila audit menemukan temuan yang membutuhkan DB/enum/amendemen blueprint →
> catat di `prioritas-rekomendasi.json` sebagai backlog B/C, **jangan implementasi**.

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

**Fase audit = read-only; TIDAK ADA golden test baru.** Matriks sengaja kosong untuk
implementasi; implementasi nanti (cycle berikutnya) wajib menurunkan golden test dari
(1) `design/stitch/*/code.html` project aktif `9722280792257201400`,
(2) `docs/evidence/ui-stitch-rebaseline/delta-map.json` (delta 7 Des),
(3) `apps/web/src/index.css @theme` (token Stitch 53 warna + mapping legacy), dan
(4) **RED-first vs bundle pra-implementasi (CEK0 hash)** sebelum UI diubah.

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara membuktikan gagal) | File |
|---|---|---|---|---|---|
| — | **Tidak ada test baru di fase audit** (read-only; nol perubahan kode/DB/test) | — | — | — | — |
| (next) | Golden test implementasi module berikutnya — **belum ditetapkan di sini**; diturunkan dari Stitch aktif + delta-map + `@theme` + bundle pra-implementasi | `design/stitch/*/code.html`; `delta-map.json`; `index.css @theme` (dibaca di cycle implementasi, bukan audit) | Nilai eksak from file (computed-style; kebab-case; teks toLowerCase; ikon Lucide; divergensi mengikat) | Jalankan spec vs bundle pra-implementasi dengan `SMOKE_EXPECT_BUNDLE` (CEK0 hash) SEBELUM implementasi di-push (#115/#124) | spec cycle berikutnya |

## Test pendukung (kontrol evidence — bukan golden test)

- **JSON valid**: `audit-map.json`, `delta-vs-stitch.json`, `prioritas-rekomendasi.json`
  dapat diparse; wajib ada field metadata + daftar route + klasifikasi.
- **Kelengkapan inventaris**: 33 entri route aktual (21 seller audit + 2 admin
  status-saja + 10 dipotong) — tidak ada yang hilang/ambigu; `status_cakupan` + alasan Q1.
- **Bukti dua sisi**: setiap delta di `delta-vs-stitch.json` memuat kutipan
  `file:line` desain (`design/stitch/**/code.html`) dan implementasi
  (`apps/web/src/routes/*.tsx`); delta tanpa bukti = invalid.
- **Negatif scope**: `git diff --name-only` hanya `docs/evidence/fase-3-audit/**`
  (keseluruhan siklus audit; plan dicatat terpisah); nol perubahan pada
  `apps/web/src` (termasuk `index.css`/`components`/`main.tsx`), `apps/worker`,
  `packages/**`, `vite.config.ts`, `.github/**`, `docs/SSOT/**`.
- **Negatif PII/secret**: nol nomor telepon/alamat/nama pelanggan nyata, nol JWT/
  `service_role`/`sb_secret`/kunci API di evidence; screenshot (bila ada) ter-mask.
- **RLS/edge**: tidak berlaku di fase audit (nol DB/RPC/endpoint). Implementasi
  berikutnya wajib menyertakan test negatif RLS lintas `business_id` bila menyentuh data.

## Lane & kepemilikan berkas

> Satu penulis tunggal untuk seluruh evidence audit (serial). Tidak ada shared-write
> antar-lane. Lane baca paralel opsional hanya bila tidak menulis apa pun.

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| **Audit penulis tunggal (serial)** | agent ini (routing ACC Q2: GLM 5.3 Flash untuk PREP/PLAN/test/evidence) | `docs/evidence/fase-3-audit/{audit-map.json, delta-vs-stitch.json, prioritas-rekomendasi.json, README.md, screenshots/*}` | **SERIAL** T1→T2→T3→T4→T5 (satu penulis, tidak paralel menulis file yang sama) | file:line dua sisi, JSON valid, nol locked-write, timebox 2 hari kerja |
| **Riset baca (read-only, opsional)** | subagent/agent baca | **tidak menulis apa pun** (hanya laporan `file:line` ke penulis tunggal) | paralel aman selama tidak menulis | hanya membaca `routes/*.tsx` in-scope + `design/stitch/**` + `delta-map.json`; nol tulis |
| **Dokumentasi penutup** | agent ini | `plans/W4-FASE3-AUDIT.md` (checkbox), `AGENTS.md` (status), `LESSONS-LEARNED.md` (append-only) — setelah T5 | serial setelah T5 | `/ecc-review` MERGE + `/ecc-laporan`; **TIDAK** menulis `docs/SSOT/**` |
| **LOCKED — read-only absolute** | — | **NOL TULIS** (`apps/web/src/index.css` termasuk `@theme`, `apps/web/src/components/**`, `LaporanShell`, shared, `apps/web/src/lib/**`, `main.tsx`, routing, `apps/worker/**`, `packages/**`, `packages/supabase/migrations`, `vite.config.ts`, `.github/**`, `docs/SSOT/**`) | — | `git diff --name-only` pola tersebut = 0; **JANGAN dibuka saat audit** (Q5 #3) |

> **Aturan baca ketat saat T2** (Q5 #3): hanya buka `apps/web/src/routes/*.tsx`
> (23 in-scope; 10 dipotong cukup dari daftar file + alasan Q1 tanpa diaudit),
> `design/stitch/**/code.html` (+ aset screenshot lokal bila perlu), dan dokumen
> teks yang diizinkan (`docs/STITCH-DESIGN.md`, `docs/UI-UX.md`, blueprint v2.8
> read-only, `docs/evidence/ui-stitch-rebaseline/delta-map.json`). **Dilarang membuka**
> `@theme`/`index.css`, `components/**`, `LaporanShell`, shared, hooks/lib, Worker,
> packages. Tidak mengedit MCP Stitch / aset desain (desain beku).

## Definition of Done — fase-3-audit

- [x] **GATE PLAN ACC** founder tercatat; tidak ada perubahan kode/evidence sebelum ACC.
- [x] **T1** selesai: `get_project` ke `9722280792257201400` sukses + metadata dicatat
      di `audit-map.json.meta.stitch`; rekonsiliasi 33 route vs 31 brief tercatat;
      21 seller audit + 2 admin-status-saja + 10 dipotong = 33 dengan alasan Q1.
- [x] **T2** selesai: audit elemen per route in-scope dengan kutipan `file:line`
      desain + implementasi; klasifikasi per elemen `GAP` / `FITUR-BARU` /
      `visual parity` (+ status `sesuai` / `tidak-ada-layar-stitch` / `dipotong`);
      divergensi mengikat tidak dibalik.
- [x] **T3** selesai: `delta-vs-stitch.json` hanya delta + bukti dua sisi; tanpa
      solusi implementasi; nol PII/secret.
- [x] **T4** selesai: `prioritas-rekomendasi.json` mengurutkan GAP visual → GAP-logic/B
      → FITUR-BARU/C + rekomendasi module berikutnya (kandidat utama + alternatif)
      sebagai bahan keputusan founder; tidak ada keputusan implementasi otomatis.
- [x] **T5** selesai: 3 JSON valid + `README.md` lengkap (metodologi, batasan,
      rekonsiliasi route, cara verifikasi) + `screenshots/` (hanya bila drift
      signifikan, ter-mask; boleh tidak ada) + verifikasi `git diff --name-only`
      hanya `docs/evidence/fase-3-audit/**` untuk pekerjaan audit.
- [x] **Nol perubahan terlarang** sepanjang sesi: `apps/web/src` (selain baca),
      `apps/worker`, `packages/**`, `vite.config.ts`, `.github/**`, `index.css`,
      `components/**`, `LaporanShell`, `main.tsx`, routing, `docs/SSOT/**` = 0 diff.
- [x] **Angka kanonik tidak berubah**: pgTAP `Files=32, Tests=942` · Vitest `548`
      (76 file) — tidak ada test baru; tidak perlu menjalankan test aplikasi untuk
      audit; bila commit docs memicu CI, catat CI run hijau + bundle tetap.
- [x] **Batas waktu**: selesai ≤ **2 hari kerja sejak ACC PREP** (target 18 Des 2026
      WIB); tidak ada scope creep; tidak ada implementasi.
- [x] **Review & penutup**: `/ecc-review` docs-only verdict MERGE dicatat di
      `README.md`; `/ecc-laporan` menandai plan `[x]`, update `AGENTS.md` + LESSONS
      append-only (nomor setelah #134), tanpa mengubah SSOT/blueprint.
- [x] **Tidak ada deploy produksi/tag**; Go-Publish tetap gate Track D terpisah;
      staging/produksi tidak berubah kode (bundle tetap; catat Worker Version ID
      bila CI docs-only menyebabkan redeploy — pola #119/#133, jujur).

## Risiko & mitigasi + rollback

| Risiko | Mitigasi |
|---|---|
| **Scope creep** — audit berubah menjadi implementasi/poles | Sesi read-only absolute; semua temuan hanya diklasifikasi + backlog; timebox 2 hari kerja; tidak menulis kode/DB/test; stop condition #1 |
| **Selisih jumlah route (31 vs 33)** membingungkan | T1 rekonsiliasi eksplisit: 33 file aktual; 2 tambahan (`auth-verify.tsx`, `onboarding-cepat.tsx`) ditandai `dipotong` dengan alasan Q1; daftar lengkap di `audit-map.json`; minta konfirmasi bila founder ingin ubah cakupan |
| **Project Stitch salah/basi** | Wajib `get_project` ke `9722280792257201400` di awal T1; catat metadata; gagal = STOP; dilarang memakai project retired `8938791381969893546` (#104) |
| **Membuka/mengubah file terlarang** | Allowlist baca ketat (routes in-scope + Stitch assets + dokumen izin); `git diff --name-only` dicek T5; `index.css`/`components`/shared/LaporanShell/Worker/packages tidak disentuh |
| **Klaim GAP tanpa bukti / fabrikasi** | Setiap delta wajib kutipan `file:line` desain + implementasi; tanpa layar Stitch → `tidak-ada-layar-stitch` + dasar gap list; ragu = `perlu-keputusan-founder`; no-fabrication |
| **Salah klasifikasi FITUR-BARU vs GAP** | Klasifikasi per definisi Q1 + blueprint/STITCH-DESIGN; yang butuh DB/enum/amendemen = FITUR-BARU/backlog C; catat dasar; tidak membalik keputusan mengikat (keranjang/angka stok/rating/ETA) |
| **Drift aset lokal 15 Des vs delta-map 7 Des** | Catat timestamp kedua sumber; `design/stitch/` = SSoT visual lokal; layar auth/onboarding/publik sudah dipotong Q1 sehingga tidak memengaruhi audit; screenshot opsional hanya bila signifikan |
| **PII/secret bocor ke evidence** | Audit statis source/design; jangan salin data pelanggan/telepon/alamat/JWT/key; sanitasi; screenshot (bila ada) ter-mask |
| **Push docs memicu CI/deploy staging** | Tidak ada perubahan kode → bundle tetap; catat CI run + bundle + Worker Version ID baru bila wrangler deploy ulang (docs-only, source sama) — jujur; **tidak dispatch `production.yml`**, tidak men-tag produksi |
| **Batas waktu 2 hari kerja terlampaui** | Serial T1–T5; screenshots hanya bila perlu; utamakan `audit-map` + `delta` + `prioritas` + README; bila belum selesai → lapor founder (STOP), bukan memperluas scope |
| **Rollback** | Audit hanya docs/evidence: `git revert` commit audit bila perlu (evidence lama tidak ditimpa — tambah file baru bila koreksi, README #3); **nol rollback DB/Worker** karena tidak ada migrasi/deploy produksi |

## BACKLOG (temuan di luar scope — tidak dikerjakan cycle ini)

- **Implementasi GAP visual** hasil audit = module berikutnya dengan PREP/PLAN/golden
  test/RED-first sendiri (bukan sesi ini). Kandidat ditentukan founder dari
  `prioritas-rekomendasi.json` (rekomendasi, bukan keputusan otomatis).
- **FITUR-BARU / backlog C** (butuh ACC/amendemen blueprint, tidak diimplementasi):
  `detail_produk_publik`, `konfirmasi_pesanan_ke_whatsapp`, `template_pesan_wa`/
  `template_pesan_whatsapp_operasional`, `form_tambah_produk_layanan_hpp` (type switch
  Produk Fisik/Jasa, Garansi Kerja, live margin calculator, badge HPP Aktif — sudah
  diklasifikasi Audit Fase 2), Landing v4, Work Mode ×4, Pusat Notifikasi,
  rating/ulasan (DITOLAK), `detail_layanan_quick_brief_wa`, `detail_update_progres_pekerjaan`,
  `landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm`.
- **GAP-logic/backlog B** (bila ditemukan): state/filter/alur baru — triage mingguan;
  tidak dikerjakan di audit.
- **Backlog test-refresh basi** (dari #128/#133): suite order-stitch, legal,
  ui-quickwins, profil, qris, launch-gate, m8-sisa, katalog-smoke, g8-smoke,
  katalog-pelacakan S1–S20 — lane aman terpisah, bukan gate audit.
- **Sinkronisasi 7 token legacy shared components** (Opsi B Tahap C) — backlog ACC
  terpisah; tidak dibuka audit.
- **Pembaruan SSOT/blueprint** dari rekomendasi audit — hanya bila founder memutuskan
  dan lewat changelog resmi; audit tidak mengedit `docs/SSOT/`.
- **Tidak ada deploy/tag** di cycle audit; Go-Publish tetap gate Track D terpisah.

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **T1 (16 Des 2026) — koreksi hitung administratif (bukan perubahan scope):** total
  33 file route = **21 seller audit + 2 admin-status-saja + 10 dipotong** (bukan
  "23 audit + 2 admin + 10"). Daftar file in-scope tetap 23 file (21 seller + 2 admin)
  dan 10 file dipotong — total tetap 33; tidak ada perubahan cakupan Q1.
- **T1 (16 Des 2026) — verifikasi `get_project` Stitch:** project aktif
  `9722280792257201400` mengembalikan **37 screen instance = 36 DESIGN + 1
  DESIGN_SYSTEM** (updateTime 14 Des 2026 06:05:20Z), lebih banyak dari catatan
  `STITCH-DESIGN.md` "23 layar" (baseline 7 Des). Dicatat jujur di
  `audit-map.json.meta.stitch`; acuan audit tetap project aktif ini.
- **T2 (16 Des 2026) — rekonsiliasi daftar instruksi:** daftar T2 menyebut 22 file
  (memasukkan `katalog-toko.tsx` & `transaction.tsx` yang dipotong Q1, melewatkan 3 tab
  keuangan); T2 mengikuti `audit-map.json` T1 yang di-ACC = **23 in-scope**
  (21 seller + 2 admin status-saja); dicatat di `audit_t2.catatan_rekonsiliasi`.
- **T5 (16 Des 2026) — catatan jujur verifikasi:** literal `?` di `orders-detail.tsx`
  ditemukan **8 titik** saat T5 (L435, L444, L646, L662, L678, L726, L730, L932);
  catatan contoh T2/T3 mencantumkan 7 titik (L932 terlewat di catatan contoh, bukan
  diubah agar evidence lama tidak ditimpa). Folder evidence berisi **3 JSON + README**
  (kontrak Q4 dan daftar File Evidence); checklist T5 menyebut "4 file JSON" tidak
  terpenuhi karena tidak ada JSON ke-4 yang didefinisikan — dicatat di README.
- **T6 (16 Des 2026) — review ringan MERGE:** evidence lengkap, konsistensi
  168 → 147 → 147 terverifikasi, rekomendasi top 3 count DESC + GAP logic + FITUR-BARU
  `blueprint_amendment: true`; nol perubahan kode/DB/SSOT/tag/deploy; status plan
  SELESAI STAGING; AGENTS + LESSONS #135 ditambahkan append-only.
