# ENV-SETUP.md — Checklist Fase 0 (Persiapan Sebelum Sesi Coding Pertama)

Target: saat sesi jcode pertama dimulai, semua akun, kunci, dan pipeline sudah siap,
sehingga agent tidak menunggu apa pun. Durasi realistis: 1–2 hari (paralel dengan KYC).

## 1. Akun & layanan (buat dulu, murah/nol biaya di awal)

- [ ] Repo GitHub `gerailo` + clone lokal.
- [ ] Cloudflare (akun & domain sudah disetup founder) → `wrangler login`; Workers
      project `gerailo` dengan 2 environment (`staging`/`production`) di
      `apps/worker/wrangler.jsonc` (aset statis PWA ikut Worker — satu deploy);
      buat R2 bucket `gerailo-backups` **(sudah dibuat: privat, region auto, lifecycle 30 hari, prefix staging/ & production/)**.
- [ ] Supabase → 2 project: `gerailo-staging` dan `gerailo-prod` (region terdekat);
      `supabase login` + link keduanya; buat **Supabase Access Token** untuk CI
      (migrasi `supabase db push` dari GitHub Actions).
- [ ] Sentry → project `gerailo` (DSN keduanya). PostHog → project + API key.
- [ ] Midtrans DAN Xendit → daftar + kirim dokumen KYC (NIB/akta/KTP) — **hari ke-0**,
      karena aktivasi bisa >1 minggu. Keputusan final ADR-6.
- [x] Provider LLM = NVIDIA NIM (free) → 1 API key `nvapi-...` dari build.nvidia.com
      untuk staging; base URL `https://integrate.api.nvidia.com/v1`.
- [ ] Domain: DNS sudah di Cloudflare → attach custom domain staging & production
      ke Worker begitu nama final terpilih.

## 2. Repo & kit

- [ ] Salin isi kit ke root repo monorepo.
- [ ] Buat folder `docs/SSOT/` dan taruh `Gerailo_Blueprint_SSoT_v1.0.docx` (+PDF).
- [ ] `.gitignore`: `.env*`, `node_modules`, `dist`, `.wrangler`, `supabase/.temp`.
- [ ] CI (GitHub Actions): `pnpm i` → `lint` + `test` + `build` (web & worker) →
      `supabase db push` (env sesuai branch) → push `main` = deploy staging
      (wrangler-action); tag `v*` = deploy production dengan approval.
      Test merah = tidak boleh merge (rules/03).

## 3. Environment variables & secrets

| Kunci | Lokasi | Catatan |
|---|---|---|
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | GitHub Variables (CI) + `.env.staging`/`.env.production` lokal | **publik** (masuk bundle); anon key + RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | wrangler secret (Worker) + file env lokal | **hanya Worker** - webhook & cron; jangan ke browser |
| `SUPABASE_DB_URL` | GitHub Secret per environment + file env lokal | migrasi `supabase db push`; produksi via environment `production` |
| `CLOUDFLARE_API_TOKEN` | GitHub Secret (CI) / `wrangler login` lokal | token hasil rotasi 27 Nov 2026; token lama di `.env` lama sudah 401/dicabut |

### Split `.env` (Task 1 M7, 27 Nov 2026)

- File: `.env.staging` (dev lokal = staging) dan `.env.production` (build/bundle
  produksi) — **keduanya di-gitignore**, tidak pernah di-commit; `.env.example`
  adalah templat tanpa secret.
- `vite --mode staging` membaca `.env.staging` (script dev web sudah
  `vite --mode staging`); `vite build` (mode default `production`) membaca
  `.env.production`.
- CI **tidak** membaca file env: nilai di-inject via GitHub Variables/Secrets
  (staging = repo-level; produksi = environment `production`).
- Satu `.env` root dengan dua blok duplikat sudah DIHAPUS — akar masalah
  `supabase` CLI gagal parse (LESSONS #68) dan utang split (#63) ditutup.
| `SUPABASE_URL` / `SUPABASE_ANON_KEY` | wrangler secret (Worker, staging + production) | runtime supabase-js di Worker; anon key + RLS, bukan `service_role` |
| `SUPABASE_ACCESS_TOKEN` | GitHub Secret (CI) | migrasi `supabase db push` per env |
| `SENTRY_DSN` | per env (Worker secret + Vite build) | |
| `VITE_POSTHOG_KEY` / `VITE_POSTHOG_HOST` | build env CI | publik |
| `LLM_API_KEY` | wrangler secret (Worker) | kunci NVIDIA NIM `nvapi-...`, dipakai `services/parser/llm.ts` |
| `LLM_BASE_URL` + `LLM_MODEL` | wrangler vars (Worker, bukan secret) | `https://integrate.api.nvidia.com/v1` + `nvidia/nemotron-3-ultra-550b-a55b` |
| `MIDTRANS_SERVER_KEY` / `XENDIT_SECRET` | wrangler secret (Worker) | aktif setelah KYC lolos |

Mekanisme: kunci Worker via `wrangler secret put <NAMA> --env staging|production`;
`VITE_*` bersifat build-time — set sebagai environment di workflow CI (bukan secret
runtime). Untuk build/deploy manual, ekspor ketiga `VITE_*` dari GitHub Variables
dulu; bundle tanpa `VITE_*` bisa memanggil Supabase lokal dan tersimpan di cache PWA.
CI grep bundle `apps/web`: `service_role`/`LLM_API_KEY` ditemukan = gagal.
Aturan: kredensial TIDAK PERNAH lewat prompt agent / chat / log (rules/00 §7);
agent boleh tahu NAMA kunci, bukan isinya.

## 4. Supabase setup awal

- [ ] RLS deny-by-default di semua tabel (migrasi pertama sudah membawa policy).
- [ ] Backup PITR/harian aktif di project prod + jadwal dump mingguan ke R2 bucket
      `gerailo-backups` (W4: uji restore sekali).
- [ ] Migrasi pertama dari `docs/DATA-MODEL.md` (businesses/accounts/settings dulu;
      orders & jurnal migrasi W2–W3 mengikuti kebutuhan modul); setiap migrasi →
      `supabase gen types` → commit `packages/supabase/types/db.ts`.

## 4. Supabase setup awal

- [ ] RLS deny-by-default di semua tabel (migrasi pertama sudah membawa policy).
- [ ] Backup PITR/harian aktif di project prod + jadwal dump harian ke R2 bucket
      `gerailo-backups` **(sudah aktif: schedule 02:00 WIB, prefix staging/ & production/, lifecycle 30 hari, artifact GitHub 14 hari fallback)**.
- [ ] Migrasi pertama dari `docs/DATA-MODEL.md` (businesses/accounts/settings dulu;
      orders & jurnal migrasi W2–W3 mengikuti kebutuhan modul); setiap migrasi →
      `supabase gen types` → commit `packages/supabase/types/db.ts`.

### 4.1 Auth cloud (staging)

- Site URL + redirect URLs staging sudah di-set 21 Nov 2026 via `supabase config push`:
  `https://gerailo-staging.mdimas-jobs.workers.dev` dan `.../**`; `otp_length=6`,
  `enable_confirmations=false`.
- Staging memakai **SMTP kustom Resend** sejak 21 Nov 2026 (`smtp.resend.com:465`,
  sender `noreply@gerailo.com`). Free tier baru mengizinkan ubah template setelah
  SMTP kustom aktif.
- **OTP Custom (Track B-3 Partial, ACC founder 24 Des 2026):** dashboard Supabase
  → Authentication → Templates → **Email OTP / Magic Link** → subject
  `"Kode Verifikasi Gerailo"` dan isi template `<h2>{{ .Token }}</h2>` (kode 6
  digit saja, **tanpa** `{{ .ConfirmationURL }}`) → Save. Set `otp_length = 6`,
  `otp_expiry = 600` (10 menit) di Auth → Providers → Email (atau via
  `supabase config push` setelah `config diff`). Sumber SSoT lokal:
  `packages/supabase/config.toml` + `packages/supabase/templates/magic_link.html`
  (token-only `{{ .Token }}`, tanpa `{{ .ConfirmationURL }}`).
  **ACC founder Opsi A 24 Des 2026:** dashboard cloud **staging dan produksi**
  dilaporkan sudah custom 6 digit + link aktif (per founder; agent tidak mengubah
  maupun memverifikasi isi dashboard cloud — bukti agent hanya probe lokal Mailpit).
  Tidak perlu ubah template dashboard; **ACC `"ACC PRODUCTION TRACK B-3 PARTIAL"` + `"OVERRIDE SOAK — DEPLOY TRACK B-3 PARTIAL PRODUKSI SEKARANG"` diterima 24 Des 2026** → produksi internal beta 24 Des via `production.yml` run `51538476709` @ `6fb710c`, tag `track-b3-partial-production-v1`, bukti `docs/evidence/track-b3p-produksi/` (agent tidak mengubah/verifikasi isi dashboard cloud).
- Kredensial SMTP hanya di dashboard Supabase (secret), jangan masuk repo. Field
  `[auth.email.smtp]` sengaja tidak dideklarasikan di `config.toml`; `config push`
  tidak mengubah properti remote yang tidak dideklarasikan.
- `supabase config push` mengirim seluruh config auth — selalu jalankan
  `config diff` dulu. Config lokal tetap `localhost`; jangan commit nilai staging
  ke `packages/supabase/config.toml`.
- Migrasi CI memakai **session pooler** `aws-0-ap-southeast-2.pooler.supabase.com:5432`
  karena host `db.<ref>.supabase.co` hanya AAAA (IPv6) dan runner GitHub IPv4-only.
  Workflow menulis ulang host + username dari `SUPABASE_DB_URL`; tidak perlu secret baru.
- Tautan masuk **sekali pakai** dan sesi terikat browser. Di HP: minta tautan baru
  dari browser yang akan dipakai, buka tautan di browser yang sama (bukan in-app
  Gmail/PWA terpisah). Redirect diarahkan ke `/auth/callback` agar error
  `otp_expired`/tautan terpakai tampil jelas, bukan looping ke halaman masuk.

## 5. Deploy pertama (definisi selesai fase 0)

- [ ] Worker Hono (`/api/health`) + SPA shell online di domain staging Cloudflare
      (satu deploy: aset web + API).
- [ ] CI hijau di PR pertama; migrasi terbangun di staging; types ter-commit.
- [ ] Brain terverifikasi (README §2): jcode menjawab 8 modul + 3 aturan besi +
      dokumen yang wajib dibaca sebelum menyentuh mesin jurnal.

## 6. Paralel non-teknis (jangan ditunda)

- [ ] Draft kebijakan privasi + syarat layanan (template sumber bebas + review
      mandiri; W4 tayang) — basis data: UU PDP No. 27/2022.
- [ ] Jadwal wawancara 20 UMKM (validasi masalah, SSoT Bab 14.1) — mulai minggu ini.
- [ ] Rekrut 3–5 kenalan penjual untuk uji penerimaan W4.

## Workflow backup (Task ③, 3 Des 2026 + Track B-2, 23 Des 2026)

- `.github/workflows/backup.yml`: dump harian schema public (02:00 WIB) + restore test
  otomatis staging (service `postgres:17`, stub schema `auth`/`extensions`, stub `auth.users`
  **dinamis dari katalog FK references auth.users** — tabel baru ber-FK `auth.users`
  otomatis ikut). Artifact `gerailo-backup-staging-<run>` retensi 14 hari.
- **Track B-2 (R2 + restore-test-production, 23 Des 2026)**:
  - Dump diunggah ke R2 bucket privat `gerailo-backups` (prefix `staging/` & `production/`,
    lifecycle 30 hari, region auto). Artifact GitHub 14 hari tetap (fallback).
  - `counts-source.json` read-only 12 tabel (tanpa PII) di staging & production.
  - Stub `auth.users` **dinamis dari katalog FK** (`pg_constraint`/`pg_attribute`
    `confrelid='auth.users'`) — tabel baru ber-FK `auth.users` otomatis ikut.
  - **Job `restore-test-production` (HANYA `workflow_dispatch target=production`)**:
    ambil dump dari artifact GitHub, restore 2 tahap (#150) ke service `postgres:17`
    sementara, stub dinamis, assert `owner_orphan=0`, `member_orphan=0`,
    `tidak_seimbang=0`, `counts_match=OK (12 tabel)`.
    **HANYA manual dispatch** (tidak harian — biaya Actions & resource).
  - Restore dari R2 = runbook manual (docs/ENV-SETUP.md); backup penuh ke R2 =
    production + staging; artifact 14 hari tetap.
- Restore test staging otomatis harian (schedule); `restore-test-production` **hanya**
  manual dispatch (tidak harian).
- Client PostgreSQL 17 dipasang di runner (server Supabase 17.12).
- Secret R2: `R2_ACCOUNT_ID`/`R2_ACCESS_KEY_ID`/`R2_SECRET_ACCESS_KEY` (repo secrets
  staging + environment `backup` production); token scoped Object Read&Write bucket
  `gerailo-backups` saja.
- **Runbook manual restore dari R2**: unduh object `production/gerailo-public-<run>.dump`
  via `aws s3 cp`, restore ke Postgres sementara prosedur 2 tahap (#150) — bukti
  restore R2 manual, bukan CI rutin.

## Domain & Worker URL (4 Des 2026)

- Produksi resmi: `https://app.gerailo.com` (custom domain Cloudflare, WAF aktif).
  `https://gerailo-production.mdimas-jobs.workers.dev` tetap hidup (rollback).
- Build produksi/staging memakai **same-origin** (`/api/*` relatif;
  `apps/web/src/lib/worker-url.ts`). `VITE_WORKER_URL` hanya untuk Vite dev server
  (default `http://localhost:8787`) — tidak dipakai di build CI.
- Supabase Auth (manual, dashboard): Site URL + Redirect URLs harus memuat
  `https://app.gerailo.com/**` agar tautan email tidak kembali ke workers.dev.

## Admin billing (Task ④, 4 Des 2026)
- Admin = baris di `app_admins` (REVOKE dari klien; hanya RPC SECURITY DEFINER yang
  membaca). Tambah admin via SQL editor/service_role:
  `insert into app_admins(user_id) values ('<auth uid>');` (uid = klaim `sub` JWT).
- Aktivasi langganan: login admin → `/admin/billing` → pilih usaha, status
  Trial/Aktif, durasi hari (1–366), catatan → **Aktifkan / perpanjang**.
- Slice launch: tanpa gateway/invoice; fitur TIDAK diblokir saat trial habis (soft).
- Migrasi `0022_billing_langganan.sql` additive (satu baris aktif per usaha).
