# Plan G8i — Poles Fidelity Katalog Produk Publik (14 Part K1–K14)

> **SSoT fungsional**: `docs/SSOT/Gerailo_Blueprint.md` v2.6 (Blueprint §7.4 katalog publik)
> **SSoT visual**: Stitch project aktif `9722280792257201400` "GERAILO WhatsApp Business Ops Platform" → `design/stitch/katalog_produk_publik/code.html` + `design-tokens.json` (53 warna Material-3 eksak)
> **Ruling mengikat**: UI-STITCH (6 Des), RULE-REFRESH (7 Des), G8f-2 (11 Des), G8h (11 Des)
> **Rules**: rules/00 §14 (katalog publik), HARD-RULES §1–§3, LESSONS #119, #120, #121
>
> ## STATUS SESI (tutup 14 Des 2026) — **PARSIAL, BELUM MERGE**
>
> K1–K14 **terimplementasi** di staging (CI 4/4 run `49192625057` @ `1659e3e`, bundle `index-DjrtZpCv.js`)
> dan **terverifikasi di device** (13/13 CEK-G8i, `docs/evidence/g8i/retest-results.json`).
> **Namun gate penutup belum terpenuhi**: (1) `/ecc-review` belum dijalankan → tanpa verdict MERGE;
> (2) GS15–GS34 belum dijalankan vs staging dengan `SMOKE_SESSION_JSON`; (3) device test buyer
> `/t/:token` belum; (4) tag `g8i-production-v1` belum. Sesi ditutup atas permintaan founder
> (14 Des) untuk analisa ulang UI + fungsi backend beberapa layar, dilanjutkan di sesi baru.
>
> **Deviasi dari plan (3, semuanya bug implementasi sendiri — sudah diperbaiki):**
> 1. Ikon memakai kelas `.material-symbols-outlined` padahal font **tidak pernah dimuat** → 18 ikon
>    dirender sebagai teks raksasa (penyebab laporan "tulisan menumpuk"). Diperbaiki ke **Lucide**
>    (`bada656`) sesuai ruling LESSONS #11 "ikon tetap Lucide"; Material Symbols tetap backlog G8g.
> 2. `\u00b7` ditulis di teks JSX → tampil literal. Diperbaiki ke karakter `·` (`bada656`).
> 3. `showToast` menimpa `textContent` → ikon + `#toastMsg` hancur. Diperbaiki ke state React (`db5e6ba`).
> 4. 9 assertion golden test `borderRadius === "9999px"` salah (computed = `1.11848e+07px`,
>    LESSONS #119) → diganti helper `cekBorderRadiusLarge` (`db5e6ba`).
>
> **Pelajaran baru**: LESSONS #122.

---

## 1. Tujuan Sesi + Kondisi Staging Setelah Selesai

**Tujuan**: Layout ulang total halaman katalog publik buyer `/toko/:slug` (M9 Fase 1) mengikuti desain Stitch `katalog_produk_publik/code.html` — **14 part K1–K14 serial**, murni UI, nol DB/RPC/migrasi/jurnal/enum.

**Kondisi staging setelah selesai**:
- `katalog-toko.tsx` + komponen baru di `apps/web/src/routes/katalog/` atau `components/katalog/` → **layout identik desain Stitch** (FNV-1a parity + computed-style GS15–GS28 HIJAU).
- **Semua elemen FITUR-BARU tetap absen**: rating, keranjang, angka stok numerik, "Estimasi Tiba", wishlist, filter harga, sort, pagination (guard utuh).
- **Regresi penuh hijau**: katalog 22 CEK + CEK26 (tanpa keranjang/stok/Estimasi/rating) + order-stitch/m8 regresi 11 suite (`--workers=1`).
- **Evidence kanonik**: `docs/evidence/g8i/` (red-run/, before/, prep-visual/, after/, review.json, retest-results.json).
- **Bundle staging baru** (mis. `index-*.js`), Worker Version ID baru (source unchanged atau minimal UI-only), CI hijau 4/4.
- **Tag produksi**: `g8i-production-v1` dibuat **SEBELUM docs** (#75), soak ≥2 hari → checkpoint 19 Des Track D → Tahap C.

---

## 2. Task Berurutan (Urutan Beku — 1 Part = 1 Commit)

| # | Task (Part) | File Utama | Deskripsi Singkat | Status |
|---|---|---|---|---|
| T1 | **K1 Fixed Header + App Shell (pt-14)** | `katalog-toko.tsx` (header section) | Fixed top header z-50 bg-surface/90 backdrop-blur-xl h-14 pt-safe; back button w-10 h-10; h1 headline-sm "Katalog Produk"; slug text-primary truncate; share button w-10 h-10 | ✅ |
| T2 | **K2 Profil Toko Rich** | `katalog-toko.tsx` (profile section) | Section bg-surface shadow-sm rounded-xl p-space-lg; logo w-16 h-16 rounded-xl + verified badge status-success dot; nama_toko headline-sm; status chip bg-secondary-container/60 "Buka · Respon Cepat di WhatsApp"; bio line-clamp-2; ekspedesi badges bg-surface text-on-surface rounded shadow-sm; 2 CTA: Chat Toko (bg-primary text-on-primary h-11) + Salin Link (bg-secondary-container text-on-secondary-container h-11) | ✅ |
| T3 | **K3 Sticky Search + Category Tabs (count live)** | `katalog-toko.tsx` (search+tabs) | Sticky top-14 z-30 bg-background/95 backdrop-blur-md; search input h-11 pl-10 pr-10 rounded-xl bg-surface focus:ring-2 focus:ring-primary; clear button hidden→visible; category tabs h-8 px-3.5 rounded-full: aktif bg-primary text-on-primary shadow-sm, non-aktif bg-surface text-on-surface-variant hover:bg-surface-container; **count live dari data RPC** (Blueprint: "kategori otomatis dari produk yang tampil") | ✅ `66f9d8e` |
| T4 | **K4 Banner Promo (static)** | `katalog-toko.tsx` (banner section) | bg-surface-container-high/60 p-space-sm rounded-xl; icon local_fire_department bg-primary/10 text-primary; title label-md font-semibold "Garansi Segar & Masak Tiap Hari"; subtitle body-sm "Order sebelum jam 14.00 dikirim di hari yang sama!" — **static dulu** (tidak ada kolom banner_promo di store_profiles) | ✅ placeholder static (tanpa commit khusus) |
| T5 | **K5 Product Card Horizontal (flex row, strip bawah, CTA)** | `katalog-toko.tsx` (KartuProduk rewrite) | Article bg-surface rounded-xl shadow-sm overflow-hidden flex flex-col; flex row p-space-md gap-space-md: image w-24 h-24 shrink-0 rounded-lg bg-surface-container object-cover; content flex-1 flex-col justify-between: category label-sm text-text-secondary, name headline-sm body-lg font-semibold truncate, desc body-sm line-clamp-2, price currency-body headline-sm text-primary; strip bawah bg-surface-container-low/70 px-space-md py-2: availability chip status-* + dot, CTA "Pesan via WA" h-9 px-3.5 rounded-lg bg-primary text-on-primary font-label-md shadow-sm | ✅ `91094ea` (device: 375×177, img 96×96) |
| T6 | **K6 Bundle Variant (ring-primary/20, badge Paket Hemat, harga coret)** | `katalog-toko.tsx` (KartuProduk) | Ring ring-1 ring-primary/20; badge label-sm text-[11px] text-primary font-semibold "Paket Hemat"; harga promo text-primary + harga normal text-text-secondary line-through; strip bawah bg-secondary-container/40 | ✅ `8ffc050` |
| T7 | **K7 Availability Chip System (3 tone, CTA disabled saat Habis)** | `katalog-toko.tsx` (KartuProduk) | 3 tone: Tersedia (status-success + dot), Menipis (status-warning + dot), Habis (status-danger + dot); **CTA disabled saat Habis** → ganti "Hubungi toko" bg-surface-container text-secondary | ✅ `ee8462b` (device: chip Habis + "Hubungi toko") |
| T8 | **K8 Empty State Search** | `katalog-toko.tsx` (inline) | Hidden→flex: search_off icon w-14 h-14 rounded-full bg-surface-container text-outline; headline-sm "Produk Tidak Ditemukan"; body-sm "Coba gunakan kata kunci lain seperti cumi, roa, atau abon."; button h-10 px-4 rounded-lg bg-secondary-container text-on-secondary-container "Lihat Semua Produk" | ✅ `34a269a` (device CEK-G8i-11/12 PASS) |
| T9 | **K9 Trust Section** | `katalog-toko.tsx` (trust section) | Section mt-space-xl p-space-lg bg-surface rounded-xl shadow-sm; h4 label-lg text-on-surface format_image_left icon text-primary "Kenapa Berbelanja di [Nama Toko]?"; grid-cols-2 gap-2 check_circle text-status-success text-[18px] shrink-0 + body-sm text-on-surface-variant (2 item minimum) | ✅ `6280e4f` |
| T10 | **K10 Sticky Bottom CTA Bar (z-40 + pb-safe)** | `katalog-toko.tsx` (bottom bar) | Fixed bottom-0 z-40 bg-surface/95 backdrop-blur-xl border-t border-border shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-gutter py-3 pb-safe; max-w-md mx-auto flex items-center justify-between: label-sm text-[11px] text-text-secondary "Pesan langsung tanpa daftar" + label-md font-semibold truncate nama toko; CTA Chat WA h-11 px-5 rounded-xl bg-primary text-on-primary font-label-lg shadow-md active:bg-primary-container | ✅ `f32f2ed` |
| T11 | **K11 Toast System (copy link, feedback)** | `katalog-toko.tsx` (inline toast) | Fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-inverse-surface text-inverse-on-surface rounded-full shadow-lg font-label-md; check_circle text-primary-fixed; message; auto-hide 2200ms | ✅ `7a10356` + fix `db5e6ba` (state React; device CEK-G8i-08/09 PASS) |
| T12 | **K12 Share Link (header + profil)** | `katalog-toko.tsx` (share button) | Header share button w-10 h-10 rounded-full text-primary hover:bg-secondary-container/50; profil CTA "Salin Link" bg-secondary-container text-on-secondary-container h-11; toast "Link katalog berhasil disalin!" | ✅ `b63a736` (device: toast teks benar) |
| T13 | **K13 Order WA Template (existing helper)** | `packages/shared/src/katalog-wa.ts` (existing) | **Pakai existing**: `tautanWaKatalog(kontak, teksPesanKatalog({namaToko, produk, varian, qty, linkKatalog}))` — format teks terstruktur M3 ter-parse; CTA per produk "Pesan via WhatsApp" | ✅ helper existing (tak diubah); ⚠ CTA "Pesan via WA" belum terlihat di device karena produk uji Habis |
| T14 | **K14 Gallery Modal (keep + polish trigger/indicator)** | `katalog-toko.tsx` (gallery state) | **Pertahankan existing galeri bagus** (value add buyer); polish: trigger button "Lihat foto" + indicator "N foto" bottom-right; modal z-50 bg-black/80; navigate ChevronLeft/Right + dots; ESC/backdrop close | ✅ existing dipertahankan (device CEK-G8i-05/06/07 PASS) |
| T15 | **Staging: GS15–GS34 HIJAU + regresi penuh + AFTER evidence** | `tests/g8i-fidelity.spec.ts`, `tests/katalog-smoke.spec.ts` | Computed-style GS15–GS34 HIJAU vs bundle pra-K1; smoke katalog 22 CEK + CEK26 + order-stitch/m8 regresi 11 suite (`--workers=1`); capture AFTER HP+desktop per part + full page | ⚠ **PARSIAL** — device 13/13 PASS + guard sumber; **GS15–GS34 belum dijalankan vs staging (butuh SMOKE_SESSION_JSON)**; regresi katalog 22 CEK/CEK26 belum |
| T16 | **Produksi: tag `g8i-production-v1` SEBELUM docs (#75)** | Git tag, CI deploy | `git tag g8i-production-v1 <commit>` → `production.yml` deploy → smoke produksi → provenance (Worker Version ID, bundle hash, CI run) | ⏳ belum (menunggu T15 penuh) |
| T17 | **Review: CEK1–CEK10 → review.json** | `docs/evidence/g8i/review.json` | `/ecc-review` MERGE → update AGENTS.md status + LESSONS-LEARNED | ⏳ **belum dijalankan** — sesi ditutup tanpa verdict MERGE (keputusan founder) |

---

## 3. Golden Test Matrix (WAJIB — Ditetapkan di Fase Ini)

| Test | Fixture | Assert | RED Proof (Cara Membuktikan Gagal) | File |
|---|---|---|---|---|
| **GS0** (CEK0 throw) | Bundle pra-K1 `index-CVFN1mu7.js` | `expect(GS0).toThrow()` — anti RED-overtake | Jalankan GS vs bundle lama → FAIL (tidak ada elemen K1–K14) | `tests/g8i-fidelity.test.ts` |
| **GS15** Fixed Header | `code.html` lines 12–13: `fixed top-0 w-full z-50 bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] pt-safe` → `h-14 px-gutter` | `getComputedStyle(header).position === 'fixed'`, `top === '0px'`, `zIndex === '50'`, `backgroundColor` ≈ `rgb(255,255,255,0.9)` (oklab), `height === '56px'` (h-14), `paddingTop` ≥ `env(safe-area-inset-top)` | VS bundle pra-K1 → header tidak fixed / z-index salah / bg tidak /90 | `tests/g8i-fidelity.test.ts` |
| **GS16** Back Button | `code.html` line 13: `w-10 h-10 -ml-1.5 rounded-full text-on-surface hover:bg-surface-container active:bg-surface-container-high` | `width === '40px'`, `height === '40px'`, `borderRadius === '9999px'`, `color` = `text-on-surface` (#121c26), `hover backgroundColor` = `surface-container` | VS bundle pra-K1 → button size/color/hover salah | `tests/g8i-fidelity.test.ts` |
| **GS17** Header Title + Slug | `code.html` line 13: `font-headline-sm text-headline-sm text-on-surface truncate` + `font-body-sm text-[11px] text-primary truncate` | `fontSize` = headline-sm (14px/20px/600), `color` = `on-surface` (#121c26); slug `fontSize` = 11px, `color` = `primary` (#005c55) | VS bundle pra-K1 → typography/color mismatch | `tests/g8i-fidelity.test.ts` |
| **GS18** Share Button Header | `code.html` line 13: `w-10 h-10 rounded-full text-primary hover:bg-secondary-container/50` | `width/height 40px`, `borderRadius 9999px`, `color` = `primary` (#005c55), `hover bg` = `secondary-container/50` (oklab) | VS bundle pra-K1 → button style salah | `tests/g8i-fidelity.test.ts` |
| **GS19** Profil Toko Section | `code.html` lines 14–61: `bg-surface shadow-sm rounded-xl p-space-lg`; logo `w-16 h-16 rounded-xl`; verified badge `status-success` dot; status chip `bg-secondary-container/60` | `backgroundColor` = `surface` (#FFFFFF), `boxShadow` = `shadow-sm`, `borderRadius` = `0.75rem` (xl); logo `64x64px`; chip `bg` = `secondary-container/60` (oklab) | VS bundle pra-K1 → section bg/shadow/radius/logo size/chip bg salah | `tests/g8i-fidelity.test.ts` |
| **GS20** Category Tabs Active/Inactive | `code.html` lines 74–87: aktif `bg-primary text-on-primary font-label-md shadow-sm`; non-aktif `bg-surface text-on-surface-variant hover:bg-surface-container`; `h-8 px-3.5 rounded-full` | Aktif: `bg` = `primary` (#005c55), `color` = `on-primary` (#FFFFFF), `fontWeight` = 500, `boxShadow` = `shadow-sm`; Non-aktif: `bg` = `surface` (#FFFFFF), `color` = `on-surface-variant` (#3e4947), `hover bg` = `surface-container` | VS bundle pra-K1 → tab active/inactive style salah | `tests/g8i-fidelity.test.ts` |
| **GS21** Category Count Live | Blueprint §7.1: "kategori otomatis dari produk yang tampil" — count dari data RPC `get_public_catalog` | Tab text mengandung `(N)` di mana N = jumlah produk per kategori dari data aktual | VS hardcode → count tidak berubah saat data berubah | `tests/g8i-fidelity.test.ts` |
| **GS22** Banner Promo | `code.html` lines 90–98: `bg-surface-container-high/60 p-space-sm rounded-xl`; icon `bg-primary/10 text-primary`; title `label-md font-semibold`; subtitle `body-sm` | `bg` = `surface-container-high/60` (oklab); icon `bg` = `primary/10`, `color` = `primary`; title `fontWeight` = 600, `fontSize` = label-md (13px) | VS bundle pra-K1 → banner style/content salah | `tests/g8i-fidelity.test.ts` |
| **GS23** Product Card Horizontal Layout | `code.html` lines 102–128: `flex p-space-md gap-space-md`; image `w-24 h-24 shrink-0 rounded-lg`; content `flex-1 flex-col justify-between`; price `font-currency-body text-headline-sm text-primary` | `display` = `flex`, `gap` = `space-md` (16px); image `96x96px`, `borderRadius` = `0.5rem`; price `fontFamily` = currency (tabular-nums), `fontSize` = headline-sm (14px), `color` = `primary` | VS bundle pra-K1 → layout flex/row/gap/image size/price typography salah | `tests/g8i-fidelity.test.ts` |
| **GS24** Product Card Strip Bawah | `code.html` line 118: `bg-surface-container-low/70 px-space-md py-2` | `backgroundColor` = `surface-container-low/70` (oklab — **eksak /0.7**, bukan /0.6), `padding` = `space-md` (16px) horizontal, `8px` vertical | VS bundle pra-K1 → strip bg alpha /0.6 (lama) vs /0.7 (desain) | `tests/g8i-fidelity.test.ts` |
| **GS25** Availability Chip 3 Tone | `code.html` lines 119–122 (Tersedia), 147–150 (Menipis), 203–206 (Habis): `text-status-* font-label-md` + `w-2 h-2 rounded-full bg-status-*` | Tersedia: `color` = `status-success` (#15803D), dot `bg` = `status-success`; Menipis: `color` = `status-warning` (#D97706), dot `bg` = `status-warning`; Habis: `color` = `status-danger` (#DC2626), dot `bg` = `status-danger` | VS bundle pra-K1 → chip pakai palet default red/amber/emerald (Tailwind) bukan status-* (Stitch) | `tests/g8i-fidelity.test.ts` |
| **GS26** CTA "Pesan via WA" | `code.html` line 123: `h-9 px-3.5 rounded-lg bg-primary text-on-primary font-label-md shadow-sm` | `height` = `36px` (h-9), `borderRadius` = `0.5rem`, `bg` = `primary` (#005c55), `color` = `on-primary` (#FFFFFF), `fontSize` = label-md (13px/18px/500), `boxShadow` = `shadow-sm` | VS bundle pra-K1 → CTA size/bg/color/font/shadow salah | `tests/g8i-fidelity.test.ts` |
| **GS27** Bundle Variant Ring + Badge + Harga Coret | `code.html` lines 158–184: `ring-1 ring-primary/20`; badge `text-primary font-semibold` "Paket Hemat"; promo `text-primary` + normal `text-text-secondary line-through`; strip `bg-secondary-container/40` | `borderColor` = `primary/20` (oklab); badge `color` = `primary`, `fontWeight` = 600; promo `color` = `primary`, normal `color` = `text-secondary` (#667085), `textDecoration` = `line-through`; strip `bg` = `secondary-container/40` (oklab) | VS bundle pra-K1 → ring/badge/promo/coret/strip style salah | `tests/g8i-fidelity.test.ts` |
| **GS28** CTA Disabled saat Habis | `code.html` (implied): Habis → CTA ganti "Hubungi toko" `bg-surface-container text-secondary` | `button.disabled === true` ATAU `href` diganti span `bg-surface-container text-secondary` | VS bundle pra-K1 → CTA tetap aktif saat Habis | `tests/g8i-fidelity.test.ts` |
| **GS29** Empty State Search | `code.html` lines 215–224: `search_off` icon `w-14 h-14 rounded-full bg-surface-container text-outline`; headline-sm; body-sm; button `h-10 px-4 rounded-lg bg-secondary-container text-on-secondary-container` | Icon `56x56px`, `bg` = `surface-container` (#e4effd), `color` = `outline` (#6e7977); button `40px` height, `bg` = `secondary-container` (#bdece2), `color` = `on-secondary-container` (#416c65) | VS bundle pra-K1 → empty state style salah | `tests/g8i-fidelity.test.ts` |
| **GS30** Trust Section | `code.html` lines 227–242: `check_circle text-status-success text-[18px]` + `body-sm text-on-surface-variant` grid-cols-2 | Icon `color` = `status-success` (#15803D), `size` = `18px`; text `fontSize` = body-sm (13px), `color` = `on-surface-variant` (#3e4947) | VS bundle pra-K1 → trust icon/text style salah | `tests/g8i-fidelity.test.ts` |
| **GS31** Sticky Bottom CTA Bar | `code.html` lines 244–255: `fixed bottom-0 z-40 bg-surface/95 backdrop-blur-xl border-t border-border shadow-[0_-4px_20px_rgba(0,0,0,0.08)] pb-safe`; CTA `h-11 px-5 rounded-xl bg-primary text-on-primary font-label-lg shadow-md` | `position` = `fixed`, `bottom` = `0`, `zIndex` = `40`, `bg` = `surface/95`, `backdropFilter` = `blur`, `paddingBottom` ≥ `env(safe-area-inset-bottom)`; CTA `44px` height, `borderRadius` = `0.75rem`, `bg` = `primary`, `color` = `on-primary`, `fontSize` = label-lg (15px/22px/600), `boxShadow` = `shadow-md` | VS bundle pra-K1 → bottom bar z-index/position/pb-safe/CTA style salah | `tests/g8i-fidelity.test.ts` |
| **GS32** Toast System | `code.html` lines 257–260: `fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-inverse-surface text-inverse-on-surface rounded-full shadow-lg`; `check_circle text-primary-fixed` | `position` = `fixed`, `top` = `64px` (top-16), `zIndex` = `50`, `bg` = `inverse-surface` (#27313c), `color` = `inverse-on-surface` (#e8f2ff), `borderRadius` = `9999px`, `boxShadow` = `shadow-lg`; icon `color` = `primary-fixed` (#9cf2e8) | VS bundle pra-K1 → toast position/z-index/style/icon color salah | `tests/g8i-fidelity.test.ts` |
| **GS33** Share Link Button | `code.html` lines 52–60: header `w-10 h-10` + profil `h-11 px-3.5 bg-secondary-container text-on-secondary-container` | Header button `40x40px`; profil CTA `44px` height, `bg` = `secondary-container`, `color` = `on-secondary-container` | VS bundle pra-K1 → share button style salah | `tests/g8i-fidelity.test.ts` |
| **GS34** Gallery Modal Keep | Existing implementation + polish trigger "Lihat foto" + indicator | Modal opens on image click; shows all photos; navigation works; ESC/backdrop close | VS bundle pra-K1 → gallery tidak buka / navigasi rusak / tidak ada indicator | `tests/g8i-fidelity.test.ts` |

**Negative Tests (RLS & Edge)**:
| Test | Fixture | Assert | File |
|---|---|---|---|
| NT1 Anon RPC `get_public_catalog` | `anonKey` only | Status 200, payload mengandung `nama_toko`, **TIDAK** mengandung `hpp_rata_rata` / `stok_min` / `alias` | `tests/katalog-smoke.spec.ts` CEK6 |
| NT2 Produk non-aktif/tidak tampil katalog | `aktif=false` ATAU `tampil_katalog=false` | Tidak muncul di respons RPC | `tests/katalog-smoke.spec.ts` CEK4 |
| NT3 `katalog_aktif=false` → 404 | `store_profiles.katalog_aktif=false` | API 404 + shell 404 tanpa `og:title` | `tests/katalog-smoke.spec.ts` CEK9 |
| NT4 Input hostil og:image escape | `nama_toko` = `<script>alert(1)</script>` | HTML mengandung `&lt;script&gt;`, **TIDAK** `<script>` | `tests/katalog-smoke.spec.ts` CEK8 |

---

## 4. Lane & Kepemilikan Berkas

| Lane | Agent | Boleh Menulis | Serial/Paralel | Gate |
|---|---|---|---|---|
| **Lane Suci (Serial)** | Execution Engineer (agent ini) | `apps/web/src/routes/katalog-toko.tsx`, `apps/web/src/components/katalog/*.tsx`, `tests/g8i-fidelity.test.ts`, `tests/katalog-smoke.spec.ts` (read-only untuk regresi), `docs/evidence/g8i/*` | **Serial wajib** — 1 part = 1 commit = 1 CI run | Setiap part: GS MERAH → implement → GS HIJAU → commit |
| **Lane Aman (Paralel)** | - | Riset desain (tanpa tulis), dokumentasi PREP, teks UI copy, capture screenshot prep-visual | Paralel dengan Lane Suci | Tidak perlu gate terpisah |
| **DB/RPC/Jurnal/Uang** | **TIDAK ADA** — sesi ini murni UI | - | - | - |

> **Penulis tunggal serial**: Hanya agent ini menulis kode UI. Tiap part: RED-first GS → implement → HIJAU → `M<n>: K<n> <nama part>` commit → CI staging → verifikasi GS HIJAU sebelum part berikutnya.

---

## 5. Definition of Done

| Kriteria | Target |
|---|---|
| **Build** | `pnpm build` hijau (0 error, 0 warning baru) |
| **Typecheck** | `pnpm typecheck` hijau |
| **Lint** | `pnpm lint` 0 error (check:mojibake permanen) |
| **Golden Test** | GS15–GS34 **HIJAU** (vs bundle pra-K1 GS0 throw terbukti) |
| **Vitest** | Angka kanonik **≥ 491** (tidak turun; test baru GS15–GS34 + existing) |
| **pgTAP** | **29/879** tetap (nol DB/RPC/migrasi) |
| **Smoke HP Staging** | Katalog 22 CEK + CEK26 + order-stitch/m8 regresi 11 suite **HIJAU** (`--workers=1`) |
| **Device Test Buyer** | Manual founder HP incognito + refresh ×2: slug uji staging, 14 part visual match desain Stitch |
| **Evidence** | `docs/evidence/g8i/` lengkap: `red-run/`, `before/`, `prep-visual/`, `after/` (HP+desktop per part + full), `review.json`, `retest-results.json` (kanonik) |
| **Review** | `/ecc-review` **MERGE** (CEK1–CEK10 PASS, temuan non-blokir dicatat) |
| **Provenance** | Tag `g8i-production-v1` **SEBELUM docs** (#75); CI run ID, commit, bundle hash, Worker Version ID, rollback target tercatat |
| **Soak** | ≥2 hari di `main` sebelum checkpoint 19 Des |

---

## 6. Risiko + Mitigasi + Rollback + BACKLOG

| Risiko | Mitigasi |
|---|---|
| **Fidelity visual mismatch** (OKLCH vs RGB, token mapping salah — LESSONS #119, #121) | RED-first computed-style per part; pakai **arbitrary hex** untuk warna desain eksak (`bg-[#fffbeb]`, `text-[#d97706]`, `bg-[#bdecf2]`); CI guard `sync-design-tokens.mjs` (Tahap C); capture AFTER berdampingan render Stitch |
| **RED overtake** (CI auto-deploy staging memasang bundle baru sebelum run RED selesai — LESSONS #115) | Bukti RED UI = statik (bundle pra-K1 `index-CVFN1mu7.js`) + RED asli di Vitest GS; jalankan GS **sebelum** push commit UI |
| **Roundtrip PowerShell mojibake/BOM** (LESSONS #84, #109, #112) | **Edit tool / write file saja** — jangan PowerShell `.Replace()|Set-Content`; verifikasi `git diff` + grep `â€|â†|EF BB BF` = 0 sebelum commit |
| **Guard absensi terlampau** (elemen terlarang ikut tersalin — LESSONS #120) | Katalog 22 CEK + CEK26 **wajib hijau setelah setiap part** — CI job guard absensi menjalankan `grep` pada bundle untuk kata kunci terlarang |
| **Part butuh kolom/RPC/enum baru** | **STOP condition** — berhenti, tanya founder (HARD-RULES §2, Rules/00 §14) |

**Rollback**:
- UI-only: `git revert <commit>` → redeploy CI staging (tanpa DB rollback).
- Worker Version ID baru tapi source unchanged → catat "source unchanged + Version ID baru" di provenance (LESSONS #89).
- Rollback target Worker: `4b56045f-77b5-4e96-9f3f-d8ccc66f6ac9` (G8h produksi).

**BACKLOG (di luar scope sesi ini — catat ke ROADMAP/LESSONS)**:
- Rating, keranjang, angka stok numerik, "Estimasi Tiba", wishlist, filter harga, sort, pagination (FITUR-BARU → backlog C, ruling UI-STITCH #2).
- Kolom `banner_promo` di `store_profiles` (K4 static dulu → ADR baru pasca-checkpoint).
- Fidelity polish 26 items (OKLCH→RGB exact ~12, conditional CTA 2, D8 tagih color 2, Piutang selectors/colors ~12, Rekap selectors/colors ~8, minHeight 2) → **Tahap C pasca-checkpoint 19 Des** (LESSONS #121).
- Kuota AI display di Pengaturan (RPC baca, backlog paska-launch — LESSONS #107).
- Edit profil usaha / edit pengaturan usaha (M1 sisa — backlog).

---

## Ringkasan Plan

| Item | Detail |
|---|---|
| **Task total** | 17 (T1–T14 part + T15 staging + T16 produksi + T17 review) |
| **Golden test** | 20 GS (GS15–GS34) + 4 Negative Tests (NT1–NT4) |
| **Lane** | Lane Suci serial (1 penulis), Lane Aman paralel (riset/dokumentasi) |
| **Commit convention** | `M<n>: K<n> <nama part>` (contoh: `M1: K1 Fixed Header + App Shell`) |
| **Tag produksi** | `g8i-production-v1` (SEBELUM docs #75) |
| **Soak** | ≥2 hari → checkpoint 19 Des Track D → Tahap C |

---

**GATE PLAN: MENUNGGU ACC**  

> Plan ini komprehensif, trace-to-blueprint v2.6 + Stitch project `9722280792257201400`, RED-first GS15–GS34 dengan fixture dari `code.html` + `design-tokens.json`, lane suci serial, evidence kanonik, stop condition jelas. Jika founder meminta perubahan, perbarui plan dulu, minta ACC ulang.

---

## Review — 14 Des 2026 (verdict: FIX)

**Prasyarat diperiksa ulang**: CI hijau 4/4 di HEAD `5684151` (run `49197466334`), bundle staging `index-DjrtZpCv.js`, Worker `04e60c8c-8fad-4024-9e0f-d633448841a0`; pgTAP `Files=29, Tests=879`, Vitest `504` (dibaca dari log CI).

**Temuan blokir**:
1. **T15 (GS15–GS34) belum pernah HIJAU vs bundle final.** Dijalankan 14 Des dengan sesi staging (`SMOKE_SESSION_JSON`, bisnis uji order=235): **2/13 PASS** (K1, K12), 11 FAIL. Rincian + klasifikasi di `docs/evidence/g8i/review.json` blok `t15`.
2. Mayoritas kegagalan = **spek T15 ditulis pra-final**: harapan ikon font Material (bertentangan ruling Lucide #122), border-radius dibandingkan string `0.75rem/0.5rem` (computed = px), `target`/`rel` diukur via `getComputedStyle` (atribut, bukan CSS), locator mengukur container (`article`, `#noProductsFound`, `#toastNotification`).
3. Sebagian = **data-state**: bisnis uji tanpa `logo_path`, produk tanpa `foto_paths`, hanya satu status stok, tanpa paket bundle.
4. **RED evidence lemah**: `red-run/hasil-red.json` hanya GS0 bundle mismatch; dua bug device (#122/#123) lolos dari computed-style.
5. **Device buyer `/t/:token` belum diuji** — `adb devices` kosong; tidak ada bukti G8i untuk masking/stepper/rotasi.

**Diperbaiki sesi ini**: bug harness T15 — `rest(path, "PATCH", body)` salah signature + GET produk tanpa JWT (`dfd3ed5`). Tanpa perbaikan ini T15 tidak bisa berjalan sama sekali.

**Verdict: FIX.** Tag `g8i-production-v1` **DIBATALKAN** sampai T15 HIJAU (spek diperbaiki + fixture disiapkan) dan device buyer PASS. Perbaikan spek wajib diverifikasi ke `design/stitch/katalog_produk_publik/code.html` + `design-tokens.json`, bukan sekadar dibuat lulus.

**Temuan non-blokir**: penomoran LESSONS melompat (#120 → #122) sementara plan ini merujuk `#121` yang tidak ada; commit M11/M12 sempat memakai Material Symbols/textContent lalu diperbaiki; guard `katalog-icons.test.ts` masih 1 file (utang untuk M1 K8).

**Penutup 15 Des 2026**: T15 13/13 GREEN (229 assertion) → tag `g8i-production-v1` → `9ee5851` → produksi run `49347234255` (bundle `index-D46-o4_2.js`, Worker `93e4bac6-…`, rollback `4b56045f-…`) → review final MERGE (`review.json`), device buyer 7/8 (CEK-B7 N/A ruling Opsi 1), LESSONS #124, `docs/evidence/g8i/laporan-penutup.md`.