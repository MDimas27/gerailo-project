# Produksi — Landing v4 Copy Work Mode Live — 23 Des 2026

> **Status: PRODUKSI INTERNAL BETA** — tag **`landing-v4-copy-production-v1`** → `4fd0499`
> (tag object `1ee11d0de957d6bd7c24c7d1429a9859d642da19`), dibuat **SEBELUM** docs penutup produksi (#75).
> Go-Publish tetap gate Track D terpisah; tidak ada promosi publik di sesi ini.

## Dasar & ACC

- Blueprint v2.9 amendemen Work Order keputusan #10: "Segera hadir" Work Mode dipertahankan
  sampai deploy produksi Work Order; perubahan copy menyusul dengan ACC tersendiri. Work Order
  sudah produksi internal beta 19 Des (`work-order-production-v1` → `87219c8`).
- Plan `plans/W4-LANDING-V4-COPY.md` (ACC PLAN 20 Des; T0–T3 staging REVIEW MERGE 20 Des).
- Verify device HP staging 23 Des (agent-assisted raw CDP 9223 HP `e8c955c3` Chrome/159.0.8154.112
  incognito id `287`, bundle `index-CFfQ0gfN.js`): **V0–V8 17/17 PASS** (
  `../device/hasil-device-verifikasi.json`, `../verify-manual-founder.md`; bukan verifikasi personal
  founder).
- ACC founder 23 Des 2026: **"ACC PRODUCTION LANDING V4 COPY"**.

## Provenance produksi

- Workflow `production.yml` run **`51242615891`** @ `4fd0499` (main): `quality` success +
  `deploy-production` success; approval environment `production` id `28735554315` via API
  `pending_deployments` JSON integer (#129) comment `ACC PRODUCTION LANDING V4 COPY - founder 23 Des 2026`.
- Migrasi DB: **`Remote database is up to date.`** (nol migrasi baru; UI/copy statis saja).
- Bundle production: **`index-DOy5rJQc.js`** (CSS `index-De7tLWPC.css`; hash beda staging
  `index-CFfQ0gfN.js` karena env build, pola #56/#134).
- Worker production: **`b3cb4620-336d-4aa6-900c-3fc06a448a09`**.
- Rollback target Worker: **`26e468df-a70a-44c3-bf16-b99562b544f4`** (Work Order production
  19 Des, bundle `index-D5OXR_SS.js`). DB forward-only (nol migrasi; rollback Worker aman).
- Health 200 OK: `https://gerailo-production.mdimas-jobs.workers.dev/api/health` dan
  `https://app.gerailo.com/api/health` (`{"status":"ok","service":"gerailo-worker"}`).
  HTML kedua domain menyajikan `index-DOy5rJQc.js` + CSS `index-De7tLWPC.css`.

## Production smoke — READ-ONLY

- `tests/landing-v4.spec.ts` GS-L0–GS-L15 dijalankan read-only/anon vs **`https://app.gerailo.com`**
  (bundle `index-DOy5rJQc.js`, desktop 1366×900 + HP 390×844): **1 passed (21.1 dtk) —
  42/42 assertion lulus, 0 FAIL**; `consoleErrors=0`, `pageErrors=0`, `apiRequests=0`
  (tanpa REST/RPC; nol tulis DB/data).
- Evidence: `retest-results.json` (42 results, format kanonik), `smoke/hasil-smoke-produksi.json`,
  `smoke/playwright-produksi.log`, screenshot `screenshots/`:
  `PROD-mulai-{hp,desktop}.png`, `CEK1-pilar-workmode-live-{hp,desktop}.png`,
  `CEK2-harga-pro-segera-hadir-{hp,desktop}.png`, `CEK3-sesudah-tanpa-segera-hadir-{hp,desktop}.png`.
- Isi terverifikasi vs staging: Pilar 3 tanpa badge "Segera hadir" + copy "pekerjaan jasa & proyek"
  (checklist/foto progres/serah terima); baris Sesudah Kredibilitas & Operasional tanpa badge;
  fitur Pro Work Mode tanpa sufiks "— Segera hadir"; badge/judul harga Starter & Pro tetap
  "Segera hadir" tanpa angka; trust tetap; Lucide/Material guard; static/no-data; tanpa overflow.

## Verifikasi terkait (pra-produksi)

- Staging: `tests/landing-v4.spec.ts` 42/42 vs `index-CFfQ0gfN.js`; Vitest **598 (81 file)**;
  pgTAP **Files=36, Tests=1194** tetap; regresi guard 10/10 + ringan 18/18; evidence
  `docs/evidence/landing-v4-copy/` (review MERGE CEK1–CEK10).
- Device HP staging 23 Des: **V0–V8 17/17 PASS** (`../device/`; `../verify-manual-founder.md`).

## Catatan

- Copy Landing v4: **Work Mode live** (tanpa "Segera hadir"); harga/paket/Pro/kuota/trial tetap
  "Segera hadir" tanpa angka (review legal/billing = backlog); Go-Publish (Track D) terpisah.
- Temuan/backlog lain: tambah Work Mode ke kartu Starter / trust = backlog (di luar ACC PREP).
