# Evidence PRODUKSI — Track B Cycle B-3 Partial (OTP Custom + OPSI Custom)

> **Status: PRODUKSI INTERNAL BETA 24 Des 2026 — tag `track-b3-partial-production-v1` → `6fb710c`.**
> ACC founder: `"ACC PRODUCTION TRACK B-3 PARTIAL"` + **`"OVERRIDE SOAK — DEPLOY TRACK B-3 PARTIAL PRODUKSI SEKARANG"`**
> (override eksplisit aturan soak ≥2 hari Rule Refresh, dicatat sebagai deviasi gate).
> `production.yml` run **`51538476709`** @ `6fb710c` (quality + deploy-production success;
> approval environment `production` id `28735554315` via API `pending_deployments`,
> deployment `8814916618`, comment `OVERRIDE SOAK - ACC PRODUCTION TRACK B-3 PARTIAL`).
> Migrasi **`0039_opsi_custom.sql` ter-apply produksi** (`Applying migration 0039_opsi_custom.sql... Finished supabase db push.`).
> Bundle **`index-DOy5rJQc.js`** (CSS `index-De7tLWPC.css`) — identik bundle produksi
> sebelumnya (nol perubahan source web), beda dari staging `index-CFfQ0gfN.js` karena env build (#56/#134).
> Worker **`3023ec78-ef64-48c2-98d0-42bd6fa63c1b`**, rollback **`34d15bbc-5226-4d31-8bcc-d1d1340c859d`**
> (Worker produksi Track B-2); DB forward-only.
> Tag annotated dibuat **SEBELUM** docs penutup (#75).

## Isi

- `hasil-produksi.json` — provenance lengkap (run, approval + override soak, migrasi, bundle, Worker, rollback, health, smoke, tag).
- `retest-results.json` — smoke produksi **read-only 9/9 PASS** (`scripts/b3p-produksi-smoke.mjs`):
  health+bundle kedua domain, `/auth/verify` 6 kotak + label 6 digit, kolom OPSI custom di schema PostgREST produksi
  (`app_settings.ai_quota_daily`, `feature_flags`, `subscriptions.metadata`), guard anon RPC 6-arg 401/42501,
  regresi anon `bank_accounts` + `v_rekap_harian` 401/42501, console/page error 0.
- `screenshots/CEK1-otp-verify-hp.png` — HP viewport 390×844 produksi.

## Angka kanonik (dari log CI `51538476709` @ `6fb710c` + staging `51483068911`)

- Vitest **610 passed (83 file)** · pgTAP **Files=37, Tests=1217** (staging; `production.yml` tidak menjalankan pgTAP)
  · lint 0 error (9 warning pre-existing) · typecheck/build/`check:mojibake` hijau.
- Staging: CI `51483068911` @ `6903846` 4/4 · smoke **7/7** · regresi guard 10/10 + ringan 18/18
  · `docs/evidence/otp-custom/` + `docs/evidence/opsi-custom/` (review MERGE CEK1–CEK10).

## Catatan jujur

- **Template Auth dashboard cloud tidak diubah agent.** ACC founder Opsi A 24 Des melaporkan staging & produksi
  sudah custom 6 digit + link aktif; SSoT lokal `packages/supabase/templates/magic_link.html` tetap token-only
  `<h2>{{ .Token }}</h2>` tanpa `{{ .ConfirmationURL }}`, dan bukti email agent hanya dari local Supabase Mailpit.
- Smoke produksi **read-only**: tidak mengirim OTP/email, tidak menulis DB produksi, tidak membuat akun/order/jurnal.
  Alur OTP penuh + OPSI owner/admin terautentikasi dibuktikan di staging & lokal.
- Verify manual founder di HP produksi tetap gate terpisah; Go-Publish (Track D) tetap gate terpisah.
