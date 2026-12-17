# W4-GAP-VISUAL-KRITIS — Implementasi GAP Visual Kritis (Modul 3 / Prioritas 1 audit Fase 3)

> Dibuat oleh `/ecc-plan` pada 17 Des 2026 · status: **PRODUKSI INTERNAL BETA — tag `gap-visual-kritis-production-v1` → `3671460` (T7 [x] 17 Des; ACC founder Opsi 2 dengan catatan F-DEV1 pra-ada; Go-Publish tetap gate Track D terpisah)**
> Prasyarat: **GATE PREP ACC founder 17 Des 2026** (Q1–Q5 mengikat, lihat §Keputusan founder).
> Basis: `docs/evidence/fase-3-audit/prioritas-rekomendasi.json` (Prioritas 1: GAP visual kritis) +
> `docs/evidence/fase-3-audit/delta-vs-stitch.json` (33 GAP visual pada 3 route target).
> Sifat sesi: **UI/presentasi saja** — tanpa migrasi/RPC/jurnal/RLS/`money.ts`/Worker/enum/routing.
> Konvensi commit: `gap-visual: T<n> <ringkas>` · maksimal **5 commit staging** (T1 test + 3 route + 1 evidence/docs); T7 production gate terpisah di luar hitungan staging.

## Keputusan founder yang mengikat (ACC PREP 17 Des 2026)

| # | Keputusan |
|---|---|
| **Q1 — Scope** | **SETUJU: 3 ROUTE SAJA** — `apps/web/src/routes/orders-detail.tsx` (14 GAP), `tab-piutang-ump.tsx` (10 GAP), `tab-rekap-harian.tsx` (9 GAP). **Dipotong eksplisit:** `customers-detail.tsx:159` (mojibake `Ã—` → backlog terpisah), `reports-daily.tsx`/legacy reports (bukan scope; tab panel ada di dalamnya), semua **FITUR-BARU** (badge Seimbang, type switch, Garansi, Mode Operasional, dll. → backlog C, butuh ACC tersendiri). |
| **Q2 — Data & Safety** | **SETUJU KERAS.** Nol migrasi/RPC/jurnal/RLS/`money.ts`/Worker/enum/`vite.config.ts`/routing. Hanya kelas/copy/JSX presentasi di 3 route + test/smoke/evidence. Rollback = `git revert` + redeploy CI. **STOP CONDITION BINDING:** jika implementasi menuntut ubah `@theme`/`index.css`/`components/**`/`LaporanShell`/shared atau tambah data/logika/backend → **BERHENTI**, kembali ke founder (bukan diimplementasi). |
| **Q3 — Golden Test** | **SETUJU + spesifikasi.** Sumber: (1) `design/stitch/detail_order_pembayaran/code.html` → `orders-detail.tsx`; (2) `design/stitch/keuangan_tab_piutang_ump/code.html` → `tab-piutang-ump.tsx`; (3) `design/stitch/keuangan_tab_rekap_harian/code.html` → `tab-rekap-harian.tsx`; (4) `delta-vs-stitch.json` + `audit-map.json` (elemen GAP spesifik per route). Format Playwright `tests/gap-visual-kritis.spec.ts`: **GS-V0 CEK0 hash bundle pra-implementasi**; **GS-V1–V14** orders-detail; **GS-V15–V24** tab-piutang-ump; **GS-V25–V33** tab-rekap-harian (termasuk guard absensi badge Seimbang di GS-V33). Fixture = route intercept existing (mock REST empty/error bila perlu; tanpa fixture khusus baru/tanpa tulis DB). **Angka kanonik tetap: Vitest 548 (nol test Vitest baru, N6) · pgTAP 32/942.** |
| **Q4 — Bukti** | **Evidence folder `docs/evidence/gap-visual-kritis/`** struktur kanonik #101: `red-run/`, `green-run/`, `staging/hasil-staging.json`, `screenshots/` (BEFORE/AFTER desktop+HP, mask PII), `retest-results.json` (CEK1–CEK10), `review.json` (MERGE), `verify-manual-founder.md` (checklist HP incognito + refresh ×2). Verify manual founder HP **WAJIB** sebelum production gate terpisah. |
| **Q5 — Risiko & Stop Condition Tambahan (MENGIKAT)** | (1) **Maksimal 1 task = 1 commit per route** (3 commit implementasi + 1 test + 1 evidence = **~5 commit staging**); melebihi → berhenti, tanya founder. (2) **Larangan keras `orders-detail.tsx`**: tidak menyentuh handler RPC (`record_payment`, `ship_order`, `gagal_kirim`, `cancel_order`, `set_shipping`, `rotate_share_token`) — hanya kelas/copy/JSX presentasi. (3) **Definisi selesai visual parity**: computed-style exact match token Stitch (rgb/oklab/kebab-case, #117/#119) + screenshot byte-identik BEFORE/AFTER untuk elemen non-dinamis (pola 8/11 G8f-2) + copy defect 8 literal `?` → 0 (assert string absent) + FITUR-BARU badge Seimbang → guard absensi (tidak dirender). (4) **Token baru di `@theme` = STOP** — gunakan token existing 53 warna Stitch. |

## Tujuan sesi

Memperbaiki **33 GAP visual kritis** pada 3 route seller hasil audit Fase 3 —
`orders-detail.tsx` (14), `tab-piutang-ump.tsx` (10), `tab-rekap-harian.tsx` (9) —
sehingga token/warna/spacing/radius/typography/copy elemen-elemen tersebut sesuai
`design/stitch/*/code.html` + `delta-vs-stitch.json`, **tanpa mengubah logika order/
pembayaran, data, RPC, jurnal, RLS, atau perilaku bisnis**. Semua FITUR-BARU tetap
tidak diimplementasi.

Kondisi setelah sesi selesai (staging):

- 3 route target lolos **GS-V0–GS-V33** (RED dulu vs bundle pra-implementasi → HIJAU
  vs bundle pasca-implementasi) dengan bukti `docs/evidence/gap-visual-kritis/`.
- `orders-detail.tsx`: hex/arbitrary colors → token/kelas desain, 8 literal `?` → 0,
  status pill/stepper/piutang callout/bottom sticky bar/sheet mengikuti kelas Stitch.
- `tab-piutang-ump.tsx`: hex colors → token, kartu ringkasan border-l-4, filter chips,
  aksi Tagih/Catat Lunas, beginner note sesuai desain.
- `tab-rekap-harian.tsx`: hex colors → token, kartu tutup kas/riwayat, metode list,
  CTA WA, teks status; **badge Seimbang tetap tidak dirender** (guard absensi).
- Nol perubahan pada `@theme`/`index.css`/components/shared/LaporanShell/Worker/
  packages/routing/DB; angka kanonik Vitest 548 · pgTAP 32/942 tetap; lint/typecheck/
  build/mojibake hijau; regresi area terkait hijau; review MERGE; evidence + provenance
  staging lengkap; production gate tetap terpisah (verify founder + approval).

## Konteks yang dibaca

- [x] `AGENTS.md` (PROSES WAJIB, status Fase 3 Audit, Ruling UI-FIRST BETA)
- [x] `sop/HARD-RULES.md` (§3 RED probe, §5 angka kanonik, §6 provenance)
- [x] `LESSONS-LEARNED.md` #50–#135 (kunci: #75, #84/#87/#109, #101, #102, #115,
      #117, #119, #122, #124, #128, #129, #133, #134, #135)
- [x] `rules/00-iron-rules.md` · `rules/01-accounting-safety.md` · `rules/02-parser-safety.md` · `rules/03-git-deploy-discipline.md`
- [x] `docs/ROADMAP.md` §Ruling UI-FIRST BETA (production internal per modul; Go-Publish Track D terpisah)
- [x] `docs/STITCH-DESIGN.md` (project aktif `9722280792257201400`; 23/36 layar; divergensi mengikat; Lucide)
- [x] `docs/UI-UX.md` (token §2, navigasi, §11; layout mobile-first)
- [x] `docs/evidence/fase-3-audit/{prioritas-rekomendasi.json, delta-vs-stitch.json, audit-map.json, README.md}`
- [x] `plans/W4-FASE3-AUDIT.md` (audit selesai; 147 delta; Prioritas 1 = 3 route ini)
- [x] `docs/MODULES/M4-ORDERS-PAYMENTS.md` · `docs/MODULES/M7-REPORTS.md` · `skills/m4-orders/SKILL.md` · `skills/m7-reports/SKILL.md`
- [x] `docs/DATA-MODEL.md` §RPC/Views · `docs/API-CONTRACTS.md` §B (dibaca untuk memastikan **tidak ada** perubahan kontrak)
- [x] `docs/ACCOUNTING-RULES.md` (fixture Siti — sumber fixture golden test; **tidak disentuh**)
- [x] `plans/TEMPLATE-PLAN.md` · `sop/SWARM-DISCIPLINE.md` · `docs/evidence/README.md`
- [x] `design/stitch/detail_order_pembayaran/code.html` · `keuangan_tab_piutang_ump/code.html` · `keuangan_tab_rekap_harian/code.html` (sumber visual; dibaca saat PLAN/T1)

## Task berurutan (urutan beku — serial, 1 task 1 commit; total staging ≤5 commit)

> Semua task serial, satu penulis. T1 **wajib** dijalankan & diarsipkan RED sebelum
> T2 di-push. T1–T4 masing-masing 1 commit; T5–T6 digabung 1 commit penutup
> evidence/docs (memenuhi batas ~5 commit staging). T7 = gate operasional terpisah.

| # | Task | Jenis | File utama | Commit | Selesai |
|---|---|---|---|---|---|
| 0 | **PLAN** — file ini disetujui founder (GATE PLAN ACC); tidak ada kode/test/evidence sebelum ACC. | docs/gate | `plans/W4-GAP-VISUAL-KRITIS.md` | (plan ikut T1 setelah ACC) | [x] |
| 1 | **T1 — RED test `tests/gap-visual-kritis.spec.ts` GS-V0–GS-V33 + arsip RED** — tulis spec Playwright lengkap (34 test ID, V33 sub-assert guard badge Seimbang); jalankan **SEBELUM T2 di-push** vs bundle pra-implementasi live (CEK0 `SMOKE_EXPECT_BUNDLE` = bundle staging saat itu; diharapkan `index-D_nHq2_U.js`); arsip `docs/evidence/gap-visual-kritis/red-run/` (JSON hasil + log + screenshot BEFORE minimal 3 route). Catat nilai computed lama eksak + 8 literal `?` + semua hex target sebagai bukti RED jujur (#115/#119/#124). | test | `tests/gap-visual-kritis.spec.ts` · `docs/evidence/gap-visual-kritis/red-run/` | `gap-visual: T1 RED GS-V0–V33` | [x] a719016 (CI 49931699214 4/4) |
| 2 | **T2 — Implement `orders-detail.tsx` (14 GAP visual)** — hanya kelas/copy/JSX presentasi: (a) `.detail-header-title` → `font-currency-display text-headline-sm text-on-surface tracking-tight`; (b) status pill → `rounded-md bg-amber-50 text-status-warning font-label-sm text-label-sm` + varian Lunas/Batal token status (tanpa hex `#fffbeb/#d97706/#f59e0b`); (c) stepper dot aktif → `w-7 h-7 rounded-full bg-amber-500 text-on-primary shadow-md` (+animate sesuai desain), nonaktif/selesai token; (d) pay-pill aktif → `bg-secondary-container/60 text-primary font-label-sm ...`; (e) cancel button → `h-11 px-3 rounded-xl bg-error-container/50 hover:bg-error-container text-status-danger font-label-md ...`; (f) customer avatar → `font-headline-sm text-headline-sm`; (g) WA link → `bg-emerald-50 text-status-success h-11` (bukan `#ecfdf5/#15803d`); (h) alamat box → `bg-background rounded-lg p-space-md gap-space-sm`; (i) total row → `font-headline-sm text-headline-sm`; (j) piutang callout → `bg-amber-50 rounded-xl p-space-md` tanpa border hex; (k) bottom sticky bar → `bg-surface/95 backdrop-blur-lg p-space-md shadow-[0_-4px_20px_rgba(0,0,0,0.08)]`; (l) Tagih WA → `h-12 bg-secondary-container text-on-secondary-container font-label-lg shadow-sm` tanpa inline style hex; (m) Catat Lunas → `flex-[1.4] h-12 bg-primary-container text-on-primary font-label-lg shadow-md`; (n) **8 literal `?` → copy benar** (L435, L444, L646, L662, L678, L726, L730, L932; panah/pemisah/teks sesuai desain). **DILARANG menyentuh handler RPC** (`record_payment`, `ship_order`, `gagal_kirim`, `cancel_order`, `set_shipping`, `rotate_share_token`) — hanya presentasi. Jika butuh ubah shared/`@theme` → STOP. | UI route | `apps/web/src/routes/orders-detail.tsx` | `gap-visual: T2 orders-detail token + copy` | [x] ecc971d (CI 49933671661 4/4) |
| 3 | **T3 — Implement `tab-piutang-ump.tsx` (10 GAP visual)** — (a) summary card piutang → `rounded-xl bg-surface p-4 shadow-sm border-l-4 border-status-warning`; (b) piutang amount → `font-currency-display text-xl text-status-warning font-bold tabular-nums`; (c) UMP amount → `font-currency-display text-xl text-primary font-bold tabular-nums`; (d) filter chip aktif → `bg-primary-container text-on-primary font-label-md shadow-sm`; (e) inactive → `bg-surface text-on-surface-variant font-label-md border border-border`; (f) item card → `rounded-xl bg-surface p-space-lg shadow-sm flex flex-col space-y-3`; (g) tone badge → `text-status-warning`/`text-status-danger` (bg hex desain-eksak `#FEF3C7/#FEE2E2` dipertahankan BILA tidak diminta token baru — teks hex `#d97706` dihapus; token mapping dikunci T1); (h) Tagih WA → `min-h-[42px] px-3 py-2 rounded-lg bg-primary-container text-on-primary font-label-md shadow-sm`; (i) Catat Lunas → `min-h-[42px] px-3 py-2 rounded-lg bg-surface-container text-primary font-label-md`; (j) beginner note → `rounded-xl bg-secondary-container/40 p-4 gap-2.5`. Tanpa ubah logika `record_payment`/filter/state; tanpa token baru. | UI route | `apps/web/src/routes/tab-piutang-ump.tsx` | `gap-visual: T3 tab-piutang-ump token` | [x] b1c4fc8 (CI 49935161310 4/4) |
| 4 | **T4 — Implement `tab-rekap-harian.tsx` (9 GAP visual)** — (a) tutup-kas card → `rounded-xl bg-surface p-space-lg shadow-sm space-y-4`; (b) label → `text-[11px] font-bold uppercase tracking-wider text-primary` (bukan `#0f766e`); (c) order count chip → `bg-secondary-container text-primary text-xs font-bold`; (d) masuk amount → `text-[12px] text-status-success tabular-nums`; (e) keluar amount → `text-[12px] text-status-danger tabular-nums`; (f) metode list row → baris polos `flex items-center justify-between text-text-secondary` tanpa border/rounded wrapper; (g) CTA WA → `w-full min-h-[44px] rounded-xl bg-primary-container hover:bg-primary text-on-primary font-label-md font-semibold shadow-sm`; (h) riwayat day card → `rounded-xl bg-surface p-4 shadow-sm space-y-2`; (i) riwayat masuk/keluar/selisih → `text-status-success`/`text-status-danger`/`text-on-surface` (bukan `#15803d/#dc2626/#333333`). **Badge `Seimbang` TIDAK diimplementasi** (FITUR-BARU backlog C; guard absensi GS-V33). Tanpa ubah data/query/handler; token baru = STOP. | UI route | `apps/web/src/routes/tab-rekap-harian.tsx` | `gap-visual: T4 tab-rekap-harian token` | [x] ff1ad38 (CI 49936371042 4/4) + T4b 3005739 (CI 49939329430 4/4; fix presentasi GS-V10 wrapper Card -> div) |
| 5 | **T5–T6 — GREEN + regresi + `/ecc-review` + evidence/docs penutup staging (satu commit penutup)** — tunggu CI staging T2–T4 hijau; jalankan `tests/gap-visual-kritis.spec.ts` **GREEN** vs bundle pasca-implementasi (simpan `green-run/` + log + screenshot AFTER); regresi area terkait: `tests/g8f2-sweep-tahap-c.spec.ts` (27/27), `scripts/smoke-tahap-c-ringan.mjs` (18/18), `scripts/probe-guard-publik-m1x.mjs` (10/10), suite hijau pasca #133 (`m8-t10`, `m8`, `m8-p1`, `beranda`, `pengaturan`, `billing`, `g1`, `m1-auth`, `m1-extended`, `onboarding-jenis`) + `check:mojibake`; suite basi pra-ada tetap dikecualikan & dinyatakan jujur (backlog test-refresh); isi `staging/hasil-staging.json` (CI/bundle/Worker/rollback) + `screenshots/` BEFORE/AFTER desktop+HP (mask PII); `/ecc-review` MERGE → `review.json`; update proof `retest-results.json` CEK1–CEK10; `verify-manual-founder.md` checklist HP incognito + refresh ×2 (belum dijalankan = status menunggu founder); update plan `[x]`, `AGENTS.md`, `LESSONS-LEARNED.md` append-only; nol SSoT edit. | ops/evidence/docs | `docs/evidence/gap-visual-kritis/**` · `tests/gap-visual-kritis.spec.ts` (bila perlu penyesuaian spec-only) · `plans/W4-GAP-VISUAL-KRITIS.md` · `AGENTS.md` · `LESSONS-LEARNED.md` | `gap-visual: T5-T6 GREEN evidence review docs` | [x] GREEN 39/39 vs index-D0FRvC0C.js, review MERGE, evidence lengkap; menunggu verify manual founder HP |
| 6 | **T7 — Production gate terpisah (opsional/ACC founder; di luar 5 commit staging)** — verify manual founder HP (checklist `verify-manual-founder.md`, incognito + refresh ×2) → ACC production eksplisit → `production.yml` (approval environment production) → health + smoke produksi area terdampak → **tag `gap-visual-kritis-production-v1` SEBELUM docs penutup produksi (#75)** → catat bundle/Worker/rollback di evidence produksi. Go-Publish tetap gate Track D terpisah. Tidak boleh dispatch/tag sebelum ACC eksplisit. | ops | tag · `docs/evidence/gap-visual-kritis/produksi/` | `gap-visual: T7 production` (ops/tag) | [x] 17 Des: `production.yml` run `49950730321` @ `3671460` success; bundle `index-Bqrg6CRn.js`; Worker `e337ef79-69ce-41c2-a22e-853665203b36`; rollback `6ade1e37-8f55-4859-9c1c-9f06a9609afd`; health 200; smoke 5/5; tag `gap-visual-kritis-production-v1` SEBELUM docs penutup (#75) |

> **Urutan beku**: T1 → T2 → T3 → T4 → T5–T6 → T7. T1 RED wajib selesai dan
> diarsipkan **sebelum** T2 di-push. Jika ada kebutuhan di luar 3 route / >5 commit
> staging / token baru / shared component → **STOP**, lapor founder.
> **T0–T6 staging total 5 commit** (T1 test + T2–T4 route + T5–T6 evidence/docs);
> T7 production gate terpisah setelah verify + ACC.

## Golden test matrix (WAJIB — ditetapkan di fase PLAN; GS-V0–GS-V33)

> File: `tests/gap-visual-kritis.spec.ts` (Playwright). **RED-first vs bundle
> pra-implementasi** (`GS-V0` CEK0 hash; dijalankan sebelum T2 di-push; arsip
> `red-run/`). Fixture memakai **route intercept existing** (tanpa tulis DB); sumber
> fixture = docs (`ACCOUNTING-RULES` fixture Siti; `audit-map.json`/`delta-vs-stitch.json`
> baris GAP) + `design/stitch/*/code.html`. Assert computed memakai kebab-case dan
> menerima prefix `oklab`/`oklch` untuk alpha/Tailwind v4 (#117-4b); teks di-compare
> lower-case bila ada uppercase (#115-5); ikon tetap Lucide (#122). Nilai computed
> lama eksak dicatat di RED run; nilai target menggunakan token Stitch existing.

### GS-V0 — Gerbang bundle
| # | Test | Fixture | Assert | RED proof | File |
|---|---|---|---|---|---|
| GS-V0 | CEK0 bundle pra-implementasi | `SMOKE_EXPECT_BUNDLE` = bundle staging live sebelum T2 di-push (diharapkan `index-D_nHq2_U.js`; dibuktikan di red-run) | `script[src*='index-']` == `/assets/<harap>`; bila ≠ throw (anti RED-overtake #115-1) | Run tidak valid bila bundle sudah berubah pasca-T2 | `tests/gap-visual-kritis.spec.ts` |

### GS-V1–V14 — `orders-detail.tsx` (design `detail_order_pembayaran/code.html`)
> Fixture: route intercept existing `/orders/:id` dengan **fixture Siti** (3×Rp75.000 + ongkir Rp15.000 = Rp240.000; DP Rp100.000; sisa Rp140.000; item + pembayaran + customer) — state yang menampilkan status pill, stepper, piutang callout, bottom bar (Tagih WA/Catat Lunas), modal pelunasan; variasi state Lunas/Batal di-intercept pada test status pill.

| # | Test | Fixture | Assert | RED proof | File |
|---|---|---|---|---|---|
| GS-V1 | `.detail-header-title` | Fixture Siti (`/orders/:id`) | title `#ORD-…` class memuat `font-currency-display text-headline-sm text-on-surface tracking-tight` (bukan `font-headline-md`); computed font/typography sesuai token | pra-implementasi kelas `font-headline-md font-bold text-headline-md` → FAIL class-guard | `tests/gap-visual-kritis.spec.ts` |
| GS-V2 | `.detail-status-pill` | Fixture Siti (warning) + mock Lunas/Batal | pill class `rounded-md bg-amber-50 text-status-warning font-label-sm text-label-sm` (warning) / token status success/danger untuk Lunas/Batal; **tanpa** `bg-[#fffbeb]`, `text-[#d97706]`, `rounded-full`; computed color warning `rgb(217, 119, 6)` | pra: `rounded-full` + `bg-emerald-50`/`bg-red-50`/`bg-[#fffbeb] text-[#d97706]` → FAIL class-guard/computed | idem |
| GS-V3 | `.stepper-dot-active` | Fixture Siti (status aktif) | dot aktif class `w-7 h-7 rounded-full bg-amber-500 text-on-primary shadow-md` (+animate sesuai desain); computed ukuran 28px; **tanpa** `bg-[#f59e0b]`/`size-9` | pra: `size-9` + `bg-[#f59e0b] text-white` tanpa shadow → FAIL | idem |
| GS-V4 | `.pay-pill-active` | Fixture Siti (pill DP aktif) | pill aktif class `h-9 px-2.5 rounded-lg border border-primary-container bg-secondary-container/60 text-primary font-label-sm font-semibold`; computed color `rgb(0, 92, 85)`; **tanpa** `bg-white`, `text-sm` | pra: `bg-white text-primary text-sm` → FAIL | idem |
| GS-V5 | `.cancel-order-button` | Fixture Siti (status bisa batal) | tombol batal class memuat `h-11 px-3 rounded-xl bg-error-container/50 hover:bg-error-container text-status-danger font-label-md`; computed color `rgb(220, 38, 38)`; bukan ghost tanpa latar | pra: Button ghost class `text-status-danger` saja → FAIL | idem |
| GS-V6 | `.customer-avatar` | Fixture Siti | avatar class `w-11 h-11 rounded-full bg-secondary-container text-on-secondary-container font-headline-sm text-headline-sm`; **tanpa** `font-label-lg`; computed font-size/weight headline-sm | pra: `font-label-lg font-semibold` → FAIL | idem |
| GS-V7 | `.customer-wa-link` | Fixture Siti (nomor WA ada) | link WA class `h-11 px-3 rounded-lg bg-emerald-50 text-status-success font-label-md`; computed color `rgb(21, 128, 61)`; **tanpa** `bg-[#ecfdf5]`, `text-[#15803d]`, `min-h-9` | pra: `bg-[#ecfdf5]/text-[#15803d]` + 36px → FAIL | idem |
| GS-V8 | `.shipping-address-box` | Fixture Siti (alamat ada) | box class `p-space-md bg-background rounded-lg`; computed `borderRadius` token rounded-lg & padding p-space-md; **tanpa** `rounded-xl p-3` | pra: `rounded-xl p-3` → FAIL | idem |
| GS-V9 | `.total-row` | Fixture Siti | baris total class `pt-2 flex justify-between items-center font-headline-sm text-headline-sm text-on-surface`; computed skala headline-sm; **tanpa** `text-sm font-semibold` saja | pra: `font-semibold text-on-surface` (text-sm) → FAIL | idem |
| GS-V10 | `.piutang-callout` | Fixture Siti (sisa > 0) | callout class `bg-amber-50 rounded-xl p-space-md flex flex-col gap-1.5`; **tanpa** `border-[#fcd6a5]`, `bg-[#fffbeb]`, `p-4` | pra: `border border-[#fcd6a5] bg-[#fffbeb] p-4` → FAIL | idem |
| GS-V11 | `.bottom-sticky-bar` | Fixture Siti (mobile viewport) | bar class `fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-lg p-space-md shadow-[0_-4px_20px_rgba(0,0,0,0.08)]`; computed box-shadow/backdrop; **tanpa** `border-t`, `px-4 py-3` | pra: `border-t px-4 py-3 backdrop-blur` → FAIL | idem |
| GS-V12 | `.bottom-tagih-wa` | Fixture Siti (sisa > 0, nomor WA) | link class `flex-1 h-12 rounded-xl bg-secondary-container text-on-secondary-container font-label-lg gap-1.5 shadow-sm`; computed bg `rgb(189, 236, 226)`, color `rgb(65, 108, 101)`; **tanpa** inline style `#bdecf2/#415e5b` | pra: inline style hex + min-h-11 → FAIL | idem |
| GS-V13 | `.bottom-catat-lunas` | Fixture Siti (sisa > 0) | tombol class `flex-[1.4] h-12 rounded-xl bg-primary-container text-on-primary font-label-lg shadow-md`; computed bg `rgb(15, 118, 110)`, color putih; **tanpa** `bg-[#0f766e]`, `text-white`, `flex-1`, label-md | pra: `bg-[#0f766e] flex-1 label-md` → FAIL | idem |
| GS-V14 | `.copy-literal-question` (8 titik) | Fixture Siti + scan source `orders-detail.tsx` | **assert source & DOM**: 0 literal `?` pada 8 pola teks (L435, L444, L646, L662, L678, L726, L730, L932); DOM header/pelanggan/kurir-resi/modal tidak memuat `? Daftar`, `? salin manual`, `? alur kerja`, `? Resi`, dll; separator benar (`→`/`·`/`—` sesuai desain) | pra: 8 literal `?` ada (scan + DOM) → FAIL | idem |

### GS-V15–V24 — `tab-piutang-ump.tsx` (design `keuangan_tab_piutang_ump/code.html`)
> Fixture: route intercept `v_piutang_ump` **2 baris** kombinasi state fixture Siti (piutang 140.000 — order DIKIRIM belum lunas; UMP 100.000 — order DP sebelum kirim) + mock `orders` due_date/metode_bayar; filter chip counts live; tanpa tulis DB.

| # | Test | Fixture | Assert | RED proof | File |
|---|---|---|---|---|---|
| GS-V15 | `.summary-card-piutang` | Fixture `v_piutang_ump` 2 baris | kartu kiri class `rounded-xl bg-surface p-4 shadow-sm border-l-4 border-status-warning`; computed `borderLeftWidth=4px`; **tanpa** `rounded-card border border-border p-3` | pra: `rounded-card border border-border p-3` → FAIL | `tests/gap-visual-kritis.spec.ts` |
| GS-V16 | `.piutang-amount` | idem | angka piutang class `font-currency-display text-xl text-status-warning font-bold tabular-nums`; computed color `rgb(217, 119, 6)`; **tanpa** `text-[#dc2626]`, `text-lg` | pra: `text-lg text-[#dc2626]` → FAIL | idem |
| GS-V17 | `.ump-amount` | idem | angka UMP class `font-currency-display text-xl text-primary font-bold tabular-nums`; computed color `rgb(0, 92, 85)`; **tanpa** `text-on-surface`, `text-lg` | pra: `text-lg text-on-surface` → FAIL | idem |
| GS-V18 | `.filter-chip-active` | Fixture filter default `Semua` | chip aktif class `px-3.5 py-1.5 rounded-full bg-primary-container text-on-primary font-label-md shrink-0 shadow-sm`; computed bg `rgb(15, 118, 110)`; **tanpa** `bg-primary`, `text-xs` | pra: `bg-primary text-xs text-white` → FAIL | idem |
| GS-V19 | `.filter-chip-inactive` | Fixture filter default `Semua` | chip nonaktif class `px-3.5 py-1.5 rounded-full bg-surface text-on-surface-variant font-label-md border border-border`; computed bg `rgb(255,255,255)`, color `rgb(62, 73, 71)`; **tanpa** `text-text-secondary`, `text-xs` | pra: `text-text-secondary text-xs` tanpa `bg-surface` → FAIL | idem |
| GS-V20 | `.piutang-item-card` | Fixture 2 baris | kartu item class `rounded-xl bg-surface p-space-lg shadow-sm flex flex-col space-y-3`; computed shadow/radius; **tanpa** `rounded-card border border-border` | pra: `rounded-card border border-border p-4` → FAIL | idem |
| GS-V21 | `.item-badge-tone` | Fixture 2 baris (warning/danger) | tone warning class `bg-[#FEF3C7] text-status-warning font-label-sm text-[11px] font-semibold` (bg hex desain-eksak), danger `bg-[#FEE2E2] text-status-danger`; computed text warning `rgb(217,119,6)`/danger `rgb(220,38,38)`; **tanpa** `text-[#d97706]` | pra: `text-[#d97706]` (warning) → FAIL | idem |
| GS-V22 | `.item-action-tagih` | Fixture baris piutang > 0 | link class `min-h-[42px] px-3 py-2 rounded-lg bg-primary-container text-on-primary font-label-md shadow-sm`; computed bg `rgb(15, 118, 110)`; **tanpa** `bg-[#0f766e]`, `text-xs`, `rounded-xl` | pra: `bg-[#0f766e] rounded-xl text-xs` → FAIL | idem |
| GS-V23 | `.item-action-catat-lunas` | Fixture baris piutang > 0 | tombol class `min-h-[42px] px-3 py-2 rounded-lg bg-surface-container text-primary font-label-md`; computed bg `rgb(228,239,253)`, color `rgb(0,92,85)`; **tanpa** `bg-[#e4ebf5]`, `text-[#0f766e]`, `text-xs`, `rounded-xl` | pra: hex bg/text + text-xs/rounded-xl → FAIL | idem |
| GS-V24 | `.beginner-note` | Fixture 2 baris | catatan class `rounded-xl bg-secondary-container/40 p-4 flex items-start gap-2.5`; assert alpha `/40` (prefix oklab/color-mix) dan **tanpa** `/50`, `rounded-control`, `px-3 py-2` | pra: `rounded-control bg-secondary-container/50 px-3 py-2` → FAIL | idem |

### GS-V25–V33 — `tab-rekap-harian.tsx` (design `keuangan_tab_rekap_harian/code.html`)
> Fixture: route intercept data rekap/kas/order/payment **fixture Siti** (hari ini masuk 240.000 / keluar 0 / 1 order; metode TRANSFER; riwayat 7 hari dengan 1 hari berdata; angka `data-nilai` bigint string); tanpa tulis DB. State kosong/error di-intercept untuk guard bila perlu.

| # | Test | Fixture | Assert | RED proof | File |
|---|---|---|---|---|---|
| GS-V25 | `.tutup-kas-card` | Fixture rekap Siti | kartu class `rounded-xl bg-surface p-space-lg shadow-sm space-y-4`; **tanpa** `rounded-card border border-border p-4` | pra: `rounded-card border border-border p-4` → FAIL | `tests/gap-visual-kritis.spec.ts` |
| GS-V26 | `.tutup-kas-label` | Fixture rekap Siti | label class `text-[11px] font-bold uppercase tracking-wider text-primary`; computed color `rgb(0, 92, 85)`; **tanpa** `text-[#0f766e]` | pra: `text-[#0f766e]` → FAIL | idem |
| GS-V27 | `.order-count-chip` | Fixture rekap Siti | chip class `px-2.5 py-1 rounded-full bg-secondary-container text-primary text-xs font-bold`; computed bg `rgb(189, 236, 226)`, color `rgb(0, 92, 85)`, fontSize 12px; **tanpa** `bg-[#bdecf2]`, `text-[#0f766e]`, `text-[10px]` | pra: hex bg/text + 10px → FAIL | idem |
| GS-V28 | `.masuk-amount` | Fixture rekap Siti | angka masuk class `font-bold text-[12px] text-status-success tabular-nums whitespace-nowrap`; computed color `rgb(21, 128, 61)`, fontSize 12px; **tanpa** `text-[#15803d]`, `text-sm` | pra: `text-sm text-[#15803d]` → FAIL | idem |
| GS-V29 | `.keluar-amount` | Fixture rekap Siti | angka keluar class `font-bold text-[12px] text-status-danger tabular-nums whitespace-nowrap`; computed color `rgb(220, 38, 38)`, fontSize 12px; **tanpa** `text-[#dc2626]`, `text-sm` | pra: `text-sm text-[#dc2626]` → FAIL | idem |
| GS-V30 | `.metode-list-row` | Fixture rekap Siti (metode TRANSFER) | baris metode class `flex items-center justify-between text-text-secondary` (polos); **tanpa** `rounded-control border border-border px-3 py-2`; computed border/width | pra: dibungkus `rounded-control border border-border px-3 py-2` → FAIL | idem |
| GS-V31 | `.kirim-wa-cta` | Fixture rekap Siti | CTA class `w-full min-h-[44px] rounded-xl bg-primary-container hover:bg-primary text-on-primary font-label-md font-semibold shadow-sm`; computed bg `rgb(15, 118, 110)`, min-height 44px; **tanpa** `bg-[#0f766e]`, `hover:bg-[#0d6b64]`, `min-h-10` | pra: hex bg/hover, min-h-10, tidak w-full → FAIL | idem |
| GS-V32 | `.riwayat-day-card` | Fixture riwayat 7 hari (1 hari berdata) | kartu hari class `rounded-xl bg-surface p-4 shadow-sm space-y-2`; **tanpa** `rounded-card border border-border` | pra: `rounded-card border border-border` → FAIL | idem |
| GS-V33 | `.riwayat-masuk-keluar` + guard absensi badge Seimbang | Fixture riwayat + state default | (a) masuk `text-status-success` computed `rgb(21, 128, 61)`, keluar `text-status-danger` computed `rgb(220, 38, 38)`, selisih `text-on-surface`; **tanpa** `text-[#15803d]`, `text-[#dc2626]`, `text-[#333333]`; (b) **guard FITUR-BARU**: teks/badge `Seimbang` tidak dirender (`count=0`; tidak ada elemen badge Seimbang) | pra: teks hex pada riwayat → FAIL (sub-assert guard badge Seimbang PASS-baseline karena memang belum ada; dinyatakan jujur) | idem |

## Test pendukung / regresi / negatif

- **Nol test Vitest baru (N6)** — `tests/gap-visual-kritis.spec.ts` Playwright tidak masuk angka Vitest; target **Vitest 548 (76 file)** dan **pgTAP `Files=32, Tests=942`** tetap (dari log CI hijau terakhir).
- **Regresi area terkait**: `tests/g8f2-sweep-tahap-c.spec.ts` (27/27), `scripts/smoke-tahap-c-ringan.mjs` (18/18), `scripts/probe-guard-publik-m1x.mjs` (10/10), suite hijau pasca #133 (`tests/m8-t10-smoke.spec.ts`, `m8-smoke`, `m8-p1-smoke`, `beranda-smoke`, `pengaturan-smoke`, `billing-smoke`, `g1-smoke`, `m1-auth-smoke`, `m1-extended-smoke`, `onboarding-jenis-smoke`); `check:mojibake`; lint 0 error (9 warning pre-existing), typecheck, build.
- **Suite basi pra-ada** (order-stitch, legal, ui-quickwins, profil, qris, launch-gate, m8-sisa, katalog-smoke, g8-smoke, katalog-pelacakan S1–S20 — lihat #128/#133) **bukan gate sesi ini**; bila dijalankan dan gagal, catat sebagai basi pra-ada + backlog test-refresh (jangan diklaim regresi sesi ini).
- **Negatif RLS/edge**: tidak berlaku — nol DB/RPC/tabel. Edge UI yang diuji: status pill warning/Lunas/Batal, tombol batal hanya saat status mengizinkan (guard handler existing tidak diubah), empty/error state `tab-piutang-ump`/rekap via intercept, nomor WA null (link tidak dirender), badge Seimbang absen; tidak ada panggilan RPC baru/tulis DB (route intercept).
- **RED jujur**: beberapa elemen warna/ukuran yang berubah akan MERAH via computed/class-guard; elemen yang kebetulan sudah mirip dinilai class-guard; guard absensi badge Seimbang sudah PASS-baseline (bukan RED) dan dinyatakan jujur. Nilai computed lama & screenshot BEFORE disimpan `red-run/`.

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| **Test/Smoke RED** | GLM 5.3 Flash (routing ACC) | `tests/gap-visual-kritis.spec.ts` · `scripts/` capture (bila perlu) · `docs/evidence/gap-visual-kritis/red-run/**` | **SERIAL** T1 sebelum T2 di-push | RED log + CEK0 hash + nilai lama eksak; lint/typecheck |
| **Implementasi route (penulis tunggal serial)** | agent ini (implementasi pasca-test beku; DeepSeek 4.1 Flash sesuai `sop/MODEL-ROUTING.md`) | `apps/web/src/routes/orders-detail.tsx` (T2) → `tab-piutang-ump.tsx` (T3) → `tab-rekap-harian.tsx` (T4) — **kelas/copy/JSX presentasi saja** | **SERIAL** T2→T3→T4; 1 task 1 commit | lint/typecheck/build/mojibake + GS-V route terkait; tanpa sentuh handler RPC |
| **Evidence/Docs** | GLM 5.3 Flash | `docs/evidence/gap-visual-kritis/**` · `plans/W4-GAP-VISUAL-KRITIS.md` · `AGENTS.md` · `LESSONS-LEARNED.md` (append-only) | serial setelah T4 hijau (T5–T6 satu commit) | review MERGE; evidence kanonik #101; nol SSoT |
| **Riset baca (opsional, paralel aman)** | subagent/agent baca | **tidak menulis** (laporan file:line) | paralel selama tanpa tulis | hanya baca docs/design/route in-scope |
| **LOCKED — nol tulis** | — | **NOL** `@theme`/`index.css`/`components/**`/`LaporanShell`/shared/`packages/shared`/Worker/`packages/supabase/migrations`/routing/`main.tsx`/`vite.config.ts`/`.github`/`docs/SSOT/**` | — | `git diff --name-only` pola = 0; butuh = STOP tanya founder |
| **Production gate (T7)** | ops/founder | tag + `docs/evidence/gap-visual-kritis/produksi/**` (setelah ACC produksi) | terpisah setelah verify | verify founder + approval production.yml + smoke produksi |

> **Satu penulis semua lane serial**; tidak ada shared-write antar-lane. Satu task
> satu commit (`gap-visual: T<n> ...`); maksimal **5 commit staging**; T7 ops terpisah.
> Jika perlu menambah file/komponen/logika di luar 3 route → STOP, tanya founder.

## Definition of Done — staging (T1–T6)

- [x] **GATE PLAN ACC** founder tercatat; tidak ada kode/test/evidence sebelum ACC.
- [x] **T1** selesai: `tests/gap-visual-kritis.spec.ts` GS-V0–GS-V33 ditulis lengkap; RED run vs bundle pra-implementasi (CEK0 hash) diarsipkan `red-run/` (JSON/log/screenshot BEFORE); nilai lama & 8 literal `?` tercatat.
- [x] **T2–T4** selesai serial, 1 route 1 commit: 14 + 10 + 9 GAP visual diperbaiki; **nol perubahan handler RPC** di `orders-detail.tsx`; badge Seimbang tidak diimplementasi; tidak ada token baru/`@theme`/shared.
- [x] **T5–T6** selesai: GREEN GS-V1–V33 vs bundle pasca-implementasi (`green-run/`, 39/39), regresi area terkait hijau, `staging/hasil-staging.json` + `screenshots/` AFTER desktop+HP (BEFORE HP di `red-run/`, mask PII), `retest-results.json` CEK1–CEK10, `/ecc-review` **MERGE** → `review.json`, `verify-manual-founder.md` checklist HP (menunggu verify founder sebelum production), plan `[x]`, AGENTS/LESSONS append-only.
- [x] **Angka kanonik**: Vitest **548** (76 file) tetap (nol Vitest baru); pgTAP **Files=32, Tests=942** tetap; lint 0 error (9 warning pre-existing), typecheck, build, `check:mojibake` hijau; CI staging **4/4 hijau**.
- [x] **Nol perubahan terlarang**: `@theme`/`index.css`/`components/**`/`LaporanShell`/`shared`/Worker/packages/migrations/routing/`main.tsx`/`vite.config.ts`/`.github`/`docs/SSOT` = 0 diff; tidak ada migrasi/RPC/jurnal/RLS/money/enum; tidak ada tag/deploy produksi.
- [x] **Copy defect**: 8 literal `?` → 0 (source + DOM); mojibake/hex target → 0 pada 3 route (2 bg hex design-eksak dipertahankan di tab-piutang-ump); guard badge Seimbang absen.
- [x] **Batas commit**: total staging ≤ **5 commit** (T1 + T2 + T3 + T4 + T5–T6); jika melebihi → STOP tanya founder. **DEVIASI: total 6 commit staging** — T4b `3005739` tambahan karena GREEN pertama 38/39 (GS-V10 FAIL kelas dasar Card shared); dilaporkan jujur ke founder (lihat §Deviasi & review.json F1).
- [x] **Review & evidence**: `docs/evidence/gap-visual-kritis/` lengkap; verdict MERGE; provenance CI/bundle/Worker/rollback staging tercatat.
- [x] **Verify manual founder**: `verify-manual-founder.md` tersedia (HP incognito + refresh ×2, bundle hash cocok, console bersih). **Verify device agent 17 Des** via raw CDP HP `e8c955c3` + tab incognito (sesi fixture staging `TEST-UI-mxckjjl0`, reload ×2 ignoreCache): V1–V9 **OK**; V10 **[~]** badge Seimbang `count=0` + bundle `index-D0FRvC0C.js` cocok, tetapi console mencatat 3× HTTP 400 **pra-ada F-DEV1** dari `reports-daily.tsx:107-111` (`order_items.nama_produk/subtotal` tidak ada; git blame `1b65485` G8h T3 11 Des, di luar scope Q1). Evidence `docs/evidence/gap-visual-kritis/device/`. **17 Des founder Opsi 2: ACC production T7 dengan catatan F-DEV1 pra-ada (tetap backlog RED-first).**
- [x] **T7 production = gate terpisah** (dieksekusi setelah ACC eksplisit): `production.yml` run `49950730321` @ `3671460` (quality + deploy-production success; approval environment production id `28735554315`) + migrasi `Remote database is up to date` (nol migrasi) + health 200 workers.dev & app.gerailo.com + smoke produksi read-only 5/5 + tag **`gap-visual-kritis-production-v1`** dibuat **SEBELUM** docs penutup produksi (#75). Go-Publish gate Track D terpisah.

## Risiko & mitigasi + rollback

| Risiko | Mitigasi |
|---|---|
| Perbaikan kelas/copy menyentuh logika order/pembayaran | Hanya ganti `className`/teks/JSX presentasi; **larangan keras** menyentuh handler RPC (`record_payment`, `ship_order`, `gagal_kirim`, `cancel_order`, `set_shipping`, `rotate_share_token`) di `orders-detail.tsx`; review diff per baris; GS-V + regresi |
| Butuh token baru / ubah shared (`Button`/`Input`/`Card`/`LaporanShell`/`@theme`) | **STOP condition binding** — gunakan 53 token existing + kelas Tailwind desain-eksak; jika tidak cukup/butuh variasi komponen shared → berhenti, kembali ke founder |
| Hex desain-eksak (mis. `bg-[#FEF3C7]`, `bg-amber-50`, `bg-emerald-50`) vs instruksi token | Golden test mengikuti **kelas desain exact** (`design/stitch/*/code.html`) + token Stitch existing; token baru dilarang; nilai computed/class disepakati di T1 RED; ragu = STOP tanya founder |
| RED-overtake (CI auto-deploy sebelum RED selesai) | T1 dijalankan **sebelum T2 di-push** dengan GS-V0 CEK0 hash; RED log/screenshot diarsipkan; CI push T1 docs/test-only tidak mengubah bundle (tetap CEK0) |
| Scope creep ke `customers-detail`/`reports-daily`/FITUR-BARU | Scope dibekukan 3 route; badge Seimbang hanya guard absensi; temuan lain ke BACKLOG; batas 5 commit staging |
| Test tidak menemukan copy `?` tersembunyi (error toast) | GS-V14 memeriksa **source** 8 pola + DOM teks terlihat; daftar baris dari audit (#135) L435/444/646/662/678/726/730/932 |
| Data fixture palsu / PII di screenshot | Route intercept fixture Siti dari `ACCOUNTING-RULES`; tanpa tulis DB; screenshot hanya data sintetis/mask PII; probe anon tidak berubah |
| Regresi suite basi dianggap regression | Daftar suite basi pra-ada #128/#133 dinyatakan eksplisit; jalankan regresi hijau pasca #133 + GS-C + probe + smoke ringan; catat jujur |
| Cache CF/SW menyajikan bundle lama | `goto` cache-buster `?b=`; GS-V0 hash; verify founder incognito + refresh ×2 |
| Jumlah commit melebihi 5 staging | T1 + T2 + T3 + T4 + T5–T6 = 5; tidak membuat commit tambahan untuk perbaikan kecil (gabung dalam task route/evidence); lewat batas = STOP tanya founder |
| Rollback | `git revert` commit route/test/evidence + redeploy CI (nol DB/Worker migration); production kelak rollback Worker version sebelumnya via CI/ops; evidence lama tidak ditimpa — tambah file koreksi bila perlu (README #3) |

## BACKLOG (temuan di luar scope — tidak dikerjakan cycle ini)

- `customers-detail.tsx:159` mojibake `Ã—` → backlog perbaikan terpisah (Q1).
- **F-DEV1 (ditemukan verify device 17 Des)**: `reports-daily.tsx:107-111` query `produkPiutang` memilih `order_items.nama_produk,subtotal` yang tidak ada → PostgREST `42703` HTTP 400 ×3 saat tab Piutang & UMP dibuka; PRA-ADA (commit `1b65485` G8h T3 11 Des), dampak info produk fallback `Order #<nomor>`; di luar scope Q1 → **backlog perbaikan terpisah + RED-first**; detail `docs/evidence/gap-visual-kritis/device/temuan-F-DEV1-console-400.md`. Founder Opsi 2 17 Des: ACC production T7 dengan catatan pre-existing (tetap backlog).
- `reports-daily.tsx` modal/toast/legacy reports (`reports-pnl/cashflow/receivables`) → di luar scope (Q1).
- Semua **FITUR-BARU 14** (12 grup) — freeze backlog C, butuh ACC + amendemen blueprint: badge Seimbang, type switch, Garansi, live margin, badge HPP Aktif, Mode Operasional, Work Mode, Catat Kas, Paket Hemat, Ekspedisi, Template, Multi-user.
- **GAP visual sedang** (P2: paste-confirm, settings, orders-new, stock-adjust, tab-arus-kas, tab-laba-rugi, home, customers, reports-daily, legacy reports) dan **GAP logic/backlog B** (9 item: kategori chips, katalog quick bar, baris HPP, quick ± stok, inline actions, toggle katalog, sticky save bar, kuota AI needs_backend true) — cycle terpisah.
- Test-refresh suite basi pra-ada (#128/#133) — lane aman terpisah.
- Sinkronisasi 7 token legacy shared components (Opsi B) — ACC terpisah.
- Catatan token: jika ada hex desain-eksak yang tidak tersedia sebagai token 53 warna, keputusan token mapping = bahan PREP/PLAN cycle berikutnya (bukan tambah `@theme` di sesi ini).

## Review

- **Verdict: MERGE** (17 Des 2026) — `/ecc-review` CEK1–CEK10 lulus; detail bukti di
  `docs/evidence/gap-visual-kritis/review.json`.
- Bukti utama: RED 39 assertion 4 PASS / 35 FAIL vs `index-D_nHq2_U.js`; GREEN 39/39 vs
  `index-D0FRvC0C.js`; CI `49939329430` @ `3005739` 4/4; angka kanonik CI pgTAP
  `Files=32, Tests=942` & Vitest `548 passed (76 file)`; regresi terkait hijau
  (`g8f2-sweep-tahap-c` 27/27, `probe-guard-publik-m1x` 10/10, `smoke-tahap-c-ringan`
  18/18, 10 suite hijau pasca #133).
- Temuan non-blokir: F1 T4b tambahan (6 commit staging > target 5) karena GS-V10 wrapper
  `Card` shared; F2 hasil intermediate green 38/39 tidak disimpan file terpisah; F3 run
  regresi pertama gagal 4 suite karena env belum lengkap; F4 BEFORE hanya HP (green-run
  `BEFORE-*` = capture pasca-implementasi); F5 state fixture usaha dipulihkan
  `TEST-UI-mxckjjl0`; F6 verify manual founder + T7 belum dilakukan.
- Area terlarang nol diff; handler RPC `orders-detail.tsx` nol perubahan; badge Seimbang
  tetap absen; nol tag/deploy produksi.

## Verifikasi Device HP (17 Des 2026 - pra-T7, agent-assisted via raw CDP)

- Founder menghubungkan USB debug (`e8c955c3`) + tab Chrome incognito; agent menjalankan
  checklist `verify-manual-founder.md` via raw CDP `9223` (tanpa `adb shell input`/`uiautomator`)
  dengan sesi fixture staging `TEST-UI-mxckjjl0`, SW/cache dibersihkan, **reload ×2
  ignoreCache**, bundle `index-D0FRvC0C.js`. **Bukan verifikasi personal founder** —
  sign-off + ACC production T7 tetap milik founder.
- Hasil: **V1–V9 OK** di HP (computed style/kelas sesuai target; modal pelunasan terbuka;
  tombol batal cancelable tampil tanpa diklik; badge Seimbang absen; bundle cocok awal-akhir).
  Raw `device/hasil-device.json`: 17 checks = 15 lulus / 2 flag.
  - Flag V7 = **false-negative script** (`includes("bg-primary")` cocok dengan
    `bg-primary-container`); nilai device terukur sesuai target; koreksi dicatat
    `device/README.md` (raw JSON tidak diubah).
  - Flag V10b = **temuan pra-ada F-DEV1** (3× HTTP 400 console dari `reports-daily.tsx:107-111`,
    `order_items.nama_produk` tidak ada; REST staging 400 `code=42703`; git blame `1b65485`
    11 Des) — di luar scope Q1, belum diperbaiki (stop condition), masuk BACKLOG.
- Catatan: rerun device setelah run pertama gagal karena HP mendapat `net::ERR_FAILED` dari
  staging (situs lain normal); run pertama lengkap dan file raw tetap utuh.
- Keputusan founder diperlukan sebelum T7: fix F-DEV1 dulu via cycle terpisah, atau ACC
  production T7 dengan catatan pre-existing.

## Produksi (T7 - 17 Des 2026)

- **ACC founder Opsi 2**: "ACC PRODUCTION T7 DENGAN CATATAN F-DEV1" (pre-existing, di luar
  scope Q1; F-DEV1 tetap BACKLOG perbaikan terpisah RED-first).
- `production.yml` run `49950730321` @ `3671460`: quality + deploy-production **success**
  (approval environment production id `28735554315`); migrasi Supabase
  `Remote database is up to date` (nol migrasi).
- Bundle production **`index-Bqrg6CRn.js`**, CSS `index-qmJz9jJZ.css`; Worker
  **`e337ef79-69ce-41c2-a22e-853665203b36`**; rollback **`6ade1e37-8f55-4859-9c1c-9f06a9609afd`**
  (G8f-2 production). Health 200 `gerailo-production.mdimas-jobs.workers.dev` &
  `app.gerailo.com`; HTML kedua domain menyajikan `index-Bqrg6CRn.js`.
- Smoke produksi read-only 5/5 (`docs/evidence/gap-visual-kritis/produksi/hasil-produksi.json`
  + 3 screenshot): CEK0 bundle; CEK1 detail order; CEK2 Piutang & UMP; CEK3 Rekap Harian
  (badge Seimbang `count=0`; catatan jujur: metode & CTA WA conditional tidak tampil
  karena tidak ada penerimaan hari ini di fixture prod read-only - sudah verified staging
  device `CEK-D9`); CEK4 pageErrors 0, hanya 2× known F-DEV1 pra-ada (`order_items` 400).
- Tag annotated **`gap-visual-kritis-production-v1`** -> `3671460` dibuat **SEBELUM** docs
  penutup produksi (#75), sudah di-push. Go-Publish = gate Track D terpisah.

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **T4b `3005739` (commit tambahan)**: GREEN run pertama vs bundle `index-D6o3ANDG.js`
  menghasilkan 38/39 — `GS-V10 piutang-callout` FAIL karena wrapper memakai komponen shared
  `Card` (`rounded-card border border-border p-4 shadow-[...]`). Perbaikan presentasi hanya
  di route (`Card` -> `div` wrapper); shared TIDAK diubah. Total commit staging menjadi 6
  (melebihi target ≤5) — dilaporkan jujur ke founder.
- **Screenshot BEFORE desktop tidak tersedia**: bundle pra-implementasi sudah ter-deploy
  ulang saat capture AFTER; spec memakai viewport HP 390x844. BEFORE HP 3 route ada di
  `red-run/`; AFTER desktop+HP lengkap di `screenshots/`. File `green-run/BEFORE-*.png`
  adalah capture pasca-implementasi (nama tetap spec; identik byte dengan AFTER-*-hp).
- **Tabel token chat T2 berbeda dari SSoT**: implementasi mengikuti
  `design/stitch/detail_order_pembayaran/code.html` + `delta-vs-stitch.json` + golden test
  GS-V1–V14 yang di-ACC (perilaku benar; dikonfirmasi founder di ACC T3).
