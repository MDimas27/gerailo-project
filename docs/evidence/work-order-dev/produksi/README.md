# Produksi — Fase 7 Work Order (Jasa & Proyek) — 19 Des 2026

> **Status: PRODUKSI INTERNAL BETA** (tag **`work-order-production-v1`** → `87219c8`).
> Go-Publish tetap gate Track D terpisah (UI-FIRST BETA §1–2); tidak ada promosi publik di sesi ini.
> ACC founder 19 Des 2026: **"ACC PRODUCTION WORK ORDER"** (setelah device verify staging V0–V10 36/36 PASS).

## Tag & provenance

- Tag annotated **`work-order-production-v1`** → commit **`87219c8`**
  (`87219c882a8cc83838a76dbbd68dce8a7e4026b8`; tag object `a5bfbf97017692537dec54e3c997b0dc3310e4e3`),
  dibuat **SEBELUM** commit docs penutup produksi (#75), sudah di-push ke origin.
- Workflow `production.yml` run **`50508135662`** @ `87219c8` (main):
  `quality` success + `deploy-production` success; approval environment `production`
  id `28735554315` via API `pending_deployments` JSON integer (#129), comment
  `ACC PRODUCTION WORK ORDER — founder 19 Des 2026`.
- Source aplikasi: kode Work Order T6.5a `f84318f` (+ docs/device `87219c8`); tidak ada
  perubahan kode setelah staging hijau.
- **Migrasi produksi ter-apply** (`supabase db push --db-url ... --yes`, log deploy):
  `0034_business_members.sql` → `0035_work_order_core.sql` →
  `0036_work_order_field_ops.sql` → `0037_work_order_jurnal.sql`
  (`Finished supabase db push.`). Additive/forward-only.
- Bundle production: **`index-D5OXR_SS.js`** (CSS `index-De7tLWPC.css`). Hash beda dari
  staging `index-Z1Tx-mqm.js` karena env build (pola #56/#134); source aplikasi sama.
- Worker production: **`26e468df-a70a-44c3-bf16-b99562b544f4`**.
- Rollback target Worker: **`366334ee-536b-4e4f-b110-9cdebb9462f0`** (F-DEV1, bundle
  production `index-tqXa-2p9.js`). `wrangler versions rollback`/dashboard; DB
  forward-only (0034–0037 additive; `post_journal` 8-arg backward-compatible untuk
  pemanggil 7-posisional → rollback Worker aman).
- Health 200 OK: `https://gerailo-production.mdimas-jobs.workers.dev/api/health` dan
  `https://app.gerailo.com/api/health` (`{"status":"ok","service":"gerailo-worker"}`).
  HTML kedua domain menyajikan `/assets/index-D5OXR_SS.js`.

## Smoke produksi — READ-ONLY (nol tulis DB/data)

- Script: `scripts/verify-work-order-production.mjs`; domain `app.gerailo.com` +
  `gerailo-production.mdimas-jobs.workers.dev`; sesi owner production (dibaca dari
  `.env.production`, tidak dicetak); **TANPA submit form / TANPA membuat Work Order
  production** (jurnal immutable — alur tulis penuh sudah diverifikasi di staging smoke
  48/48 CEK + device verify HP 36/36).
- Evidence: `retest-results.json` (format `stamp`/`shotDir`/`results[]`),
  `smoke/hasil-smoke-produksi.json`, screenshot `smoke/PROD-work-order-{orders-jasa,new,tracking-404}-{hp,desktop}.png`.
- Hasil **10/10 PASS**:
  - **C0** bundle kedua domain = CI (`index-D5OXR_SS.js`) · **C1** health 200 kedua domain
  - **C2** Worker `GET /api/public/work-order/wrk_000…` → 404 JSON
    `WORK_ORDER_TIDAK_DITEMUKAN`; format salah → 404 paritas
  - **C3** `/orders` production: Mode Switcher `Semua | Produk | Jasa & Proyek` tampil;
    mode Produk existing utuh (heading pesanan); mode Jasa & Proyek → dashboard
    `Jadwal Hari Ini` tampil
  - **C4** form `/work-orders/new` tampil lengkap (`wo-title`, `wo-pic-name`,
    `wo-estimated-total`, `wo-submit`) — tanpa submit (read-only)
  - **C5** halaman publik `/t/wrk_000…` (anonim) → `Pekerjaan tidak ditemukan.`
    (404 parity UI, tanpa menu internal)
  - **C6** zero console/page error + bad response pada alur utama; catatan jujur:
    console network log `404` dari uji token invalid publik dikecualikan (HTTP 404
    sengaja; halaman menanganinya tanpa exception) — dicatat di
    `smoke/hasil-smoke-produksi.json`.
- Tidak ada data uji production yang dibuat (nol tulis DB). Data sintetis device/staging
  tetap di staging (`Toko WO Device`, `Toko WO Smoke`).

## Verifikasi terkait (pra-produksi)

- Staging: `tests/work-order-smoke.spec.ts` **48/48 CEK PASS** vs `index-Z1Tx-mqm.js`;
  regresi probe guard 10/10 · ringan 18/18 · katalog-pelacakan 22/22 · order-stitch 15/15;
  CI 4/4 semua task; review MERGE `../review.json` CEK1–CEK10.
- Device HP staging (agent-assisted raw CDP 9223, HP `e8c955c3` incognito): **V0–V10
  36/36 assertion PASS** — `../device/hasil-device-verifikasi.json` + 10 screenshot;
  checklist `../verify-manual-founder.md` terisi; **bukan verifikasi personal founder**.
- Angka kanonik tetap: pgTAP **Files=36, Tests=1194** · Vitest **597 passed (81 file)**.

## Temuan & perbaikan pasca-deploy (20 Des 2026)

- Backup harian run **`50544249821`** (02:00 WIB): `backup-staging` success,
  `backup-production` success, **`restore-test-staging` failure** —
  `business_members_user_id_fkey` (FK baru 0034–0037 ke `auth.users`) menolak
  `user_id` teknisi karena stub `auth.users` restore-test hanya diisi dari
  `businesses.owner_id`.
- Fix **`7bc0116`** (`fix(backup): restore test stub auth.users dari semua kolom
  user (Work Order + billing) — restore 2 tahap`): `pg_restore --section=pre-data
  --section=data` → seed stub `auth.users` dari seluruh kolom user public
  (owner, `app_admins`, `subscriptions`, `business_members`, `work_orders`,
  `work_checklists`, `work_photos`, `work_payments`) → `pg_restore
  --section=post-data`; sanity tambah `work_orders`, `business_members`,
  `member_orphan=0`.
- Verifikasi: `workflow_dispatch target=staging` run **`50574547732`** →
  `backup-staging` success, **`restore-test-staging` success**
  (`backup-production` skipped sesuai target); CI `7bc0116` run
  **`50574541264` 4/4 success**. Dicatat LESSONS **#150**.

## Catatan

- Copy Landing v4 "Segera hadir" Work Mode **tidak diubah** di sesi ini (di luar scope
  plan T6.5); sinkron copy pasca-deploy dicatat sebagai backlog terpisah.
- Go-Publish (Track D) tetap gate terpisah; tidak ada promosi publik di sesi ini.
