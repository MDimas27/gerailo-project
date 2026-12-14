# Plan G8i K8–K14 — Remaining Parts (Serial After K7)

> **SSoT fungsional**: `docs/SSOT/Gerailo_Blueprint.md` v2.6 (Blueprint §7.4 katalog publik)
> **SSoT visual**: Stitch project aktif `9722280792257201400` → `design/stitch/katalog_produk_publik/code.html` lines 215–260 + `design-tokens.json` (53 warna Material-3 eksak)
> **Parent plan**: `plans/W4-G8I-KATALOG-FIDELITY.md` (T8–T14 of 14)
> **PREVIOUS**: K1–K7 SELESAI (commits `91094ea` → `0cc4b7a`)

---

## 1. Tujuan Sesi + Kondisi Staging Setelah Selesai

**Tujuan**: Implementasi serial **K8 → K9 → K10 → K11 → K12 → K13 → K14** (7 part = 7 commit = 7 CI run) untuk melengkapi halaman katalog publik buyer `/toko/:slug` (M9 Fase 1).

**Kondisi staging setelah selesai (K14 done)**:
- `apps/web/src/routes/katalog-toko.tsx`: Semua 14 part K1–K14 layout identik desain Stitch
- **GS29–GS34 HIJAU** vs bundle pra-K1 + GS0 throw terbukti
- **Semua elemen FITUR-BARU tetap absen**: rating, keranjang, angka stok numerik, "Estimasi Tiba", wishlist, filter harga, sort, pagination
- **Regresi penuh hijau**: katalog 22 CEK + CEK26 + order-stitch/m8 regresi 11 suite (`--workers=1`)
- **Evidence kanonik**: `docs/evidence/g8i/` (red-run/GS29-34-red.json, green-run/GS29-34-green.json, after/HP+desktop per part, review.json, retest-results.json, prep-visual/)
- **Bundle staging baru**, Worker Version ID baru (source UI-only), CI hijau 4/4
- **Tag produksi**: `g8i-production-v1` dibuat **SEBELUM docs** (#75), soak ≥2 hari → checkpoint 19 Des Track D → Tahap C

---

## 2. Task Berurutan (Urutan Beku — 1 Part = 1 Commit = 1 CI Run)

| # | Task (Part) | File Utama | Deskripsi Singkat | Status |
|---|---|---|---|---|
| **M8** | **K8 Empty State Search** | `katalog-toko.tsx` | Polish existing placeholder: search_off icon w-14 h-14 rounded-full bg-surface-container text-outline; headline-sm "Produk Tidak Ditemukan"; body-sm saran kata kunci; button h-10 px-4 rounded-lg bg-secondary-container text-on-secondary-container "Lihat Semua Produk" → reset search+category | ☐ |
| **M8-T** | **RED Test GS29** | `tests/g8i-fidelity.spec.ts` | Add GS29 (empty state style) | ☐ |
| **M8-I** | **Implement K8** | `katalog-toko.tsx` | Polish empty state per Stitch lines 215–224 | ☐ |
| **M8-G** | **GREEN Test + CI Deploy** | - | Run GS29 GREEN, push, CI deploy staging, verify | ☐ |
| **M9** | **K9 Trust Section** | `katalog-toko.tsx` | Polish existing placeholder: format_image_left icon text-primary text-[20px]; "Kenapa Berbelanja di {nama_toko}?"; grid-cols-2 gap-2 check_circle text-status-success text-[18px] shrink-0 + body-sm text-on-surface-variant (2 item minimum) | ☐ |
| **M9-T** | **RED Test GS30** | `tests/g8i-fidelity.spec.ts` | Add GS30 (trust section style) | ☐ |
| **M9-I** | **Implement K9** | `katalog-toko.tsx` | Polish trust section per Stitch lines 227–242 | ☐ |
| **M9-G** | **GREEN Test + CI Deploy** | - | Run GS30 GREEN, push, CI deploy staging, verify | ☐ |
| **M10** | **K10 Sticky Bottom CTA Bar** | `katalog-toko.tsx` | Verify existing: fixed bottom-0 z-40 bg-surface/95 backdrop-blur-xl border-t border-border shadow-[0_-4px_20px_rgba(0,0,0,0.08)] pb-safe; label-sm text-[11px] text-text-secondary "Pesan langsung tanpa daftar" + label-md font-semibold truncate nama toko; CTA Chat WA h-11 px-5 rounded-xl bg-primary text-on-primary font-label-lg shadow-md active:bg-primary-container | ☐ |
| **M10-T** | **RED Test GS31** | `tests/g8i-fidelity.spec.ts` | Add GS31 (bottom CTA bar style) | ☐ |
| **M10-I** | **Implement K10** | `katalog-toko.tsx` | Verify/polish bottom bar per Stitch lines 244–255 | ☐ |
| **M10-G** | **GREEN Test + CI Deploy** | - | Run GS31 GREEN, push, CI deploy staging, verify | ☐ |
| **M11** | **K11 Toast System** | `katalog-toko.tsx` | Hook up existing DOM: showToast() function, call from handleShare (K12) + copy link; fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-inverse-surface text-inverse-on-surface rounded-full shadow-lg font-label-md; check_circle text-primary-fixed; message; auto-hide 2200ms | ☐ |
| **M11-T** | **RED Test GS32** | `tests/g8i-fidelity.spec.ts` | Add GS32 (toast style) | ☐ |
| **M11-I** | **Implement K11** | `katalog-toko.tsx` | Implement toast logic per Stitch lines 257–260 | ☐ |
| **M11-G** | **GREEN Test + CI Deploy** | - | Run GS32 GREEN, push, CI deploy staging, verify | ☐ |
| **M12** | **K12 Share Link** | `katalog-toko.tsx` | Header share button (K1) + Profil "Salin Link" (K2) → implement navigator.clipboard.writeText(window.location.href) + showToast("Link katalog berhasil disalin!") | ☐ |
| **M12-T** | **RED Test GS33** | `tests/g8i-fidelity.spec.ts` | Add GS33 (share button style) | ☐ |
| **M12-I** | **Implement K12** | `katalog-toko.tsx` | Implement share logic per Stitch lines 52–60 | ☐ |
| **M12-G** | **GREEN Test + CI Deploy** | - | Run GS33 GREEN, push, CI deploy staging, verify | ☐ |
| **M13** | **K13 Order WA Template** | `katalog-toko.tsx` + `packages/shared/src/wa-katalog.ts` | Verify existing: `tautanWaKatalog(kontak, teksPesanKatalog({namaToko, produk, varian, qty, linkKatalog}))` — already used in KartuProduk | ☐ |
| **M13-T** | **RED Test GS34** | `tests/g8i-fidelity.spec.ts` | Add GS34 (functional test only) | ☐ |
| **M13-I** | **Implement K13** | - | Verify existing helper works | ☐ |
| **M13-G** | **GREEN Test + CI Deploy** | - | Run GS34 GREEN, push, CI deploy staging, verify | ☐ |
| **M14** | **K14 Gallery Modal** | `katalog-toko.tsx` | Keep existing (already good: fullscreen, navigation, thumbnails, ESC/backdrop close); Polish: ensure "N foto" indicator visible on image hover | ☐ |
| **M14-T** | **RED Test GS34** | `tests/g8i-fidelity.spec.ts` | Add GS34 (gallery functional test) | ☐ |
| **M14-I** | **Implement K14** | `katalog-toko.tsx` | Polish gallery per Stitch (existing good) | ☐ |
| **M14-G** | **GREEN Test + CI Deploy** | - | Run GS34 GREEN, push, CI deploy staging, verify | ☐ |

> **Catatan**: Tiap part = 1 commit atomik `M8: K8 Empty State Search`, `M9: K9 Trust Section`, dst. CI staging deploy setelah setiap GREEN test. **Serial wajib** — K9 baru setelah K8 HIJAU, dst.

---

## 3. Golden Test Matrix (WAJIB — Ditetapkan di Fase Ini)

| Test | Fixture | Assert | RED Proof | File |
|---|---|---|---|---|
| **GS0** (CEK0 throw) | Bundle pra-K1 `index-CVFN1mu7.js` | `expect(GS0).toThrow()` — anti RED-overtake | Jalankan GS vs bundle lama → FAIL | `tests/g8i-fidelity.spec.ts` |
| **GS29** Empty State Search | `code.html` lines 215–224: `search_off` icon `w-14 h-14 rounded-full bg-surface-container text-outline`; headline-sm; body-sm; button `h-10 px-4 rounded-lg bg-secondary-container text-on-secondary-container` | Icon `56x56px`, `bg` = `surface-container` (#e4effd), `color` = `outline` (#6e7977); button `40px` height, `bg` = `secondary-container` (#bdece2), `color` = `on-secondary-container` (#416c65) | VS bundle pra-K1 → empty state style salah | `tests/g8i-fidelity.spec.ts` |
| **GS30** Trust Section | `code.html` lines 227–242: `check_circle text-status-success text-[18px]` + `body-sm text-on-surface-variant` grid-cols-2 | Icon `color` = `status-success` (#15803D), `size` = `18px`; text `fontSize` = body-sm (13px), `color` = `on-surface-variant` (#3e4947) | VS bundle pra-K1 → trust icon/text style salah | `tests/g8i-fidelity.spec.ts` |
| **GS31** Sticky Bottom CTA Bar | `code.html` lines 244–255: `fixed bottom-0 z-40 bg-surface/95 backdrop-blur-xl border-t border-border shadow-[0_-4px_20px_rgba(0,0,0,0.08)] pb-safe`; CTA `h-11 px-5 rounded-xl bg-primary text-on-primary font-label-lg shadow-md` | `position` = `fixed`, `bottom` = `0`, `zIndex` = `40`, `bg` = `surface/95`, `backdropFilter` = `blur`, `paddingBottom` ≥ `env(safe-area-inset-bottom)`; CTA `44px` height, `borderRadius` = `0.75rem`, `bg` = `primary`, `color` = `on-primary`, `fontSize` = label-lg (15px/22px/600), `boxShadow` = `shadow-md` | VS bundle pra-K1 → bottom bar z-index/position/pb-safe/CTA style salah | `tests/g8i-fidelity.spec.ts` |
| **GS32** Toast System | `code.html` lines 257–260: `fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-inverse-surface text-inverse-on-surface rounded-full shadow-lg`; `check_circle text-primary-fixed` | `position` = `fixed`, `top` = `64px` (top-16), `zIndex` = `50`, `bg` = `inverse-surface` (#27313c), `color` = `inverse-on-surface` (#e8f2ff), `borderRadius` = `9999px`, `boxShadow` = `shadow-lg`; icon `color` = `primary-fixed` (#9cf2e8) | VS bundle pra-K1 → toast position/z-index/style/icon color salah | `tests/g8i-fidelity.spec.ts` |
| **GS33** Share Link Button | `code.html` lines 52–60: header `w-10 h-10` + profil `h-11 px-3.5 bg-secondary-container text-on-secondary-container` | Header button `40x40px`; profil CTA `44px` height, `bg` = `secondary-container`, `color` = `on-secondary-container` | VS bundle pra-K1 → share button style salah | `tests/g8i-fidelity.spec.ts` |
| **GS34** Gallery Modal Keep | Existing implementation + polish trigger "Lihat foto" + indicator | Modal opens on image click; shows all photos; navigation works; ESC/backdrop close | VS bundle pra-K1 → gallery tidak buka / navigasi rusak / tidak ada indicator | `tests/g8i-fidelity.spec.ts` |

---

## 4. Lane & Kepemilikan Berkas

| Lane | Agent | Boleh Menulis | Serial/Paralel | Gate |
|---|---|---|---|---|
| **Lane Suci (Serial)** | Execution Engineer (agent ini) | `apps/web/src/routes/katalog-toko.tsx`, `tests/g8i-fidelity.spec.ts` (GS29–GS34) | **Serial wajib** — M8→M9→M10→M11→M12→M13→M14 | Setiap part: GS MERAH → implement → GS HIJAU → commit |
| **Lane Aman (Paralel)** | - | Dokumentasi PREP, riset desain (tanpa tulis), teks UI copy, capture screenshot prep-visual | Paralel dengan Lane Suci | Tidak perlu gate terpisah |
| **DB/RPC/Jurnal/Uang** | **TIDAK ADA** — sesi ini murni UI | - | - | - |

---

## 5. Definition of Done

| Kriteria | Target |
|---|---|
| **Build** | `pnpm build` hijau (0 error, 0 warning baru) |
| **Typecheck** | `pnpm typecheck` hijau |
| **Lint** | `pnpm lint` 0 error (check:mojibake permanen) |
| **Golden Test** | **GS29–GS34 HIJAU** (vs bundle pra-K1 GS0 throw terbukti) |
| **Vitest** | Angka kanonik **≥ 491** (tidak turun; test baru GS29–GS34 + existing) |
| **pgTAP** | **29/879** tetap (nol DB/RPC/migrasi) |
| **Smoke HP Staging** | Katalog 22 CEK + CEK26 + order-stitch/m8 regresi 11 suite **HIJAU** (`--workers=1`) |
| **Device Test Buyer** | Manual founder HP incognito + refresh ×2: slug uji staging, K8–K14 visual match desain Stitch |
| **Evidence** | `docs/evidence/g8i/` lengkap: `red-run/GS29-34-red.json`, `green-run/GS29-34-green.json`, `after/` (HP+desktop per K8–K14 + full), `review.json`, `retest-results.json` (kanonik), `prep-visual/` (before/after berdampingan render Stitch) |
| **Review** | `/ecc-review` **MERGE** (CEK1–CEK10 PASS, temuan non-blokir dicatat) |
| **Provenance** | Tag `g8i-production-v1` **SEBELUM docs** (#75); CI run ID, commit, bundle hash, Worker Version ID, rollback target tercatat |
| **Soak** | ≥2 hari di `main` sebelum checkpoint 19 Des |

---

## 6. Risiko + Mitigasi + Rollback + BACKLOG

| Risiko | Mitigasi |
|---|---|
| **Fidelity visual mismatch** (OKLCH vs RGB) | RED-first computed-style per part; pakai **arbitrary hex** untuk warna desain eksak; CI guard `sync-design-tokens.mjs` (Tahap C); capture AFTER berdampingan render Stitch |
| **RED overtake** | Bukti RED UI = statik (bundle pra-K1 `index-CVFN1mu7.js`) + RED asli di Vitest GS; jalankan GS **sebelum** push commit UI |
| **Roundtrip PowerShell mojibake/BOM** | **Edit tool / write file saja** — jangan PowerShell `.Replace()|Set-Content`; verifikasi `git diff` + grep `â€|â†|EF BB BF` = 0 sebelum commit |
| **Guard absensi terlampau** | Katalog 22 CEK + CEK26 **wajib hijau setelah setiap part** — CI job guard absensi menjalankan `grep` pada bundle untuk kata kunci terlarang |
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

## 7. Ringkasan Plan

| Item | Detail |
|---|---|
| **Task total** | 21 (M8–M14 × 3 step = 7 part × 3 step) |
| **Golden test** | 6 GS (GS29–GS34) |
| **Lane** | Lane Suci serial (1 penulis), Lane Aman paralel (riset/dokumentasi) |
| **Commit convention** | `M8: K8 Empty State Search`, `M9: K9 Trust Section`, `M10: K10 Sticky Bottom CTA Bar`, `M11: K11 Toast System`, `M12: K12 Share Link`, `M13: K13 Order WA Template`, `M14: K14 Gallery Modal` |
| **Tag produksi** | `g8i-production-v1` (SEBELUM docs #75, setelah K14 selesai) |
| **Soak** | ≥2 hari → checkpoint 19 Des Track D → Tahap C |

---

**GATE PLAN: MENUNGGU ACC**

> Plan ini komprehensif, trace-to-blueprint v2.6 + Stitch project `9722280792257201400`, RED-first GS29–GS34 dengan fixture dari `code.html` + `design-tokens.json`, lane suci serial, evidence kanonik, stop condition jelas. Jika founder meminta perubahan, perbarui plan dulu, minta ACC ulang.