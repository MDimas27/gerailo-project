# Evidence PRODUKSI — Track B Cycle B-1 (WIB view + REVOKE `bank_accounts`)

> **Status: PRODUKSI INTERNAL BETA 23 Des 2026 — tag `track-b1-production-v1` → `7c44da0`.**
> ACC founder: **"ACC PRODUCTION TRACK B-1"** (`production.yml` run **`51278441088`** @
> `7c44da0`; approval environment `production` id `28735554315` via API
> `pending_deployments` JSON integer, deployment `8784231293`).
> Migrasi `0038_wib_revoke.sql` **ter-apply produksi** (`Applying migration
> 0038_wib_revoke.sql... Finished supabase db push.`).
> Bundle production **`index-DOy5rJQc.js`** (CSS `index-De7tLWPC.css`) — identik
> bundle produksi sebelumnya (nol perubahan source web sejak Landing v4 Copy
> production; beda dari staging `index-CFfQ0gfN.js` karena env build #56/#134).
> Worker production **`34d15bbc-5226-4d31-8bcc-d1d1340c859d`**, rollback
> **`b3cb4620-336d-4aa6-900c-3fc06a448a09`**. Health 200 kedua domain
> (`gerailo-production.mdimas-jobs.workers.dev` & `app.gerailo.com`) + HTML
> keduanya menyajikan `/assets/index-DOy5rJQc.js`.
> Tag annotated **`track-b1-production-v1` → `7c44da0`** dibuat SEBELUM docs
> penutup produksi (#75).

## Isi

- `hasil-produksi.json` — provenance lengkap (run, approval, migrasi, bundle, Worker,
  rollback, health, smoke, probe, tag).
- `retest-results.json` — smoke produksi **read-only 15/15 PASS**
  (`scripts/wib-rekap-produksi-smoke.mjs`): health+bundle kedua domain, Rekap Harian
  tanggal WIB = REST `v_rekap_harian` (7=7 baris), export CSV `rekap-harian` (7 baris
  = view), anon `bank_accounts` 401/42501, console/page 0; info katalog
  `test-ui-mxcohejx` 200 + buyer `/t/:token` API 200.
- `screenshots/` — `CEK1-rekap-harian-hp.png`, `CEK2-rekap-harian-tabel-hp.png`,
  `CEK2-rekap-harian-tabel-desktop.png` (viewport produksi, data uji
  `TEST-UI-mxcohejx`).
- Pair: `docs/evidence/bank-accounts-revoke/produksi/probe-produksi.json` (probe anon
  produksi 2/2: `bank_accounts` 401/42501; `v_rekap_harian` 401/42501) +
  `hasil-produksi.json`.

## Catatan jujur

- Smoke produksi **read-only** — tidak ada order/jurnal/fixture yang ditulis ke
  produksi; sesi smoke produksi tidak disimpan di evidence; nilai rupiah tidak ditulis
  ke JSON.
- Verifikasi pergeseran WIB boundary tetap bersandar pada pgTAP fixture timestamp
  tetap (`17:30Z`) — data produksi tidak punya baris uji 17:00–24:00 UTC yang bisa
  direproduksi read-only; smoke membuktikan UI/export produksi membaca view WIB dan
  postur REVOKE aktif di produksi.
- Rollback DB = migrasi forward-only berikutnya (belum ditulis kecuali insiden);
  rollback Worker = `b3cb4620-336d-4aa6-900c-3fc06a448a09`.
- Go-Publish (Track D) tetap gate terpisah; Cycle B-2 (R2 `gerailo-backups` +
  `restore-test-production`) plan terpisah.
