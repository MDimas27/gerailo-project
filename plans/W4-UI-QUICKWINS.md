# W4-UI-QUICKWINS — G4 Mojibake + G3 Header Konsisten + G5 Onboarding

> dibuat oleh /ecc-plan pada 1 Des 2026 · status: SELESAI — produksi 1 Des 2026 (tag `ui-quickwins-production-v1`)

## Tujuan sesi

Setelah sesi: **staging** menyajikan bundle baru tanpa satu pun karakter rusak
tampil-ke-pengguna, header konsisten bergaya Stitch (nama toko + avatar/Keluar) di
**4 layar utama seller** (`/`, `/orders`, `/products`, `/settings`), dan onboarding
langkah 3 bersih (progress bar benar, ikon Lucide, tanpa gambar Google). **Tanpa
perubahan data/schema/RPC**: pgTAP tetap `Files=18, Tests=557`, tidak ada endpoint baru.
Produksi dipromosikan TERPISAH via `production.yml` + tag **`ui-quickwins-production-v1`**
setelah smoke + cek manual founder + review MERGE (rules/03 #4 — putusan founder).

## Keputusan founder (mengikat, dari ACC PREP)

1. **Cakupan G3 = 4 halaman**: `/`, `/orders`, `/products`, `/settings`. G3-sisa
   (8 halaman lain) = backlog §11 — jangan disentuh.
2. **Nama tag produksi: `ui-quickwins-production-v1`** (konsisten pola `m5-production-v1`…`m8-production-v3`).
3. **Guard mojibake: ACC + 2 penyempurnaan** — (a) wajib cek BOM (`\uFEFF`), bukan hanya
   pola `Â|â€|â†`; (b) scope guard = `apps/web/src` saja (dokumen boleh memuat pola sebagai
   contoh). RED proof = artefak bukti (output guard gagal), bukan narasi.
4. **Jalur G5 = dev-lokal**: `pnpm dev` + Supabase lokal + Mailpit + akun seed; HP via
   `adb reverse tcp:5173`; tanpa menyentuh data staging/produksi. **Bukti CEK5 wajib
   berlabel eksplisit "verifikasi dev-lokal, bukan staging".**

**Catatan PLAN (N1–N3):**
- **N1 — sumber data HeaderToko:** komponen membaca data dari hook **existing** —
  `useBusinesses()` (`apps/web/src/hooks/use-businesses.ts:5`, sudah dipakai `home.tsx:32`)
  untuk nama toko + `useAuth().signOut` (`lib/auth`) untuk Keluar. **TANPA fetch baru**;
  bila ternyata butuh data lain, tetap endpoint existing — dilarang RPC/schema baru.
- **N2 — koreksi angka G4 di dokumen:** saat penutup, sunting `docs/UI-UX.md` §11.2 G4
  ("2 baris" → "**5 baris / 3 file**") lewat commit docs kecil.
- **N3 — smoke spec:** verifikasi dulu; ternyata smoke TIDAK bergantung selector header
  (grep `"Beranda"|"Keluar"|"Daftar pesanan"|"←` di `tests/*.spec.ts` = 0) → tugas
  berubah jadi **verifikasi smoke tetap hijau**; update spec HANYA bila terbukti patah.

## Konteks yang dibaca

- [x] AGENTS.md (status M8 v3 + audit §11) · [x] sop/HARD-RULES.md (6 butir)
- [x] LESSONS-LEARNED #50–#85 (#84 encoding; #40 SW cache; #46/#74/#77 smoke dua-mode; #75 tag-before-docs)
- [x] plans/TEMPLATE-PLAN.md · plan aktif W4-AUDIT-UIUX (SELESAI; §11 = fondasi)
- [x] docs/MODULES/M1-ONBOARDING.md (demo hardcoded = by design `:30`; onboarding 3 langkah + opsional)
- [x] docs/UI-UX.md §3 (nav), §4 (header), §11 (gap G1–G10) · docs/STITCH-DESIGN.md (divergensi mengikat: Lucide)
- [x] docs/ROADMAP.md (window 3–6 Des quick wins; pilot 17 Des)
- [x] rules/00 (#1 scope freeze; #5 area suci vs non-suci; #13 halaman publik) · rules/03 (#2 commit kecil; #4 gerbang produksi)
- N/A: docs/DATA-MODEL.md · API-CONTRACTS.md · ACCOUNTING-RULES.md — tanpa DB/RPC/endpoint/keuangan.
- [x] sop/SWARM-DISCIPLINE.md (penulis tunggal serial untuk lane kode)

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 1 | **Guard mojibake + BOM (MERAH dulu)**: `scripts/check-mojibake.mjs` (pola `Â|â€|â†` + `\uFEFF`, scope `apps/web/src`, exit 1 + daftar file:baris) + wiring `pnpm check:mojibake` di job quality; jalankan SEBELUM fix → **MERAH 5 temuan** → simpan output ke `docs/evidence/ui-quickwins/red-mojibake.txt` | test/guard | `scripts/check-mojibake.mjs`, `package.json`, `.github/workflows/ci.yml` | [x] (MERAH 5 temuan, artefak tersimpan `e660083`) |
| 2 | **G4 — hapus mojibake 5 baris / 3 file**: `home.tsx:96` (`·`), `home.tsx:122` (`→`), `customers-detail.tsx:138` (`← Pelanggan`), `customers-detail.tsx:283` (`·`), `orders-new.tsx:225` (`← Daftar pesanan`) — edit tool; guard HIJAU; `git diff --check` | kode | `apps/web/src/routes/home.tsx`, `customers-detail.tsx`, `orders-new.tsx` | [x] guard HIJAU (`acaf537`) |
| 3 | **G3 — komponen `HeaderToko` + pasang di 4 halaman**: komponen presentasional (props: judul/deskripsi/kembali; data: `useBusinesses()` nama toko + avatar inisial; `useAuth().signOut` untuk Keluar) — pasang di `home.tsx`, `orders.tsx`, `products.tsx`, `settings.tsx`; gaya Stitch (§11 G3): tanpa notifikasi/chip "Buka" (itu butuh data baru — di luar scope) | UI | `apps/web/src/components/header-toko.tsx` (baru), 4 route | [x] (`cb46b31`) |
| 4 | **G5 — polish onboarding langkah 3**: progress bar langkah 2 `w-2/3` (`onboarding.tsx:368`) & 2.5 tetap `w-2/3` (`:490`), langkah 3 `w-full` (`:624`); ikon Material Symbols → **Lucide** (`:652` psychology→`Sparkles`, `:658` refresh→`RotateCcw`, `:670` verified→`CheckCircle2`); `<img>` Google (`:689`) → placeholder blok warna `bg-primary-soft`; demo chat hardcoded DIPERTAHANKAN (`M1-ONBOARDING.md:30`) | UI | `apps/web/src/routes/onboarding.tsx` | [x] (`550791d`) |
| 5 | **Verifikasi lokal + push + CI/staging**: `pnpm lint` (0 error) · `pnpm typecheck` · `pnpm test` (**Vitest 247** — guard bukan test vitest) · `pnpm build` · `check:mojibake` hijau → push → CI 4/4 → staging bundle baru | ops | — | [x] CI 4/4, staging `index-BL_hm6Io.js` |
| 6 | **Smoke**: (a) staging dua-mode via HP — `CEK1` beranda (header toko + tanpa mojibake), `CEK2` orders header, `CEK3` products header, `CEK4` settings header + Keluar; (b) **dev-lokal** via `adb reverse tcp:5173` + Mailpit + akun seed — `CEK5` onboarding step 3 (progress penuh, Lucide, tanpa gambar Google) **berlabel "verifikasi dev-lokal, bukan staging"**; evidence + `retest-results.json` format README | smoke | `tests/` (bila perlu), `docs/evidence/ui-quickwins/` | [ ] |
| 7 | **/ecc-review** → verdict (target MERGE); N2: koreksi §11.2 G4 angka (5 baris/3 file) | review/docs | `plans/W4-UI-QUICKWINS.md`, `docs/UI-UX.md` | [ ] |
| 8 | **Cek manual founder (HP staging)** → ACC → **promosi produksi**: `production.yml` (approval founder) → smoke produksi (CEK1–CEK4) → tag **`ui-quickwins-production-v1`** → provenance (CI id, commit, bundle, Worker Version ID, tag) | ops | — | [x] 1 Des: cek manual OK · CI `46590230210` · bundle `index-B91hF5PU.js` · Worker `2cc54ca6-3e3a-4803-b231-6720c7bc4bd0` · smoke produksi PASSED 14,3 dtk · tag → `ebf3bb7` |
| 9 | **Penutup**: AGENTS (status), LESSONS #86, laporan (hasil vs DoD, bukti, deviasi, backlog) | docs | AGENTS.md, LESSONS-LEARNED.md | [x] |

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

> Area suci tidak tersentuh → golden test fungsional tidak wajib (rules/00 #5:
> non-suci = build + smoke minimal). Guard berikut = satu-satunya test otomatis baru.

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| M1 | Guard mojibake + BOM | LESSONS #84 (korupsi `Â`/`â€`/`â†` + BOM `EF BB BF`); ACC PREP #3 (scope `apps/web/src`) | exit 1 bila ada pola/`uFEFF` (cetak file:baris); exit 0 saat bersih | Jalankan SEBELUM Task 2 → **exit 1 dengan 5 temuan**; output disimpan `docs/evidence/ui-quickwins/red-mojibake.txt` | `scripts/check-mojibake.mjs` + CI quality |
| M2 | Smoke beranda tanpa mojibake | §11 G4 (5 lokasi) | teks body `/` TIDAK memuat `Â·`/`â†'`; header toko tampil | Screenshot/before: bundle lama memuatnya | smoke `tests/` + evidence CEK1 |
| M3 | Smoke header 4 halaman | §11 G3 + ACC (4 halaman) | nama toko (dari `useBusinesses`) + avatar + "Keluar" tampil di `/`, `/orders`, `/products`, `/settings` | Halaman tanpa komponen = gagal | smoke CEK1–CEK4 |
| M4 | Smoke onboarding langkah 3 (dev-lokal) | M1-ONBOARDING `:30` (demo hardcoded) + §11 G5 | progress penuh; ikon Lucide; TANPA `lh3.googleusercontent` di DOM | Screenshot before: Material Symbols + img Google | smoke CEK5 (dev-lokal) |
| M5 | Negatif scope publik | rules/00 §13 | `transaction.tsx` TIDAK berubah di diff | diff menyentuhnya = stop | `git diff` |
| M6 | Negatif kanonik | HARD-RULES #5 | pgTAP 557 & Vitest 247 tidak berubah (guard = script CI, bukan vitest) | Angka berubah = lapor & jelaskan | CI log |

> Tidak ada test negatif RLS/edge data — tanpa perubahan DB.

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| K1 — guard + G4 | GLM-5.3-Flash (penulis tunggal) | `scripts/`, `package.json`, `ci.yml`, 3 file G4 | serial | guard MERAH → HIJAU |
| K2 — G3 | (same) | `components/header-toko.tsx` + 4 route | serial, SETELAH K1 | smoke CEK1–CEK4 |
| K3 — G5 | (same) | `onboarding.tsx` | serial, SETELAH K2 | smoke CEK5 (dev-lokal) |
| D — docs/evidence | (same) | `docs/evidence/ui-quickwins/`, plans, AGENTS, LESSONS | serial | format README + N2 |
| — | — | `apps/worker/`, `packages/`, migrasi, `transaction.tsx` | **DILARANG** | stop |

> Semua UI = satu penulis serial (komponen header dipakai lintas halaman — tidak aman
> diparalelkan). Tidak ada migrasi/RPC/jurnal/RLS/uang.

## Test pendukung

- Negatif scope: `git diff` sesi hanya `apps/web/src` (4+1 file G3/G4/G5) + `scripts/` + `ci.yml` + `package.json` + plans/docs/AGENTS/LESSONS; **tidak** `transaction.tsx`.
- Negatif encoding: guard M1 (juga berlaku permanen di CI).
- Edge visual: halaman tanpa `business` (loading) — HeaderToko harus toleran nama kosong (tampil "-").

## Definition of Done

- [x] Guard M1 MERAH (5 temuan, artefak `red-mojibake.txt`) → HIJAU setelah G4; terpasang permanen di CI (`e660083`, `acaf537`).
- [x] pgTAP **557** & Vitest **247** tidak berubah; lint 0 error; typecheck + build hijau (CI `46569923143` 4/4).
- [x] Smoke: CEK1–CEK4 lulus di **staging** (`index-BL_hm6Io.js`, 3× run) ; CEK5 lulus di **dev-lokal** 7/7 dengan label jujur; evidence `docs/evidence/ui-quickwins/` (retest-results.json + 5 screenshot + `cek5-devlocal.json`).
- [x] Review `/ecc-review` MERGE + N2 (koreksi G4 → 5 baris/3 file) ter-apply.
- [x] Cek manual founder OK → promosi produksi via `production.yml` + tag **`ui-quickwins-production-v1`** + smoke produksi CEK1–CEK4 + provenance lengkap — CI `46590230210`, commit `ebf3bb7`, bundle `index-B91hF5PU.js`, Worker `2cc54ca6-3e3a-4803-b231-6720c7bc4bd0`, tag → `ebf3bb7`.
- [x] Status AGENTS + LESSONS #86 diperbarui; rollback tercatat (`wrangler versions rollback` ke `33c5bc96-…`).

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Regresi UI saat G3 (header baru menyentuh 4 halaman) | Komponen presentasional murni (props), tanpa ubah layout body; smoke CEK1–CEK4; review sebelum produksi |
| Smoke patah karena selector header (N3) | Terverifikasi: smoke tidak memakai selector header; update spec hanya bila terbukti patah (commit tersendiri) |
| Supabase lokal/Mailpit gagal jalan (G5) | Docker Start (LESSONS #68); fallback: cek manual founder di dev lokal via `adb reverse`; bila tetap gagal → stop & lapor, CEK5 diperbolehkan via screenshot desktop dev-lokal |
| Korupsi encoding saat edit (LESSONS #84) | Edit tool saja; guard M1 + grep/BOM check tiap commit |
| Scope creep G3 (butuh data notifikasi/chip "Buka") | Dibekukan: tanpa data baru; itu masuk G1/G3-sisa backlog |
| Guard false-positive di file non-UI | Scope guard = `apps/web/src` saja (keputusan #3); pola di docs = contoh sah |
| Menyentuh halaman publik `/t/*` | M5: diff tidak boleh memuat `transaction.tsx` — stop bila terlanjur |

**Rollback:** staging/produksi = `git revert` commit + deploy ulang CI; produksi juga
`wrangler versions rollback` ke Worker `33c5bc96-…` (v3); database tidak tersentuh
(forward-only, tanpa migrasi).

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- —

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **CI wiring dipindah dari T1 ke T2** (alasan: `main` wajib hijau; guard MERAH tidak boleh masuk
  CI sebelum fix). RED proof tetap sah: output 5 temuan dijalankan & disimpan SEBELUM fix.
- **Smoke CEK1–CEK4 dijalankan desktop dengan sesi HP** (`SMOKE_DESKTOP=1`) — pola #74/#77;
  keterbatasan CDP Android yang tidak stabil pada sesi ini.
- **CEK5 alur via OTP 6 digit** (bukan tautan): template email Supabase lokal mengirim kode;
  UI onboarding sudah mendukung langkah kode. Bukti tetap berlabel dev-lokal.
- **Screenshot CEK2–CEK4 awalnya terambil saat state "Memuat…"** → spec ditambah assertion
  tunggu konten; re-run 3× (14,9 → 12,7 → 13,7 dtk) sebelum bukti final.

## Review (ecc-review 1 Des 2026 — quick wins G4+G3+G5)

**Bukti:** commit sesi `e660083` (guard MERAH) · `acaf537` (G4 + CI guard) · `cb46b31` (G3) ·
`550791d` (G5) · `5484513` (smoke+evidence); CI `46569923143` **4/4 hijau** @ `550791d`
(pgTAP 557, quality, db-migrate-staging, deploy-staging); Vitest **247**; lint 0 error;
typecheck + build hijau; guard `check:mojibake OK`.

**Audit HARD-RULES:** [x] core posting tunggal (tanpa RPC/uang; diff hanya `apps/web`) ·
[x] tanpa enum/status baru · [x] RED proof nyata (guard MERAH 5 temuan, artefak tersimpan;
plus RED-equivalent smoke state) · [x] HPP N/A · [x] angka pgTAP kanonik tidak berubah
(tanpa diff SQL) · [x] provenance: CI id + commit + bundle staging `index-BL_hm6Io.js`
(produksi menyusul T8).

**Audit rules/00:** [x] jurnal/RLS/uang tak tersentuh · [x] `business_id` tak berubah ·
[x] uang via `money.ts` (tanpa perubahan) · [x] tanpa secret · [x] scope: hanya
`apps/web/src` + `scripts/` + `ci.yml` + `package.json` + tests/docs · [x] halaman publik
`transaction.tsx` **tidak tersentuh** (M5 verified) · [x] rules/03 (commit kecil, staging via CI).

**Temuan:**

| # | Temuan | Bukti | Status |
|---|---|---|---|
| F1 | Screenshot CEK2–CEK4 awalnya menampilkan "Memuat…" (bukti lemah) | `CEK2/3/4` sebelum re-run | **FIXED** — assertion tunggu konten + re-run 3×; bukti final lengkap (terlihat header+data) |
| F2 | `/settings` kini punya **dua** tautan "← Beranda" (header + tombol bawah) | `settings.tsx` HeaderToko + tombol akhir | Minor → BACKLOG (di luar scope G3; keduanya menuju `/`) |
| F3 | Guard hanya mendeteksi pola yang disepakati (`Â|â€|â†` + BOM); varian mojibake lain (mis. `â€™` E2 80 99) belum tercakup | `scripts/check-mojibake.mjs:12` | Minor → BACKLOG (memperluas pola butuh ACC; tidak diam-diam) |
| F4 | `home.tsx` h1 berubah dari nama usaha → "Beranda"; nama usaha kini di header (span) | `home.tsx` + `header-toko.tsx` | **Diterima** (konsisten Stitch; terverifikasi visual CEK1) |

**Verdict: MERGE (1 Des 2026)** — tidak ada temuan kode yang menghalangi; F1 diperbaiki,
F2/F3 backlog, F4 keputusan desain yang disetujui. **Produksi belum disentuh** — menunggu
putusan founder (T8).

## BACKLOG (temuan sesi ini yang di luar scope)

- G3-sisa: header konsisten di 8 halaman lain (`customers`, `stock*`, `paste*`, `orders/new`, `orders/:id`, onboarding, admin-parser).
- Chip "Buka"/notifikasi header (butuh data/status usaha) → bagian G1 AppShell slice.
- **QRIS seller (opsional)** — ACC founder 1 Des: seller upload QR di Pengaturan, tampil di halaman pembeli `/t/:token` sebagai pelengkap rekening; jadwal **2–4 Des**, sebelum G1. Butuh PREP/PLAN sendiri (migrasi additive + Storage + RLS + smoke).
- **Logo/avatar toko (opsional)** — permintaan founder 1 Des: upload di Pengaturan, tampil di katalog/link publik; menyusul (butuh Storage + halaman publik), slot belum ditetapkan.
- —
