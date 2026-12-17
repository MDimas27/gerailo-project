# W4-FASE0-LANDING-V4 — Modul 4: Fase 0 Landing v4 (`/mulai`)

> Dibuat oleh `/ecc-plan` pada 17 Des 2026 · status: **PRODUKSI INTERNAL BETA — tag `fase-0-landing-v4-production-v1` → `7a24461` (T1–T5 [x], ACC founder "ACC production T5" 17 Des 2026; Go-Publish gate Track D terpisah)**
> Prasyarat: **GATE PREP ACC founder 17 Des 2026** (Q1–Q5 + stop condition mengikat).
> SSoT visual: `design/stitch/landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm/code.html`
> (ekspor 15 Des 2026; project aktif `9722280792257201400`).
> SSoT fungsional: `docs/SSOT/Gerailo_Blueprint.md` **v2.8** (16 Des 2026) + `docs/MODULES/FASE0-LANDING-V4.md` (dibuat di PLAN ini).
> Sifat sesi: **UI/presentasi statis `/mulai` saja** — tanpa DB/RPC/jurnal/RLS/`money.ts`/Worker/enum; routing inti/auth/billing tidak disentuh.
> Konvensi commit: `landing-v4: T<n> <ringkas>` · staging **≤4 commit** (T1–T4) + T5 production gate terpisah.

## Keputusan founder yang mengikat (ACC PREP 17 Des 2026)

| # | Keputusan |
|---|---|
| **Q1 — Scope** | SSoT visual = `design/stitch/landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm/code.html` (15 Des, punya footer legal). Scope route = **hanya `/mulai` (statis)**; `/daftar` tetap redirect ke `/auth/register` (desain register M1 terpasang terpisah). Klaim harga/Pro/kuota/CTA Pro 14 hari/Work Mode-Garansi = **OPSI B**: tampil dengan label jujur **"Segera hadir"** tanpa angka spesifik (Rp49k/Rp39k, 30 order, 10 item, 14 hari trial). Testimoni bernama layar lama (Bu Rena/Hendra/Nadia) **DIPOTONG** — pakai "Contoh Alur" anonim layar baru. Dokumen modul `docs/MODULES/FASE0-LANDING-V4.md` dibuat di fase PLAN. `landing-konten.ts` + test L1–L3 **boleh diganti** (ACC perubahan spec). |
| **Q2 — Data & Safety** | **SETUJU KERAS.** Nol DB/RPC/jurnal/RLS/`money.ts`/Worker/enum/`@theme`/`index.css`/`components/**`/shared/auth/billing/`vite.config.ts`/routing inti. Hanya kelas/copy/JSX/aset landing `/mulai` + test/evidence. Rollback = `git revert` + redeploy CI. **STOP BINDING:** elemen butuh backend (paket Pro, kuota, trial Pro, Work Mode, Garansi) → berhenti, tanya founder. |
| **Q3 — Golden Test** | **SETUJU + spesifikasi.** Fixture `design/stitch/landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm/code.html` + `docs/UI-UX.md §2` + blueprint §12. File `tests/landing-v4.spec.ts` (Playwright). RED-first vs `/mulai` minimal sekarang (judul, CTA, section, anchor, klaim terlarang absen, Lucide tanpa Material, CTA → `/auth/register`/`/auth/login`/`/privasi`/`/syarat`). Viewport desktop + HP 390px. Update `landing-konten.test.ts` (konten baru). **Vitest 548 TETAP** — Playwright-only (N6; nol test Vitest baru). |
| **Q4 — Bukti** | **SETUJU + nama folder `docs/evidence/fase-0-landing-v4/`** struktur kanonik #101: `red-run/`, `green-run/`, `staging/`, `screenshots/`, `retest-results.json`, `review.json`, `verify-manual-founder.md`, `README.md`. **Production gate T7 = terpisah** setelah verify manual founder HP + ACC eksplisit → `production.yml` → tag `fase-0-landing-v4-production-v1` → docs penutup produksi. |
| **Q5 — Risiko/Stop** | Stop tambahan: (1) klaim marketing tanpa ACC (`Gratis selamanya`, `Gratis 100%`, `Tanpa kartu kredit`, durasi trial, testimoni) → STOP; (2) Material Symbols bocor → STOP (24–25 ikon `code.html` → wajib Lucide `data-icon`); (3) scope creep auth/billing/trial → STOP; (4) desain menuntut klaim tidak terbukti → STOP tanya founder; (5) test/smoke lama basi (`launch-gate-smoke` cari "Mulai 14 hari", `g8f2-sweep.spec` sentuh `/mulai`) → keputusan ditetapkan di PLAN ini (bukan implementasi sesi ini). |

## Tujuan sesi

Mengganti `/mulai` minimal (5 blok statis ACC 6 Des) dengan **Landing v4** statis
berbasis SSoT visual 15 Des: header/nav anchor, hero, akar masalah, sebelum–sesudah,
tiga pilar, kredibilitas/contoh perhitungan, trust "Contoh Alur" anonim, paket
dengan label jujur "Segera hadir", CTA akhir, footer legal — memakai token Stitch
existing (`@theme`), ikon Lucide, copy yang lolos guard klaim. `/daftar` tetap
redirect ke `/auth/register`; landing tetap **tanpa query/DB**.

Kondisi setelah sesi selesai (staging):

- `/mulai` desktop + HP 390px lolos **GS-L0–GS-L15** (`tests/landing-v4.spec.ts`)
  RED dulu vs `/mulai` minimal → HIJAU vs bundle pasca-implementasi.
- Tanpa angka harga/kuota/trial, tanpa badge Pro aktif, tanpa testimoni bernama,
  tanpa klaim Work Mode/Garansi tanpa label "Segera hadir"; tanpa Material Symbols;
  CTA mengarah ke `/auth/register`, `/auth/login`, `/privasi`, `/syarat`; ikon Lucide.
- `landing-konten.ts` + `landing-konten.test.ts` diperbarui; **Vitest 548 (76 file)**
  dan **pgTAP Files=32, Tests=942** tetap; lint/typecheck/build/mojibake hijau;
  regresi area terkait hijau; `/ecc-review` MERGE; evidence
  `docs/evidence/fase-0-landing-v4/` lengkap; verify manual founder HP tersedia;
  production gate T5 tetap terpisah menunggu ACC eksplisit.

## Konteks yang dibaca

- [x] `AGENTS.md` (PROSES WAJIB, Ruling UI-FIRST BETA, Ruling UI-STITCH, status 17 Des)
- [x] `sop/HARD-RULES.md` (6 aturan keras) + `rules/00-iron-rules.md` + `rules/03-git-deploy-discipline.md`
- [x] `LESSONS-LEARNED.md` #50–#138 (kunci: #75, #84, #96–#97, #101–#102, #104, #110, #113, #117, #119, #122, #124, #128, #129, #130, #132, #136–#138)
- [x] `docs/SSOT/Gerailo_Blueprint.md` v2.8 (§12.2 harga/kuota = hipotesis, paket rilis STARTER; §7 publik; §16 prinsip)
- [x] `docs/MODULES/FASE0-LANDING-V4.md` (dibuat bersamaan PLAN ini; dokumen modul M1–M9 tidak memuat landing; skills tidak ada untuk landing)
- [x] `docs/PRODUCT.md` (paket & trial = harga eksperimen, PRO ditunda)
- [x] `docs/ROADMAP.md` §Ruling UI-FIRST BETA + backlog C Landing v4 + `docs/STITCH-DESIGN.md` + `docs/UI-UX.md §2` (token)
- [x] `design/stitch/landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm/code.html` (SSoT visual 15 Des; 8 blok; 24 ikon Material)
- [x] `design/stitch/landing_page_v4/code.html` (lama 7 Des — hanya referensi aset arsip, tidak dipakai)
- [x] `apps/web/src/routes/mulai.tsx`, `apps/web/src/lib/landing-konten.ts`, `apps/web/src/lib/landing-konten.test.ts`, `apps/web/src/main.tsx` (router `/mulai`, `/daftar`)
- [x] `docs/DATA-MODEL.md` + `docs/API-CONTRACTS.md` + `docs/ACCOUNTING-RULES.md` — **tidak disentuh** (landing statis nol DB/RPC/jurnal/keuangan)
- [x] `plans/TEMPLATE-PLAN.md`, `sop/SWARM-DISCIPLINE.md`, `plans/W4-GAP-VISUAL-KRITIS.md` (pola evidence/review/verify/produksi)

## Kontrak copy — SSoT visual → implementasi (wajib di-ACC pada GATE PLAN)

> Semua teks yang tidak tercantum di bawah mengikuti SSoT visual 15 Des apa adanya.
> Bila founder mengubah salah satu baris, revision plan dulu sebelum T1.

| Lokasi | SSoT visual (15 Des) | Copy implementasi (usulan ACC) | Alasan |
|---|---|---|---|
| Brand/nav anchor | `Gerailo` + "Pendamping Usaha UMKM & Pekerja Mandiri"; anchor `#akar-masalah`, `#sebelum-sesudah`, `#pilar-solusi`, `#harga` | Dipertahankan; brand link ke `/mulai` (bukan `#`); nav `Mulai Gratis` → `#harga`; `Masuk` → `/auth/login` | Buang dead link `#`; rute login existing |
| Header CTA | `Buat Katalog Gratis` | **`Mulai Gratis`** → `/auth/register` | Frasa ACC M1 15 Des; hindari klaim gratis permanen |
| Hero | H1 "Mulai & Besarkan Usaha Tanpa Takut Salah Hitung, Tanpa Terlihat Kecil." + subteks; trusted badge "Tanpa rumus Excel atau istilah akuntansi rumit", "0% potongan komisi" | H1/subteks/trust 1 dipertahankan; **"0% potongan komisi" → "Pembayaran langsung ke rekeningmu"** | "Pembayaran antar pihak manual — platform tidak memegang dana" ACC 6 Des (#rules/00 §13) |
| Hero CTA | `Buat Katalog Gratis Sekarang` → daftar; `Lihat Perubahannya` → `#sebelum-sesudah` | **`Mulai Gratis Sekarang`** → `/auth/register`; `Lihat Perubahannya` tetap anchor | Frasa ACC M1 15 Des |
| Contoh perhitungan | `Harga Jual Rp450.000`, `Modal (HPP) Rp260.000`, `Estimasi Untung +Rp190.000` | Dipertahankan sebagai **ilustrasi statis** (450−260=190); tambah label "Contoh perhitungan" | Bukan harga paket; aritmetika benar; nol data live |
| Pilar 3 (Work Mode) | "…status bayar terpisah (COD/DP), foto progres, dan bukti serah terima resmi." + chip "Plus foto progres & bukti serah terima" | Pisahkan: fitur live (Smart Paste, alur pesanan, COD/DP) tetap; frasa foto progres/serah terima diberi **badge `Segera hadir`** | Work Mode backlog §5.2; Q1 OPSI B |
| Trust | 3 kartu "Contoh Alur" anonim (layar baru) | Dipertahankan anonim; kartu 2: "foto progres" → "rincian DP/pelunasan" | Tanpa nama/angka; hindari klaim Work Mode tanpa label |
| Harga — heading/intro | "Gratis untuk Memulai Usaha Pertama Anda" + "0% potongan komisi per transaksi. Upgrade hanya saat volume order…" | **"Mulai Gratis untuk Usaha Pertama Anda"** + **"Pembayaran langsung ke rekeningmu. Rincian paket dan harga sedang disiapkan — Segera hadir."** | Frasa ACC M1; tanpa janji permanen; OPSI B |
| Harga — kartu 1 | "Gratis • Untuk Memulai", `Rp0 / selamanya`, "Maks. 30 order/bulan & 10 item katalog publik", "kuota AI terbatas", "1 pengguna", CTA `Mulai Gratis Sekarang` | **"Starter • Untuk Memulai"**; area harga = **badge `Segera hadir`** (tanpa Rp0/selamanya); fitur live tetap (Katalog Publik & Halaman Transaksi Resmi; Smart Paste WA & Link Tracking; Catat Uang Masuk & Piutang COD/DP); baris kuota = **"Batas pemakaian & kuota AI — Segera hadir"**; CTA **`Mulai Gratis`** → `/auth/register` | Blueprint: STARTER paket rilis; harga/kuota hipotesis |
| Harga — kartu 2 | "Pro Usaha • Siap Tumbuh", `Rp49.000 / bulan`, `Rp39.000/bln tahunan (Rp468.000/thn)`, "Lebih hemat dari ongkos kirim 2 paket…", fitur "Order & item katalog tanpa batas + kuota AI lebih besar", "Foto progres…multi-status", CTA `Coba Pro Gratis 14 Hari` | Badge `Segera hadir` di area harga; **hapus semua angka**; deskripsi **"Paket untuk usaha yang butuh kapasitas lebih besar — Segera hadir."**; fitur live "Hitung HPP & Laporan Estimasi Laba (Export CSV)" tetap; fitur kapasitas/kuota + Work Mode/multi-status diberi **badge `Segera hadir`**; CTA **non-link disabled** berlabel **`Pro — Segera hadir`** (tanpa 14 hari) | Pro belum ada (blueprint/PRODUCT PRO ditunda); OPSI B |
| CTA akhir | "Buat Toko Pertama Anda" + "Buat katalog pertama tanpa kartu kredit • Bisa langsung coba dengan data contoh" | CTA `Buat Toko Pertama Anda` → `/auth/register`; **hapus "Tanpa kartu kredit"** → "Bisa langsung coba dengan data contoh" | #128: klaim "Tanpa kartu kredit" wajib ACC; pilih aman |
| Footer | `Kebijakan Privasi` → `/privasi`, `Syarat Layanan` → `/syarat`, © 2026 Gerailo | Dipertahankan; link internal react-router | Legal ACC 3 Des |
| Ikon | 24 ikon `material-symbols-outlined` | **Lucide semua** dengan `data-icon` (mis. `ArrowRight`, `BadgeCheck`, `CheckCircle2`, `Check`, `Sparkles`, `Calculator`, `Lightbulb`, `Package`, `SlidersHorizontal`, `GalleryHorizontalEnd`/`Image`); nol kelas Material | Ruling #11/#122; guard `ikon-guard` |

## Task berurutan (urutan beku — serial, 1 task 1 commit; T5 ops terpisah)

| # | Task | Jenis | File utama | Commit | Selesai |
|---|---|---|---|---|---|
| 0 | **PLAN** — plan ini + `docs/MODULES/FASE0-LANDING-V4.md` disetujui founder (GATE PLAN ACC); tidak ada kode/test/evidence sebelum ACC. | docs/gate | `plans/W4-FASE0-LANDING-V4.md` · `docs/MODULES/FASE0-LANDING-V4.md` | (plan ikut T1 setelah ACC) | [x] ACC 17 Des |
| 1 | **T1 — RED test `tests/landing-v4.spec.ts` GS-L0–GS-L15 + arsip RED** — tulis spec Playwright (desktop 1366×900 + HP 390×844, anon tanpa sesi); jalankan **SEBELUM T2 di-push** vs `/mulai` minimal live (`SMOKE_EXPECT_BUNDLE` = bundle staging pra-implementasi; diharapkan `index-D0FRvC0C.js`, dibuktikan di red-run); arsip `docs/evidence/fase-0-landing-v4/red-run/` (`hasil-red.json`, log, screenshot BEFORE `/mulai` desktop+HP). Catat PASS-baseline jujur (mis. GS-L14 static/console, `/daftar` redirect). | test | `tests/landing-v4.spec.ts` · `docs/evidence/fase-0-landing-v4/red-run/` | `landing-v4: T1 RED GS-L0–GS-L15` | [x] RED 41 assertion: 9 PASS-baseline / 32 FAIL vs `index-D0FRvC0C.js` (`red-run/`, log, screenshot BEFORE desktop+HP) |
| 2 | **T2 — Implement `/mulai` Landing v4 (statis)** — ganti `MulaiPage` dengan komposisi SSoT 15 Des (header/nav, hero, `#akar-masalah`, `#sebelum-sesudah`, `#pilar-solusi`, kredibilitas contoh perhitungan, trust "Contoh Alur" anonim, `#harga` OPSI B "Segera hadir", CTA akhir, footer legal); token Stitch existing; Lucide `data-icon`; `data-landing` selector stabil; semua CTA internal react-router (`/auth/register`, `/auth/login`, `/privasi`, `/syarat`); tanpa query/DB; `/daftar` redirect tidak disentuh. Copy sesuai §Kontrak copy. Jangan ubah `landing-konten.ts`/test lama di T2 agar CI tetap hijau. | UI route | `apps/web/src/routes/mulai.tsx` | `landing-v4: T2 implement mulai` | [x] `/mulai` Landing v4 statis (header/nav anchor, hero+kredibilitas, akar masalah, sebelum-sesudah, 3 pilar+Segera hadir, trust Contoh Alur anonim, #harga OPSI B, CTA akhir, footer legal; Lucide `data-icon`; nol query/DB); verifikasi lokal 40/41 (GS-L7c perlu scope trust = spec-only T3) |
| 3 | **T3 — GREEN + konten `landing-konten.ts` + test** — jalankan `tests/landing-v4.spec.ts` GREEN vs bundle pasca-implementasi (`green-run/` + log + screenshot AFTER desktop+HP); pindahkan konten Landing v4 ke `lib/landing-konten.ts` dan refactor `mulai.tsx` memakai konstanta itu; perbarui `lib/landing-konten.test.ts` (tetap 3 test, konten baru: blok, CTA `/auth/register`, footer legal + klaim terlarang absen); Vitest **548 (76 file) tetap**; arsip `screenshots/` AFTER. | test/UI | `tests/landing-v4.spec.ts` (bila spec-only) · `apps/web/src/lib/landing-konten.ts` · `apps/web/src/lib/landing-konten.test.ts` · `docs/evidence/fase-0-landing-v4/{green-run,screenshots}/` | `landing-v4: T3 GREEN + konten` | [x] spec-only GS-L7c scope trust; GREEN **41/41** vs bundle staging `index-IfMZQ1T_.js` (16.0s; 0 console/page/API); konten pindah ke `landing-konten.ts` + refactor `mulai.tsx`; `landing-konten.test.ts` 3 test konten baru; build lokal T3 41/41; screenshot AFTER desktop+HP |
| 4 | **T4 — Regresi + `/ecc-review` + evidence staging + docs penutup staging (satu commit)** — regresi area terkait: `tests/m1-auth-smoke.spec.ts` (73/73), `tests/g8f2-sweep-tahap-c.spec.ts` (27/27), `scripts/probe-guard-publik-m1x.mjs` (10/10), `scripts/smoke-tahap-c-ringan.mjs` (18/18); `pnpm lint/typecheck/build/check:mojibake`; Vitest 548; pgTAP 32/942 dari CI; isi `staging/hasil-staging.json` (CI/bundle/Worker/rollback), `retest-results.json` CEK1–CEK10, `review.json` MERGE, `verify-manual-founder.md` (MENUNGGU VERIFY FOUNDER), `README.md`; update plan `[x]`, `docs/MODULES/FASE0-LANDING-V4.md`, `AGENTS.md`, `LESSONS-LEARNED.md` append-only; nol SSoT edit. | ops/evidence/docs | `docs/evidence/fase-0-landing-v4/**` · `plans/W4-FASE0-LANDING-V4.md` · `docs/MODULES/FASE0-LANDING-V4.md` · `AGENTS.md` · `LESSONS-LEARNED.md` | `landing-v4: T4 regresi evidence review docs` | [x] digabung ke commit T3 penutup staging sesuai instruksi founder: regresi 27/27 · 73/73 · 10/10 · 18/18; review MERGE; evidence `docs/evidence/fase-0-landing-v4/`; AGENTS/LESSONS #139/plan/module doc |
| 4b | **T4b — Addendum catatan founder 17 Des: aset brand `/mulai` + favicon + splash PWA** — logo prepared `/icons/icon-192.png` di header/footer `/mulai`; link favicon prepared 64/32/192 + cache-bust; overlay splash `/branding/splash.png` saat PWA standalone (CSS/HTML/JS inline `index.html`); spec GS-L1a & GS-L14a diperluas; nol `vite.config.ts`/`main.tsx`/`@theme`/shared. | UI/assets | `apps/web/src/routes/mulai.tsx` · `apps/web/src/lib/landing-konten.ts` · `apps/web/index.html` · `tests/landing-v4.spec.ts` | `landing-v4: T4b aset brand` | [x] commit `7dd9c03`; RED aset 39/41 vs `index-CcGlTUST.js` → GREEN **41/41** vs `index-C0Oasgmv.js` (CI `49988083684` @ `7dd9c03` 4/4; Worker staging `8df90db2-bcbe-40bd-8997-70344083ee6c`, rollback `3738fa6b`); device HP aset **6/6 PASS** (`aset-brand/`) |
| 5 | **T5 — Production gate terpisah (opsional/ACC founder; di luar 4 commit staging)** — verify manual founder HP (checklist `verify-manual-founder.md`, incognito + reload ×2) → ACC produksi eksplisit → `production.yml` (approval environment production) → health + smoke produksi `/mulai` desktop+HP → **tag `fase-0-landing-v4-production-v1` SEBELUM docs penutup produksi (#75)** → evidence `docs/evidence/fase-0-landing-v4/produksi/`. Go-Publish tetap gate Track D terpisah. Tidak boleh dispatch/tag sebelum ACC eksplisit. | ops | tag · `docs/evidence/fase-0-landing-v4/produksi/` | `landing-v4: T5 production` (ops/tag) | [x] 17 Des: ACC founder "ACC production T5"; `production.yml` run `49990474525` @ `7a24461` success; bundle production `index-DgH3E2DH.js`; Worker `bb991aad-0760-4c42-addd-26967f9005a5`; rollback `e337ef79-69ce-41c2-a22e-853665203b36`; nol migrasi; health 200 2 domain; smoke produksi 41/41; tag `fase-0-landing-v4-production-v1` SEBELUM docs penutup (#75) |

> **Urutan beku**: T0 → T1 → T2 → T3 → T4 → T5. T1 RED wajib selesai & diarsipkan
> **sebelum** T2 di-push. Jika butuh ubah shared/`@theme`/routing/auth/billing atau
> menambah data/logika → **STOP**, lapor founder. Total staging ≤4 commit (T1–T4);
> T5 ops terpisah.

## Golden test matrix (WAJIB — ditetapkan di fase PLAN; GS-L0–GS-L15)

> File: `tests/landing-v4.spec.ts` (Playwright). **RED-first vs `/mulai` minimal live**
> (`GS-L0` CEK0 hash bundle; dijalankan sebelum T2 di-push; arsip `red-run/`).
> Fixture diturunkan dari `design/stitch/landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm/code.html`
> + `docs/UI-UX.md §2` + `docs/SSOT/Gerailo_Blueprint.md §12` + kontrak copy plan ini.
> Anon tanpa sesi; route intercept tidak diperlukan (landing statis); viewport desktop
> 1366×900 + HP 390×844. Computed-style kebab-case/`oklab` (#117-4b); teks lowercase
> bila uppercase (#115-5); ikon Lucide (#122).

| # | Test | Fixture | Assert | RED proof | File |
|---|---|---|---|---|---|
| GS-L0 | CEK0 bundle pra-implementasi | `SMOKE_EXPECT_BUNDLE` = bundle staging live sebelum T2 (diharapkan `index-D0FRvC0C.js`; dibuktikan red-run) | `script[src*='index-']` == `/assets/<harap>`; bila ≠ throw (anti RED-overtake #115-1) | Run tidak valid bila bundle sudah berubah pasca-T2 | `tests/landing-v4.spec.ts` |
| GS-L1 | Header/nav + anchor + CTA | SSoT 15 Des + kontrak copy | Header sticky; brand menuju `/mulai`; nav anchor `#akar-masalah`, `#sebelum-sesudah`, `#pilar-solusi`, `#harga`; link `Masuk` → `/auth/login`; CTA header `Mulai Gratis` → `/auth/register`; tidak ada `href="#"`; tampil desktop + HP | `/mulai` minimal tanpa header/nav/anchor → FAIL | idem |
| GS-L2 | Hero + trust | SSoT 15 Des | H1 exact "Mulai & Besarkan Usaha Tanpa Takut Salah Hitung, Tanpa Terlihat Kecil."; subteks memuat "chat WhatsApp"; badge "Tanpa rumus Excel…" + "Pembayaran langsung ke rekeningmu"; CTA utama `Mulai Gratis Sekarang` → `/auth/register`; CTA sekunder `Lihat Perubahannya` → `#sebelum-sesudah`; computed color/tokoh sesuai token (`primary-container` rgb(15,118,110), `on-surface` rgb(18,28,38)) | H1 lama "Dari chat WhatsApp…" + tanpa badge/CTA v4 → FAIL | idem |
| GS-L3 | `#akar-masalah` | SSoT 15 Des | Heading "Banyak Usaha Bagus Gagal Bertahan Bukan Karena Sepi Pembeli, Tapi Karena 3 Hal Ini"; 3 kartu: "Takut Salah Hitung HPP & Uang Tercampur", "Pembeli Ragu Karena Terlihat \"Kurang Resmi\"", "Operasional Keteteran & Tagihan Terlupa"; body copy ada | Section belum ada di `/mulai` minimal → FAIL | idem |
| GS-L4 | `#sebelum-sesudah` | SSoT 15 Des | Heading "Kendala Sebelum vs Ketenangan Sesudah Pakai Gerailo"; kolom/grid sebelum vs sesudah tampil; minimal 3 pasang poin (kendala/ketenangan) sesuai desain; computed layout 2 kolom desktop / stack HP | Section belum ada → FAIL | idem |
| GS-L5 | `#pilar-solusi` + Work Mode label | SSoT 15 Des + Q1 OPSI B | Heading "Dirancang Agar Pemula Merasa Mampu, dan Klien Merasa Yakin"; 3 kartu pilar ("Pencatatan Keuangan & HPP untuk Orang Awam", "Katalog, Transaksi & Tracking Sekelas Brand", "Kelola Pesanan & Pengerjaan Bertahap dalam Satu Pintu"); frasa Work Mode (foto progres/bukti serah terima) berada dalam kartu ber-badge `Segera hadir` (`[data-landing="segera-hadir"]`) | Section belum ada → FAIL | idem |
| GS-L6 | Kredibilitas / contoh perhitungan | SSoT 15 Des | Heading "Satu Order Masuk → Dua Dampak Sekaligus Otomatis"; kartu pembeli (`gerailo.com/t/...`, "Halaman Transaksi & Tracking") + kartu hitung; label "Contoh perhitungan"; nilai `Rp450.000`, `Rp260.000`, `+Rp190.000` ada (ilustrasi statis; aritmetika 450−260=190); tanpa data live | Section belum ada → FAIL | idem |
| GS-L7 | Trust "Contoh Alur" anonim | SSoT 15 Des + Q1 | Heading "Bagaimana Gerailo Membantu Usaha Sehari-hari"; 3 kartu berlabel "Contoh Alur …" (Pemula Usaha / Order Bertahap / Reseller & Retail); **tidak ada** nama "Bu Rena", "Hendra", "Nadia" maupun angka "hemat 2 jam"; quote kartu 2 tanpa klaim "foto progres" | Section belum ada → FAIL (dan nama lama tidak boleh muncul) | idem |
| GS-L8 | `#harga` OPSI B | SSoT 15 Des + Q1 OPSI B | Heading "Mulai Gratis untuk Usaha Pertama Anda"; badge `Segera hadir` pada area harga kedua kartu; **tidak ada** teks `Rp0`, `/ selamanya`, `selamanya`, `Rp49.000`, `Rp39.000`, `Rp468.000`, `30 order`, `10 item`, `14 Hari` di dalam `#harga`; kartu starter berisi fitur live (Katalog Publik, Smart Paste WA & Link Tracking, Catat Uang Masuk & Piutang COD/DP) + baris "Batas pemakaian & kuota AI — Segera hadir", CTA `Mulai Gratis` → `/auth/register`; kartu Pro: `Segera hadir`, fitur HPP/Estimasi Laba CSV tetap, fitur kapasitas/Work Mode ber-badge `Segera hadir`, CTA Pro bukan `<a>`/disabled `aria-disabled="true"` berlabel "Pro — Segera hadir" | Section belum ada; `/mulai` minimal punya "Mulai 14 hari" → FAIL | idem |
| GS-L9 | CTA akhir + footer legal | SSoT 15 Des | CTA akhir `Buat Toko Pertama Anda` → `/auth/register`; copy "Bisa langsung coba dengan data contoh" (tanpa "Tanpa kartu kredit"); footer `Kebijakan Privasi` → `/privasi`, `Syarat Layanan` → `/syarat`, © 2026 Gerailo; tidak ada `../daftar/Daftar.html`, `../login/Login.html`, `href="#"` | Footer minimal hanya 2 link; CTA akhir v4 belum ada → FAIL | idem |
| GS-L10 | Guard klaim terlarang (pagewide) | Q1/Q5 + LESSONS #128 | `document.body.innerText` + source tidak memuat: `Gratis selamanya`, `Gratis 100%`, `selamanya`, `Tanpa kartu kredit`, `Mulai 14 hari`, `Coba Pro Gratis`, `Rp49.000`, `Rp39.000`, `Rp468.000`, `30 order`, `10 item`, `14 Hari`/`14 hari`, `Mode Jasa`, `Garansi`; nama `Bu Rena`/`Hendra`/`Nadia`; `data-landing="segera-hadir"` count ≥ 3 | `/mulai` minimal memuat "Mulai 14 hari" → FAIL | idem |
| GS-L11 | Guard ikon Lucide | Q5 + LESSONS #122 | `.material-symbols-outlined` count = 0; teks ligatur `arrow_forward`, `check_circle`, `workspace_premium`, `inbox_customize`, `psychology_alt`, `verified_user`, `tune` tidak muncul sebagai teks; `[data-icon]` count ≥ 18 (Lucide svg) | `/mulai` minimal tidak punya ikon `[data-icon]` → FAIL | idem |
| GS-L12 | Token/computed visual | `docs/UI-UX.md §2` + `index.css @theme` | Hero H1 computed font-size/weight sesuai skala headline; CTA utama bg `rgb(15, 118, 110)` (`primary-container`), color `rgb(255, 255, 255)`, minHeight ≥ 44px; section bg surface `rgb(255, 255, 255)` / background `rgb(247, 248, 250)`; border `rgb(230, 233, 237)`; teks sekunder `rgb(102, 112, 133)`; footer link color token | `/mulai` minimal kelas lama/tanpa section target → FAIL pada assert utama | idem |
| GS-L13 | Responsif + overflow | UI-UX mobile-first | Desktop 1366×900 & HP 390×844: `document.documentElement.scrollWidth <= innerWidth + 1`; semua section anchor terlihat; header CTA/hero H1/footer tidak terpotong; menu anchor nav tidak menumpuk di HP (nav tersembunyi/tersusun sesuai desain) | Section v4 belum ada di kedua viewport → FAIL | idem |
| GS-L14 | Static/no-data + console | Q2 | Anon tanpa localStorage: `/mulai` render penuh tanpa redirect; nol request `/rest/v1/` atau `/rpc/`; nol `pageerror`; nol console error (abaikan network pihak ketiga analytics bila ada, catat jujur); tidak ada query Supabase | `/mulai` minimal juga statis → **PASS-baseline jujur** (guard regresi) | idem |
| GS-L15 | Anchor scroll + `/daftar` redirect | Router existing M1 | `#akar-masalah`, `#sebelum-sesudah`, `#pilar-solusi`, `#harga` ada di DOM & bisa diklik (scroll/`location.hash`); `/daftar` tetap redirect ke `/auth/register` (URL akhir) | Anchor belum ada → FAIL; sub-assert `/daftar` redirect PASS-baseline | idem |

> **Jumlah**: 16 test ID (GS-L0–GS-L15), target ≥40 assertion; PASS-baseline jujur
> diakui (GS-L14 penuh, sub `/daftar` GS-L15) — sisanya MERAH vs `/mulai` minimal.

## Test pendukung / regresi / negatif

- **Nol test Vitest baru (N6)** — `tests/landing-v4.spec.ts` Playwright; update
  `apps/web/src/lib/landing-konten.test.ts` tetap 3 test; target kanonik **Vitest 548
  (76 file)** dan **pgTAP Files=32, Tests=942** tetap.
- **Regresi area terkait**: `tests/m1-auth-smoke.spec.ts` (73/73 — CTA landing →
  `/auth/register` tidak merusak auth), `tests/g8f2-sweep-tahap-c.spec.ts` (27/27),
  `scripts/probe-guard-publik-m1x.mjs` (10/10), `scripts/smoke-tahap-c-ringan.mjs`
  (18/18); `pnpm lint` 0 error (9 warning pre-existing), `pnpm typecheck`, `pnpm build`,
  `pnpm check:mojibake`, `pnpm test` (548).
- **Test/smoke basi yang disengaja TIDAK dijadikan gate** (keputusan PLAN, Q5-5):
  `tests/launch-gate-smoke.spec.ts` (mencari CTA "Mulai 14 hari" lama) dan
  `tests/g8f2-sweep.spec.ts` (menyentuh `/mulai` lama — suite lama/sudah digantikan
  `g8f2-sweep-tahap-c`). Keduanya **basi terhadap Landing v4**; refresh/disable
  spec-only masuk BACKLOG lane aman terpisah — bukan implementasi sesi ini dan bukan
  kegagalan sesi ini bila dijalankan (dinyatakan jujur).
- **Negatif RLS/edge**: tidak berlaku — landing statis nol DB/RPC/tabel. Edge UI yang
  diuji: anon tanpa sesi; nol network Supabase; klaim/numerik terlarang absen; ikon
  Material absen; dead link `#` absen; `/daftar` redirect tetap; overflow desktop+HP.
- **RED jujur**: GS-L14 static/console dan sub-assert `/daftar` sudah PASS pada
  `/mulai` minimal (dicatat jujur di red-run); sisanya MERAH karena `/mulai` minimal
  belum punya struktur/copy/token Landing v4. Nilai computed lama & screenshot BEFORE
  disimpan `red-run/`.

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| **PLAN/Test RED/Evidence** | GLM 5.3 Flash (routing ACC) | `plans/W4-FASE0-LANDING-V4.md` · `docs/MODULES/FASE0-LANDING-V4.md` · `tests/landing-v4.spec.ts` · `docs/evidence/fase-0-landing-v4/**` · `AGENTS.md` · `LESSONS-LEARNED.md` (append-only) | **SERIAL** T1 sebelum T2 di-push; evidence setelah T3 hijau | RED log + CEK0 hash + nilai lama eksak; review MERGE; evidence kanonik #101; nol SSoT |
| **Implementasi `/mulai` (penulis tunggal serial)** | DeepSeek 4.1 Flash (implementasi pasca-test beku; `sop/MODEL-ROUTING.md`) | `apps/web/src/routes/mulai.tsx` · `apps/web/src/lib/landing-konten.ts` · `apps/web/src/lib/landing-konten.test.ts` (spec-only T3) — **kelas/copy/JSX presentasi saja** | **SERIAL** T2 → T3; 1 task 1 commit | lint/typecheck/build/mojibake + GS-L; tanpa query/DB |
| **Riset baca (opsional, paralel aman)** | subagent/agent baca | **tidak menulis** (laporan file:baris) | paralel selama tanpa tulis | hanya baca docs/design/route in-scope |
| **LOCKED — nol tulis** | — | **NOL** `@theme`/`index.css`/`components/**`/`packages/shared`/Worker/`packages/supabase/migrations`/`apps/web/src/main.tsx`/routing inti/`vite.config.ts`/`.github`/`docs/SSOT/**`/auth/billing/trial | — | `git diff --name-only` pola = 0; butuh = STOP tanya founder |
| **Production gate (T5)** | ops/founder | tag + `docs/evidence/fase-0-landing-v4/produksi/**` (setelah ACC produksi) | terpisah setelah verify founder | verify founder + approval production.yml + smoke produksi |

> **Satu penulis semua lane serial**; tidak ada shared-write antar-lane. Satu task
> satu commit (`landing-v4: T<n> ...`); staging ≤4 commit; T5 ops terpisah.
> Jika perlu menambah file/komponen/logika di luar `/mulai` + landing content/test →
> **STOP**, tanya founder.

## Definition of Done — staging (T1–T4)

- [x] **GATE PLAN ACC** founder tercatat (termasuk §Kontrak copy); tidak ada kode/test/evidence sebelum ACC.
- [x] **T1** selesai: `tests/landing-v4.spec.ts` GS-L0–GS-L15 ditulis lengkap; RED run vs bundle pra-implementasi (CEK0 hash) diarsipkan `red-run/` (JSON/log/screenshot BEFORE desktop+HP); PASS-baseline jujur dicatat (9 PASS / 32 FAIL).
- [x] **T2–T3** selesai serial, 1 task 1 commit: `/mulai` Landing v4 strata SSoT 15 Des; seluruh `Segera hadir` tanpa angka; Lucide tanpa Material; `landing-konten.ts` + `landing-konten.test.ts` diperbarui; GREEN **41/41** vs bundle pasca-implementasi (`green-run/` + screenshot AFTER desktop+HP).
- [x] **T4** selesai (digabung commit penutup T3 sesuai instruksi founder): regresi area terkait hijau; `staging/hasil-staging.json` (CI/bundle/Worker/rollback), `retest-results.json` CEK1–CEK10, `/ecc-review` **MERGE** → `review.json`, `verify-manual-founder.md` (MENUNGGU VERIFY FOUNDER), `README.md`; plan `[x]`, module doc, AGENTS/LESSONS append-only.
- [x] **Angka kanonik**: Vitest **548** (76 file) tetap (nol Vitest baru); pgTAP **Files=32, Tests=942** tetap; `pnpm lint` 0 error (9 warning pre-existing), `typecheck`, `build`, `check:mojibake` hijau; CI staging **4/4 hijau**.
- [x] **Nol perubahan terlarang**: `@theme`/`index.css`/`components/**`/shared/auth/billing/Worker/packages/migrations/routing inti/`main.tsx`/`vite.config.ts`/`.github`/`docs/SSOT` = 0 diff; tidak ada DB/RPC/jurnal/RLS/money/enum; tidak ada tag/deploy produksi.
- [x] **Guard klaim & ikon**: tidak ada angka/trial/testimoni bernama/klaim terlarang (GS-L10); tidak ada Material Symbols/ligatur (GS-L11; Lucide 30 data-icon); CTA legal & auth benar (GS-L1/L8/L9/L15); `/mulai` statis nol REST/RPC (GS-L14).
- [x] **Batas commit**: total staging ≤ **4 commit** (T1 `6a0e4b4` + T2 `87c8eff` + T3 penutup gabungan T3–T4 = **3 commit**); T5 ops terpisah.
- [x] **Review & evidence**: `docs/evidence/fase-0-landing-v4/` lengkap; verdict MERGE; provenance CI/bundle/Worker/rollback staging tercatat.
- [x] **Verify manual founder**: `verify-manual-founder.md` tersedia (HP incognito + reload ×2, bundle hash cocok, console bersih) — dijalankan founder sebelum CTA production gate. **Device verify agent-assist 17 Des (HP `e8c955c3`, tab incognito, raw CDP 9223, reload ×2): V0+V1–V10 11/11 PASS; aset brand T4b 6/6 PASS; checklist terisi (evidence `device/` + `aset-brand/device/`); SIGN-OFF + "ACC production T5" founder diberikan 17 Des 2026.**
- [x] **T5 production = gate terpisah** (dieksekusi setelah ACC eksplisit): `production.yml` run `49990474525` @ `7a24461` (quality + deploy-production success; approval environment production id `28735554315`) + migrasi `Remote database is up to date` (nol migrasi) + health 200 `gerailo-production.mdimas-jobs.workers.dev` & `app.gerailo.com` + smoke produksi `/mulai` **41/41 PASS** vs bundle produksi `index-DgH3E2DH.js` + tag **`fase-0-landing-v4-production-v1`** dibuat **SEBELUM** docs penutup produksi (#75). Go-Publish gate Track D terpisah.

## Risiko & mitigasi + rollback

| Risiko | Mitigasi |
|---|---|
| Klaim harga/Pro/kuota/trial/testimoni/Work Mode-Garansi terlanjur tampil sebagai fakta | Kontrak copy OPSI B (`Segera hadir`, tanpa angka); golden guard GS-L8/GS-L10; test negatif; copy table ACC di GATE PLAN; STOP bila butuh backend/fitur nyata |
| Material Symbols bocor (24–25 ikon desain) | Semua ke Lucide + `data-icon`; GS-L11 DOM guard; guard global `ikon-guard` + check build; mapping eksplisit di §Kontrak copy |
| Scope creep ke auth/billing/trial/routing | Hanya `routes/mulai.tsx` + `lib/landing-konten.ts` + `landing-konten.test.ts`; CTA link ke rute existing; `/daftar` redirect & `/auth/register` tidak disentuh; LOCKED list |
| Test lama/smoke basi dianggap regresi | `launch-gate-smoke`/`g8f2-sweep.spec` dinyatakan basi terhadap Landing v4 (keputusan PLAN Q5-5); bukan gate; refresh spec-only = BACKLOG lane aman |
| Drift token/warna Tailwind v4 (`text-secondary` vs `text-text-secondary`, oklab) | Pakai token eksisting `@theme` + kelas desain exact; GS-L12 computed kebab-case; nol token baru |
| Layout desktop vs HP / overflow | Desain responsive diturunkan ke mobile-first; GS-L13 cek 1366×900 + 390×844 `scrollWidth`; screenshot kedua viewport |
| Cache CF/SW menyajikan bundle lama | `?b=` cache buster di spec; verify founder incognito + reload ×2; GS-L0 hash |
| HP staging kena WAF/ERR_FAILED (#61/#96/#97) | Smoke staging desktop Chromium + device HP incognito; catat jujur bila HP gagal; jangan longgarkan keamanan |
| `check:mojibake`/encoding rusak karena edit PowerShell | Wajib edit tool; `pnpm check:mojibake`; CI guard |
| Jumlah commit melebihi 4 staging | T1+T2+T3+T4 = 4; perbaikan kecil digabung ke task route/evidence; lewat batas = STOP tanya founder |
| Rollback | `git revert` commit route/test/evidence + redeploy CI (nol DB/Worker migration); evidence lama tidak ditimpa — tambah file koreksi bila perlu (README #3) |

## BACKLOG (temuan di luar scope — tidak dikerjakan cycle ini)

- **Implementasi paket/harga/Pro/kuota/trial** (`Pro` belum ada; STARTER billing manual;
  harga & batas = hipotesis blueprint §12.2/PRODUCT) — butuh keputusan model bisnis +
  migrasi/RPC/billing cycle terpisah setelah review legal/billing.
- **Work Mode & Garansi** (foto progres, bukti serah terima, multi-status, mode jasa) —
  blueprint §5.2 backlog; landing hanya label "Segera hadir".
- **Aset lama `design/stitch/landing_page_v4/` (7 Des)** — arsip referensi saja; tidak dipakai.
- **Refresh spec suite lama**: `tests/launch-gate-smoke.spec.ts` (CTA "Mulai 14 hari"),
  `tests/g8f2-sweep.spec.ts` (sentuh `/mulai` lama) — lane aman test-refresh terpisah.
- **F-DEV1** (`reports-daily.tsx:107-111` query `order_items.nama_produk/subtotal` →
  PostgREST 42703/console 400; pra-ada 11 Des, diterima founder Opsi 2 di T7 Gap Visual
  Kritis) — tetap backlog perbaikan terpisah RED-first; tidak tersentuh sesi ini.
- Suite basi pra-ada lain (#128/#133) + sinkronisasi shared token (Opsi B #133) — backlog.
- Go-Publish = gate Track D terpisah (setelah production internal beta).

## Review

- **Verdict: MERGE** (17 Des 2026) — `/ecc-review` CEK1–CEK10 lulus; detail
  `docs/evidence/fase-0-landing-v4/review.json`.
- Bukti utama: RED 41 assertion (9 PASS-baseline / 32 FAIL vs `index-D0FRvC0C.js`);
  GREEN **41/41** vs `index-IfMZQ1T_.js`; CI `49975493745` @ `87c8eff` 4/4; angka
  kanonik CI pgTAP `Files=32, Tests=942` & Vitest `548 passed (76 file)`; regresi
  `g8f2-sweep-tahap-c` 27/27, `m1-auth-smoke` 73/73, `probe-guard-publik-m1x` 10/10,
  `smoke-tahap-c-ringan` 18/18.
- Temuan non-blokir: F1 GS-L7c scope pagewide → spec-only fix ke section trust
  (red-run asli dipertahankan); F2 refactor `landing-konten.ts` setelah GREEN staging
  T2 — build lokal T3 41/41 + Vitest 548/76, CI T3 men-deploy bundle staging baru
  (output identik); F3 `launch-gate-smoke`/`g8f2-sweep.spec` basi dikecualikan;
  F4 verify manual founder + production gate T5 belum dilakukan.
- Area terlarang nol diff; nol DB/RPC/migrasi/Worker/auth/billing; nol tag/deploy
  produksi.

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **T3+T4 digabung satu commit penutup staging** sesuai instruksi founder (commit
  `landing-v4: T3 GREEN evidence review docs`; total staging 3 commit: T1/T2/T3,
  tetap ≤4). T5 production gate tetap terpisah.
- **Spec-only GS-L7c** diperbaiki di T3 (scope `[data-landing="trust"]`) sebelum GREEN;
  T1 memakai cek pagewide yang false-negative pada `foto progres` ber-badge di Pilar 3/
  Sebelum-Sesudah. Red-run T1 tidak diubah; dicatat jujur di evidence.
- **Refactor konten** ke `lib/landing-konten.ts` + update test dilakukan setelah GREEN
  staging T2; verifikasi lokal build T3 (`index-9lfJ7QLu.js`) 41/41 + Vitest 548/76;
  provenance `staging/hasil-staging.json` memakai bundle staging T2 `index-IfMZQ1T_.js`
  yang diuji GREEN/regresi; CI T3 pasca push dicatat di laporan akhir.
- **Addendum T4b (catatan founder 17 Des pasca-verify device)**: logo prepared
  `/icons/icon-192.png` di header/footer `/mulai`, favicon 64/32/192 + cache-bust,
  overlay splash `/branding/splash.png` saat PWA standalone via inline CSS/HTML/JS
  `apps/web/index.html`; `GS-L1a`/`GS-L14a` diperluas; RED aset 39/41 → GREEN 41/41
  vs `index-C0Oasgmv.js`; device HP 6/6 PASS. Menambah commit staging (T4b code +
  evidence) di luar target awal ≤4 — dilaporkan jujur; nol perubahan
  `vite.config.ts`/`main.tsx`/`@theme`/shared.
