# Produksi - Fase 0 Landing v4 (`/mulai`) - 17 Des 2026

Status: **PRODUKSI INTERNAL BETA** (tag `fase-0-landing-v4-production-v1`).
Go-Publish tetap gate Track D terpisah (UI-FIRST BETA).

## Tag & provenance

- Tag annotated **`fase-0-landing-v4-production-v1`** -> commit **`7a24461`** (tag object
  `ea54aae855947995a640c6aae92cc7183c311c1b`), dibuat **SEBELUM** commit docs penutup
  produksi (#75), sudah di-push ke origin.
- Workflow `production.yml` run **`49990474525`** @ `7a24461` (main): quality success +
  deploy-production success; approval environment `production` id `28735554315` via API
  `pending_deployments` JSON integer (#129); ACC founder **"ACC production T5"** 17 Des 2026.
- Migrasi DB: **`Remote database is up to date`** (nol migrasi; UI/aset statis saja).
- Bundle production: **`index-DgH3E2DH.js`** (CSS `index-DFnnFN9W.css`). Hash beda dari
  staging `index-C0Oasgmv.js` karena env build (pola #56/#134); source aplikasi sama
  (`7a24461` = kode landing + T4b aset brand `7dd9c03` + evidence/docs).
- Worker production: **`bb991aad-0760-4c42-addd-26967f9005a5`**.
- Rollback target: **`e337ef79-69ce-41c2-a22e-853665203b36`** (bundle production
  `index-Bqrg6CRn.js`, GAP Visual Kritis 3 route, 17 Des 2026).
- Health 200 OK: `https://gerailo-production.mdimas-jobs.workers.dev/api/health` dan
  `https://app.gerailo.com/api/health` (`{"status":"ok","service":"gerailo-worker"}`).
  HTML kedua domain menyajikan `/assets/index-DgH3E2DH.js`.
- Angka kanonik tetap: Vitest **548 (76 file)**; pgTAP **Files=32, Tests=942**.

## Smoke produksi `/mulai` - 41/41 PASS

- `tests/landing-v4.spec.ts` (GS-L0–GS-L15, 41 assertion) dijalankan terhadap production
  live `https://gerailo-production.mdimas-jobs.workers.dev/mulai` dengan
  `SMOKE_EXPECT_BUNDLE=index-DgH3E2DH.js`: **41/41 PASS, 0 FAIL** (16.4s;
  console errors 0, page errors 0, request REST/RPC 0). Raw:
  `smoke/hasil-produksi.json`, log `smoke/playwright-produksi.log`, screenshot
  `smoke/PROD-mulai-desktop.png`, `smoke/PROD-mulai-hp.png`.
- Cek kunci production: logo prepared `/icons/icon-192.png` di header/footer
  (`natural=192`); favicon link 64/32/192 + apple-touch + startup links; `#pwa-splash`
  hidden di normal dan `display:block` di standalone emulation dengan background
  `/branding/splash.png?v=20261217`; Lucide `data-icon`=28; Material Symbols=0; copy
  OPSI B "Segera hadir" tanpa angka; CTA `/auth/register`, `/auth/login`, `/privasi`,
  `/syarat`; `/daftar` redirect; nol klaim terlarang.
- Asset HTTP production (semua 200 `image/png`): `/favicon.png?v=20261217` 4897 B,
  `/favicon-32.png?v=20261217` 2119 B, `/icons/icon-192.png?v=20261217` 44236 B,
  `/icons/apple-touch-icon.png?v=20261217` 29999 B, `/branding/splash.png?v=20261217`
  103267 B.

## Verifikasi staging sebelumnya (referensi)

- `docs/evidence/fase-0-landing-v4/` — RED/GREEN, `verify-manual-founder.md` (device
  agent-assist HP `e8c955c3` V1–V10 11/11 OK), `device/`, `aset-brand/` (RED 39/41 →
  GREEN 41/41, device 6/6) — semuanya sebelum production gate.
- Kode/aset production = `7a24461` (T4b `7dd9c03` + docs `7a24461`).
