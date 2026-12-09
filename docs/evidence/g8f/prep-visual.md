# STEP 0 PREP — G8f Adopsi Design System Stitch (9 Des 2026)

## 1. Paritas 3 layar (FNV-1a UTF-16 dua metrik, #114-5) — HASIL: IDENTIK

| Layar | raw_len | raw_hash | teks_len | teks_hash | Status |
|---|---|---|---|---|---|
| Keuangan Sederhana | 241070 | `c4ff77e1` | 2068 | `480866a1` | **IDENTIK** |
| Catat Uang Keluar | 486938 | `222aae5f` | 1116 | `2faa69f1` | **IDENTIK** |
| Catat Uang Masuk | 230399 | `f6f855fa` | 970 | `105f937f` | **IDENTIK** |

Persis arsip 0028 STEP 0 — desain beku, **tanpa refresh in-place**. (Masuk =
aset SSoT arsip `docs/evidence/0026/prep-visual/catat_uang_masuk/code.html`,
sudah in-place di `design/stitch/` sejak 0028.)

## 2. Ekstraksi Design System (sumber: tailwind-config inline code.html)

Bukti: `docs/evidence/g8f/design-tokens.json` (skrip
`scripts/ekstrak-design-system.mjs`).

- **Sumber eksplisit**: "Design System Stitch, diekstrak dari tailwind-config
  inline code.html — designTheme MCP tidak terekspor (#104)".
- **Konsisten 3/3 file** (`konsisten_antar_file: true`) — Design System yang
  sama di keuangan, keluar, masuk.
- **53 token warna** Material-3 (termasuk `on-primary #ffffff`,
  `primary #005c55`, `primary-container #0f766e`, surface-container family
  `#e4effd/#dfe9f7/#edf4ff/#d9e3f1/#f7f9ff/#d1dbe9/#ffffff`, outline
  `#6e7977`, outline-variant, inverse-*, primary/secondary/tertiary-fixed,
  error `#ba1a1a`, error-container `#ffdad6`, on-* variants).
- **borderRadius**: DEFAULT 4px, lg 8px, xl 12px, full; **spacing**: space-xs
  4px … gutter 16px … margin-desktop 32px.
- **Font Inter SAMA** — yang berbeda = **skala tipografi**: headline-md 22px/
  28px/600/−0.01em, headline-lg 30px/38px/700/−0.02em, headline-sm 18px/24px/
  600, label-lg 15px/20px/600, label-md 13px/18px/500, label-sm 11px/14px/600/
  +0.02em, body-lg 16px/24px/400, body-md 14px/20px/400, body-sm 12px/16px/
  400, currency-display 24px/32px/700/−0.02em, currency-body 14px/20px/600.

## 3. Delta vs `apps/web/src/index.css` @theme (11 token flat)

| Aspek | Aplikasi (11 token) | Stitch (53 token) | Delta |
|---|---|---|---|
| primary | `#0f766e` (= primary-container Stitch) | **`#005c55`** | **beda nilai — diubah** |
| primary-container | ❌ absen | `#0f766e` | tambah (nilai lama dipertahankan di sini) |
| on-primary | ❌ **absen** | `#ffffff` | **tambah — teks putih di atas hijau (catatan #1)** |
| surface-container family | ❌ **absen** | 6 nilai (low/low→highest/bright/dim/tint) | **tambah — lapisan "gradasi" (catatan #3)** |
| ink / muted | `#17212b` / `#667085` | on-surface `#121c26` / text-secondary `#667085` | ink = BEDA nilai (dipetakan: ink→on-surface saat sweep); muted = identik nilai, nama beda |
| success/warning/danger/info | ada (nilai sama) | status-success/warning/danger/info (nilai sama) | nama beda — peta saat sweep |
| outline, inverse-*, *-fixed, on-* variants, error-container, secondary/tertiary family | ❌ absen | lengkap | tambah — 49 token Stitch-saja |
| background/surface/border | `#f7f8fa`/`#ffffff`/`#e6e9ed` | sama | **identik** |
| radius | card 16px / control 12px | DEFAULT/lg/xl/full | aplikasi punya 2 radius kustom — dipertahankan + tambah set Stitch |
| tipografi | Inter tanpa skala token | skala label/body/headline/currency | **tambah token skala** (bukan ganti font) |

Ringkasan angka: **7 token hanya di aplikasi** (primary-soft, ink, muted,
success, warning, danger, info — dipertahankan sementara), **49 token
Stitch-saja** (diadopsi), **1 beda nilai** (primary), **3 identik**
(background/surface/border), **4 pasangan nilai-sama-nama-beda**
(success/status-success dst. + muted/text-secondary).

## 4. Visual (bukti yang ada — tanpa render baru)

- Aplikasi sekarang: `docs/evidence/0028/produksi/after/keuangan-hp.png`
  (hero teal, teks/tombol belum on-primary; modal flat).
- Desain: `docs/evidence/0028/prep-visual/` (konteks-keluar/masuk + seksi
  bukti) + `docs/evidence/0027/perbandingan-render-desain-hp.png`.
- Diagnosis founder diterima sebagaimana tertulis di prompt (hero hijau font
  hitam; tanpa lapisan surface-container; primary terlalu terang) — akar =
  token lama, bukan config Tailwind "terkunci".
