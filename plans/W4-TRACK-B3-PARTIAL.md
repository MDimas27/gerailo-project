# W4-TRACK-B3-PARTIAL — Track B Cycle B-3 Partial: OTP Custom + OPSI Custom

> dibuat 23 Des 2026 · status: **DRAFT** → menunggu GATE PLAN ACC
> Tag pola #75: tidak ada deploy `production.yml` di cycle ini (internal beta only via CI staging)
> **Billing Gateway DITUNDA total** — bukan bagian plan ini.

---

## 1. Tujuan sesi + kondisi staging setelah selesai

Sesi ini mengimplementasikan **Track B-3 Partial** dua komponen terpisah, serial, penulis tunggal (DeepSeek 4.1 Flash):

1. **OTP Custom** — Template Supabase Auth email OTP 6 digit `{{ .Token }}` mengganti default Magic Link `{{ .ConfirmationURL }}`. Konfigurasi via dashboard Supabase (bukan migrasi). Validasi via Vitest unit + smoke Playwright 4 CEK.
2. **OPSI Custom** — Konfigurasi opsional per paket via JSONB additive:
   - `app_settings.ai_quota_daily` (integer, STARTER=0 default, Pro=konfigurasi via admin)
   - `app_settings.feature_flags` (JSONB: `work_mode_enabled`, `advanced_reports` boolean)
   - `subscriptions.metadata` (JSONB: terisi otomatis saat `admin_aktifkan_langganan` dipanggil — berisi `paket`, `kuota_ai`, `features`)
   Validasi via Vitest unit + smoke Playwright 3 CEK.

**Kondisi staging setelah sesi:**
- Migrasi `0039_opsi_custom.sql` (additive: kolom `metadata jsonb` di `subscriptions` + kolom `ai_quota_daily integer`, `feature_flags jsonb` di `app_settings`) ter-apply CI staging
- `supabase gen types` → `packages/supabase/types/db.ts` commit bersama
- `admin_aktifkan_langganan` updated: populate `metadata` JSONB berdasarkan paket (STARTER=0 kuota AI, Pro=kuota dari argumen/konfigurasi)
- Supabase Auth dashboard template OTP diupdate: `{{ .Token }}` 6 digit (dokumentasi langkah di `docs/ENV-SETUP.md`)
- Vitest **606+** (OTP template 4 assert + OPSI config 6 assert) · pgTAP **Files=37, Tests=1217** (tetap, nol migrasi pgTAP baru)
- Smoke **7/7** hijau: `otp-custom-smoke.spec.ts` (4 CEK), `opsi-custom-smoke.spec.ts` (3 CEK)
- CI 4/4 hijau (quality, db-tests, db-migrate-staging, deploy-staging)
- Evidence kanonik di `docs/evidence/otp-custom/`, `docs/evidence/opsi-custom/`
- Review MERGE (CEK1–CEK10), `AGENTS.md` + `LESSONS-LEARNED.md` #156 + `ROADMAP.md` updated
- **Tidak ada `production.yml` dispatch** — cycle ini internal beta only (Rule Refresh soak ≥2 hari)

---

## 2. Konteks yang dibaca (checklist)

- [x] AGENTS.md (PROSES WAJIB, status proyek, ruling UI-FIRST BETA, Rule Refresh)
- [x] sop/HARD-RULES.md (6 aturan keras)
- [x] LESSONS-LEARNED.md (#50–#155, esp. #154 OTP template, #155 Track B-2)
- [x] docs/ROADMAP.md (Track B-3 OTP custom, OPSI custom; Monetisasi §)
- [x] docs/SSOT/Gerailo_Blueprint.md v2.9 (§12 Monetisasi, §5.2 Work Order)
- [x] docs/DATA-MODEL.md (tabel `subscriptions`, `app_settings`, RPC `admin_aktifkan_langganan`)
- [x] docs/MODULES/M1-ONBOARDING.md (M1 Extended, OTP polish, `/onboarding-cepat`)
- [x] docs/ENV-SETUP.md (§4.1 Auth cloud: SMTP Resend, `otp_length=6`, template `magic_link.html`)
- [x] packages/supabase/migrations/0001_businesses_accounts_settings.sql (`app_settings` existing)
- [x] packages/supabase/migrations/0022_billing_langganan.sql (`subscriptions`, `admin_aktifkan_langganan`)
- [x] plans/TEMPLATE-PLAN.md
- [x] sop/SWARM-DISCIPLINE.md (penulis tunggal serial untuk migrasi/RLS/money)

---

## 3. Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|------|-------|------------|---------|
| **T0** | Plan ini disetujui ACC PLAN | docs | `plans/W4-TRACK-B3-PARTIAL.md` | [ ] |
| **T1** | **RED probe pre-change** — Vitest OTP/OPSI FAIL, smoke FAIL, cek template OTP masih Magic Link | test+evidence | `docs/evidence/otp-custom/red-run/*`, `docs/evidence/opsi-custom/red-run/*` | [ ] |
| **T2** | **Migrasi `0039_opsi_custom.sql`** (additive): <br>• `ALTER TABLE subscriptions ADD COLUMN metadata jsonb NOT NULL DEFAULT '{}'::jsonb;` <br>• `ALTER TABLE app_settings ADD COLUMN ai_quota_daily integer NOT NULL DEFAULT 0 CHECK (ai_quota_daily >= 0);` <br>• `ALTER TABLE app_settings ADD COLUMN feature_flags jsonb NOT NULL DEFAULT '{"work_mode_enabled":false,"advanced_reports":false}'::jsonb;` <br>• Index/RLS tidak berubah (existing policy `subscriptions_select_owner_or_admin` + `app_settings_select_own` sudah cover) | migrasi | `packages/supabase/migrations/0039_opsi_custom.sql` | [ ] |
| **T3** | `supabase gen types` → commit `packages/supabase/types/db.ts` | types | `packages/supabase/types/db.ts` | [ ] |
| **T4** | **Update `admin_aktifkan_langganan`** — tambah parameter `p_kuota_ai_daily integer DEFAULT 0`, `p_feature_flags jsonb DEFAULT '{"work_mode_enabled":false,"advanced_reports":false}'::jsonb`; populate `metadata` JSONB: `jsonb_build_object('paket', paket, 'kuota_ai', p_kuota_ai_daily, 'features', p_feature_flags, 'berakhir', new_berakhir)` | migrasi+RPC | `packages/supabase/migrations/0039_opsi_custom.sql` (function replace) | [ ] |
| **T5** | **Supabase Auth OTP Template Config** — dokumentasi langkah pasti di `docs/ENV-SETUP.md` §4.1: Auth → Templates → Email OTP → Template: `{{ .Token }}` (6 digit) → Subject: "Kode Verifikasi Gerailo" → Save. **Bukan migrasi**, manual dashboard config. | config | `docs/ENV-SETUP.md` (update section OTP Custom) | [ ] |
| **T6** | **Vitest OTP Template** — `apps/web/src/lib/otp-template.test.ts` (4 assert): <br>OT-1: Template string mengandung `{{ .Token }}` <br>OT-2: Regex kode `^\d{6}$` <br>OT-3: Expiry ≤ 600 detik <br>OT-4: Validasi kode benar → session + redirect `/onboarding-cepat` | test | `apps/web/src/lib/otp-template.test.ts` | [ ] |
| **T7** | **Vitest OPSI Config** — `apps/web/src/lib/opsi-custom.test.ts` (6 assert): <br>OP-1: `app_settings.ai_quota_daily` STARTER default 0 <br>OP-2: `app_settings.ai_quota_daily` Pro >0 via admin update <br>OP-3: `app_settings.feature_flags` keys exist (`work_mode_enabled`, `advanced_reports`) boolean <br>OP-4: `subscriptions.metadata` terisi saat `admin_aktifkan_langganan` <br>OP-5: `metadata.paket` = 'STARTER', `metadata.kuota_ai` = 0 untuk STARTER <br>OP-6: `metadata.features` boolean object | test | `apps/web/src/lib/opsi-custom.test.ts` | [ ] |
| **T8** | **HIJAU Vitest** — implementasi migrasi + RPC update + test passing | migrasi+test | `packages/supabase/migrations/0039_opsi_custom.sql`, `apps/web/src/lib/otp-template.test.ts`, `apps/web/src/lib/opsi-custom.test.ts` | [ ] |
| **T9** | **Smoke OTP Custom** — `tests/otp-custom-smoke.spec.ts` 4 CEK: <br>CEK1: Email OTP diterima (test account, subject "Kode Verifikasi Gerailo") <br>CEK2: Input 6 digit → validasi berhasil, toast "Verifikasi berhasil" <br>CEK3: Redirect ke `/onboarding-cepat` (step 0) <br>CEK4: Kode salah → error "Kode tidak valid", stay on `/auth/verify` | test | `tests/otp-custom-smoke.spec.ts` | [ ] |
| **T10** | **Smoke OPSI Custom** — `tests/opsi-custom-smoke.spec.ts` 3 CEK: <br>CEK1: Owner STARTER lihat "Kuota AI: 0/hari" di Pengaturan <br>CEK2: Admin upgrade ke Pro (via `/admin/billing` set metadata) → owner lihat kuota >0 + feature flags toggle visible <br>CEK3: `work_mode_enabled=false` → Mode Switcher `/orders` tidak tampil | test | `tests/opsi-custom-smoke.spec.ts` | [ ] |
| **T11** | **CI staging** — `pnpm lint+typecheck+test+build` hijau, deploy staging, smoke 2 suite PASS | ops | — | [ ] |
| **T12** | **Evidence penutup** — `docs/evidence/otp-custom/{red-run,green-run,staging,review.json,retest-results.json,README.md}`, `docs/evidence/opsi-custom/...`; docs sync (`AGENTS.md`, `LESSONS-LEARNED.md` #156, `ROADMAP.md`, `docs/ENV-SETUP.md`), sanitasi log | docs/evidence | `docs/evidence/**`, `AGENTS.md`, `LESSONS-LEARNED.md`, `ROADMAP.md`, `docs/ENV-SETUP.md` | [ ] |
| **T13** | **Review MERGE** — CEK1–CEK10, nol area terlarang, angka test kanonik dicatat | review | `docs/evidence/**/review.json` | [ ] |

---

## 4. Golden test matrix (WAJIB — ditetapkan di fase PLAN)

### 4.1 OTP Custom (Vitest + Smoke)

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|------|------------------------------|--------|------------------------------|------|
| OT-1 | Template OTP mengandung `{{ .Token }}` (bukan `{{ .ConfirmationURL }}`) | `ENV-SETUP.md` §4.1 template `magic_link.html`, `M1-ONBOARDING.md` M1 Extended | Template string includes `{{ .Token }}` | Template still contains `{{ .ConfirmationURL }}` (FAIL) | `otp-template.test.ts` |
| OT-2 | Kode OTP format: 6 digit numeric | `ENV-SETUP.md` `otp_length=6`, Supabase Auth config | Regex `^\d{6}$` matches generated code | Code alphanumeric or length ≠ 6 (FAIL) | `otp-template.test.ts` |
| OT-3 | OTP expiry ≤ 600 detik (10 menit) | Supabase Auth OTP config default | `expires_in` ≤ 600 | Expiry > 600 (FAIL) | `otp-template.test.ts` |
| OT-4 | Validasi kode benar → session created + redirect `/onboarding-cepat` | `M1-ONBOARDING.md` redirect pasca-OTP logic | `verifyOtp` returns session, `onboarding_step=1` | Wrong code returns success OR redirect to `/` (FAIL) | `otp-template.test.ts` |
| OT-5 | Smoke CEK1: Email OTP diterima, subject "Kode Verifikasi Gerailo" | Playwright + test email (Resend SMTP staging) | Email received in inbox, subject matches | No email or wrong subject (FAIL) | `otp-custom-smoke.spec.ts` |
| OT-6 | Smoke CEK2: Input 6 digit benar → validasi berhasil, toast | Playwright `/auth/verify` | Toast "Verifikasi berhasil" visible | No toast or error (FAIL) | `otp-custom-smoke.spec.ts` |
| OT-7 | Smoke CEK3: Redirect ke `/onboarding-cepat` (step 0) | `M1-ONBOARDING.md` redirect logic | URL = `/onboarding-cepat`, step indicator 0 | Redirect to `/onboarding` or `/` (FAIL) | `otp-custom-smoke.spec.ts` |
| OT-8 | Smoke CEK4: Kode salah → error "Kode tidak valid", stay | Playwright | Error message visible, URL still `/auth/verify` | Redirects anyway (FAIL) | `otp-custom-smoke.spec.ts` |

### 4.2 OPSI Custom (Vitest + Smoke)

| # | Test | Fixture | Assert | RED proof | File |
|---|------|---------|--------|-----------|------|
| OP-1 | `app_settings.ai_quota_daily` STARTER default 0 | `ROADMAP.md` Monetisasi, `Blueprint v2.9` §12 | `SELECT ai_quota_daily FROM app_settings WHERE business_id=...` = 0 | Value > 0 or NULL (FAIL) | `opsi-custom.test.ts` |
| OP-2 | `app_settings.ai_quota_daily` Pro >0 via admin update | `admin_aktifkan_langganan` metadata | After admin upgrade: `ai_quota_daily` = configured value | Still 0 after upgrade (FAIL) | `opsi-custom.test.ts` |
| OP-3 | `app_settings.feature_flags` keys exist boolean | `Blueprint v2.9` §5.2 Work Order | `feature_flags` has `work_mode_enabled` (bool), `advanced_reports` (bool) | Missing keys or wrong type (FAIL) | `opsi-custom.test.ts` |
| OP-4 | `subscriptions.metadata` populated on `admin_aktifkan_langganan` | `DATA-MODEL.md` `subscriptions` + RPC | `metadata` JSONB not null, has keys `paket`, `kuota_ai`, `features`, `berakhir` | `metadata` = '{}' or NULL (FAIL) | `opsi-custom.test.ts` |
| OP-5 | `metadata.paket` = 'STARTER', `kuota_ai` = 0 for STARTER | `ROADMAP.md` STARTER freemium | `metadata->>'paket'` = 'STARTER', `metadata->>'kuota_ai'` = '0' | Wrong paket or kuota_ai > 0 (FAIL) | `opsi-custom.test.ts` |
| OP-6 | `metadata.features` = boolean object | `Blueprint v2.9` feature flags | `metadata->'features'` = `{"work_mode_enabled":false,"advanced_reports":false}` | Missing or not boolean (FAIL) | `opsi-custom.test.ts` |
| OP-7 | Smoke CEK1: Owner STARTER lihat "Kuota AI: 0/hari" di Pengaturan | Playwright `/settings` | Display text "Kuota AI: 0/hari" | Shows >0 or missing (FAIL) | `opsi-custom-smoke.spec.ts` |
| OP-8 | Smoke CEK2: Admin upgrade Pro → owner kuota >0 + feature flags toggle | Playwright `/admin/billing` → `/settings` | Kuota >0 displayed, toggles for `work_mode_enabled`, `advanced_reports` visible | Kuota 0 or toggles missing (FAIL) | `opsi-custom-smoke.spec.ts` |
| OP-9 | Smoke CEK3: `work_mode_enabled=false` → Mode Switcher `/orders` tidak tampil | Playwright `/orders` | No Work Mode tab/segment | Work Mode UI visible (FAIL) | `opsi-custom-smoke.spec.ts` |

### 4.3 Test Negatif RLS & Edge Case (pendukung)

| # | Test | Fixture | Assert | File |
|---|------|---------|--------|------|
| NE-1 | Anon SELECT `subscriptions.metadata` → 42501 | `rules/00` §6 | throws 42501 | `opsi-custom.test.ts` |
| NE-2 | Authenticated (non-owner) SELECT `app_settings` business lain → 0 rows | `DATA-MODEL.md` RLS | 0 rows returned | `opsi-custom.test.ts` |
| NE-3 | `admin_aktifkan_langganan` non-admin → `BUKAN_ADMIN` 42501 | `0022` RPC guard | throws 42501 | `opsi-custom.test.ts` |
| NE-4 | `ai_quota_daily` negative → CHECK constraint violation | `app_settings` CHECK | throws 23514 | `opsi-custom.test.ts` |
| NE-5 | `feature_flags` invalid JSON → constraint violation | JSONB type | throws 22P02 | `opsi-custom.test.ts` |

---

## 5. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|------|-------|---------------|----------------|------|
| **Lane Suci (Serial)** | DeepSeek 4.1 Flash (penulis tunggal) | Migrasi SQL (`0039_opsi_custom.sql`), RPC update (`admin_aktifkan_langganan`), `supabase gen types`, Vitest (OTP + OPSI), Smoke Playwright, `docs/ENV-SETUP.md` update | **Serial wajib**: T1→T2→T3→T4→T5→T6→T7→T8→T9→T10→T11→T12→T13 | Setiap task: CI 4/4 hijau, evidence RED→GREEN, commit `track-b3p: <task>` |
| **Lane Aman (Paralel, read-only)** | GLM 5.3 Flash (review/docs) | `docs/evidence/**/README.md`, `review.json`, `retest-results.json`, `AGENTS.md`/`LESSONS-LEARNED.md`/`ROADMAP.md` update, riset Supabase Auth template config | Paralel dengan Lane Suci (tanpa tulis kode/migrasi) | Review MERGE setelah T11 |

> **SWARM-DISCIPLINE**: Migrasi/RPC/RLS/money = **satu penulis, serial**. Lane aman hanya riset/test MERAH/dokumentasi/teks UI.

---

## 6. Definition of Done (semua wajib)

- [ ] **Test hijau**: pgTAP **Files=37, Tests=1217** (tetap), Vitest **606+** (4 OTP + 6 OPSI + existing), Smoke **7/7** (4 OTP + 3 OPSI)
- [ ] **Golden test terbukti MERAH dulu**: Setiap assert di atas punya RED proof di `docs/evidence/*/red-run/` (commit terpisah T1)
- [ ] **Verify manual 5 menit di HP** (alur: OTP email → input 6 digit → validasi → `/onboarding-cepat`; OPSI: STARTER kuota 0, Pro kuota >0 + feature flags)
- [ ] **Review MERGE** (CEK1–CEK10: lint 0 error, typecheck, build, mojibake, secret-scan, forbidden areas clean, pgTAP/Vitest kanonik, evidence kanonik, docs sync, tag staging)
- [ ] **Evidence kanonik**: `docs/evidence/otp-custom/{red-run,green-run,staging,review.json,retest-results.json,README.md}`, `docs/evidence/opsi-custom/...`
- [ ] **Provenance deploy**: CI run ID, commit SHA, bundle hash staging, Worker Version ID staging, `supabase gen types` commit hash
- [ ] **Status updated**: `AGENTS.md` (Track B-3 Partial staging done), `LESSONS-LEARNED.md` #156 append, `ROADMAP.md` Track B-3 Partial status, `docs/ENV-SETUP.md` OTP Custom section
- [ ] **Tidak ada `production.yml` dispatch** — cycle ini internal beta only (Rule Refresh soak ≥2 hari)

---

## 7. Risiko & mitigasi

| Risiko | Mitigasi |
|--------|----------|
| **Template OTP Supabase tidak diterapkan** (cache/dashboard sync) | RED probe OT-1 cek template string sebelum implementasi; dokumentasi langkah pasti di `docs/ENV-SETUP.md` §4.1 dengan screenshot dashboard; verifikasi manual HP wajib |
| **`admin_aktifkan_langganan` metadata tidak terisi** (logic bug) | Vitest OP-4/5/6 assert metadata structure; smoke CEK2 end-to-end admin→owner |
| **Feature flags tidak efektif** (UI tidak cek flag) | Smoke CEK3 verifikasi `/orders` Mode Switcher visibility; unit test flag parsing |
| **Secret bocor ke bundle web** | CI grep `SUPABASE_SERVICE_ROLE_KEY`/`MIDTRANS_`/`XENDIT_` di `apps/web/**` → fail |
| **Production.yml dipanggil di cycle ini** | Hard stop: Rule Refresh soak ≥2 hari; hanya internal beta via CI staging |
| **Migrasi JSONB breaking existing** | Additive only: `DEFAULT '{}'::jsonb`, `DEFAULT 0`, `DEFAULT '{"...":false}'::jsonb`; forward-only |

---

## 8. Rollback plan

| Komponen | Rollback |
|----------|----------|
| **Migrasi `0039_opsi_custom.sql`** | DB forward-only (tidak ada down-migration); kolom JSONB/integer additive, tidak breaking; jika error → `wrangler versions rollback` Worker + manual `ALTER TABLE ... DROP COLUMN` via Supabase dashboard (catat di LESSONS) |
| **RPC `admin_aktifkan_langganan`** | `git revert` commit migrasi + `supabase db push` ulang (versi sebelumnya di history) |
| **Supabase Auth OTP template** | Kembalikan ke default Magic Link di dashboard (Auth → Templates → Email OTP → `{{ .ConfirmationURL }}` → Save) |
| **Bundle/web config** | `git revert` commit terkait + `pnpm build` + deploy staging ulang |

---

## 9. BACKLOG (temuan di luar scope, catat di LESSONS-LEARNED.md)

- Billing Gateway Midtrans/Xendit (ditunda validasi akuntansi)
- Invoice PDF otomatis tagihan langganan
- Dunning/retry pembayaran gagal
- Billing history UI detail di Pengaturan
- Multi-currency billing
- Referral/affiliate billing
- `pwa-smoke` suite (butuh CDP)
- Hardening rate-limit Cloudflare binding
- Feature flags tambahan (`priority_support`, `custom_branding`, dll.) — butuh amendemen Blueprint

---

## 10. Ringkasan untuk GATE PLAN ACC

| Item | Detail |
|------|--------|
| **Total Task** | 13 (T0–T13) serial |
| **Golden Test** | 8 Vitest (OT-1..4, OP-1..6) + 9 Smoke (OT-5..8, OP-7..9) + 5 Negatif = **22 assert utama** |
| **Lane** | 1 Lane Suci serial (penulis tunggal DeepSeek 4.1 Flash) + 1 Lane Aman paralel (docs/evidence) |
| **Migrasi** | 1 file additive: `0039_opsi_custom.sql` (kolom `metadata jsonb` di `subscriptions` + `ai_quota_daily` + `feature_flags` di `app_settings` + RPC `admin_aktifkan_langganan` update) |
| **Supabase Auth Config** | 1 template update: Email OTP → `{{ .Token }}` (6 digit) via dashboard (dokumentasi `ENV-SETUP.md`) |
| **Worker Routes** | **NOL BARU** — reuse existing |
| **RPC** | 1 update: `admin_aktifkan_langganan` (tambah parameter + populate `metadata`) |
| **DoD Staging** | Migrasi ter-apply CI, Vitest 606+, Smoke 7/7, CI 4/4, evidence kanonik, review MERGE |
| **Production Deploy** | **TIDAK di cycle ini** — internal beta only; soak ≥2 hari; Go-Publish Track D terpisah |

---

**GATE PLAN: MENUNGGU ACC**

> Jika founder meminta perubahan, perbarui `plans/W4-TRACK-B3-PARTIAL.md` dulu, lalu minta ACC ulang. **Jangan menulis kode/migrasi sebelum ACC.**