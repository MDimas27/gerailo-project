# W4-TRACK-B2-R2 — Track B Cycle B-2 (Infra): R2 `gerailo-backups` + `restore-test-production`

> Dibuat oleh `/ecc-plan` pada 23 Des 2026 · status: **DRAFT (menunggu GATE PLAN ACC)**
> Sumber ACC: GATE PREP Track B-2 disetujui founder 23 Des 2026 (Q1–Q5).
> Penulis tunggal: DeepSeek 4.1 Flash (serial). CI / run workflow = satu-satunya hakim.
> Infra murni: NOL migrasi SQL/RPC/jurnal/RLS, NOL perubahan `apps/**`/`packages/**`,
> NOL `production.yml`/deploy Worker/tag aplikasi. Yang berubah: `.github/workflows/backup.yml`,
> `docs/ENV-SETUP.md`, `docs/evidence/r2-backup/**`, `AGENTS.md`, `LESSONS-LEARNED.md`,
> `docs/ROADMAP.md`, plan ini.

## Tujuan sesi

1. **Backup harian schema `public` diunggah ke R2 bucket `gerailo-backups`** (privat,
   region `auto`, lifecycle 30 hari) dari kedua jalur:
   - `backup-staging` → key `staging/gerailo-public-<run_id>.dump` (repo secrets
     `R2_ACCOUNT_ID`/`R2_ACCESS_KEY_ID`/`R2_SECRET_ACCESS_KEY`);
   - `backup-production` (environment `backup`) → key
     `production/gerailo-public-<run_id>.dump` (environment secrets nama sama).
   Artifact GitHub 14 hari tetap dipertahankan (jalur fallback/restore CI).
2. **Job baru `restore-test-production`** di `backup.yml` — **hanya**
   `workflow_dispatch` dengan `target=production` (manual; TIDAK dijadwalkan harian):
   - ambil dump dari **artifact GitHub** (ACC Q2c; restore dari R2 = runbook manual);
   - restore 2 tahap pola #150: (1) `pg_restore --section=pre-data --section=data`
     ke service container Postgres sementara, (2) **stub `auth.users` DINAMIS dari
     katalog FK `references auth.users`** (bukan union statis lagi) + seed semua FK,
     lalu `pg_restore --section=post-data`;
   - assert: `owner_orphan=0`, `member_orphan=0`, `tidak_seimbang=0`, dan
     **counts match** 12 tabel wajib vs `counts-source.json` (ACC Q3).
3. **`counts-source.json`** (read-only `SELECT count(*)`, tanpa PII) dibuat di
   `backup-staging` dan `backup-production` untuk 12 tabel:
   `businesses, orders, journal_lines, work_orders, business_members, work_checklists,
   work_photos, work_payments, customers, products, store_profiles, bank_accounts`.
   `restore-test-staging` ikut membandingkan counts (regresi konsisten; 12 tabel sama).
4. **Tidak membuat** `scripts/verify-backup-restore.mjs` (ACC Q1d — bukti cukup dari
   log/assert workflow). Smoke produksi read-only = health/HTML produksi tanpa
   perubahan + verifikasi log run restore.
5. Evidence kanonik `docs/evidence/r2-backup/` (ACC Q4) + docs sync; nol perubahan
   DB produksi (backup read-only; restore selalu ke Postgres sementara).

## Konteks yang dibaca

- [x] `AGENTS.md` (status Track B-1 produksi 23 Des; PROSES WAJIB)
- [x] `sop/HARD-RULES.md`, `sop/SWARM-DISCIPLINE.md`, `rules/00-iron-rules.md`,
  `rules/03-git-deploy-discipline.md` (§7 backup "belum pernah direstore = belum ada backup")
- [x] `docs/ROADMAP.md` (Track B sisa: Cycle B-2 R2 + restore-test-production)
- [x] `docs/ENV-SETUP.md` (§1 R2 bucket, §4 backup/PITR, §5 workflow backup, domain)
- [x] `docs/DATA-MODEL.md` (tabel public + FK ke `auth.users`), `docs/API-CONTRACTS.md`,
  `docs/ACCOUNTING-RULES.md` (konteks; tidak diubah aturannya)
- [x] `.github/workflows/backup.yml` (3 job existing: `backup-staging`,
  `restore-test-staging` 2 tahap, `backup-production` env `backup`; jadwal `0 19 * * *`)
- [x] `.github/workflows/production.yml` (pola rewrite pooler + `supabase db push`;
  tidak diubah), `.github/workflows/ci.yml`
- [x] `docs/evidence/backup/{backup-run-47057393793.txt,backup-produksi-otomatis.txt}`
  (sejarah Task ③; APPEND-ONLY — tidak diubah) + `plans/W4-BACKUP-SENTRY.md`
- [x] `plans/W4-TRACK-B-DB.md` (T5 produksi) + `plans/TEMPLATE-PLAN.md`
- [x] `LESSONS-LEARNED.md` #74, #89, #118-6, #150, #153, #154 (kunci: #150 restore 2
  tahap + stub semua kolom user FK; #118-6 sanitasi log; #154 bundle production sama)
- [x] Grep FK `references auth.users` di migrasi (9 kolom: `businesses.owner_id`,
  `app_admins.user_id`, `subscriptions.dibuat_oleh`, `business_members.user_id`,
  `work_orders.created_by/proof_submitted_by/completed_by`, `work_checklists.done_by`,
  `work_photos.uploaded_by`, `work_payments.recorded_by`) — 0038 tidak menambah FK.

## Technical spec

### 1. `.github/workflows/backup.yml`

Perubahan (netral terhadap trigger existing):
- **Trigger**: tetap `schedule: 0 19 * * *` (02:00 WIB) + `workflow_dispatch` input
  `target` choice `staging|production` default `staging`.
  - `backup-staging`: `if: schedule || (dispatch && target == 'staging')` (tetap).
  - `restore-test-staging`: `needs: backup-staging` (tetap; ikut jadwal).
  - `backup-production`: `if: schedule || (dispatch && target == 'production')` (tetap),
    `environment: backup` (tetap).
  - `restore-test-production`: **BARU** — `needs: backup-production`,
    `if: github.event_name == 'workflow_dispatch' && inputs.target == 'production'`
    (manual saja; TIDAK jalan di schedule), tanpa `environment` (tidak butuh secret
    DB/R2; hanya artifact).

- **Step baru `Hitung counts sumber (read-only)`** di `backup-staging` dan
  `backup-production` (sebelum dump; pakai `SUPABASE_DB_URL`, satu query
  `json_build_object` 12 tabel → `counts-source.json`):
  ```sql
  select json_build_object(
    'businesses', (select count(*) from public.businesses),
    'orders', (select count(*) from public.orders),
    'journal_lines', (select count(*) from public.journal_lines),
    'work_orders', (select count(*) from public.work_orders),
    'business_members', (select count(*) from public.business_members),
    'work_checklists', (select count(*) from public.work_checklists),
    'work_photos', (select count(*) from public.work_photos),
    'work_payments', (select count(*) from public.work_payments),
    'customers', (select count(*) from public.customers),
    'products', (select count(*) from public.products),
    'store_profiles', (select count(*) from public.store_profiles),
    'bank_accounts', (select count(*) from public.bank_accounts)
  );
  ```
  Upload artifact `gerailo-counts-staging-${{ github.run_id }}` /
  `gerailo-counts-production-${{ github.run_id }}` (retention-days 14, kecil, tanpa PII).
  Catatan drift: counts diambil read-only sesaat sebelum dump; jendela tulis
  bersamaan ~detik (jadwal 02:00 WIB). Bila mismatch → job FAIL (stop condition:
  rerun dispatch; assert TIDAK dilonggarkan).

- **Step baru `Upload ke R2`** di `backup-staging` (repo secrets) dan
  `backup-production` (environment `backup`), setelah dump + artifact upload:
  - env: `AWS_ACCESS_KEY_ID: ${{ secrets.R2_ACCESS_KEY_ID }}`,
    `AWS_SECRET_ACCESS_KEY: ${{ secrets.R2_SECRET_ACCESS_KEY }}`,
    `AWS_DEFAULT_REGION: auto`, `AWS_EC2_METADATA_DISABLED: true`,
    `R2_ACCOUNT_ID: ${{ secrets.R2_ACCOUNT_ID }}`, `R2_BUCKET: gerailo-backups`.
  - verifikasi `test -n` keempat var (pesan error tanpa nilai); `aws --version`
    (preinstalled ubuntu-latest; bila tidak ada → install AWS CLI v2 resmi).
  - `aws s3 cp gerailo-public.dump "s3://gerailo-backups/<prefix>/gerailo-public-${GITHUB_RUN_ID}.dump" --endpoint-url "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com" --only-show-errors`
  - verifikasi: `aws s3api head-object --bucket gerailo-backups --key <key> --endpoint-url ... --query ContentLength --output text` → echo
    `r2_object_key=<key>`, `r2_object_bytes=<n>`, `r2_head_ok=true`; `test "$BYTES" -gt 0`.
  - prefix: staging `staging/`, production `production/`.
  - Secret tidak pernah di-echo; error AWS tidak boleh mencetak env.

- **`restore-test-production` (BARU)** — mirror `restore-test-staging` (fix #150):
  - service `postgres:17` (user/pass/db `restore`), install PostgreSQL client 17.
  - download artifact dump `gerailo-backup-production-${{ github.run_id }}` +
    `gerailo-counts-production-${{ github.run_id }}`.
  - siapkan role/schema pendukung: `auth` (schema + tabel `auth.users(id uuid pk,
    email text)` + `auth.uid()`), `extensions` + `pg_trgm`, role `anon`,
    `authenticated`, `service_role`, drop schema public.
  - `pg_restore --no-owner --no-privileges --section=pre-data --section=data` ke
    `postgresql://restore:restore@localhost:5432/restore`.
  - **Stub `auth.users` DINAMIS dari katalog FK** (ACC Q3b): DO block membaca
    `pg_constraint` (`contype='f'` dan `confrelid = 'auth.users'::regclass`,
    namespace `public`) + `pg_attribute` (`conkey`) → bangun `union select <col>::uuid
    from public.<tbl> where <col> is not null` → `insert into auth.users (id) ...
    on conflict do nothing`; echo `fk_auth_columns=<n>` (daftar kolom) +
    `auth_users_stub=<count>`; `test "$FK_COLS" -ge 1`.
  - `pg_restore --single-transaction --no-owner --no-privileges --section=post-data`.
  - sanity query: echo counts tabel utama (businesses, orders, journal_lines,
    work_orders, business_members, work_checklists, work_photos, work_payments,
    customers, products, store_profiles, bank_accounts); `owner_orphan=0`,
    `member_orphan=0`, `tidak_seimbang=0` (assert `test = 0`).
  - **counts match**: hitung counts restored (12 tabel yang sama) → bandingkan dengan
    `counts-source.json` (jq/node); jika beda cetak diff per tabel lalu `exit 1`;
    hijau cetak `counts_match=OK (12 tabel)`.
- **`restore-test-staging` (update kecil)**: download artifact
  `gerailo-counts-staging-${{ github.run_id }}` + langkah counts match 12 tabel yang
  sama (assert sama); sisa langkah tetap (2 tahap, stub union statis TETAP dipakai di
  staging atau diganti dinamis? — staging disamakan dinamis agar satu logika; lihat
  test matrix #5). **Keputusan plan: stub dinamis dipakai di KEDUA restore job**
  (satu implementasi; union statis lama diganti fungsi SQL yang sama) dengan tetap
  menghasilkan `owner_orphan=0`/`member_orphan=0`.
- Komentar header backup.yml diperbarui: R2 aktif (bucket `gerailo-backups`, lifecycle
  30 hari), restore-test-production manual dispatch; artifact 14 hari tetap.

### 2. Docs sync

- `docs/ENV-SETUP.md`: bucket `gerailo-backups` (privat, region auto, lifecycle 30
  hari) + secret `R2_ACCOUNT_ID`/`R2_ACCESS_KEY_ID`/`R2_SECRET_ACCESS_KEY` di
  environment `backup` + repo secrets; upload key prefix; restore-test-production =
  manual dispatch; **runbook manual restore dari R2** (prosedur singkat: unduh object
  `production/gerailo-public-<run>.dump` via `aws s3 cp`, restore ke Postgres sementara
  prosedur #150 — bukti restore R2 manual, bukan CI rutin — ACC Q2c).
- `docs/ROADMAP.md` Track B: tandai B-2 selesai staging/produksi (sesuai hasil).
- Evidence baru `docs/evidence/r2-backup/` (ACC Q4): `README.md`, `red-run/bukti-pre.json`,
  `green-run/` (log tersanitasi staging+production, `r2-objects.json` key+size,
  `counts-source-*.json`/`counts-restored-*.json`/`counts-match-*.txt`),
  `staging/hasil-staging.json`, `produksi/hasil-produksi.json`, `review.json`
  (MERGE CEK1–CEK10). **TIDAK mengubah** `docs/evidence/backup/*` lama (append-only).
- `AGENTS.md` status + `LESSONS-LEARNED.md` entri baru append-only (#155).

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| T0 | Plan disetujui ACC PLAN → commit plan | docs | `plans/W4-TRACK-B2-R2.md` | [ ] |
| T1 | RED proof pre-change (workflow belum punya job `restore-test-production`/upload R2; object R2 belum ada) + update `.github/workflows/backup.yml` (R2 upload staging+production, counts-source artifact, stub FK dinamis, restore-test-production manual-only, counts match staging+production) + uji lokal query katalog FK (9 kolom) + cek NAMA secret (bukan nilai) tersedia di repo/environment `backup` + push → CI 4/4. Commit `track-b: B2 T1 workflow R2 + restore-test-production` | workflow+evidence | `.github/workflows/backup.yml`, `docs/evidence/r2-backup/red-run/*` | [ ] |
| T2 | Dispatch staging `gh workflow run backup.yml -f target=staging` → tunggu 2 job sukses (`backup-staging`, `restore-test-staging`) → verifikasi object R2 `staging/gerailo-public-<run>.dump` (key+bytes, head ok), `counts_match=OK (12 tabel)`, orphan/balance 0, job `restore-test-production` TIDAK jalan → simpan log tersanitasi + `staging/hasil-staging.json` + `green-run/*-staging*`. **Prasyarat: founder konfirmasi bucket `gerailo-backups` + 3 secret repo/environment sudah terpasang** (stop condition bila belum). Commit `track-b: B2 T2 staging R2 + counts match evidence` | ops+evidence | `docs/evidence/r2-backup/{green-run,staging}/*` | [ ] |
| T3 | Dispatch production `gh workflow run backup.yml -f target=production` → tunggu `backup-production` + `restore-test-production` sukses → verifikasi object R2 `production/gerailo-public-<run>.dump`, `counts_match=OK (12 tabel)`, `owner_orphan=0`, `member_orphan=0`, `tidak_seimbang=0`, `fk_auth_columns` + `auth_users_stub`; cek read-only produksi (health `/api/health` 200 kedua domain, HTML bundle tetap `/assets/index-DOy5rJQc.js`, Worker tetap `34d15bbc-5226-4d31-8bcc-d1d1340c859d`, anon `bank_accounts` 401/42501) → `green-run/*-production*` + `produksi/hasil-produksi.json`. Commit `track-b: B2 T3 production R2 + restore-test-production evidence` | ops+evidence | `docs/evidence/r2-backup/{green-run,produksi}/*` | [ ] |
| T4 | Evidence penutup: `docs/evidence/r2-backup/README.md`, `review.json` MERGE CEK1–CEK10, docs sync (`docs/ENV-SETUP.md`, `docs/ROADMAP.md`, `AGENTS.md`, `LESSONS-LEARNED.md` #155, plan `[x]`), sanitasi log (scan secret/PII), push → CI 4/4. Commit `track-b: B2 T4 evidence penutup + docs sync + review MERGE` | docs/evidence | `docs/evidence/r2-backup/**`, `docs/ENV-SETUP.md`, `docs/ROADMAP.md`, `AGENTS.md`, `LESSONS-LEARNED.md`, `plans/W4-TRACK-B2-R2.md` | [ ] |

Catatan urutan: T1 di-push ke `main` memicu CI (quality/db-tests/deploy staging);
`backup.yml` baru aktif setelah ada di default branch. T2 (staging) WAJIB hijau sebelum
T3 (production). Founder konfirmasi bucket + secret siap sebelum T2 (dan dikonfirmasi
ulang sebelum T3).

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

Semua fixture/assert diturunkan dari dokumen (`docs/ENV-SETUP.md`, `rules/03` §7,
`docs/evidence/backup/*`, `LESSONS #150`, `docs/DATA-MODEL.md` daftar FK auth.users,
ACC PREP Q1–Q5) — BUKAN dari implementasi. Tidak ada pgTAP/Vitest baru (nol perubahan
schema/app): angka kanonik tetap **pgTAP Files=37, Tests=1217 · Vitest 598 (81 file)**.

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara membuktikan gagal) | File |
|---|---|---|---|---|---|
| 1 | RED pre-change workflow | `.github/workflows/backup.yml` sebelum edit + `docs/evidence/backup/*` | `restore-test-production` TIDAK ada; upload R2 TIDAK ada; `scripts/verify-backup-restore.mjs` TIDAK ada | Probe sebelum edit: parse YAML → `jobs` hanya `backup-staging`, `restore-test-staging`, `backup-production`; grep `r2.cloudflarestorage.com`/`R2_ACCOUNT_ID` = 0; object `production/gerailo-public-*.dump` belum pernah ada; simpan `docs/evidence/r2-backup/red-run/bukti-pre.json` | `red-run/bukti-pre.json` |
| 2 | Dispatch staging GREEN | `workflow_dispatch target=staging` (setelah secret repo R2 siap) | `backup-staging` success (dump_bytes>0, artifact; `r2_object_key=staging/gerailo-public-<run_id>.dump`, `r2_object_bytes>0`, `r2_head_ok=true`); `restore-test-staging` success (`counts_match=OK (12 tabel)`, `owner_orphan=0`, `member_orphan=0`, `tidak_seimbang=0`, `fk_auth_columns>=1`, `auth_users_stub>0`); `restore-test-production` TIDAK muncul di daftar job | Dispatch sebelum workflow ter-update / tanpa secret → tidak ada job restore-prod & tidak ada upload R2 (step gagal / tidak ada) — bukti RED #1; GREEN = run nyata daftar job + log | `.github/workflows/backup.yml`, `green-run/*-staging*` |
| 3 | Dispatch production GREEN | `workflow_dispatch target=production` (setelah founder konfirmasi bucket + secret env `backup`) | `backup-production` success (env `backup`; `r2_object_key=production/gerailo-public-<run_id>.dump`, `r2_object_bytes>0`, `r2_head_ok=true`); `restore-test-production` success (`auth_users_stub>0`, `fk_auth_columns>=1`, `owner_orphan=0`, `member_orphan=0`, `tidak_seimbang=0`, `counts_match=OK (12 tabel)`); `restore-test-staging` TIDAK muncul; nol secret/value bocor di log | Tanpa job baru: dispatch production hanya membawa `backup-production` (tidak ada restore) → RED #1; GREEN = run nyata | `.github/workflows/backup.yml`, `green-run/*-production*` |
| 4 | Counts match 12 tabel + negative guard | ACC Q3 tabel: businesses, orders, journal_lines, work_orders, business_members, work_checklists, work_photos, work_payments, customers, products, store_profiles, bank_accounts + `counts-source.json` | counts restored == counts source untuk 12 tabel (`counts_match=OK (12 tabel)`); log memuat counts-source vs restored; bila beda job keluar non-zero dengan diff | Cara bukti guard: bandingkan JSON via jq/node; uji negatif lokal (counts-source diubah 1 angka → perbandingan FAIL, log diff) — dicatat di evidence (tanpa mengubah run nyata); mismatch saat run = stop condition | log run + `green-run/counts-*` |
| 5 | Stub `auth.users` dinamis dari katalog FK | `docs/DATA-MODEL.md` + migrasi 0001/0022/0034/0035 (9 kolom `references auth.users`: businesses.owner_id, app_admins.user_id, subscriptions.dibuat_oleh, business_members.user_id, work_orders.created_by/proof_submitted_by/completed_by, work_checklists.done_by, work_photos.uploaded_by, work_payments.recorded_by) | Query katalog mengembalikan 9 kolom (uji lokal); log restore: `fk_auth_columns=9` (atau ≥9 bila ada tabel baru) + `auth_users_stub>0`; `owner_orphan=0` + `member_orphan=0` membuktikan semua FK ter-seed; tanpa daftar kolom hardcode di stub | Union statis lama akan gagal bila tabel baru ber-FK `auth.users` ditambah (tidak ada test baru skema); RED = simulasi catatan #150 (member_orphan>0 bila kolom terlewat) — dibuktikan dengan query katalog dinamis (=9 kolom) di log | `.github/workflows/backup.yml` (DO block), log run |
| 6 | 2 tahap restore + rollback DB | `BACKUP-SENTRY` Task ③ + #150 (`pre-data+data` → stub `auth.users` → `post-data`) | Urutan log: restore pre-data+data → isi `auth.users` → restore post-data; constraint/index/trigger pasca ada → sanity `tidak_seimbang=0` lulus; restore hanya di service container `postgres:17` (tidak ada `SUPABASE_DB_URL` di job restore) | Tanpa urutan 2 tahap, constraint FK `auth.users`/post-data gagal (pelajaran #150 gagal run 47056131468) — dibuktikan log langkah berurutan dan lulusnya `post-data` | `.github/workflows/backup.yml`, log run |
| 7 | Trigger/negatif job | Trigger existing `schedule 0 19 * * *` + `workflow_dispatch target=staging\|production` | Dispatch `staging` ≠ menjalankan production job; dispatch `production` ≠ menjalankan staging job/`restore-test-staging`; pada `schedule`: `restore-test-production` TIDAK jalan (`if workflow_dispatch && target=production`), `backup-staging`/`restore-test-staging`/`backup-production` tetap seperti sebelumnya; `restore-test-production` tidak punya `environment: backup` | RED sebelum edit: tidak ada job baru; verifikasi daftar job run nyata T2/T3 + review YAML `if:`; tidak ada dispatch schedule buatan (menunggu jadwal berikutnya; kondisi YAML diverifikasi statis + `gh workflow view`) | YAML + `gh run view` job list |
| 8 | Smoke produksi read-only + nol deploy aplikasi | ACC Q4(b): health/HTML produksi read-only; tidak ada `production.yml` | `/api/health` 200 `{"status":"ok","service":"gerailo-worker"}` di `gerailo-production.mdimas-jobs.workers.dev` + `app.gerailo.com`; HTML kedua domain `/assets/index-DOy5rJQc.js`; Worker tetap `34d15bbc-5226-4d31-8bcc-d1d1340c859d`; anon GET `bank_accounts` 401/42501; nol dispatch `production.yml`; nol tag aplikasi | Tidak relevan RED (bukan guard fitur); bukti = cek read-only pasca run + nol perubahan `apps/**`/Worker version (provenance run CI) | `produksi/hasil-produksi.json` |
| 9 | Sanitasi secret/PII | `rules/00` §8 + `#118-6` | Log/JSON evidence tidak memuat nilai `R2_SECRET_ACCESS_KEY`, `R2_ACCESS_KEY_ID`, `SUPABASE_DB_URL`, `sb_secret`, `eyJ...` (scan 0 hit); dump `.dump` tidak di-commit; `counts-source.json` hanya angka counts | Scan regex sebelum commit; bandingkan: log mentah `gh run view` berpotensi credential → hanya log tersanitasi yang di-commit | evidence scan |
| 10 | Regresi gates | repo gates | `pnpm lint` 0 error (warning pre-existing), `pnpm typecheck`, `pnpm test` 598, `pnpm build`, `pnpm check:mojibake` hijau; CI 4/4 tiap commit; nol edit area terlarang (`apps/**`, `packages/**`, `docs/SSOT`, `design/stitch`) | RED: bila ada `apps/**` berubah → di luar scope (git diff check); semua commit CI 4/4 | log CI + `git diff --name-only` |

> Tidak ada test RLS/uang baru karena nol perubahan skema/RPC/jurnal (bukan area suci
> DB). Test negatif infra: trigger negatif (#7), counts mismatch guard (#4), stub FK
> coverage (#5), secret/PII hygiene (#9).

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Lane 1 — Workflow + evidence ops | DeepSeek 4.1 Flash (penulis tunggal) | `.github/workflows/backup.yml`, `docs/evidence/r2-backup/**` | Serial (T1→T2→T3→T4) | CI 4/4 + GATE PLAN ACC |
| Lane 2 — Docs penutup | DeepSeek 4.1 Flash | `docs/ENV-SETUP.md`, `docs/ROADMAP.md`, `AGENTS.md`, `LESSONS-LEARNED.md`, `plans/W4-TRACK-B2-R2.md` | Serial setelah T3 | review MERGE |

Nol lane paralel menulis. Nol perubahan `apps/**`/`packages/**`/migrasi/SQL RPC.
Secret R2 hanya dibaca workflow dari GitHub secrets milik founder; agent tidak pernah
melihat nilainya.

## Definition of Done

**Staging**
- [ ] T0 plan di-ACC founder lalu di-commit.
- [ ] T1: RED proof `docs/evidence/r2-backup/red-run/bukti-pre.json` tersimpan;
  `.github/workflows/backup.yml` ter-update (R2 upload staging+production,
  counts-source 12 tabel, stub FK dinamis, `restore-test-production` manual-only,
  counts match staging+production); nama secret repo/environment `backup` terverifikasi
  ada (bukan nilainya); push → CI 4/4.
- [ ] T2: `gh workflow run backup.yml -f target=staging` sukses — `backup-staging`
  (R2 `staging/gerailo-public-<run_id>.dump` key+bytes, head ok; artifact dump +
  counts) + `restore-test-staging` (`counts_match=OK (12 tabel)`, `owner_orphan=0`,
  `member_orphan=0`, `tidak_seimbang=0`, `fk_auth_columns>=1`, `auth_users_stub>0`);
  `restore-test-production` tidak jalan di dispatch staging.
- [ ] Log tersanitasi + `staging/hasil-staging.json` + `green-run/*staging*` di-commit.

**Production**
- [ ] Founder konfirmasi bucket `gerailo-backups` privat + lifecycle 30 hari + token
  R2 scoped Object Read&Write + 3 secret terpasang (repo & environment `backup`).
- [ ] T3: `gh workflow run backup.yml -f target=production` sukses —
  `backup-production` (env `backup`; R2 `production/gerailo-public-<run_id>.dump`,
  bytes>0/head ok) + `restore-test-production` (`fk_auth_columns>=1`,
  `auth_users_stub>0`, `owner_orphan=0`, `member_orphan=0`, `tidak_seimbang=0`,
  `counts_match=OK (12 tabel)`).
- [ ] Smoke produksi read-only: health 200 kedua domain, HTML bundle tetap
  `/assets/index-DOy5rJQc.js`, Worker tetap `34d15bbc-5226-4d31-8bcc-d1d1340c859d`,
  anon `bank_accounts` 401/42501; nol dispatch `production.yml`; nol tulis DB.
- [ ] T4: evidence `docs/evidence/r2-backup/` lengkap (`README.md`, `red-run/`,
  `green-run/`, `staging/hasil-staging.json`, `produksi/hasil-produksi.json`,
  `review.json` MERGE CEK1–CEK10); docs sync (`docs/ENV-SETUP.md` + runbook restore
  R2 manual, `docs/ROADMAP.md`, `AGENTS.md`, `LESSONS-LEARNED.md` #155, plan `[x]`);
  sanitasi evidence 0 hit secret/PII; CI 4/4 tiap commit; nol edit `apps/**`/`packages/**`/
  `docs/evidence/backup/*` lama/`docs/SSOT`/`design/stitch`.
- [ ] Angka kanonik tetap pgTAP **Files=37, Tests=1217** · Vitest **598 (81 file)**;
  tidak ada tag aplikasi/tag produksi (infra-only; tidak ada deploy `production.yml`).

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Bucket/secret R2 belum siap → workflow gagal | Stop condition ACC Q5(1): verifikasi nama secret (list names, bukan nilai) + konfirmasi founder sebelum dispatch staging/production; jangan dispatch bila belum |
| Kebocoran credential di log/evidence | Agent tidak echo nilai; workflow hanya `test -n`; log `gh run view` disanitasi sebelum commit; scan regex secret 0 hit; bucket privat; token scoped Object Read&Write bucket saja |
| PII dump `public` (customers) di artifact/R2 | Bucket privat, lifecycle 30 hari, token least-privilege; artifact GitHub 14 hari (kebijakan existing); jangan commit `.dump`; `counts-source.json` hanya angka counts |
| Restore salah target / menulis DB produksi | `restore-test-*` selalu ke service container `postgres:17`; job restore tidak membawa `SUPABASE_DB_URL`; `--no-owner --no-privileges`; backup hanya read-only (`pg_dump` + `SELECT count`) |
| Stub FK terlewat saat tabel baru | Stub dinamis dari katalog FK `references auth.users` (ACC Q3b) + assert `owner_orphan=0`/`member_orphan=0`; uji lokal katalog = 9 kolom; gagal restore = FAIL |
| Counts mismatch karena drift tulis saat dump | Counts diambil read-only sesaat sebelum dump (jendela ~detik, jadwal 02:00 WIB); mismatch = job FAIL → rerun dispatch (tidak melonggarkan assert); stop condition bila mismatch tak terjelaskan |
| Schedule 02:00 WIB rusak oleh perubahan YAML | `workflow_dispatch target=staging` dulu setelah push; verifikasi daftar job; trigger `schedule` existing tidak diubah; `restore-test-production` `if` manual-only; YAML divalidasi `actionlint` lokal bila tersedia / `gh workflow view` |
| AWS CLI/endpoint R2 salah | Cek `aws --version`; endpoint `https://<account_id>.r2.cloudflarestorage.com`, region `auto`, `head-object` verifikasi bytes>0; fallback install AWS CLI v2 bila tidak preinstalled |
| Secret scope salah (staging repo vs env `backup`) | Step staging memakai repo secrets; `backup-production` sudah `environment: backup` (secret env); verifikasi nama di kedua scope sebelum dispatch |
| Biaya menit Actions | `restore-test-production` manual-only (ACC Q1b); staging harian tetap; timeout 25 menit existing |
| `restore-test-staging` regresi | Perubahan staging minimal (upload R2 + counts artifact + counts match + stub dinamis); dispatch staging menguji restore penuh sebelum production |

### Rollback

- Nol migrasi DB / nol perubahan aplikasi → rollback = `git revert` commit workflow
  (T1) + workflow kembali ke 3 job existing; object R2 dihapus otomatis oleh lifecycle
  30 hari (atau hapus manual oleh founder); artifact 14 hari.
- Restore test produksi gagal: tidak ada efek samping ke DB produksi (hanya SELECT
  read-only di `backup-production`); perbaiki workflow lalu dispatch ulang.
- Tidak ada tag/rollback Worker (`production.yml` tidak dipanggil).

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- —

## BACKLOG (temuan sesi ini di luar scope)

- **Runbook manual restore dari R2** (ACC Q2c): prosedur di `docs/ENV-SETUP.md`, bukti
  restore R2 = manual sekali (bukan CI rutin) — dicatat, tidak dijalankan otomatis.
- `scripts/verify-backup-restore.mjs` sengaja TIDAK dibuat (ACC Q1d — bukti cukup
  log/assert workflow); bila nanti perlu verifikasi R2 otomatis, buat di cycle lain.
- Lifecycle 30 hari R2 dipasang founder di dashboard; tidak ada verifikasi otomatis
  lifecycle (opsional cycle berikut).
- Verifikasi schedule harian pasca-deploy (run 02:00 WIB berikutnya) — konfirmasi
  opsional; dispatch manual sudah membuktikan logika.
- Catatan FK `auth.users` baru di masa depan: kini tertangani dinamis; tetap pastikan
  setiap tabel baru mengikuti konvensi FK standar.
- `tests/katalog-pelacakan-smoke.spec.ts:108-116` service_role → JWT owner (dari B-1);
  komentar usang `use-reports.ts:135`; hardening rate-limit (#148-4); `pwa-smoke`.

## Gate

Ringkasan untuk ACC:
- **Task**: T0 plan → T1 RED probe + update `.github/workflows/backup.yml` (upload R2
  staging+production, counts-source 12 tabel, stub FK dinamis, restore-test-production
  manual-only, counts match) + push CI 4/4 → T2 dispatch staging (R2 object + restore
  staging PASS + counts match; founder siapkan bucket/secret lebih dulu) → T3 dispatch
  production (R2 object production + restore-test-production PASS + smoke produksi
  read-only) → T4 evidence `docs/evidence/r2-backup/` + docs sync + review MERGE.
  Serial, penulis tunggal DeepSeek 4.1 Flash; nol migrasi/app code/tag aplikasi.
- **Golden test**: 10 baris matrix (RED pre-change probe #1; GREEN dispatch staging #2
  & production #3; counts match 12 tabel + negative guard #4; stub FK dinamis #5;
  2 tahap restore #6; trigger negatif #7; smoke produksi read-only #8; sanitasi
  secret/PII #9; gates #10). Nol pgTAP/Vitest baru — kanonik tetap **37/1217** ·
  **598 (81 file)**.
- **Lane**: 1 lane serial (workflow+evidence → docs penutup); nol area terlarang.

**GATE PLAN: MENUNGGU ACC**

## Production gate (T5 — terpisah, ACC founder 23 Des 2026 "ACC PRODUCTION TRACK B-1")

| Item | Hasil |
|---|---|
| ACC + dispatch | "ACC PRODUCTION TRACK B-1" → `production.yml` run **`51309992081`** @ `b4798fb` (quality + deploy-production success; approval env production `28735554315` via API `pending_deployments` JSON integer, deployment `8784231293`) |
| Migrasi | `0038_wib_revoke.sql` ter-apply produksi (`Applying migration 0038_wib_revoke.sql... Finished supabase db push.`) |
| Bundle / CSS | `index-DOy5rJQc.js` / `index-De7tLWPC.css` — identik bundle produksi sebelumnya (nol perubahan source web; beda dari staging `index-CFfQ0gfN.js` env build) |
| Worker / rollback | `34d15bbc-5226-4d31-8bcc-d1d1340c859d` / `b3cb4620-336d-4aa6-900c-3fc06a448a09` |
| Health + HTML | 200 ok kedua domain (`gerailo-production.mdimas-jobs.workers.dev` & `app.gerailo.com`); HTML keduanya `/assets/index-DOy5rJQc.js` |
| Smoke produksi | **READ-ONLY 15/15 PASS** (`scripts/wib-rekap-produksi-smoke.mjs`; Rekap Harian WIB = REST 7=7, export CSV 7 baris = view, anon `bank_accounts` 401/42501, console/page 0, info katalog `test-ui-mxcohejx` 200 + buyer `/t/:token` API 200) + probe anon 2/2 (`wib-revoke-probe.mjs --env .env.production`) |
| Evidence | `docs/evidence/wib-rekap/produksi/{hasil-produksi.json,retest-results.json,screenshots/,README.md}` + `docs/evidence/bank-accounts-revoke/produksi/{probe-produksi.json,hasil-produksi.json}` |
| Tag | annotated **`track-b1-production-v1` → `7c44da0`** dibuat SEBELUM docs penutup (#75); docs penutup = commit terpisah setelah tag |
| Angka kanonik | pgTAP **Files=37, Tests=1217** · Vitest **598 (81 file)** tetap |
| Sisa | Go-Publish Track D gate terpisah; Cycle B-2 infra R2 `gerailo-backups` + `restore-test-production` (plan terpisah `/ecc-prep` baru) |

**GATE PLAN: MENUNGGU ACC**
