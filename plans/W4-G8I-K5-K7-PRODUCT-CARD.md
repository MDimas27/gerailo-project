# Plan G8i K5–K7 — Product Card Horizontal + Bundle Variant + Availability Chip

> **SSoT fungsional**: `docs/SSOT/Gerailo_Blueprint.md` v2.6 (Blueprint §7.4 katalog publik)
> **SSoT visual**: Stitch project aktif `9722280792257201400` "GERAILO WhatsApp Business Ops Platform" → `design/stitch/katalog_produk_publik/code.html` lines 102–128 (K5), 158–184 (K6), 119–122/147–150/203–206 (K7) + `design-tokens.json` (53 warna Material-3 eksak)
> **Parent plan**: `plans/W4-G8I-KATALOG-FIDELITY.md` (T5–T7 of 14)
> **PREP ACC**: Gate PREP G8i K5–K7 TERPENUHI ✅ (lihat conversation checkpoint)

---

## 1. Tujuan Sesi + Kondisi Staging Setelah Selesai

**Tujuan**: Implementasi serial **K5 → K6 → K7** (3 part = 3 commit = 3 CI run) untuk halaman katalog publik buyer `/toko/:slug` (M9 Fase 1):
- **K5**: Rewrite `KartuProduk` ke horizontal flex row (image 96×96 kiri + content kanan justify-between + strip bawah bg-surface-container-low/70 eksak)
- **K6**: Bundle variant conditional — ring-primary/20, badge "Paket Hemat", harga promo + coret, strip bg-secondary-container/40
- **K7**: Availability Chip System 3 tone status-* + dot w-2 h-2, CTA disabled saat Habis → "Hubungi toko"

**Kondisi staging setelah selesai (K7 done)**:
- `apps/web/src/routes/katalog-toko.tsx`: `KartuProduk` horizontal layout identik Stitch, `KatalogTokoPage` render grid-cols-1 gap-3
- **GS23–GS28 HIJAU** vs bundle pra-K1 (`index-CVFN1mu7.js`) + GS0 throw terbukti
- **Semua elemen FITUR-BARU tetap absen**: rating, keranjang, angka stok numerik, "Estimasi Tiba", wishlist, filter harga, sort, pagination
- **Regresi penuh hijau**: katalog 22 CEK + CEK26 + order-stitch/m8 regresi 11 suite (`--workers=1`)
- **Evidence kanonik**: `docs/evidence/g8i/` (red-run/GS23-28-red.json, green-run/GS23-28-green.json, after/HP+desktop per part, review.json, retest-results.json, prep-visual/)
- **Bundle staging baru** (mis. `index-*.js`), Worker Version ID baru (source UI-only), CI hijau 4/4
- **Tag produksi**: `g8i-production-v1` dibuat **SEBELUM docs** (#75), soak ≥2 hari → checkpoint 19 Des Track D → Tahap C

---

## 2. Task Berurutan (Urutan Beku — 1 Part = 1 Commit = 1 CI Run)

| # | Task (Part) | File Utama | Deskripsi Singkat | Status |
|---|---|---|---|---|
| **M5** | **K5 Product Card Horizontal** | `katalog-toko.tsx` (KartuProduk rewrite) | Article bg-surface rounded-xl shadow-sm overflow-hidden flex flex-col; flex row p-space-md gap-space-md: image w-24 h-24 shrink-0 rounded-lg bg-surface-container object-cover; content flex-1 min-w-0 flex flex-col justify-between: category label-sm text-[11px] text-text-secondary, name headline-sm body-lg font-semibold truncate, desc body-sm line-clamp-2, price currency-body headline-sm text-primary; strip bawah flex items-center justify-between px-space-md py-2.5 bg-surface-container-low/70: availability chip status-* + dot w-2 h-2, CTA h-9 px-3.5 rounded-lg bg-primary text-on-primary font-label-md shadow-sm + chat icon FILL=1 | ☐ |
| **M5-T** | **RED Test GS23-GS24** | `tests/g8i-fidelity.spec.ts` | Add GS23 (horizontal layout, image 96×96, price typography) + GS24 (strip bg-surface-container-low/70 eksak /0.7) | ☐ |
| **M5-I** | **Implement K5** | `katalog-toko.tsx` | Rewrite KartuProduk horizontal per Stitch lines 102–128 | ☐ |
| **M5-G** | **GREEN Test + CI Deploy** | - | Run GS23-GS24 GREEN, push, CI deploy staging, verify | ☐ |
| **M6** | **K6 Bundle Variant** | `katalog-toko.tsx` (KartuProduk conditional) | Ring ring-1 ring-primary/20; badge label-sm text-[11px] text-primary font-semibold "Paket Hemat"; harga promo text-primary + normal text-text-secondary line-through; strip bg-secondary-container/40 | ☐ |
| **M6-T** | **RED Test GS27** | `tests/g8i-fidelity.spec.ts` | Add GS27 (ring-primary/20, badge Paket Hemat, harga coret, strip bg-secondary-container/40) | ☐ |
| **M6-I** | **Implement K6** | `katalog-toko.tsx` | Add isBundle logic to KartuProduk per Stitch lines 158–184 | ☐ |
| **M6-G** | **GREEN Test + CI Deploy** | - | Run GS27 GREEN, push, CI deploy staging, verify | ☐ |
| **M7** | **K7 Availability Chip System** | `katalog-toko.tsx` (KartuProduk chips + CTA) | 3 tone: Tersedia (status-success + dot), Menipis (status-warning + dot), Habis (status-danger + dot); CTA disabled saat Habis → span bg-surface-container text-secondary "Hubungi toko" | ☐ |
| **M7-T** | **RED Test GS25-GS26, GS28** | `tests/g8i-fidelity.spec.ts` | Add GS25 (chip 3 tone status-*), GS26 (CTA h-9 bg-primary), GS28 (CTA disabled Habis) | ☐ |
| **M7-I** | **Implement K7** | `katalog-toko.tsx` | Replace WARNA_CHIP/WARNA_DOT → status-*; update CTA logic per Stitch lines 119–122/147–150/203–206 | ☐ |
| **M7-G** | **GREEN Test + CI Deploy** | - | Run GS25-GS26, GS28 GREEN, push, CI deploy staging, verify | ☐ |

> **Catatan**: Tiap part = 1 commit atomik `M5: K5 Product Card Horizontal`, `M6: K6 Bundle Variant`, `M7: K7 Availability Chip System`. CI staging deploy setelah setiap GREEN test. **Serial wajib** — K6 baru setelah K5 HIJAU, K7 baru setelah K6 HIJAU.

---

## 3. Golden Test Matrix (WAJIB — Ditetapkan di Fase Ini)

| Test | Fixture | Assert | RED Proof (Cara Membuktikan Gagal) | File |
|---|---|---|---|---|
| **GS0** (CEK0 throw) | Bundle pra-K1 `index-CVFN1mu7.js` | `expect(GS0).toThrow()` — anti RED-overtake | Jalankan GS vs bundle lama → FAIL (tidak ada elemen K5–K7) | `tests/g8i-fidelity.spec.ts` |
| **GS23** Product Card Horizontal Layout | `code.html` lines 102–128: `flex p-space-md gap-space-md`; image `w-24 h-24 shrink-0 rounded-lg`; content `flex-1 flex-col justify-between`; price `font-currency-body text-headline-sm text-primary` | `display === 'flex'`, `gap === '16px'` (space-md); image `width === '96px'`, `height === '96px'`, `borderRadius === '0.5rem'`; price `fontFamily` = currency (tabular-nums), `fontSize === '14px'` (headline-sm), `color === 'rgb(0, 92, 85)'` (primary) | VS bundle pra-K1 → layout flex/row/gap/image size/price typography salah (vertical card, aspect-square, price label-lg) | `tests/g8i-fidelity.spec.ts` |
| **GS24** Product Card Strip Bawah | `code.html` line 118: `bg-surface-container-low/70 px-space-md py-2` | `backgroundColor` = `surface-container-low/70` (OKLCH — **eksak /0.7**, bukan /0.6 lama), `paddingLeft/Right === '16px'`, `paddingTop/Bottom === '8px'` | VS bundle pra-K1 → strip bg alpha /0.6 (lama) vs /0.7 (desain) | `tests/g8i-fidelity.spec.ts` |
| **GS25** Availability Chip 3 Tone | `code.html` lines 119–122 (Tersedia), 147–150 (Menipis), 203–206 (Habis): `text-status-* font-label-md` + `w-2 h-2 rounded-full bg-status-*` | Tersedia: `color === 'rgb(21, 128, 61)'` (status-success), dot `bg === 'rgb(21, 128, 61)'`; Menipis: `color === 'rgb(217, 119, 6)'` (status-warning), dot `bg === 'rgb(217, 119, 6)'`; Habis: `color === 'rgb(220, 38, 38)'` (status-danger), dot `bg === 'rgb(220, 38, 38)'` | VS bundle pra-K1 → chip pakai palet default red/amber/emerald (Tailwind) bukan status-* (Stitch) | `tests/g8i-fidelity.spec.ts` |
| **GS26** CTA "Pesan via WA" | `code.html` line 123: `h-9 px-3.5 rounded-lg bg-primary text-on-primary font-label-md shadow-sm` | `height === '36px'` (h-9), `borderRadius === '0.5rem'`, `bg === 'rgb(0, 92, 85)'` (primary), `color === 'rgb(255, 255, 255)'` (on-primary), `fontSize === '13px'` (label-md), `fontWeight === '500'`, `boxShadow !== 'none'` (shadow-sm) | VS bundle pra-K1 → CTA size/bg/color/font/shadow salah (lama h-9 tapi bg-primary-container, font-label-md tapi weight 400) | `tests/g8i-fidelity.spec.ts` |
| **GS27** Bundle Variant Ring + Badge + Harga Coret | `code.html` lines 158–184: `ring-1 ring-primary/20`; badge `text-primary font-semibold` "Paket Hemat"; promo `text-primary` + normal `text-text-secondary line-through`; strip `bg-secondary-container/40` | `borderColor` = `primary/20` (OKLCH); badge `color === 'rgb(0, 92, 85)'`, `fontWeight === '600'`; promo `color === 'rgb(0, 92, 85)'`, normal `color === 'rgb(102, 112, 133)'` (text-secondary), `textDecoration === 'line-through'`; strip `bg` = `secondary-container/40` (OKLCH) | VS bundle pra-K1 → ring/badge/promo/coret/strip style salah (lama tidak ada ring, badge, harga coret, strip bg-surface-container-low/70) | `tests/g8i-fidelity.spec.ts` |
| **GS28** CTA Disabled saat Habis | `code.html` implied: Habis → CTA ganti "Hubungi toko" `bg-surface-container text-secondary` | Element adalah `span` (bukan `<a>`/`<button>`), `backgroundColor === 'rgb(228, 239, 253)'` (surface-container), `color === 'rgb(102, 112, 133)'` (text-secondary), `textContent === 'Hubungi toko'` | VS bundle pra-K1 → CTA tetap link aktif saat Habis | `tests/g8i-fidelity.spec.ts` |

**Negative Tests (RLS & Edge) — existing, tidak berubah**:
| Test | Fixture | Assert | File |
|---|---|---|---|
| NT1 Anon RPC `get_public_catalog` | `anonKey` only | Status 200, payload mengandung `nama_toko`, **TIDAK** mengandung `hpp_rata_rata` / `stok_min` / `alias` | `tests/katalog-smoke.spec.ts` CEK6 |
| NT2 Produk non-aktif/tidak tampil katalog | `aktif=false` ATAU `tampil_katalog=false` | Tidak muncul di respons RPC | `tests/katalog-smoke.spec.ts` CEK4 |
| NT3 `katalog_aktif=false` → 404 | `store_profiles.katalog_aktif=false` | API 404 + shell 404 tanpa `og:title` | `tests/katalog-smoke.spec.ts` CEK9 |
| NT4 Input hostil og:image escape | `nama_toko` = `<script>alert(1)</script>` | HTML mengandung `&lt;script&gt;`, **TIDAK** `<script>` | `tests/katalog-smoke.spec.ts` CEK8 |

> **Fixture sumber**: `design/stitch/katalog_produk_publik/code.html` + `design-tokens.json` (53 warna Material-3 eksak). **Bukan dari kode existing**.

---

## 4. Lane & Kepemilikan Berkas

| Lane | Agent | Boleh Menulis | Serial/Paralel | Gate |
|---|---|---|---|---|
| **Lane Suci (Serial)** | Execution Engineer (agent ini) | `apps/web/src/routes/katalog-toko.tsx` (KartuProduk rewrite), `tests/g8i-fidelity.spec.ts` (GS23–GS28) | **Serial wajib** — M5→M6→M7 (setiap part: RED→implement→GREEN→commit→CI) | Setiap part: GS MERAH → implement → GS HIJAU → commit |
| **Lane Aman (Paralel)** | - | Dokumentasi PREP, riset desain (tanpa tulis), teks UI copy, capture screenshot prep-visual | Paralel dengan Lane Suci | Tidak perlu gate terpisah |
| **DB/RPC/Jurnal/Uang** | **TIDAK ADA** — sesi ini murni UI | - | - | - |

> **Penulis tunggal serial**: Hanya agent ini menulis kode UI. Tiap part: RED-first GS → implement → HIJAU → `M<n>: K<n> <nama part>` commit → CI staging → verifikasi GS HIJAU sebelum part berikutnya.

---

## 5. Definition of Done

| Kriteria | Target |
|---|---|
| **Build** | `pnpm build` hijau (0 error, 0 warning baru) |
| **Typecheck** | `pnpm typecheck` hijau |
| **Lint** | `pnpm lint` 0 error (check:mojibake permanen) |
| **Golden Test** | **GS23–GS28 HIJAU** (vs bundle pra-K1 GS0 throw terbukti) |
| **Vitest** | Angka kanonik **≥ 491** (tidak turun; test baru GS23–GS28 + existing) |
| **pgTAP** | **29/879** tetap (nol DB/RPC/migrasi) |
| **Smoke HP Staging** | Katalog 22 CEK + CEK26 + order-stitch/m8 regresi 11 suite **HIJAU** (`--workers=1`) |
| **Device Test Buyer** | Manual founder HP incognito + refresh ×2: slug uji staging, K5/K6/K7 visual match desain Stitch |
| **Evidence** | `docs/evidence/g8i/` lengkap: `red-run/GS23-28-red.json`, `green-run/GS23-28-green.json`, `after/` (HP+desktop per K5/K6/K7 + full), `review.json`, `retest-results.json` (kanonik), `prep-visual/` (before/after berdampingan render Stitch) |
| **Review** | `/ecc-review` **MERGE** (CEK1–CEK10 PASS, temuan non-blokir dicatat) |
| **Provenance** | Tag `g8i-production-v1` **SEBELUM docs** (#75); CI run ID, commit, bundle hash, Worker Version ID, rollback target tercatat |
| **Soak** | ≥2 hari di `main` sebelum checkpoint 19 Des |

---

## 6. Risiko + Mitigasi + Rollback + BACKLOG

| Risiko | Mitigasi |
|---|---|
| **Fidelity visual mismatch** (OKLCH vs RGB, token mapping salah — LESSONS #119, #121) | RED-first computed-style per part; pakai **arbitrary hex** untuk warna desain eksak (`bg-[#005c55]`, `text-[#15803D]`, `bg-[#D97706]`, `bg-[#DC2626]`, `bg-[#edf4ff]` /0.7 via `bg-[#edf4ff]/70`, `bg-[#bdece2]/40`); CI guard `sync-design-tokens.mjs` (Tahap C); capture AFTER berdampingan render Stitch |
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
- K8 Empty State Search, K9 Trust Section, K10 Sticky Bottom CTA Bar, K11 Toast System, K12 Share Link, K13 Order WA Template, K14 Gallery Modal — **sesi terpisah K8–K14** (sesuai master plan serial).

---

## 7. Ringkasan Plan

| Item | Detail |
|---|---|
| **Task total** | 9 (M5-T, M5-I, M5-G, M6-T, M6-I, M6-G, M7-T, M7-I, M7-G) = 3 part × 3 step |
| **Golden test** | 6 GS (GS23–GS28) + existing NT1–NT4 |
| **Lane** | Lane Suci serial (1 penulis), Lane Aman paralel (riset/dokumentasi) |
| **Commit convention** | `M5: K5 Product Card Horizontal`, `M6: K6 Bundle Variant`, `M7: K7 Availability Chip System` |
| **Tag produksi** | `g8i-production-v1` (SEBELUM docs #75, setelah K14 selesai di sesi berikutnya) |
| **Soak** | ≥2 hari → checkpoint 19 Des Track D → Tahap C |

---

**GATE PLAN: MENUNGGU ACC**

> Plan ini komprehensif, trace-to-blueprint v2.6 + Stitch project `9722280792257201400`, RED-first GS23–GS28 dengan fixture dari `code.html` + `design-tokens.json`, lane suci serial, evidence kanonik, stop condition jelas. Jika founder meminta perubahan, perbarui plan dulu, minta ACC ulang.