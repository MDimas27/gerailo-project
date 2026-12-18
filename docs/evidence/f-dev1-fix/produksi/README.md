# Produksi — F-DEV1 FIX (Query `produkPiutang` `reports-daily.tsx`) — 18 Des 2026

Status: **PRODUKSI INTERNAL BETA** (tag `f-dev1-fix-production-v1` → `2a4c245`).
Go-Publish tetap gate Track D terpisah (UI-FIRST BETA).

## Tag & provenance

- Tag annotated **`f-dev1-fix-production-v1`** → commit **`2a4c245`** (tag object
  `facf533623d03052c34fcf2c707dea471195ea3d`), dibuat **SEBELUM** commit docs penutup
  produksi (#75), sudah di-push ke origin.
- Workflow `production.yml` run **`50262336847`** @ `2a4c245` (main): quality success +
  deploy-production success; approval environment `production` id `28735554315` via API
  `pending_deployments` JSON integer (#129); **"ACC PRODUCTION T5 GRANTED"** founder 18 Des 2026.
- Migrasi DB: **`Remote database is up to date`** (nol migrasi — bug fix query UI saja).
- Source aplikasi: perbaikan T2 `a5a9151` (hanya `apps/web/src/routes/reports-daily.tsx`,
  +5/-4) + docs/evidence T3–T4 + device verify `2a4c245`.
- Bundle production: **`index-tqXa-2p9.js`** (CSS `index-DFnnFN9W.css`). Hash beda dari
  staging `index-BE65o9jS.js` karena env build (pola #56/#134); source aplikasi sama.
- Worker production: **`366334ee-536b-4e4f-b110-9cdebb9462f0`**.
- Rollback target: **`bb991aad-0760-4c42-addd-26967f9005a5`** (bundle production
  `index-DgH3E2DH.js` Landing v4 production, 17 Des 2026). `wrangler versions rollback` /
  dashboard; DB forward-only (nol migrasi).
- Health 200 OK: `https://gerailo-production.mdimas-jobs.workers.dev/api/health` dan
  `https://app.gerailo.com/api/health` (`{"status":"ok","service":"gerailo-worker"}`).
  HTML kedua domain menyajikan `/assets/index-tqXa-2p9.js`.
- Angka kanonik tetap: Vitest **548 (76 file)**; pgTAP **Files=32, Tests=942**.

## Smoke produksi — tab Piutang & UMP (`/reports/daily`)

- Read-only, sesi fixture production `TEST-UI-*`, tanpa intercept REST; HP 390×844 +
  desktop 1366×900; bundle `index-tqXa-2p9.js` (kedua viewport). Raw:
  `smoke/hasil-smoke.json`, screenshot `smoke/PROD-fdev1-piutang-ump-hp.png`,
  `smoke/PROD-fdev1-piutang-ump-desktop.png`.
- Hasil kunci (kedua viewport):
  - **consoleErrors 0**, **logErrors 0**, **`order_items` [200]**, **badResponses 0** — 0 HTTP 400
  - **18/18** item piutang menampilkan info produk (fallback `Order #` = 0);
    sample `"Sosis Smoke M8 Terima barang + bayar"` / total **`Rp150.000`**
  - `imageCount 0`, `iconFallbackCount 18` — produk pada order piutang production
    memiliki `foto_paths` kosong → fallback ikon Package graceful (foto tampil diuji GS-F4
    fixture Siti; dicatat jujur)
- `verify-manual-founder.md` + `device/hasil-device-verifikasi.json` (HP `e8c955c3`,
  raw CDP 9223, incognito + reload ×2): **V0–V7 PASS** 3 run identik.

## Verifikasi terkait (pra-produksi)

- GREEN spec `tests/f-dev1-fix.spec.ts` 5/5 vs staging `index-BE65o9jS.js`.
- Real staging read-only staging 0 error; regresi `probe-guard-publik-m1x` 10/10 +
  `smoke-tahap-c-ringan` 18/18; CI staging T1–T4 4/4.
- Production read-only dijalankan setelah deploy; tidak ada perubahan DB/SSOT/desain.
- Go-Publish (Track D) tetap gate terpisah; tidak ada promosi publik di sesi ini.
