# Plan G8i K3 — Sticky Search + Category Tabs (Count Live)

> **SSoT fungsional**: `docs/SSOT/Gerailo_Blueprint.md` v2.6 (Blueprint §7.4 katalog publik)
> **SSoT visual**: Stitch project aktif `9722280792257201400` → `design/stitch/katalog_produk_publik/code.html` lines 74-87
> **Parent plan**: `plans/W4-G8I-KATALOG-FIDELITY.md` (T3 of 14)

---

## 1. Tujuan Sesi + Kondisi Staging Setelah Selesai

**Tujuan**: Implement K3 — Sticky Search + Category Tabs dengan count live dari data RPC.

**Kondisi staging setelah selesai**:
- Search bar: h-11 pl-10 pr-10 rounded-xl bg-surface focus:ring-2 focus:ring-primary, clear button hidden→visible
- Category tabs: sticky top-14 z-30 bg-background/95 backdrop-blur-md, overflow-x-auto no-scrollbar
- Tab aktif: bg-primary text-on-primary font-label-md shadow-sm h-8 px-3.5 rounded-full
- Tab non-aktif: bg-surface text-on-surface-variant hover:bg-surface-container h-8 px-3.5 rounded-full
- **Count live**: "Semua (N)", "Kategori (M)" dari `grup.map(({kategori, items}) => kategori + " (" + items.length + ")")`
- GS20 (tab style) + GS21 (count live) GREEN vs bundle K3
- **No DB/RPC/migrasi/enum changes** — murni UI

---

## 2. Task Berurutan (Urutan Beku — 1 Part = 1 Commit)

| # | Task | File Utama | Deskripsi Singkat | Status |
|---|---|---|---|---|
| T1 | **RED Test GS20-GS21** | `tests/g8i-fidelity.spec.ts` | Add GS20 (tab active/inactive computed-style) + GS21 (count live from RPC) | ☐ |
| T2 | **Implement Search Bar** | `apps/web/src/routes/katalog-toko.tsx` | h-11 input, clear button hidden→visible, sticky top-14 z-30 | ☐ |
| T3 | **Implement Category Tabs** | `apps/web/src/routes/katalog-toko.tsx` | Overflow-x-auto, count live from `grup`, active/inactive styling | ☐ |
| T4 | **GREEN Test + CI Deploy** | - | Run GS20-GS21 GREEN, push, CI deploy staging, verify | ☐ |

---

## 3. Golden Test Matrix (WAJIB)

| Test | Fixture | Assert | RED Proof | File |
|---|---|---|---|---|
| **GS20** Tab Active | `code.html` line 75: `bg-primary text-on-primary font-label-md text-label-md shadow-sm` | `backgroundColor === rgb(0,92,85)`, `color === rgb(255,255,255)`, `fontWeight === 500`, `boxShadow !== none` | VS bundle K2 (no K3) → tab style mismatch | `tests/g8i-fidelity.spec.ts` |
| **GS20** Tab Inactive | `code.html` line 78: `bg-surface text-on-surface-variant hover:bg-surface-container` | `backgroundColor === rgb(255,255,255)`, `color === rgb(62,73,71)`, `hover backgroundColor === surface-container` | VS bundle K2 → inactive tab style mismatch | `tests/g8i-fidelity.spec.ts` |
| **GS20** Tab Height | `code.html` line 75: `h-8 px-3.5 rounded-full` | `height === 32px`, `borderRadius === 9999px` | VS bundle K2 → height/radius mismatch | `tests/g8i-fidelity.spec.ts` |
| **GS21** Count Live "Semua" | Blueprint §7.1: "kategori otomatis dari produk yang tampil" | Tab text contains `Semua (${totalProduk})` where total = `produk.length` | Hardcoded count → fails when data changes | `tests/g8i-fidelity.spec.ts` |
| **GS21** Count Live Per Kategori | Blueprint §7.1: count dari data RPC | Tab text contains `${kategori} (${items.length})` | Hardcoded count → fails when data changes | `tests/g8i-fidelity.spec.ts` |
| **GS21** Count Updates | Data RPC berubah → count berubah | Assert count matches live data | Static count → FAIL | `tests/g8i-fidelity.spec.ts` |

---

## 4. Lane & Kepemilikan Berkas

| Lane | Agent | Boleh Menulis | Serial/Paralel | Gate |
|---|---|---|---|---|
| **Lane Suci (Serial)** | Execution Engineer (ini) | `apps/web/src/routes/katalog-toko.tsx`, `tests/g8i-fidelity.spec.ts` | **Serial wajib** — T1→T2→T3→T4 | Setiap task: RED→implement→GREEN→commit |
| **Lane Aman (Paralel)** | - | Dokumentasi, riset desain | Paralel | Tidak perlu gate terpisah |
| **DB/RPC/Jurnal/Uang** | **TIDAK ADA** — murni UI | - | - | - |

---

## 5. Definition of Done

| Kriteria | Target |
|---|---|
| **Build** | `pnpm build` hijau |
| **Typecheck** | `pnpm typecheck` hijau |
| **Lint** | `pnpm lint` 0 error (check:mojibake permanen) |
| **Vitest** | 500+ tests PASS (tidak turun) |
| **Golden Test** | GS20-GS21 **HIJAU** vs bundle K2 |
| **CI** | Deploy staging 4/4 hijau |
| **Evidence** | `docs/evidence/g8i/` GS20-GS21 GREEN JSON |

---

## 6. Risiko + Mitigasi + Rollback

| Risiko | Mitigasi |
|---|---|
| **Count live hardcoded** | Test GS21 memverifikasi count dari `grup.map(({kategori, items}) => items.length)` secara dinamis |
| **Tailwind class collision** | Pakai exact class dari `code.html`: `h-8 px-3.5 rounded-full` |
| **Sticky z-index conflict** | `z-30` di bawah header `z-50`, above content |
| **Search clear button visibility** | CSS `hidden` class + JS toggle on input |

**Rollback**: `git revert <commit>` → redeploy CI (tanpa DB rollback)

---

## Ringkasan Plan

| Item | Detail |
|---|---|
| **Task total** | 4 (T1 RED test → T2 Search → T3 Tabs → T4 GREEN) |
| **Golden test** | 2 GS (GS20 tab style, GS21 count live) + edge cases |
| **Lane** | Lane Suci serial (1 penulis) |
| **Commit convention** | `M3: K3 Sticky Search + Category Tabs (count live)` |
| **Stop condition** | Butuh kolom/RPC/enum baru = BERHENTI |

---

**GATE PLAN: MENUNGGU ACC**

> Plan ini trace-to-blueprint v2.6 + Stitch `code.html` lines 74-87, RED-first GS20-GS21, lane suci serial. Jika founder meminta perubahan, perbarui plan dulu, minta ACC ulang.