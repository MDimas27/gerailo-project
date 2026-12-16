# W4-G8F2-SWEEP — Sweep Design System Stitch ke halaman lain (G8f-2)

> **Update 16 Des 2026 — RULING UI-FIRST BETA (ACC founder 16 Des):** Tahap C **tidak lagi menunggu checkpoint 19 Des**; dieksekusi sebagai **Modul 1** (didahului PREP read-only) bersama **audit Fase 2** (Beranda, Produk & Stok, Form Tambah Produk/Layanan HPP). SSoT changelog Tahap C = **v2.8** (v2.7 sudah dipakai W4-0033). Production deploy internal boleh per modul via CI + smoke + tag + approval founder; Go-Publish gate terpisah (`docs/ROADMAP.md` §Ruling UI-FIRST BETA).

> W4-G8F2-SWEEP.md · dibuat oleh /ecc-plan pada 10 Des 2026 · status:
> **TAHAP A + B SELESAI — PRODUKSI 10 & 11 Des** (A: tag `g8f-2-production-v1` →
> `15a113d`, CI `48498848924`; B: tag `g8f-2-production-v2` → `41f3a54`, CI
> `48696964019`; bundle B `index-B_9SiOxl.js`; Worker B `d13d009c-…`; rollback B
> = A `39034d25-…`; **23 file routes = 0 token lama (656→18)**; RED 22+6 FAIL →
> HIJAU computed; regresi 11 suite hijau staging & produksi keduanya; review
> gabungan A+B **MERGE 11 Des** — `docs/evidence/g8f2/review.json`) · GATE PREP
> **ACC founder 10 Des** · GATE PLAN **ACC + 3 catatan arsitek** · **Tahap C
> (sisa 18 + hapus 7 token + grep 0 + SSoT v2.7) pasca-checkpoint 19 Des — N9:
> arsip bukti 0 SEBELUM hapus token.**

## Tujuan sesi

Membawa **seluruh halaman non-Keuangan** memakai Design System Stitch yang sama
dengan Keuangan (G8f-1): ganti kelas token lama → kelas token Stitch eksak
(`text-on-surface/text-secondary`, lapisan `surface-container*`, skala
`--text-*` label/body/headline, chip status `status-*`, CTA
`bg-primary text-on-primary`) — **murni CSS/UI, nol DB/logika/migrasi** (pgTAP
879 tetap · Vitest 491 tetap). Kondisi setelah Tahap A: halaman harian seller
(Beranda, Pesanan+detail+new, Produk&Stok, Pengaturan, Smart Paste/konfirmasi,
Pelanggan) tampil dengan token Stitch; fungsi, angka, dan seluruh smoke hijau;
staging + produksi ter-deploy dengan soak ≥2 hari sebelum 14 Des. Setelah
Tahap B+C: halaman publik/auth/admin ikut, 7 token lama dihapus dari `@theme`
(grep sisa = 0), SSoT changelog "sweep selesai".

## Konteks yang dibaca

[x] AGENTS.md (PROSES WAJIB + status + ruling UI-STITCH/RULE-REFRESH)
[x] sop/HARD-RULES.md (§3 RED probe, §5 angka kanonik, §6 provenance)
[x] LESSONS-LEARNED #50–#118 (kunci: #84/#90-3/#109-6 edit tool; #101 bukti
kanonik; #102 append-only; #104 project aktif; #105-2 stop condition; #107
paritas dua metrik; #110-3; #113 cache device; #114-4/#115-1 anti
RED-overtake; #115-5 uppercase/lowercase assert; #116–#118; #117-4 kebab-case
+ oklab; #117-6 batas shared)
[x] rules/00 §13–§14 (halaman publik; mask PII) · rules/03 git-deploy
[x] docs/STITCH-DESIGN.md (SSoT visual project `9722280792257201400`; divergen
& putusan: katalog tanpa keranjang/angka stok; Estimasi Tiba dilarang; rating
DITOLAK; ikon Material Symbols → tetap Lucide; badge notif tanpa data = TOLAK)
[x] docs/UI-UX.md (pola visual, §11 audit) · docs/ROADMAP.md (ROADMAP L2)
[x] plans/TEMPLATE-PLAN.md · sop/SWARM-DISCIPLINE.md · plans/W4-G8F-DESIGN-SYSTEM.md
(peta token §Peta + ruling N1–N3 G8f-1) · plans/W4-0029-TAB-KEUANGAN.md (pola
RED 3 lapis + evidence)
[x] STEP 0 (paritas 8/8 IDENTIK + updateTime identik 0029 + tabel ukuran sweep
31 file + 16 PNG + sampel desain) → `docs/evidence/g8f2/prep-visual/`
[x] apps/web/src/index.css (@theme G8f-1: 53 warna + token lama dipetakan)
[x] tests/*.spec.ts (18 suite) · tests/g8-smoke.spec.ts (CEK0–CEK37)

## Keputusan GATE PREP (ACC founder 10 Des — mengikat)

1. **Q1 Scope**: G8f-2 = sweep token/kelas murni, 3 tahap (A seller · B
   publik+auth · C penutup hapus token); **TIDAK menambah fitur/elemen baru**;
   elemen desain terlarang (Jadwal Jasa, badge notif berangka, kuota AI,
   Mode Operasional, Multi-User/Business, Otomasi Stok, Ekspedisi matrix,
   Pustaka Template, Estimasi Tiba, rating, keranjang) **tetap tidak
   diimplement** — sweep hanya restyle elemen yang fungsinya sudah ada.
2. **Penetapan 1**: `customers.tsx` + `customers-detail.tsx` masuk Tahap A;
   grep ukuran sweep mencakup **SEMUA `routes/*.tsx`** (31 file) — tabel di
   `docs/evidence/g8f2/prep-visual/ukuran-sweep.json` (grand-total **656 token
   lama**; Tahap A **444**/13 file; Tahap B **194**/10 file; sisa Keuangan-lama
   **18**/6 file = kontrol).
3. **Penetapan 2**: Tahap A target ≤14 Des (ikut checkpoint 19 Des); Tahap B+C
   pasca-checkpoint, soak masing-masing.
4. **Q2 Data & safety**: nol DB/RPC/jurnal/RLS/money; rollback = `git revert`
   commit sweep + redeploy CI (paling bersih).
5. **Q3 Golden**: computed-style sampel per halaman **RED dulu** vs bundle
   pra-sweep (#115-1), nilai eksak dikutip FILE (entity `&amp;`, #114-5),
   kebab-case + oklab (#117-4), teks toLowerCase (#115-5); regresi penuh
   `--workers=1` + kuitansi print + halaman publik utuh; pgTAP 879 tetap ·
   Vitest 491 tetap.
6. **Q4 Bukti**: prep-visual (✅) + red-run per tahap + BEFORE/AFTER per
   halaman + provenance lengkap (CI run/bundle/Worker/rollback/tag).
7. **Q5 Risiko**: drift visual kecil global sejak G8f-1 diterima & dinyatakan
   jujur; volume besar → pecah per halaman/2-commit dengan GATE tambahan;
   **stop condition**: sweep memaksa logika JS/komponen shared di luar kelas =
   BERHENTI; uppercase kambuh = bagian peta sweep, bukan perubahan copy.

**Ruling tambahan PLAN (diberlakukan bila GATE PLAN ACC):**

- **N1 (sampel halaman tanpa layar eksak)**: Pelanggan (customers) tidak punya
  layar Stitch khusus (audit §11; STITCH-DESIGN gap-list) → sweep = peta N3
  (text-ink→on-surface, text-muted→text-secondary, status-lama→status-*, dsb.)
  mengikuti pola kelola_pesanan; assert computed hanya pada pola bersama
  (badge status/kartu) — dinyatakan jujur di plan + evidence.
- **N2 (routing)**: semua task = UI/CSS/smoke/evidence — routing GLM penuh
  (pola 0029 N2) = **ACC founder via question tool sebelum T1**.
- **N3 (uppercase)**: desain eksplisit memakai `uppercase` di beberapa chip
  (mis. pelacakan chip kurir `uppercase font-semibold`, code.html) → **ikut
  desain eksak per elemen**: uppercase dipertahankan BILA desain memakainya,
  dihapus BILA tidak; assert teks selalu toLowerCase (#115-5).
- **N4 (sisa Keuangan-lama 18)**: `reports-*/tab-*` sisanya disweep di **Tahap
  C** — kelas di FILE ROUTE saja; **LaporanShell & komponen shared tetap tidak
  disentuh** (G8f-1 GATE PLAN); rute laporan lama tetap deep-link.
- **N5 (admin/legal)**: `admin-billing`, `admin-parser`, `legal` masuk Tahap B
  (non-seller) — sweep kelas saja, tanpa sentuh logika guard admin.
- **N6 (angka kanonik)**: **nol test Vitest baru** — computed-style & smoke
  sweep = Playwright (spec baru `tests/g8f2-sweep.spec.ts`, tidak masuk angka
  Vitest); cek sisa token = **skrip evidence** `scripts/cek-token-g8f2.mjs`
  (bukan test). pgTAP `Files=29, Tests=879` tetap · Vitest `491` tetap.
- **N7 (peta kelas desain→aplikasi)**: kelas desain `text-text-secondary` =
  token aplikasi `text-secondary` (nilai identik #667085); `font-label-*`
  + `text-label-*` sudah ada di `@theme` (G8f-1); `bg-status-warning/15` &
  `bg-surface-container-low/70` = alpha modifier → assert prefix oklab
  (#117-4b); `rounded-2xl`/`rounded-xl`/`rounded-full` ikut desain; ikon
  tetap Lucide (bentuk/posisi ikut Stitch, N1 G8f-1).
- **N8 (routing tertulis — catatan arsitek GATE PLAN)**: routing GLM penuh
  ACC founder VIA QUESTION TOOL — **HASIL (10 Des 2026): "ACC + mulai
  eksekusi" + routing "GLM penuh"** (dua jawaban question tool; dikutip
  eksplisit — sop/MODEL-ROUTING.md = ruling founder, tidak boleh hanya di
  chat; LESSONS saat laporan memakai kutipan ini).
- **N9 (urutan penutup Tahap C — catatan arsitek)**: `cek-token-g8f2.mjs`
  hasil **0 di 31 file dibuktikan + arsip output SEBELUM** `@theme`
  membersihkan 7 token lama — mencegah menghapus token yang masih dipakai
  (build gagal = terlambat mengetahui).
- **N10 (tag hanya setelah tahap hijau penuh — catatan arsitek)**: sweep
  serial per commit = visual (risiko rendah), tapi **tag produksi per tahap
  DILARANG sebelum regresi penuh + kuitansi print + CEK26 hijau** (T7/T12/
  T14); dilarang men-tag per-commit tengah tahap.

## Peta ukuran sweep (hasil grep SEMUA routes — penetapan Q1-2)

| Kelompok | File (baris) | Token lama | Catatan |
|---|---|---|---|
| **Tahap A seller** | orders-detail (1221) 90 · settings (1047) 72 · home (364) 44 · orders (315) 26 · paste-confirm (587) 34 · stock (321) 33 · orders-new (477) 28 · products (251) 22 · paste (377) 22 · product-form (731) 20 · customers-detail (298) 21 · stock-adjust (288) 17 · customers (238) 15 | **444** | 13 file ≈6.055 baris |
| **Tahap B publik/auth/admin** | transaction (724) 62 · onboarding (781) 44 · katalog-toko (362) 16 · admin-parser (134) 24 · admin-billing (158) 17 · auth (265) 11 · mulai (69) 7 · auth-callback (95) 4 · legal (69) 6 · share (88) 3 | **194** | 10 file ≈2.785 baris |
| **Tahap C sisa Keuangan-lama** | tab-arus-kas (494) 1 · reports-cashflow (80) 6 · reports-receivables (99) 6 · reports-pnl (61) 4 · reports-daily (1609) 1 (+2 uppercase) | **18** | 6 file — kelas di file route saja (N4) |
| **TOTAL** | 31 file routes | **656** | uppercase kambuh 10 · label-md terpasang 51 (sisa 0029) |

Rincian per pola: text-ink 178 · text-muted 226 · status-lama 106 ·
bg-background 24 · primary-soft 21 · bg-muted 1 (sumber:
`ukuran-sweep.json`).

## Task berurutan (urutan beku)

> Satu task satu commit `g8f-2: T<n>`; setiap commit sweep → `pnpm lint +
> typecheck + build + check:mojibake` hijau + smoke fungsi halaman ts. di
> staging CI. Tahap A berjalan SEKARANG (sesi ini); Tahap B+C pasca-checkpoint
> (sesi berikutnya, plan ini tetap kontrak; GATE tambahan bila membengkak).

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 0 | STEP 0 + plan ini (evidence prep-visual: paritas 8/8 + updateTime + ukuran 31 file + 16 PNG + sampel desain + 5 skrip) | riset+evidence | `docs/evidence/g8f2/prep-visual/*` · `scripts/paritas-g8f2.mjs` · `ukuran-sweep-g8f2.mjs` · `render-desain-g8f2.mjs` · `sampel-desain-g8f2.mjs` · `tarik-baris-g8f2.mjs` | [x] |
| 1 | **N2 routing ACC via question tool** | gate | — | [x] |
| 2 | **T1 RED Tahap A** — spec baru `tests/g8f2-sweep.spec.ts` (GS1–GS8 computed Beranda/Pesanan/Produk/Pengaturan/Paste + fungsi ringan per halaman) dijalankan **SEBELUM T3 di-push** vs bundle pra-sweep live (CEK0 = hash bundle == pra-sweep; nilai lama eksak dicatat) + skrip `scripts/cek-token-g8f2.mjs` (baseline 444 Tahap A) + arship red-run | test | `tests/g8f2-sweep.spec.ts` · `scripts/cek-token-g8f2.mjs` · `docs/evidence/g8f2/red-run/` | [x] |
| 3 | **T2 sweep Beranda** — home.tsx (peta N3 + nilai desain §Peta token; hero bg-surface + CTA bg-surface text-primary-container label-lg; heading on-surface label-lg; badge angka bg-status-danger text-on-primary) → CI hijau → commit | UI | `apps/web/src/routes/home.tsx` | [x] |
| 4 | **T3 sweep Pesanan** — orders.tsx · orders-detail.tsx · orders-new.tsx (tab lane bg-surface text-on-surface-variant label-md + count chip bg-surface-container text-primary; badge status text-status-* label-sm; kartu rounded-xl shadow-sm; stepper ala detail) → CI hijau → commit | UI | 3 file routes | [x] |
| 5 | **T4 sweep Produk & Stok** — products.tsx · product-form.tsx · stock.tsx · stock-adjust.tsx (chip stok bg-surface text-status-* + dot; kartu rounded-xl p-space-lg; label-md) → CI hijau → commit | UI | 4 file routes | [x] |
| 6 | **T5 sweep Pengaturan** — settings.tsx (kartu rounded-2xl surface + chip status dot bg-status-success; chip "Aktif" bg-primary-container text-on-primary label-sm; label-md) → CI hijau → commit | UI | `settings.tsx` | [x] |
| 7 | **T6 sweep Smart Paste + Pelanggan** — paste.tsx · paste-confirm.tsx (textarea bg-background focus:bg-surface; chip Cocok bg-secondary-container text-status-success; CTA) · customers.tsx · customers-detail.tsx (peta N3 pola kelola_pesanan — N1) → CI hijau → commit | UI | 4 file routes | [x] |
| 8 | **T7 smoke HIJAU Tahap A + regresi staging** — g8f2-sweep GS hijau (computed eksak) + smoke fungsi 6 halaman + regresi penuh `--workers=1` (beranda · order-stitch · pengaturan · m8-t10 · katalog · m8 · m8-p1 · legal · billing) + kuitansi print + CEK26 halaman publik + `cek-token-g8f2.mjs` Tahap A = 0 + BEFORE/AFTER capture per halaman + `hasil-staging.json` | ops | `docs/evidence/g8f2/staging/` | [x] |
| 9 | **T8 produksi Tahap A** — dispatch `Production` (`gh workflow run Production --ref main`) → **approval founder** → health + smoke produksi + regresi → **tag `g8f-2-production-v1` SEBELUM docs (#75)** → docs Tahap A (AGENTS status + LESSONS + plan deviasi + verify-manual-founder.md) | ops+docs | tag · `docs/evidence/g8f2/produksi/` | [x] |
| 10 | **T9 RED Tahap B** (pasca-checkpoint 19 Des) — GS9–GS14 computed katalog//t//auth + baseline cek-token 194 | test | spec yang sama · `docs/evidence/g8f2/red-run-b/` | [x] |
| 11 | **T10 sweep publik** — katalog-toko.tsx · transaction.tsx (strip bg-surface-container-low/70; CTA bg-primary text-on-primary active:bg-primary-container; chip kurir bg-secondary-container text-on-secondary-container uppercase DESAIN EKSAK N3; stepper; **buyer readability tidak boleh turun**) → CI + smoke katalog/m8 → commit | UI | 2 file routes | [x] |
| 12 | **T11 sweep auth/admin/legal** — auth.tsx · auth-callback.tsx · onboarding.tsx (7 label-md sudah ada — lanjutkan) · mulai.tsx · share.tsx · admin-billing.tsx · admin-parser.tsx · legal.tsx (peta N3; tanpa sentuh guard admin) → CI + smoke legal/billing/g1 → commit | UI | 8 file routes | [x] |
| 13 | **T12 produksi Tahap B** — staging smoke + produksi + **tag `g8f-2-production-v2`** sebelum docs + docs Tahap B | ops+docs | tag · `docs/evidence/g8f2/produksi-b/` | [x] |
| 14 | **T13 sweep Tahap C** — sisa `tab-*/reports-*` (18; kelas di file route saja, N4) + **hapus 7 token lama dari `@theme`** (primary-soft, ink, muted, success, warning, danger, info — N3 G8f-1) + `cek-token-g8f2.mjs` = **0 di semua 31 file** + grep `@theme` = 7 token absen — **N9: arsip bukti 0 SEBELUM menghapus token** | CSS | `apps/web/src/index.css` + 6 file routes | [ ] |
| 15 | **T14 produksi Tahap C + penutup** — regresi penuh (18 suite) + staging + produksi + **tag `g8f-2-production-v3`** + **SSoT changelog v2.7 "sweep selesai"** + LESSONS + AGENTS + ROADMAP + review /ecc-review + laporan | ops+docs | tag · `docs/evidence/g8f2/produksi-c/` | [ ] |

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

Semua = smoke **computed-style** (Playwright `getComputedStyle`, kebab-case;
oklab prefix untuk alpha modifier; teks toLowerCase) — nilai dari
`design-tokens.json` + kutip FILE (entity eksak; bukti
`sampel-desain.json`/`sampel-desain-baris.json`). RED = dijalankan vs bundle
pra-sweep SEBELUM T2 di-push (#115-1) — nilai lama eksak dicatat dari run.
pgTAP `Files=29, Tests=879` tetap · Vitest `491` tetap (N6).

| # | Test | Fixture (sumber dok) | Assert | RED proof | File |
|---|---|---|---|---|---|
| GS1 | Beranda CTA Smart Paste | `beranda_operasional/code.html:104` `bg-surface text-primary-container font-label-lg text-label-lg rounded-xl` | CTA `[data-cta-paste]`/role button "Tempel Chat Sekarang": `backgroundColor = rgb(255, 255, 255)` (surface); `color = rgb(15, 118, 110)` (primary-container); `fontSize = 15px` + `fontWeight = 600` (label-lg); `borderRadius ≈ 12px` (rounded-xl) | RED vs bundle pra-sweep: bg lama `rgb(247, 248, 250)`/primary #0f766e beda kombinasi + fontSize lama ≠15px → FAIL | g8f2-sweep.spec.ts |
| GS2 | Beranda hero label | `code.html:32` `font-label-md text-label-md text-text-secondary`; hero `code.html:24` `bg-surface rounded-2xl shadow-sm` | label "Penjualan Hari Ini" `color = rgb(102, 112, 133)` (text-secondary); kartu hero `backgroundColor = rgb(255, 255, 255)`; `fontSize = 13px` (label-md) | RED: nilai lama (text-muted nilai sama tapi class ≠; angka hero kelas teks lama ≠ currency/label skala) → FAIL pada fontSize/kelas | g8f2-sweep |
| GS3 | Beranda heading Perlu Ditangani | `code.html:136` `font-label-lg text-label-lg text-on-surface` | heading `color = rgb(18, 28, 38)` (on-surface); `fontSize = 15px` + `fontWeight = 600` | RED: heading lama text-ink → kelas beda; font skala lama ≠ | g8f2-sweep |
| GS4 | Beranda badge angka | `code.html:136` `rounded-full bg-status-danger text-on-primary font-label-sm text-[10px] font-bold` | badge count `backgroundColor = rgb(220, 38, 38)` (status-danger); `color = rgb(255, 255, 255)` (on-primary) | RED: badge lama bg-danger (nilai sama #DC2626) TAPI kelas text lama ≠ on-primary → assert color gagal bila kelas tak diganti (on-primary belum ada di kelas lama) → FAIL | g8f2-sweep |
| GS5 | Pesanan tab lane nonaktif | `kelola_pesanan/code.html:43` `bg-surface text-on-surface-variant font-label-md text-label-md rounded-full shadow-sm` | chip lane nonaktif `backgroundColor = rgb(255, 255, 255)`; `color = rgb(62, 73, 71)` (on-surface-variant); `fontSize = 13px` + `fontWeight = 500` (label-md) | RED: tab lama bg-background/text-muted → bg & fontWeight beda → FAIL | g8f2-sweep |
| GS6 | Pesanan badge Lunas | `code.html:297` `text-status-success font-label-sm text-label-sm` | badge `color = rgb(21, 128, 61)` (status-success); `fontSize = 11px` + `fontWeight = 600` (label-sm) | RED: kelas text-success lama (nilai sama) — FAIL pada fontSize/weight skala | g8f2-sweep |
| GS7 | Pesanan chip count | `code.html:45` `rounded-full bg-surface-container text-primary font-label-sm text-[10px] font-bold` | count chip `backgroundColor = rgb(228, 239, 253)` (surface-container); `color = rgb(0, 92, 85)` (primary) | RED: count chip lama bg-primary-soft (#ccfbf1) → bg BEDA → FAIL | g8f2-sweep |
| GS8 | Produk chip stok menipis | `produk_stok/code.html:92` `bg-surface text-status-warning font-label-md text-label-md shadow-sm` + dot `bg-status-warning` | chip `backgroundColor = rgb(255, 255, 255)`; `color = rgb(217, 119, 6)` (status-warning); dot sama; `fontSize = 13px`/500 | RED: chip lama bg-primary-soft/kombinasi lama → FAIL | g8f2-sweep |
| GS9 | Pengaturan chip paket "Aktif" | `pengaturan_usaha/code.html:99` `rounded-full bg-primary-container text-on-primary font-label-sm text-[10px] font-semibold` | chip `backgroundColor = rgb(15, 118, 110)` (primary-container); `color = rgb(255, 255, 255)` (on-primary) | RED: chip lama text-primary-soft/putih → FAIL color | g8f2-sweep |
| GS10 | Paste chip "Cocok" | `smart_paste_whatsapp/code.html:138` `rounded bg-secondary-container text-status-success font-label-sm text-[10px] shrink-0 font-semibold` | chip `backgroundColor = rgb(189, 236, 226)` (secondary-container); `color = rgb(21, 128, 61)` | RED: chip lama bg-primary-soft → FAIL | g8f2-sweep |
| GS11 | Katalog CTA "Pesan via WA" | `katalog_produk_publik/code.html:123` `rounded-lg bg-primary text-on-primary font-label-md text-label-md active:bg-primary-container shadow-sm` | CTA `backgroundColor = rgb(0, 92, 85)` (primary); `color = rgb(255, 255, 255)` (on-primary); `fontSize = 13px` (label-md) | RED: CTA katalog lama bg-primary-soft → bg #ccfbf1 ≠ → FAIL | g8f2-sweep |
| GS12 | Katalog strip status | `code.html:118` `px-space-md py-2.5 bg-surface-container-low/70` | strip `backgroundColor` **prefix oklab** + anggota ≈ `rgb(237, 244, 255)` (surface-container-low, alpha 0,7) (#117-4b) | RED: strip lama bg-background → FAIL | g8f2-sweep |
| GS13 | /t/ chip kurir | `pelacakan_pesanan_pembeli/code.html` `bg-secondary-container text-on-secondary-container px-2.5 py-1 rounded-full font-label-sm text-label-sm uppercase font-semibold` (uppercase DESAIN EKSAK — N3) | chip `backgroundColor = rgb(189, 236, 226)`; `color = rgb(65, 108, 101)` (on-secondary-container); assert TEKS toLowerCase | RED: chip lama bg-primary-soft/text-ink → FAIL | g8f2-sweep |
| GS14 | /t/ stepper/kartu status | `code.html` `bg-primary-container text-on-primary` (dot aktif) + `bg-surface-container-low rounded-lg p-3 text-on-surface` | elemen status aktif `backgroundColor = rgb(15, 118, 110)`; `color = rgb(255, 255, 255)` | RED: stepper lama warna lain → FAIL | g8f2-sweep |

> GS1–GS8 = Tahap A (T1 RED); GS9–GS10 ikut Tahap A (Pengaturan/Paste); GS11–GS14
> = Tahap B (T9 RED). assert dijalankan di staging; produksi rerun saat T8/T12.

**Test pendukung (regresi, bukan RED)**: smoke fungsi 6 halaman Tahap A
(buka + interaksi kunci: Beranda nav/Cek Stok, Pesanan tab+pencarian, Produk
form/stock, Pengaturan kartu, Paste tempel, Pelanggan daftar) + **regresi
penuh `--workers=1`**: beranda · order-stitch · pengaturan · m8-t10 · katalog
(22 CEK) · m8 · m8-p1 · legal · billing (+ g8 42 CEK; + ui-quickwins/profil/
qris/g1/launch-gate/pwa/m8-sisa/katalog-pelacakan bila menyentuh area ts.);
kuitansi print M8 (`page.pdf`); CEK26 halaman publik tanpa bukti-seller;
`check:mojibake`; `cek-token-g8f2.mjs` per tahap = 0.

**Edge/kejujuran**: (a) halaman tanpa layar eksak (customers — N1) = assert
pola bersama saja; (b) uppercase ikut desain eksak (N3); (c) guard
empty-state: elemen state-kosong (ikon bukti dsb.) hanya muncul bila terisi
(#117-7) → goto kembali + guard count; (d) mock/dummy: tidak ada — semua
assert computed dari desain aset nyata.

## Lane & kepemilikan berkas

Satu penulis semua lane (seri tunggal — pola G8f-1/0029; routing = N2 ACC).

| Lane | Agent (routing ACC N2) | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Sweep UI routes | GLM 5.3 Flash (usul) | file route yang disebut per task SAJA | SERIAL (T2→T6, T10→T11, T13) | lint/typecheck/build/mojibake + smoke fungsi |
| Smoke RED/computed | GLM 5.3 Flash | `tests/g8f2-sweep.spec.ts` · `scripts/cek-token-g8f2.mjs` | serial (SEBELUM sweep di-push) | log red-run tersimpan |
| CSS token (T13 saja) | GLM 5.3 Flash | `apps/web/src/index.css` | serial, SETELAH semua file ter-sweep | build + grep 0 |
| Evidence/docs | GLM 5.3 Flash | `docs/evidence/g8f2/*` · LESSONS · AGENTS · SSoT (Tahap C) · plan | paralel-aman | review |

**TERLARANG (nol)**: migrasi/RPC/jurnal/RLS/money.ts/parser/worker/`vite.config.ts`/`auth.tsx` (logika)/`main.tsx`/routing/enum/LaporanShell/komponen shared
(components/*)/`index.html`/wrangler/.github. Desain Stitch TIDAK di-edit MCP
(desain beku — paritas 8/8).

## Definition of Done

- [ ] pgTAP **tetap 879** · Vitest **tetap 491** (dari log CI — nol logika/DB).
- [ ] Computed-style **RED dulu per tahap** (red-run vs bundle pra-sweep;
      bukti CEK0 + log; nilai lama eksak tercatat) → HIJAU.
- [ ] `cek-token-g8f2.mjs`: Tahap A = 0 pada 13 file → Tahap B = 0 pada 10 file
      → Tahap C = 0 pada SEMUA 31 file + 7 token lama absen dari `@theme`.
- [ ] Regresi penuh `--workers=1` per tahap + kuitansi print + halaman publik
      (CEK26) + `check:mojibake` hijau.
- [ ] Verify manual founder ≤24 jam per tahap (incognito + refresh ×2;
      checklist V tersimpan).
- [ ] Review MERGE (CEK1–CEK10; area terlarang nol — `git diff --name-only`
      pola eksplisit).
- [ ] Evidence `docs/evidence/g8f2/` kanonik (#101) + provenance (CI run,
      bundle hash, Worker Version ID, rollback, tag) + mask PII.
- [ ] Tag per tahap SEBELUM docs (#75) **dan hanya SETELAH tahap hijau penuh**
      (N10: regresi penuh + kuitansi + CEK26 dulu); Tahap A merge ≤14 Des
      (soak ≥2 hari); SSoT changelog v2.7 di Tahap C; status AGENTS/LESSONS
      per tahap; **routing ACC (N8) dikutip tertulis di plan + LESSONS**.

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Drift visual global N2 (nilai token sudah dipetakan sejak G8f-1) | sweep hanya ganti KELAS; dinyatakan jujur di AFTER; verify founder |
| Volume besar (656/31 file) → membengkak | pecah per halaman (T2–T6) / 2-commit; **GATE tambahan bila membengkak**; satu halaman satu commit |
| Sweep memaksa logika JS / edit komponen shared | **STOP condition** — berhenti, tanya founder (Q5) |
| Halaman publik (katalog//t/) keterbacaan buyer turun | regresi katalog 22 CEK + m8 suite + GS11–GS14 computed; buyer readability eksplisit |
| Kuitansi print / print CSS rusak | regresi m8 + `page.pdf` |
| RED-overtake (#115-1) | T1 RED dijalankan vs bundle pra-sweep SEBELUM T2 di-push (CEK0 hash) |
| Typo token/class | computed-style assert eksak + smoke fungsi + build/typecheck |
| Mojibake (#84/#90-3) | edit tool saja + `check:mojibake` |
| CF cache edge menyajikan bundle lama (#96/#118-7) | CEK0 hash + cache-buster `goto` + tunggu TTL |
| Halaman belum sweep terlihat "berubah sendiri" (nilai token) | urutan Tahap A dulu (halaman harian); Tahap B+C menyusul; catat di verify checklist |
| Rollback | `git revert` commit sweep + redeploy CI (Q2); nol DB |

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **T1 — GS6 locator diperbaiki 2×** saat RED run: `data-slot="badge"` tidak ada
  (Badge shadcn tanpa data-slot) lalu fallback locator terkunci sebelum data
  order ter-load → final = filter teks eksak `^Lunas$` + re-pilih setelah poll
  (badge "Lunas" bg-primary-soft #ccfbf1 = nilai lama tercatat).
- **T2/T7 — GS1 selector `[data-cta-paste]`**: desain menempatkan tombol putih
  "Tempel Chat Sekarang" DALAM kartu hijau (code.html:104) → Link = kartu
  `bg-primary-container` + span tombol putih ber-`data-cta-paste` (tanpa
  menambah fungsi; badge "AI Instan" terlarang tetap tidak diimplement).
- **T7 — BUG warna teks sekunder (temuan computed HIJAU pertama)**: kelas
  `text-secondary` di Tailwind v4 = token Stitch `secondary #3b665f`, BUKAN
  muted #667085 (`--color-text-secondary`); desain eksak memakai
  `text-text-secondary` → 186 pemakaian diganti word-boundary di 13 file
  (commit T7b). Pelajaran: pemetaan N3 harfiah "text-muted→text-secondary"
  SALAH untuk Tailwind v4 token Stitch — yang benar = nama kelas desain eksak.
- **T7 — skala tidak di-assert pada GS4/GS9/GS10-fontSize**: desain eksak
  memuat `font-label-sm` + `text-[10px]` sekaligus (dua utility font-size;
  urutan CSS ambigu bahkan di desain sendiri) → assert bg/color saja,
  dinyatakan jujur.
- **T7 — badge pembayaran "Lunas" → span kelas lokal** (desain kelola:297
  teks status-success transparan); komponen shared `Badge` TIDAK disentuh.
- **T7 — regresi run pertama 3 gagal = env kurang** (SMOKE_LOGO_PNG /
  SMOKE_STATE / SMOKE_SERVICE_ROLE — billing timeout karena admin seed gagal
  tanpa service-role) — rerun env lengkap PASSED; bukan regresi sweep.
- **T7 — cek-token pengecualian terdokumentasi**: baris
  `bg-background p-space-sm` (textarea Smart Paste) = desain eksak
  smart_paste code.html:44 — token Stitch sah, tidak dihitung sisa lama.
- **T7 — BEFORE visual tidak di-capture terpisah**: bukti pra-sweep = RED run
  computed values + prep-visual render desain (jujur).
- **T9 — RED Tahap B slug+token dinamis**: katalog/buyer butuh slug aktif &
  share_token → diambil via REST jwt (scope business_id #118-5); token MASKED
  di evidence; urutan status dipilih (DIKIRIM→…→fallback) untuk GS13/GS14.
- **T12 — GS14 locator diperbaiki setelah sweep**: dot dalam badge jadi
  `bg-on-primary` sehingga locator `span.bg-primary` basi → assert pindah ke
  badge `size-6` = rgb(15,118,110) desain eksak (RED dot #005c55 tetap valid —
  seluruh kelompok stepper berubah warna).
- **T12 — 2× run produksi dibatalkan oleh lint skrip evidence** (no-undef
  capture-g8f2; unused `ref` capture-g8f2-b) — fix dulu, dispatch ulang
  (run `48695089164` → `48696964019`); bukan kode sweep.

## BACKLOG (temuan sesi ini yang di luar scope — tanpa ACC tidak dibuka)

- **G8g**: swap ikon Material Symbols ↔ Lucide 1:1 (N1 G8f-1).
- Elemen desain terlarang yang muncul di layar acuan (Jadwal Jasa, badge notif
  berangka, kuota AI "38/100", Mode Operasional, Multi-User/Paket Business,
  Otomasi Stok, Ekspedisi matrix, Pustaka Template, Cadangan Cloud, Estimasi
  Tiba, rating, keranjang) = tetap ROADMAP L2 Track C/FITUR-BARU — tidak di-sweep.
- Polish pasca-sweep (empty-state visual, micro-interaction) → catat saat T7/T12.
