# FASE0-LANDING-V4 — Landing v4 (`/mulai`)

> Status: **PRODUKSI INTERNAL BETA** (17 Des 2026; tag `fase-0-landing-v4-production-v1` → `7a24461`; Go-Publish gate Track D terpisah)
> Plan kerja: `plans/W4-FASE0-LANDING-V4.md`
> SSoT visual: `design/stitch/landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm/code.html`
> (ekspor 15 Des 2026; project aktif `9722280792257201400`)
> SSoT fungsional: `docs/SSOT/Gerailo_Blueprint.md` v2.8 (§12.2 harga = hipotesis)
> Sifat: UI/presentasi statis — **nol DB/RPC/jurnal/RLS/`money.ts`/Worker/enum**

## Tujuan

Mengganti landing minimal `/mulai` (ACC 6 Des, 5 blok) dengan Landing v4 statis
desktop+mobile sesuai SSoT visual 15 Des: header/nav anchor, hero, akar masalah,
sebelum–sesudah, tiga pilar, kredibilitas/contoh perhitungan, trust "Contoh Alur"
anonim, paket dengan label jujur "Segera hadir", CTA akhir, footer legal.

## Route & tautan

- `/mulai` — satu-satunya route yang diubah (publik, anon, statis, tanpa query Supabase).
- `/daftar` — **tidak diubah**: tetap `Navigate` redirect ke `/auth/register` (desain register M1 terpasang terpisah).
- CTA utama → `/auth/register`; `Masuk` → `/auth/login`; footer legal → `/privasi`, `/syarat`.
- Anchor internal: `#akar-masalah`, `#sebelum-sesudah`, `#pilar-solusi`, `#harga`.

## Kebijakan copy (ACC PREP Q1 OPSI B + #128)

- **Harga/paket/Pro/kuota/trial** ditampilkan dengan label jujur **"Segera hadir"** dan
  **tanpa angka spesifik** (tidak ada Rp49.000/Rp39.000/Rp468.000, 30 order, 10 item,
  14 hari trial, Rp0/selamanya). Blueprint §12.2: harga = hipotesis, STARTER = paket rilis,
  Pro belum ada.
- **Testimoni bernama** layar lama (Bu Rena/Hendra/Nadia) **dipotong**; gunakan
  "Contoh Alur" anonim dari layar baru (tanpa nama/angka).
- Klaim **Work Mode** pasca deploy produksi Work Order (19 Des 2026) **tidak lagi berlabel "Segera hadir"** dan memakai frasa **"jasa & proyek"** (Blueprint v2.9 amendemen #10; plan `W4-LANDING-V4-COPY.md`): Pilar 3, baris Sesudah Kredibilitas/Operasional, dan fitur Pro Work Mode. Klaim **Garansi/harga/Pro/kuota/trial** tetap "Segera hadir" tanpa angka.
- Klaim permanen ("Gratis selamanya", "Gratis 100%", "Mulai 14 hari", "Coba Pro Gratis",
  "Tanpa kartu kredit") tidak dipakai; ganti dengan frasa ACC M1 ("Mulai Gratis") /
  fakta blueprint ("Pembayaran langsung ke rekeningmu").
- Kontrak copy lengkap (tabel SSoT → implementasi) ada di plan; wajib di-ACC pada GATE PLAN.

## Token, ikon, komponen

- Token warna/typography/radius existing `apps/web/src/index.css @theme` (53 token Stitch;
  tidak ada token baru; `index.css` tidak disentuh).
- Ikon: **Lucide semua** dengan `data-icon`; 24–25 `material-symbols-outlined` di desain
  dikonversi (ruling #11/#122; guard `lib/ikon-guard.ts` + GS-L11).
- `Card`/`Button`/shared components **tidak diubah**; presentasi memakai kelas lokal route.

## Batas keras (forbidden)

`@theme`/`index.css`/`components/**`/`packages/shared`/Worker/`packages/supabase/migrations`/
`apps/web/src/main.tsx`/routing inti/`vite.config.ts`/`.github`/`docs/SSOT`/auth/billing/trial.
Stop condition: elemen butuh backend/data/enum/fitur belum ada (Pro, kuota, trial Pro,
Work Mode, Garansi) → berhenti, tanya founder; klaim tanpa ACC → STOP.

## Test & evidence

- Golden Playwright `tests/landing-v4.spec.ts` GS-L0–GS-L15 (desktop 1366×900 + HP 390×844,
  anon): bundle hash CEK0, section/anchor, copy OPSI B, guard klaim terlarang, guard
  Lucide, token computed, responsif, static/no-DB, `/daftar` redirect.
- `apps/web/src/lib/landing-konten.ts` + `landing-konten.test.ts` diperbarui (3 test;
  Vitest tetap 548 / 76 file; pgTAP tetap 32/942). **20 Des 2026**: test L4 baru
  (label "Segera hadir" hanya area harga; Work Mode live tanpa badge) → Vitest
  **598 passed (81 file)**; Playwright **42/42 assertion** GREEN vs staging
  `index-CFfQ0gfN.js`; evidence `docs/evidence/landing-v4-copy/`; pgTAP 36/1194 tetap.
- Evidence `docs/evidence/fase-0-landing-v4/` (red-run, green-run, staging, screenshots,
  retest-results.json, review.json, verify-manual-founder.md, README.md); production
  gate T5 terpisah + tag `fase-0-landing-v4-production-v1` sebelum docs penutup produksi.
  Evidence copy pasca Work Order: `docs/evidence/landing-v4-copy/` (production gate T4 terpisah).

## Di luar scope

Paket/harga/Pro/kuota/trial nyata (butuh keputusan bisnis + billing cycle terpisah;
label "Segera hadir" dipertahankan; review legal/billing = backlog), Garansi (#5.2
backlog; Work Mode sudah live production 19 Des & copy disinkronkan 20 Des staging),
desain lama 7 Des (`landing_page_v4` = arsip), refresh suite basi
`launch-gate-smoke`/`g8f2-sweep.spec`, F-DEV1 `reports-daily`, Go-Publish
Track D terpisah.

## Riwayat

- 17 Des 2026 — dokumen modul dibuat di fase PLAN (ACC PREP Q1–Q5 + stop condition).
- 17 Des 2026 — **SELESAI STAGING — REVIEW MERGE**: commit T1 `6a0e4b4` (spec+red-run),
  T2 `87c8eff` (implement `/mulai`), T3 penutup (spec-only GS-L7c + refactor konten
  `lib/landing-konten.ts` + update `landing-konten.test.ts` + evidence/docs staging).
  GS-L0–GS-L15 **41/41 GREEN** vs `index-IfMZQ1T_.js` (CI `49975493745` @ `87c8eff` 4/4);
  Vitest **548** (76 file) & pgTAP **32/942** tetap; regresi 27/27 · 73/73 · 10/10 · 18/18;
  evidence `docs/evidence/fase-0-landing-v4/`; verify manual founder HP MENUNGGU +
  production gate T5 terpisah.
- 17 Des 2026 — **Addendum T4b aset brand (catatan founder)**: logo prepared
  `/icons/icon-192.png` di header/footer `/mulai`, favicon 64/32/192 + cache-bust,
  overlay splash `/branding/splash.png` saat PWA standalone via `apps/web/index.html`;
  RED aset 39/41 → GREEN **41/41** vs `index-C0Oasgmv.js` (CI `49988083684` @ `7dd9c03`
  4/4; Worker staging `8df90db2-bcbe-40bd-8997-70344083ee6c`); device HP aset 6/6 PASS;
  evidence `aset-brand/`.
- 17 Des 2026 — **PRODUKSI INTERNAL BETA (T5)**: ACC founder "ACC production T5"; `production.yml`
  run `49990474525` @ `7a24461` success; bundle production `index-DgH3E2DH.js` (beda hash
  staging `index-C0Oasgmv.js` karena env build); Worker `bb991aad-0760-4c42-addd-26967f9005a5`;
  rollback `e337ef79-69ce-41c2-a22e-853665203b36`; migrasi `Remote database is up to date`
  (nol migrasi); health 200 workers.dev & app.gerailo.com; smoke produksi `/mulai`
  **41/41 PASS**; tag `fase-0-landing-v4-production-v1` dibuat SEBELUM docs penutup
  produksi (#75); evidence `docs/evidence/fase-0-landing-v4/produksi/`.
- 20 Des 2026 — **Sinkron copy Work Mode live (staging MERGE; production gate T4 terpisah)**:
  setelah Work Order (Fase 7) produksi 19 Des (`work-order-production-v1`), label "Segera
  hadir" pada Work Mode dihapus (Pilar 3 `workMode:false` + copy "jasa & proyek"/fitur live;
  `SEBELUM_SESUDAH` baris 2–3 `badgeSesudah:false`; fitur Pro Work Mode tanpa sufiks
  "Segera hadir"); harga/Pro/kuota/trial tetap "Segera hadir" tanpa angka; `TRUST` & guard
  GS-L7c tetap. Plan `plans/W4-LANDING-V4-COPY.md` (ACC PLAN 20 Des); T0 `88f5f66` →
  T1 `69d0f28` → T2 `92b3525`; RED 3 FAIL vs `index-Z1Tx-mqm.js` + L4 FAIL → GREEN
  **42/42** vs staging `index-CFfQ0gfN.js` (Worker `78971cbf-f7cb-43a2-9d86-d3ef0f20957c`);
  Vitest **598 (81 file)**; review `docs/evidence/landing-v4-copy/review.json` MERGE
  CEK1–CEK10; production deploy/tag = gate terpisah saat itu.
- 23 Des 2026 — **PRODUKSI INTERNAL BETA copy Work Mode live (T4)**: ACC founder
  "ACC PRODUCTION LANDING V4 COPY" setelah device verify HP staging 17/17 PASS
  (agent-assisted raw CDP 9223 HP `e8c955c3` incognito id `287`, bundle
  `index-CFfQ0gfN.js`); `production.yml` run **`51242615891`** @ `4fd0499`
  quality + deploy-production success (approval env production `28735554315` via
  `pending_deployments` JSON integer); migrasi **`Remote database is up to date.`**
  (nol migrasi); bundle production **`index-DOy5rJQc.js`** (CSS `index-De7tLWPC.css`),
  Worker production **`b3cb4620-336d-4aa6-900c-3fc06a448a09`**, rollback
  **`26e468df-a70a-44c3-bf16-b99562b544f4`** (Work Order, bundle `index-D5OXR_SS.js`);
  health 200 + HTML kedua domain menyajikan bundle baru; smoke produksi read-only
  `tests/landing-v4.spec.ts` vs `app.gerailo.com` **42/42 PASS** (21.1 dtk, console/page/
  REST 0); tag annotated **`landing-v4-copy-production-v1`** → `4fd0499` dibuat SEBELUM
  docs penutup (#75); evidence `docs/evidence/landing-v4-copy/produksi/`. Go-Publish
  Track D tetap terpisah.
