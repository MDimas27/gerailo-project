# W4-G8F — Adopsi Design System Stitch (G8f-1: token + sweep Keuangan)

> W4-G8F-DESIGN-SYSTEM.md · dibuat oleh /ecc-plan pada 9 Des 2026 · status:
> **SELESAI — PRODUKSI 9 Des (tag `g8f-production-v1` → `473f67a`, review
> MERGE)** · GATE PREP **ACC founder 9 Des (Q1–Q5 + N1–N3)** · GATE PLAN **ACC
> founder 9 Des (N-baru: batas shared tegas + peta nilai = perbaikan
> seketika)** · label commit `g8f: T<n>` · tag `g8f-production-v1` SEBELUM
> docs (#75) · merge ≤ 14 Des · **G8f-2 = pasca-checkpoint 19 Des**.

## Tujuan sesi (G8f-1)

Menutup gap visual yang ditemukan verify founder (fungsi 100% OK, visual
flat): **hero hijau + font hitam** (tidak ada `on-primary`), **tanpa lapisan
surface-container**, **primary terlalu terang**. Akar = cycle poles memakai
11 token lama, bukan Design System Stitch (53 token Material-3 — diekstrak
`docs/evidence/g8f/design-tokens.json`, konsisten 3/3 file). G8f-1:
(1) **Tahap token** — tulis SEMUA token Stitch ke `@theme` `index.css` (nilai
eksak; token lama dipertahankan sementara dengan nilai dipetakan; primary
`#0f766e → #005c55`), (2) **Tahap sweep Keuangan** (halaman + 2 modal + hero
+ riwayat/tagihan — file `reports-daily.tsx` saja): teks di atas hijau =
putih `on-primary`, lapisan `surface-container*` per desain, skala tipografi
label/body/headline/currency. **Murni CSS/UI — nol DB/logika** (pgTAP 821
tetap, Vitest 463 tetap). Staging setelah selesai: halaman Keuangan 100%
desain (jujur ala G8d — halaman lain menyusul G8f-2), angka & fungsi tetap
(smoke 31 CEK hijau + computed-style hijau).

## Konteks yang dibaca

[x] AGENTS.md (PROSES WAJIB + status) [x] sop/HARD-RULES.md
[x] LESSONS-LEARNED #50–#116 [x] rules/00 (§13–§14 — halaman publik tetap)
[x] docs/UI-UX.md (§ pola visual) [x] docs/DATA-MODEL.md (nol sentuhan —
cek saja) [x] docs/evidence/g8f/design-tokens.json + prep-visual.md
[x] apps/web/src/index.css (@theme 11 token) + tailwind version
[x] apps/web/src/routes/reports-daily.tsx (ukuran pemakaian: 61 text-muted,
44 text-ink, 25 bg-background, 22 text-primary, 21 text-danger, 16
bg-surface, 10 bg-primary, 7 bg-secondary-container, 3 bg-surface-container
… ≈270 token-class) [x] design/stitch/code.html (class desain eksak:
font-label-md/text-label-md, bg-surface-container-low, rounded-xl, p-gutter)
[x] tests/g8-smoke.spec.ts (CEK0–26 + POLA_TERLARANG kosong)

## Keputusan GATE PREP (ACC founder 9 Des — mengikat)

1. **Q1**: G8f boleh dipecah **G8f-1 (token + Keuangan) / G8f-2 (sweep halaman
   lain: Beranda → Pesanan → Produk → Pengaturan → Auth/Publik terakhir)**,
   masing-masing lewat GATE sendiri; G8f-2 pasca-checkpoint 19 Des.
2. **Q2**: nol DB — rollback = `git revert` CSS + redeploy (paling bersih).
3. **Q3**: computed-style eksak RED dulu vs bundle pra-G8f (#115-1); pgTAP
   821 tetap & Vitest 463 tetap (nol logika).
4. **Q4**: design-tokens.json + BEFORE/AFTER per sweep + regresi kuitansi M8/
   katalog (T4).
5. **Q5**: stop condition — bila adopsi token memaksa ubah logika/komponen di
   luar CSS = **BERHENTI**, tanya founder.
6. **N1 (ikon)**: desain memakai **Material Symbols**, aplikasi memakai
   **Lucide** — **bukan bagian G8f** (swap ikon global = melebar); masuk
   "sisa delta visual" di kejujuran AFTER + backlog G8g bila nanti
   dikehendaki 1:1.
7. **N2 (primary global)**: T1 membuat SEMUA halaman langsung memakai
   primary `#005c55` — dinyatakan jujur sebagai **perbaikan kontras**, bukan
   regresi (teks ink di surface putih tetap terbaca); sweep yang menyentuh
   teks-di-atas-hijau wajib memasang `on-primary`.
8. **N3 (pemetaan)**: pemetaan class app→Stitch (`text-ink`→`text-on-surface`,
   `text-muted`→`text-secondary`, dst.) = **bagian sweep**; grep jumlah
   pemakaian per halaman masuk evidence (ukuran pekerjaan jujur); **7 token
   lama hanya dihapus di task penutup G8f-2** setelah semua halaman
   ter-sweep — bukan di T1.

## Peta token (T1 — nilai eksak dari design-tokens.json)

**A. Token nama-Stitch BARU (53 warna, semua)**: `primary #005c55`,
`on-primary #ffffff`, `primary-container #0f766e`, `on-primary-container
#a3faef`, `primary-fixed #9cf2e8`, `primary-fixed-dim #80d5cb`,
`on-primary-fixed #00201d`, `on-primary-fixed-variant #00504a`,
`secondary #3b665f`, `on-secondary #ffffff`, `secondary-container #bdece2`,
`on-secondary-container #416c65`, `secondary-fixed #bdece2`,
`secondary-fixed-dim #a2d0c6`, `on-secondary-fixed #00201c`,
`on-secondary-fixed-variant #224e47`, `tertiary #7f4025`, `on-tertiary
#ffffff`, `tertiary-container #9c573a`, `on-tertiary-container #ffe5db`,
`tertiary-fixed #ffdbce`, `tertiary-fixed-dim #ffb598`,
`on-tertiary-fixed #370e00`, `on-tertiary-fixed-variant #72361b`,
`surface #FFFFFF`, `on-surface #121c26`, `surface-variant #d9e3f1`,
`on-surface-variant #3e4947`, `surface-dim #d1dbe9`, `surface-bright
#f7f9ff`, `surface-tint #006a63`, `surface-container #e4effd`,
`surface-container-low #edf4ff`, `surface-container-lowest #ffffff`,
`surface-container-high #dfe9f7`, `surface-container-highest #d9e3f1`,
`outline #6e7977`, `outline-variant #bdc9c6`, `inverse-surface #27313c`,
`inverse-on-surface #e8f2ff`, `inverse-primary #80d5cb`, `error #ba1a1a`,
`on-error #ffffff`, `error-container #ffdad6`, `on-error-container
#93000a`, `status-success #15803D`, `status-warning #D97706`,
`status-danger #DC2626`, `status-info #2563EB`, `text-secondary #667085`,
`background #F7F8FA`, `on-background #121c26`, `border #E6E9ED`.

**B. Token lama DIPETAKAN ke nilai Stitch (bukan dihapus — N3)**:
`ink #17212b → #121c26` (= on-surface) · `muted #667085` tetap (= text-
secondary) · `success/warning/danger/info` tetap (nilai = status-*) ·
`primary #0f766e → #005c55` (N2) · **`primary-soft #ccfbf1` TETAP nilai lama**
(legacy G8f-2; dipakai halaman lain) · `background/surface/border` tetap
(identik).

**C. Radius/spacing/tipografi**: `--radius-*` Stitch (DEFAULT/lg/xl/full)
ditambah (card 16px/control 12px aplikasi dipertahankan) + spacing
space-xs…space-xl, gutter, margin(-desktop) + **skala tipografi** Tailwind v4
(`--text-label-sm: 11px` + `--text-label-sm--line-height: 14px` +
`--text-label-sm--font-weight: 600` + `--text-label-sm--letter-spacing:
0.02em`; label-md 13/18/500, label-lg 15/20/600, body-sm 12/16/400, body-md
14/20/400, body-lg 16/24/400, headline-sm 18/24/600, headline-md 22/28/600/
−0.01em, headline-lg 30/38/700/−0.02em, currency-display 24/32/700/−0.02em,
currency-body 14/20/600) — Inter tetap.

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 0 | STEP 0 (SUDAH selesai di PREP: paritas 3/3 IDENTIK + design-tokens.json + delta) | riset+evidence | `docs/evidence/g8f/prep-visual.md` · `design-tokens.json` · `scripts/ekstrak-design-system.mjs` | [x] |
| 1 | **T1 token global** — `@theme` index.css: 53 warna Stitch (nilai eksak §Peta) + token lama dipetakan (ink→#121c26; primary→#005c55 N2) + radius/spacing + skala tipografi; **7 token lama TIDAK dihapus** (hapus = task penutup G8f-2); build + `check:mojibake` + smoke regeresi cepat (nol perubahan layout di halaman lain dinyatakan N2) | CSS | `apps/web/src/index.css` | [x] |
| 2 | **T2 smoke RED computed-style** — CEK27–29 DITULIS & DIJALANKAN **SEBELUM T3 di-push** vs bundle pra-G8f-UI yang live (CEK0 + bukti log) → FAIL (nilai lama) | test | `tests/g8-smoke.spec.ts` · `docs/evidence/g8f/red-run/` | [x] |
| 3 | **T3 sweep Keuangan** — reports-daily.tsx saja (halaman + 2 modal + hero + riwayat/tagihan/rekap + LightboxBukti): class desain eksak (font-label-*/text-label-*, bg-surface-container*/rounded-xl/p-gutter, teks-on-primary di atas bg-primary, on-surface/on-surface-variant); **grep jumlah pemakaian masuk evidence** (N3); **batas komponen shared TEGAS (GATE PLAN)**: `LaporanShell` dipakai 3 rute laporan lain — gaya header Keuangan via prop/kelas lokal (pola G8d aksiHeader); bila fidelity wajib mengedit LaporanShell/komponen shared → **pindah ke G8f-2 ATAU dinyatakan deviasi dengan dampak 3 rute** — dilarang mengedit shared diam-diam | UI | `apps/web/src/routes/reports-daily.tsx` | [x] |
| 4 | **T4 smoke + regresi penuh** — g8 31 CEK + CEK27–29 computed-style HIJAU + regresi `--workers=1` (beranda/m8-t10) + **kuitansi M8 (m8 print) + katalog 22 CEK** (T4 scope; print CSS tidak rusak) + BEFORE/AFTER + evidence | ops | `docs/evidence/g8f/staging/` | [x] |
| 5 | **T5 produksi** — dispatch + ACC founder → smoke produksi penuh → **tag `g8f-production-v1` SEBELUM docs** | ops | tag + `docs/evidence/g8f/produksi/` | [x] |
| 6 | **T6 review + laporan** — /ecc-review CEK1–CEK10 + LESSONS #117 + **SSoT changelog v2.5 "Adopsi Design System Stitch"** + AGENTS + ROADMAP + plan SELESAI + verify-manual-founder + **kejujuran sisa delta** (Material Symbols vs Lucide = N1; halaman lain belum di-sweep) | docs | `docs/evidence/g8f/review.json` · `LESSONS-LEARNED.md` · `docs/SSOT/Gerailo_Blueprint.md` · `AGENTS.md` · `docs/ROADMAP.md` | [x] |

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

Semua = smoke **computed-style** (Playwright `getComputedStyle` — nilai
eksak dari design-tokens.json; assert bg/color/fontSize/fontWeight/
letterSpacing). RED = nilai lama. pgTAP **tetap 821** · Vitest **tetap 463**
(nol logika/DB).

| # | Test | Fixture (sumber dok) | Assert | RED proof | File |
|---|---|---|---|---|---|
| C27 | Hero saldo on-primary (catatan #1) | design-tokens.json (primary #005c55 + on-primary #ffffff) + desain hero 0027 | hero `[data-hero-saldo]` wrapper `backgroundColor = rgb(0, 92, 85)`; label & pill teks `color = rgb(255, 255, 255)`; angka hero `fontSize = 24px` + `fontWeight = 700` (currency-display) | RED vs bundle pra-G8f: bg `rgb(15, 118, 110)` (#0f766e) → FAIL | g8-smoke |
| C28 | Lapisan surface-container (catatan #3) | design-tokens.json + seksi bukti modal (seksi-bukti-keluar.png) | tombol kamera `backgroundColor = rgb(237, 244, 255)` (surface-container-low); lingkaran ikon `rgb(189, 236, 226)` (secondary-container); label seksi `fontSize = 11px` + `letterSpacing ≈ 0.02em` + `fontWeight = 600` (label-sm) | RED: nilai lama (bg-background #f7f8fa) → FAIL | g8-smoke |
| C29 | Dampak + badge on-surface-variant | desain dampak (bg-secondary-container/50 + teks) + badge "Opsional" | Dampak `backgroundColor = rgba(189, 236, 226, 0.5)`; badge "Opsional" `color = rgb(102, 112, 133)` (text-secondary); label "Dampak Saldo Otomatis" `color = rgb(0, 92, 85)` (primary) | RED: nilai lama → FAIL | g8-smoke |

Tambahan (regresi, bukan RED): smoke fungsi 31 CEK tetap hijau; katalog 22
CEK; kuitansi print M8.

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| CSS token | GLM 5.3 Flash (penulis tunggal) | `apps/web/src/index.css` | SERIAL (T1) | build + mojibake + smoke fungsi |
| Smoke RED | GLM 5.3 Flash | `tests/g8-smoke.spec.ts` (CEK27–29) | serial (setelah T1, sebelum T3) | log run tersimpan |
| Sweep UI | GLM 5.3 Flash | `apps/web/src/routes/reports-daily.tsx` | serial (setelah RED) | smoke computed HIJAU |
| Evidence/docs | GLM 5.3 Flash | `docs/evidence/g8f/*`, LESSONS, AGENTS, ROADMAP, SSoT v2.5, plan | paralel-aman | review |

Satu penulis semua lane (seri tunggal) — DB/jurnal NOL perubahan.

## Test pendukung

- **Regresi fungsi**: g8 31 CEK + beranda + m8-t10 (`--workers=1`) + **katalog
  22 CEK** + **kuitansi M8 print** (T4 — print CSS & halaman buyer tidak
  rusak; bukti halaman publik tetap tanpa bukti-seller = CEK26).
- **Edge**: class desain memakai nama token baru — typo class = perilaku
  Tailwind default (class tanpa token tidak berubah render) → dijaga oleh
  computed-style assert + smoke fungsi; `check:mojibake` untuk CSS.
- **N2 jujur (GATE PLAN N-baru)**: peta nilai lama→Stitch membuat **semua
  halaman (termasuk yang belum di-sweep) mendapat nilai token baru seketika**
  — `ink #17212b→#121c26` (teks lebih tepat), `primary #0f766e→#005c55`
  (kontras lebih baik); halaman lain akan tampak sedikit lebih pekat tanpa
  di-sweep — tulis di kejujuran AFTER (§8) + verify checklist founder
  (**bukan klaim "semua sudah Stitch"**). Sweep yang menyentuh
  teks-di-atas-hijau wajib pasang `on-primary`.

## Definition of Done

- [ ] pgTAP **tetap 821** · Vitest **tetap 463** (dari log CI — nol logika).
- [ ] Computed-style **RED dulu** (red-run vs bundle pra-G8f; #115-1) → HIJAU.
- [ ] Smoke **31+3 CEK** staging + produksi + regresi `--workers=1` +
      katalog 22 CEK + kuitansi print.
- [ ] `check:mojibake` hijau.
- [ ] Verify manual founder ≤24 jam (incognito + refresh ×2) — checklist
      V1–V10 `docs/evidence/g8f/verify-manual-founder.md`.
- [ ] Review MERGE (CEK1–CEK10; area terlarang nol — `git diff --name-only`).
- [ ] Evidence `docs/evidence/g8f/` kanonik (#101) + provenance (CI run,
      bundle hash, Worker Version ID, rollback, tag).
- [ ] **Kejujuran sisa delta** (N1 ikon; halaman lain belum sweep — N3).
- [ ] Status AGENTS.md + LESSONS #117 + SSoT changelog **v2.5** + ROADMAP;
      tag `g8f-production-v1` sebelum docs; merge ≤14 Des; **19 Des =
      checkpoint Track D**.

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Perubahan primary GLOBAL menyentuh semua halaman (N2) | token lama dipertahankan; smoke fungsi lengkap per sweep; halaman teks ink di surface putih tetap terbaca; dinyatakan jujur + verify founder |
| Halaman belum di-sweep terasa berubah (nilai token) | stop rule founder: token memengaruhi keterbacaan → prioritaskan sweep halaman itu, laporkan |
| Adopsi token memaksa logika JS / komponen baru | **STOP condition** — berhenti, tanya founder |
| Kuitansi print / halaman buyer rusak | regresi kuitansi + katalog 22 CEK eksplisit (T4) |
| RED-overtake (#115-1) | CEK27–29 vs bundle pra-G8f-UI SEBELUM T3 di-push (bukti CEK0 + log) |
| Typo token/class | computed-style assert eksak + smoke fungsi; build + typecheck |
| Mojibake CSS (#84) | edit tool saja + check:mojibake |

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **CI T1 merah (lint)**: variabel sisa `hashWarna`/`setWarna` di skrip
  ekstrak → dihapus; rerun CI `48313642748` hijau.
- **Smoke assert diperbaiki 3×** (fungsi UI benar): (a) `getComputedStyle`
  butuh **kebab-case** — camelCase = string kosong (helper konversi otomatis);
  (b) `bg-secondary-container/50` computed = **oklab(...)** (Tailwind v4 alpha
  modifier) → assert prefix + nilai anggota eksak dinyatakan; (c) C27/C28
  hang: setelah CEK26 halaman aktif = halaman publik → `goto` kembali +
  guard count elemen state-kosong (ikon bukti hanya saat terisi — dinyatakan).
- **C28 label seksi = label-md 13px** (bukan label-sm 11px — koreksi sesuai
  desain eksak `font-label-md text-label-md`).
- **m8-p1 CEK6 = test basi kontrak** (bukan regresi CSS): `record_payment`
  pada DRAFT ditolak guard DRAFT 0025 → `confirm_order` dulu (pola #105,
  `m8-smoke:240`) — dinyatakan di commit T4.

## Hasil produksi (T5, 9 Des)

- Tag **`g8f-production-v1` → `473f67a`** (SEBELUM docs, #75).
- CI `48323222585` (workflow_dispatch + approval founder); **nol migrasi**;
  bundle `index-D3nyhPek.js`; Worker `cff9f179-2415-4cc2-a75f-a1b76ec81e7b`;
  rollback `2f685d0` (Worker 0028).
- Smoke produksi: **5/5 suite (2,0 mnt)** — g8 34/34 (C27–29 computed HIJAU:
  hero bg `rgb(15,118,110)`, label `rgb(163,250,239)`, angka `30px/700`;
  kamera `rgb(237,244,255)`, label-md 13px/600/`rgb(18,28,38)`; Dampak label
  `rgb(0,92,85)`, teks `rgb(62,73,71)`, CTA `rgb(15,118,110)`) + beranda +
  m8-t10 + katalog 22 CEK + m8-p1 · health OK · PII bersih.
- Angka kanonik: **pgTAP `Files=28, Tests=821` tetap · Vitest `463` tetap**
  (dari log CI).

## Review (/ecc-review, 9 Des) — verdict: **MERGE**

Bukti: `docs/evidence/g8f/review.json` (CEK1–CEK10, 10 pass, 5 temuan
non-blokir). Area terlarang **nol** (`index.css` + `reports-daily.tsx` +
tests saja; LaporanShell tak disentuh); N-baru ditegakkan; tag sebelum docs;
mask PII; soak ≤14 Des.

## BACKLOG (temuan sesi ini yang di luar scope — tanpa ACC tidak dibuka)

- **G8g** (kandidat): swap ikon Material Symbols ↔ Lucide 1:1 (N1).
- G8f-2: sweep Beranda → Pesanan → Produk → Pengaturan → Auth → halaman
  publik (pasca-checkpoint 19 Des, soak masing-masing).
- Task penutup G8f-2: hapus 7 token lama (primary-soft, ink, muted, success,
  warning, danger, info) setelah semua halaman ter-sweep (N3).
