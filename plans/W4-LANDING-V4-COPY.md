# W4-LANDING-V4-COPY — Sinkron copy Landing v4 "Segera hadir" Work Mode pasca deploy Work Order

> Dibuat oleh `/ecc-plan` pada 20 Des 2026 · status: **DISETUJUI — ACC PLAN founder 20 Des 2026; SELESAI STAGING T0–T3 REVIEW MERGE 20 Des; PRODUKSI INTERNAL BETA 23 Des 2026 (T4 ✓, tag `landing-v4-copy-production-v1` → `4fd0499`)**
> Prasyarat: **GATE PREP ACC founder 20 Des 2026** (5 keputusan default Q1–Q5) + `docs/SSOT/Blueprint_v2.9_Amendment_WorkOrder.md` keputusan #10: *"Segera hadir" Work Mode dipertahankan sampai deploy produksi Work Order; **perubahan copy menyusul dengan ACC tersendiri***.
> SSoT visual: `design/stitch/landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm/code.html` (15 Des 2026; project aktif `9722280792257201400`).
> SSoT fungsional: `docs/SSOT/Gerailo_Blueprint.md` v2.9 + `docs/MODULES/FASE0-LANDING-V4.md`.
> Sifat sesi: **UI/presentasi statis `/mulai` saja** — nol DB/migrasi/RPC/jurnal/RLS/`money.ts`/Worker/enum/`@theme`/`index.css`/`components/**`/routing/`vite.config.ts`/`docs/SSOT`/desain.
> Konvensi commit: `landing-copy: T<n> <ringkas>` — staging saja (T1–T3); **production gate T4 terpisah** setelah ACC produksi founder.

## Keputusan founder (ACC PREP 20 Des 2026 — default 5 gate)

| # | Keputusan |
|---|---|
| **Q1 — Scope** | Hanya copy `/mulai` (Landing v4) pasca Work Order produksi 19 Des 2026: hapus label "Segera hadir" pada elemen **Work Mode** yang sudah live. (a) `PILAR_SOLUSI` Pilar 3 → `workMode: false` + copy menyebut **"jasa & proyek"** (frasa live, bukan "Mode Jasa"); (b) `SEBELUM_SESUDAH.baris` nomor 2 & 3 → `badgeSesudah: false` (copy tetap, sudah menyebut fitur live); (c) `HARGA.pro.fitur[2]` hapus sufiks " — Segera hadir" tetapi **badge & judul harga Starter/Pro tetap "Segera hadir" tanpa angka**; (d) `TRUST` **tidak diubah** (guard GS-L7c tetap); (e) docs stale (`docs/MODULES/FASE0-LANDING-V4.md`, `docs/STITCH-DESIGN.md`, `docs/ROADMAP.md`) ikut disinkronkan docs-only (tanpa ubah SSoT). |
| **Q2 — Data & Safety** | **Nol DB/migrasi/RPC/jurnal/RLS/Worker/money.ts/enum.** Penulis tunggal serial konten = 1 agent. File implementasi: `apps/web/src/lib/landing-konten.ts` (`mulai.tsx` hanya bila terbukti perlu, diperkirakan TIDAK berubah karena data-driven). Rollback = `git revert` + CI deploy staging; tidak ada migrasi. |
| **Q3 — Golden Test** | Update `tests/landing-v4.spec.ts` (GS-L5c, baru GS-L8e, pembaruan GS-L10b; GS-L7c/GS-L8a-d/GS-L10a/GS-L11–L15 tetap) + `apps/web/src/lib/landing-konten.test.ts` (baru **L4**; L1–L3 regresi). RED-first: jalankan test baru vs staging live `index-Z1Tx-mqm.js` **sebelum** T2, lalu GREEN vs bundle staging pasca T2. Fixture dari Blueprint v2.9 #10 + `docs/MODULES/FASE0-LANDING-V4.md` + desain 15 Des. |
| **Q4 — Bukti** | Folder baru **`docs/evidence/landing-v4-copy/`**: `red-run/` + `green-run/`, `retest-results.json` format kanonik (`stamp`/`shotDir`/`results[]`), screenshot `CEK<n>-<slug>.png` HP 390×844 + desktop 1366×900, `staging/hasil-staging.json` (CI run, bundle, Worker version, rollback), `review.json` MERGE CEK1–CEK10, `README.md`. **Production deploy/tag (T4) = gate terpisah** setelah verify founder HP + ACC produksi. |
| **Q5 — Risiko/Stop** | Stop bila: butuh backend/data/fitur baru, ubah harga/Pro/kuota/trial/Garansi, menyentuh SSoT/ADR, klaim tidak terbukti live (#128), atau butuh melonggarkan guard selain yang didefinisikan di PLAN ini. |

## Tujuan sesi

Setelah Work Order (Fase 7) resmi **PRODUKSI INTERNAL BETA 19 Des 2026** (`work-order-production-v1` → `87219c8`), copy Landing v4 `/mulai` masih memberi label "Segera hadir" pada fitur Work Mode (Pilar 3, baris Sesudah Kredibilitas/Operasional, fitur Pro). Sesi ini menyelaraskan copy statis `/mulai` agar fitur Work Mode yang **sudah live** (Mode Switcher `/orders` `Semua | Produk | Jasa & Proyek`, pekerjaan jasa & proyek, checklist, catatan progres, foto progres, Ajukan Selesai, serah terima, tracking publik `/t/wrk_…`, template WA) tidak lagi berlabel "Segera hadir", sementara **harga/paket/Pro/kuota/trial tetap "Segera hadir" tanpa angka** (keputusan #10 v2.9; belum ada review legal/billing harga).

Kondisi staging setelah sesi selesai:

- `/mulai` (anon, statis, nol query) lolos **GS-L0–GS-L15** (`tests/landing-v4.spec.ts`) setelah update copy: Pilar 3 tanpa badge "Segera hadir" + memuat frasa "jasa & proyek" dan fitur live; baris Sesudah Kredibilitas/Operasional tanpa badge "Segera hadir"; kartu harga Starter & Pro tetap "Segera hadir" tanpa angka; fitur Pro Work Mode tanpa sufiks "Segera hadir"; trust tidak berubah; Material Symbols 0, Lucide `data-icon` utuh; `/daftar` tetap redirect `/auth/register`.
- Vitest **598 passed (81 file)** (+1 test L4); pgTAP **Files=36, Tests=1194** tetap; lint 0 error (9 warning pre-existing), typecheck, build, `check:mojibake` hijau.
- Evidence kanonik `docs/evidence/landing-v4-copy/` + review MERGE CEK1–CEK10; docs modul + `docs/STITCH-DESIGN.md` + `docs/ROADMAP.md` + `AGENTS.md` + `LESSONS-LEARNED.md` (#151) disinkronkan.
- **Production deploy/tag = T4 terpisah (BELUM di sesi ini)** — menunggu ACC produksi founder.

## Konteks yang dibaca

- [x] `AGENTS.md` (PROSES WAJIB ECC, Ruling UI-FIRST BETA, status 19–20 Des 2026)
- [x] `sop/HARD-RULES.md` (6 aturan keras) + `rules/00-iron-rules.md` + `rules/03-git-deploy-discipline.md`
- [x] `LESSONS-LEARNED.md` #50–#150 (kunci: #56/#134 hash beda staging↔prod, #75 tag sebelum docs, #84/#87/#90 larangan roundtrip PowerShell, #101 evidence kanonik, #102 LESSONS append-only, #122/#123 Lucide/escape, #128 no-fabrication klaim marketing, #142 provenance Landing v4, #149/#150)
- [x] `docs/MODULES/FASE0-LANDING-V4.md` + `plans/W4-FASE0-LANDING-V4.md` (riwayat + kontrak copy 17 Des)
- [x] `skills/ecc-core/SKILL.md` + `plans/TEMPLATE-PLAN.md` + `sop/SWARM-DISCIPLINE.md`
- [x] `docs/SSOT/Blueprint_v2.9_Amendment_WorkOrder.md` keputusan #10 (dasar sah copy menyusul dengan ACC tersendiri)
- [x] `docs/ROADMAP.md` + `docs/STITCH-DESIGN.md` + `docs/UI-UX.md` (konflik stale dicatat → docs sync T3)
- [x] `design/stitch/landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm/code.html` (SSoT visual 15 Des)
- [x] `apps/web/src/lib/landing-konten.ts`, `apps/web/src/routes/mulai.tsx`, `landing-konten.test.ts`, `tests/landing-v4.spec.ts`
- [x] `docs/DATA-MODEL.md` + `docs/API-CONTRACTS.md` + `docs/ACCOUNTING-RULES.md` — **tidak disentuh** (UI statis nol DB/RPC/jurnal)

## Kontrak copy final (ACC pada GATE PLAN)

| Lokasi | Sebelum | Sesudah (usulan ACC) | Trace-to-live |
|---|---|---|---|
| `PILAR_SOLUSI.kartu[2]` (`workMode`) | `workMode: true` → 2 badge "Segera hadir" (top & bottom) | `workMode: false` → **0 badge** "Segera hadir" di kartu Pilar 3 | Work Mode live production 19 Des (`work-order-production-v1`) |
| `PILAR_SOLUSI.kartu[2].isi` | "…tetap luwes dengan status bayar terpisah (COD/DP), foto progres, dan bukti serah terima resmi." | "Ubah chat WA jadi pesanan dalam hitungan detik lewat Smart Paste. Untuk **pekerjaan jasa & proyek**, kelola alur kerja bertahap—**checklist, catatan progres**, status bayar terpisah (COD/DP), **foto progres**, hingga **bukti serah terima resmi**." | `update_work_progress` (checklist/catatan/foto), `submit_completion_proof`, `mark_completed`, pelacakan `/t/wrk_…` |
| `PILAR_SOLUSI.kartu[2].judul` / `.bawah` | "Kelola Pesanan & Pengerjaan Bertahap dalam Satu Pintu" / "Plus foto progres & bukti serah terima" | **tetap** (sudah sesuai fitur live) | — |
| `SEBELUM_SESUDAH.baris[1]` (2. Kredibilitas) | `badgeSesudah: true` → badge "Segera hadir" | `badgeSesudah: false`; copy tetap (menyebut "foto progres dan bukti serah terima") | Work Order live |
| `SEBELUM_SESUDAH.baris[2]` (3. Operasional) | `badgeSesudah: true` → badge "Segera hadir" | `badgeSesudah: false`; copy tetap (menyebut "bukti serah terima") | Work Order live |
| `HARGA.pro.fitur[2]` | "Foto progres pengerjaan, bukti serah terima & multi-status — Segera hadir" | "**Foto progres pengerjaan, bukti serah terima & multi-status**" (tanpa sufiks "— Segera hadir") | Work Order live |
| `HARGA` badge/judul kartu (Starter & Pro) | badge "Segera hadir", "Harga & kuota: Segera hadir", "Harga & kapasitas: Segera hadir" | **tetap persis** (harga/paket/trial belum ada — Blueprint §12.2; tanpa angka) | keputusan #10 v2.9 + ACC 17 Des OPSI B |
| `TRUST` | tanpa "foto progres"/"Mode Jasa", "Contoh Alur" anonim | **tetap persis** | guard GS-L7c dipertahankan |
| Frasa terlarang | "Mode Jasa" dilarang pagewide (GS-L10a) | **tetap dilarang**; pakai "jasa & proyek" | konsistensi UI Work Mode |
| `mulai.tsx` | render badge dari flag `workMode`/`badgeSesudah` | **tidak diubah** (data-driven; badge hanya muncul dari `HARGA` Starter/Pro) | — |

## Task berurutan (urutan beku — serial, 1 task 1 commit)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| T0 | PLAN — kontrak copy + golden matrix + lane (file ini) | docs/gate | `plans/W4-LANDING-V4-COPY.md` | [ ] |
| T1 | Golden test MERAH — update `tests/landing-v4.spec.ts` (GS-L5c, GS-L8e baru, GS-L10b) + `apps/web/src/lib/landing-konten.test.ts` (L4 baru; L1–L3 regresi); jalankan vs staging live `index-Z1Tx-mqm.js` + vitest RED; arsip `docs/evidence/landing-v4-copy/red-run/` | test | `tests/landing-v4.spec.ts`, `apps/web/src/lib/landing-konten.test.ts`, `docs/evidence/landing-v4-copy/red-run/**` | [ ] |
| T2 | Implement copy — `landing-konten.ts` (Pilar 3 `workMode:false` + isi "jasa & proyek"/fitur live; `SEBELUM_SESUDAH` baris 2–3 `badgeSesudah:false`; `HARGA.pro.fitur[2]` tanpa sufiks "Segera hadir"; harga/trust tetap); `mulai.tsx` hanya bila perlu (diharapkan tidak); vitest lokal hijau; commit; push; **CI 4/4**; catat bundle staging baru | kode UI | `apps/web/src/lib/landing-konten.ts` (+`apps/web/src/routes/mulai.tsx` bila perlu) | [x] |
| T3 | GREEN final + evidence + docs + review — jalankan `tests/landing-v4.spec.ts` vs bundle staging pasca T2 (`SMOKE_EXPECT_BUNDLE` baru) + `vitest` penuh + regresi `probe-guard-publik-m1x` 10/10 + `smoke-tahap-c-ringan` 18/18; evidence `docs/evidence/landing-v4-copy/` (green-run, screenshots HP+desktop, `retest-results.json`, `staging/hasil-staging.json`, `review.json` MERGE CEK1–CEK10, README); docs sync `docs/MODULES/FASE0-LANDING-V4.md`, `docs/STITCH-DESIGN.md`, `docs/ROADMAP.md` (docs-only), `AGENTS.md`, `LESSONS-LEARNED.md` #151, plan `[x]`; commit; push; CI 4/4 | evidence/docs/review | `docs/evidence/landing-v4-copy/**`, `docs/MODULES/FASE0-LANDING-V4.md`, `docs/STITCH-DESIGN.md`, `docs/ROADMAP.md`, `plans/W4-LANDING-V4-COPY.md`, `AGENTS.md`, `LESSONS-LEARNED.md` | [x] |
| T4 | **PRODUCTION GATE TERPISAH (DI LUAR SESI INI)** — setelah verify manual founder HP + ACC produksi: `production.yml` → smoke produksi read-only `tests/landing-v4.spec.ts` vs bundle production → tag `landing-v4-copy-production-v1` SEBELUM docs penutup (#75) | ops/gate | — | [x] |

> Urutan beku: T0 (ACC) → T1 → T2 → T3 → GATE PRODUKSI TERPISAH (T4). Tidak ada task paralel yang menulis file sama; test & implementasi tidak boleh di-commit bersamaan (T1 RED tersimpan sebelum T2).

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

> Fixture diturunkan dari dokumen: `docs/SSOT/Blueprint_v2.9_Amendment_WorkOrder.md` #10, `docs/MODULES/FASE0-LANDING-V4.md`, `design/stitch/landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm/code.html`, `docs/ROADMAP.md`. Semua assertion Playwright read-only/anon, viewport desktop 1366×900 + HP 390×844.

| # | Test | Fixture (dokumen) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| 1 | **GS-L0** bundle gate (tetap) | staging live pra-T2 `index-Z1Tx-mqm.js` | bundle halaman = `SMOKE_EXPECT_BUNDLE` (anti RED-overtake) | jalankan dengan bundle salah → throw; red-run T1 memakai hash staging live | `tests/landing-v4.spec.ts` |
| 2 | **GS-L5c** Pilar 3 Work Mode live (update) | Blueprint v2.9 #10 + fitur Work Order live + kontrak copy PLAN | `#pilar-solusi` punya 0 `[data-landing="segera-hadir"]`; teks memuat `jasa & proyek`, `checklist`, `foto progres`, `serah terima`; tetap 3 kartu & 3 judul pilar | vs `index-Z1Tx-mqm.js` (copy lama): badge Work Mode > 0 dan "jasa & proyek" absen → FAIL | `tests/landing-v4.spec.ts` |
| 3 | **GS-L8e** fitur Pro Work Mode live (baru) | kontrak copy PLAN + `harga-pro` | `[data-landing="harga-pro"]` memuat "Foto progres pengerjaan, bukti serah terima & multi-status"; item fitur tersebut **tidak** memuat "Segera hadir"; badge kartu Pro tetap ada | vs copy lama: item memuat sufiks "— Segera hadir" → FAIL | `tests/landing-v4.spec.ts` |
| 4 | **GS-L10b** badge `segera-hadir` hanya area harga (update) | keputusan #10 + OPSI B harga | count `[data-landing="segera-hadir"]` **=== 2** (hanya Starter & Pro di `#harga`); 0 di `#pilar-solusi`; 0 di `[data-landing="sesudah"]` | vs copy lama: count = 6 (2 pilar + 2 sesudah + 2 harga) → FAIL | `tests/landing-v4.spec.ts` |
| 5 | **GS-L5a/b, GS-L8a-d, GS-L10a, GS-L11–L15** regresi (tetap) | plan Landing v4 17 Des (ACC) | heading/kartu pilar utuh; kartu harga Starter/Pro tetap "Segera hadir" tanpa angka (GS-L8b/dl); klaim terlarang tetap absen (termasuk `Mode Jasa`, `Gratis selamanya`, harga angka, `Garansi`); Lucide `data-icon` tanpa Material/ligatur; computed token; tanpa overflow; nol request REST/RPC; nol page/console error; anchor scroll; `/daftar` redirect | dijalankan terus; RED bila regresi (mis. badge harga ikut hilang / material bocor) | `tests/landing-v4.spec.ts` |
| 6 | **GS-L7c** trust tetap tanpa "foto progres"/testimoni bernama (tetap) | ACC PREP Q1(c) | `[data-landing="trust"]` tidak memuat "foto progres"; tidak ada Bu Rena/Hendra/Nadia | guard dipertahankan; dijalankan di T1 RED (harus tetap PASS vs bundle lama) | `tests/landing-v4.spec.ts` |
| 7 | **Vitest L4** konten Landing pasca Work Mode live (baru) | `landing-konten.ts` + kontrak copy PLAN | `JSON.stringify(PILAR_SOLUSI)` tidak memuat "segera hadir" dan memuat "jasa & proyek"; `SEBELUM_SESUDAH.baris` semua `badgeSesudah === false`; `HARGA.pro.fitur` memuat fitur Work Mode tanpa "Segera hadir"; `HARGA` tetap memuat "Segera hadir" (Starter/Pro); `TRUST` tidak memuat "foto progres" | sebelum T2: unit test gagal (Pilar workMode true/memuat segera hadir; pro fitur memuat sufiks) | `apps/web/src/lib/landing-konten.test.ts` |
| 8 | **Vitest L1–L3** regresi (tetap) | plan Landing v4 17 Des | struktur blok, CTA/tautan/anchors, guard klaim terlarang + `LABEL_SEGERA`/`CTA.pro` tetap "Segera hadir" | dijalankan; tidak boleh dilonggarkan | `apps/web/src/lib/landing-konten.test.ts` |
| 9 | Negatif/edge (matriks guard) | rules/00 §12 + #128 | Tanpa angka harga/kuota/trial (GS-L8b tetap); tanpa `Gratis selamanya`/`Gratis 100%`/`Tanpa kartu kredit`/`14 hari`/`Garansi`; tanpa "Mode Jasa" (pakai "jasa & proyek"); tanpa request `/rest/v1/` atau `/rpc/`; `/mulai` anon tanpa redirect; Lucide guard (bukan Material) | dijalankan otomatis tiap GREEN; RED bila salah satu bocor | `tests/landing-v4.spec.ts`, `landing-konten.test.ts` |

> **RED proof utama T1**: (a) `pnpm exec vitest run apps/web/src/lib/landing-konten.test.ts` → L4 FAIL (`workMode`/string "Segera hadir" masih ada), L1–L3 PASS; (b) `SMOKE_EXPECT_BUNDLE=index-Z1Tx-mqm.js SMOKE_EVIDENCE=docs/evidence/landing-v4-copy/red-run pnpm exec playwright test tests/landing-v4.spec.ts --workers=1 --reporter=line` → GS-L5c/G-S-L8e/GS-L10b FAIL, sisanya PASS. Log + `red-run/*.json` diarsipkan **sebelum** commit T2.

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| **Lane Uji (golden MERAH)** | GLM 5.3 Flash | `tests/landing-v4.spec.ts`, `apps/web/src/lib/landing-konten.test.ts`, `docs/evidence/landing-v4-copy/red-run/**` | Serial T1 — selesai & RED tersimpan sebelum T2 | RED proof tersimpan; assert dari dokumen |
| **Lane Implementasi konten UI (penulis tunggal)** | DeepSeek 4.1 Flash | `apps/web/src/lib/landing-konten.ts`; `apps/web/src/routes/mulai.tsx` HANYA bila diperlukan (diharapkan tidak) | Serial T2 setelah T1; tidak paralel dengan penulis test | Test MERAH ada; CI 4/4; nol logika uang/DB/enum |
| **Lane Evidence/Docs (penutup)** | DeepSeek 4.1 Flash | `docs/evidence/landing-v4-copy/**`, `docs/MODULES/FASE0-LANDING-V4.md`, `docs/STITCH-DESIGN.md`, `docs/ROADMAP.md`, `plans/W4-LANDING-V4-COPY.md`, `AGENTS.md`, `LESSONS-LEARNED.md` | Serial T3 setelah GREEN staging; riset read-only boleh paralel | Review MERGE CEK1–CEK10; CI 4/4; nol edit kode/DB dari lane ini |
| **LOCKED (nol tulis)** | — | `packages/**`, `apps/worker/**`, `packages/supabase/migrations/**`, `apps/web/src/main.tsx`, `index.css`, `@theme`, `components/**`, `apps/web/index.html`, `vite.config.ts`, `.github/**`, `docs/SSOT/**`, `design/stitch/**`, `apps/web/src/routes/transaction.tsx`/`orders*`/`reports*`/`settings*`, `money.ts`, parser | — | STOP bila terpaksa menyentuh; lapor founder |

> Tidak ada migrasi/RPC/jurnal/RLS/uang → tidak ada lane berbahaya selain kedisiplinan serial test→implementasi. Semua Playwright `--workers=1`.

## Test pendukung

- **Regresi wajib (T3)**: `node scripts/probe-guard-publik-m1x.mjs` **10/10**; `node scripts/smoke-tahap-c-ringan.mjs` **18/18**; `pnpm test` penuh **598 (81 file)**; `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm check:mojibake` hijau.
- **Edge copy**: tidak ada angka harga/kuota/trial; kata "Garansi"/"Mode Jasa"/"Gratis selamanya"/"Tanpa kartu kredit" absen; `LABEL_SEGERA` tetap diekspor & dipakai hanya di `HARGA` (Starter/Pro); `mulai.tsx` tetap tanpa query Supabase (GS-L14b).
- **Negatif**: halaman `/mulai` anonim tanpa localStorage tetap render; `/daftar` redirect `/auth/register`; tidak ada dead link.

## Definition of Done

- [ ] T1 RED terbukti: log Playwright (GS-L5c/GS-L8e/GS-L10b FAIL vs `index-Z1Tx-mqm.js`) + log Vitest L4 FAIL tersimpan di `docs/evidence/landing-v4-copy/red-run/`.
- [ ] T2 implementasi hanya `landing-konten.ts` (+ `mulai.tsx` bila perlu) sesuai kontrak copy; `git diff --name-only` nol file LOCKED.
- [ ] T3 GREEN final `tests/landing-v4.spec.ts` vs bundle staging pasca T2 (hash `SMOKE_EXPECT_BUNDLE` baru) + **Vitest 598 passed (81 file)**; **pgTAP Files=36, Tests=1194 tetap** (nol DB); lint 0 error (9 warning pre-existing), typecheck, build, `check:mojibake` hijau.
- [ ] Regresi `probe-guard-publik-m1x` 10/10 + `smoke-tahap-c-ringan` 18/18 hijau pada staging.
- [ ] CI 4/4 tiap task (T1, T2, T3) — run id, bundle staging, Worker Version ID, rollback dicatat di `staging/hasil-staging.json`.
- [ ] Evidence `docs/evidence/landing-v4-copy/`: `red-run/`, `green-run/`, `screenshots/` (`CEK1-pilar-workmode-hp/desktop.png`, `CEK2-harga-pro-segera-hadir-hp/desktop.png`, `CEK3-sesudah-tanpa-segera-hadir-hp/desktop.png`), `retest-results.json` format kanonik (`stamp`/`shotDir`/`results[]`), `staging/hasil-staging.json`, `review.json` MERGE CEK1–CEK10, `README.md`.
- [ ] `/ecc-review` MERGE CEK1–CEK10 (scope, RED-first, angka dari CI, nol area LOCKED, nol secret/PII, docs sync, evidence kanonik).
- [ ] Docs sync: `docs/MODULES/FASE0-LANDING-V4.md` (Work Mode live; "Segera hadir" hanya harga/paket/Pro), `docs/STITCH-DESIGN.md` & `docs/ROADMAP.md` (koreksi status stale landing), `AGENTS.md` status, `LESSONS-LEARNED.md` #151, plan ini `[x]` + deviasi + review.
- [ ] **T4 production gate TIDAK dijalankan di sesi ini**; setelah ACC produksi: `production.yml`, smoke produksi read-only `tests/landing-v4.spec.ts` vs bundle production, tag `landing-v4-copy-production-v1` SEBELUM docs penutup produksi (#75).

## Risiko + mitigasi + rollback

| Risiko | Mitigasi |
|---|---|
| Klaim copy melebihi fitur live / menyentuh harga-trial-Garansi tanpa ACC (#128) | Kontrak copy eksplisit di PLAN; hanya fitur Work Order yang terbukti live (checklist, catatan, foto progres, serah terima, tracking publik); harga/Pro/kuota/trial tetap "Segera hadir" tanpa angka; guard GS-L10a & L3 tetap |
| Melonggarkan guard tanpa keputusan | Perubahan guard dibatasi eksplisit: GS-L5c, GS-L8e baru, GS-L10b (count 6→2); GS-L7c/GS-L8a-d/GS-L10a/GS-L11–L15/L1–L3 tidak dilonggarkan; RED-GREEN tercatat |
| Drift dokumen stale (`STITCH-DESIGN`, `ROADMAP`, module doc) | Docs sync terbatas di T3 (docs-only), tanpa edit SSOT/blueprint (Blueprint v2.9 #10 sudah menjadi dasar) |
| Test/smoke memeriksa bundle lama (cache/edge) | Cache-buster `?b=` di spec; `SMOKE_EXPECT_BUNDLE` diisi hash bundle staging baru pasca T2 yang diambil dari log CI; tunggu CI deploy selesai sebelum GREEN |
| Scope creep UI/desain (section baru, ikon, kelas) | Hanya `landing-konten.ts` yang diubah (data-driven); `mulai.tsx`/token/komponen tidak disentuh; `git diff --name-only` dicek review |
| Roundtrip PowerShell merusak karakter non-ASCII (#84/#87/#90) | Edit pakai edit tool/node; jalankan `pnpm check:mojibake` sebelum commit |
| Evidence tidak kanonik (#101) | `retest-results.json` mengikuti `docs/evidence/README.md` sejak task evidence pertama; angka dari log CI, bukan memori |

**Rollback:** `git revert` commit T2 (copy) + CI deploy staging otomatis; tidak ada DB/migrasi. Production (T4) rollback = Worker version rollback + tag terpisah; tidak ada data berubah.

## BACKLOG (di luar scope sesi ini)

- Review legal/billing copy harga/paket/Pro/kuota/trial (harga tetap "Segera hadir" sampai keputusan bisnis; blueprint §12.2).
- Menambahkan Work Mode/Work Order ke daftar fitur kartu **Starter** (tidak diminta di ACC PREP — kartu Starter/PRO tetap seperti sekarang).
- Menyebut Work Mode di kartu `TRUST` (sengaja tetap dilarang oleh GS-L7c pada sesi ini).
- Go-Publish Track D (bentuk hukum, UptimeRobot, iOS homescreen, CEK10, verify HP) — gate founder terpisah.
- Refresh suite basi lain (`launch-gate-smoke`, `pwa-smoke` butuh CDP) — backlog test-refresh.
- Sinkronisasi metrik/review Landing v4 produksi yang lain (bila diperlukan pasca T4).

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **T1/L4 commit**: `landing-konten.test.ts` L4 di-commit bersama implementasi di T2 (bukan T1) agar CI tiap commit hijau; RED L4 tetap dibuktikan & log diarsipkan di T1 (`red-run/vitest-red.log`, 1 failed | 3 passed).
- **`mulai.tsx` tidak diubah** (data-driven flags `workMode`/`badgeSesudah`/`HARGA`) — sesuai perkiraan plan; hanya `landing-konten.ts` yang berubah.
- **Nama screenshot aktual** (lebih deskriptif): `CEK1-pilar-workmode-live-{hp,desktop}.png`, `CEK2-harga-pro-segera-hadir-{hp,desktop}.png`, `CEK3-sesudah-tanpa-segera-hadir-{hp,desktop}.png` (+ `AFTER-mulai-{hp,desktop}.png`) — tersimpan di `screenshots/`.
- **Angka Vitest aktual 598 (81 file)** sesuai log CI/lokal (target prediksi cocok; dicatat sebagai angka aktual).
- **Docs sync** (`docs/MODULES/FASE0-LANDING-V4.md`, `docs/STITCH-DESIGN.md`, `docs/ROADMAP.md`) dilakukan docs-only di T3 tanpa mengubah `docs/SSOT` (Blueprint v2.9 #10 sudah menjadi dasar).
- **T3 gabungan** GREEN + regresi + evidence + docs + review dalam 1 commit (sesuai catatan arsitek ACC PLAN).
- **Production smoke read-only**: `tests/landing-v4.spec.ts` vs `app.gerailo.com` dijalankan anon tanpa sesi (nol tulis DB); 42/42 lulus; production bundle `index-DOy5rJQc.js` beda hash staging `index-CFfQ0gfN.js` karena env build (pola #56/#134).
- **Device verify HP 23 Des 2026 (agent-assisted)**: raw CDP 9223 HP `e8c955c3` Chrome/159.0.8154.112 tab incognito id `287`, anon tanpa sesi, SW/cache dibersihkan + reload, bundle `index-CFfQ0gfN.js` → **V0–V8 17/17 PASS** (`docs/evidence/landing-v4-copy/device/hasil-device-verifikasi.json` + 5 screenshot; `scripts/device-verify-landing-copy.mjs`); `verify-manual-founder.md` terisi; **bukan verifikasi personal founder**; T4 production belum.

## Review (diisi setelah `/ecc-review`)

- **Verdict: MERGE** — `docs/evidence/landing-v4-copy/review.json` CEK1–CEK10 **10/10 lulus** (20 Des 2026).
- **Golden test**: RED vs staging `index-Z1Tx-mqm.js` → **3 FAIL** (GS-L5c badge=2, GS-L8e sufiks Segera hadir, GS-L10b count=6 vs 2) + Vitest L4 FAIL; GREEN vs staging `index-CFfQ0gfN.js` → **42/42 assertion, 0 FAIL** (58.2 dtk).
- **Angka kanonik**: Vitest **598 passed (81 file)**; pgTAP **Files=36, Tests=1194 tetap** (nol DB); gates lint 0 error (9 warning pre-existing), typecheck, build, `check:mojibake` hijau; regresi `probe-guard-publik-m1x` 10/10 + `smoke-tahap-c-ringan` 18/18.
- **Commit/CI**: T0 `88f5f66` → T1 `69d0f28` (CI `50580469638` 4/4) → T2 `92b3525` (CI `50581138438` 4/4) → T3 penutup (CI dicatat laporan akhir). Staging bundle `index-CFfQ0gfN.js`, Worker staging `78971cbf-f7cb-43a2-9d86-d3ef0f20957c`, rollback `1a79af59-cce6-4043-8e62-0dac5993e788`.
- **Scope**: hanya `apps/web/src/lib/landing-konten.ts` + `landing-konten.test.ts` + `tests/landing-v4.spec.ts` + evidence/docs; nol area LOCKED/DB/SSOT.
- **Evidence**: `docs/evidence/landing-v4-copy/` (red-run, green-run, screenshots CEK1–CEK3 HP+desktop, retest-results.json 42 results, staging/hasil-staging.json, review.json, README.md).
- **T4 production gate (23 Des 2026 — ACC founder "ACC PRODUCTION LANDING V4 COPY")**: `production.yml` run **`51242615891`** @ `4fd0499` quality+deploy success; approval environment production `28735554315` via API `pending_deployments` JSON integer; migrasi **`Remote database is up to date.`** (nol migrasi); bundle production **`index-DOy5rJQc.js`** (CSS `index-De7tLWPC.css`); Worker production **`b3cb4620-336d-4aa6-900c-3fc06a448a09`**; rollback **`26e468df-a70a-44c3-bf16-b99562b544f4`** (Work Order, bundle `index-D5OXR_SS.js`); health 200 kedua domain + HTML menyajikan bundle baru; smoke produksi read-only `tests/landing-v4.spec.ts` vs `app.gerailo.com` **42/42 lulus (21.1 dtk, 0 FAIL, console/page/REST 0)**; tag annotated **`landing-v4-copy-production-v1`** → `4fd0499` (tag object `1ee11d0de957d6bd7c24c7d1429a9859d642da19`) dibuat SEBELUM docs penutup (#75); evidence `docs/evidence/landing-v4-copy/produksi/`. Go-Publish Track D tetap terpisah.
