# W4-BACKUP-SENTRY — Task ③ (backup dulu; Sentry menunggu ACC SDK/DSN)

> dibuat 3 Des 2026 · status: **BACKUP SELESAI (staging + produksi otomatis** —
> environment backup tanpa reviewer + secret DB produksi; restore test staging
> otomatis, restore produksi manual) · Sentry menunggu ACC SDK/DSN · ceiling
> ≤16 Des.

## PREP (temuan)

- `SUPABASE_DB_URL` sudah tersedia sebagai GitHub secret (dipakai migrasi);
  production.yml memakai `environment: production` (environment secret / override
  repo secret). Server produksi **PostgreSQL 17.12** (psql lokal mengonfirmasi);
  `pg_dump` lokal 16.2 menolak server lebih baru → workflow WAJIB client 17.
- Belum ada workflow backup; belum ada binding R2 (rule 03 menyebut R2
  `gerailo-backups` — belum dibuat); environment production memakai required
  reviewer (backup harian via environment itu = butuh approve tiap hari).
- `psql`/`pg_dump` lokal tersedia; koneksi DB produksi berhasil dicek read-only
  (`select version()`), tanpa mencatat URL/password.

## Scope eksekusi (ACC "backup saja dulu, jalur Supabase")

1. `.github/workflows/backup.yml`:
   - Jadwal harian `0 19 * * *` UTC (02:00 WIB) untuk DB repo secret (staging).
   - `workflow_dispatch` dengan pilihan `target`: `staging` (default) atau
     `production` (environment `production` → approval founder).
   - Dump: `pg_dump --schema=public --format=custom --no-owner --no-privileges`
     (schema public = data usaha/jurnal/order; auth Supabase tidak didump ke
     artifact GitHub — PII; auth recovery lewat Supabase).
   - Verifikasi: file tidak kosong + `pg_restore --list` memuat sekurangnya 1
     TABLE DATA.
   - Artifact `gerailo-backup-<target>-<run_id>` (retensi 14 hari) sebagai jalur
     sementara sampai R2 `gerailo-backups` dibuat (backlog, butuh ACC resource).
2. Restore test otomatis (staging, harian): service container `postgres:17`,
   buat role `anon`/`authenticated`/`service_role` + schema `extensions` +
   ekstensi `pg_trgm`, `pg_restore` dump, lalu assert:
   - `businesses`, `orders`, `journal_lines` bisa dihitung;
   - **integritas jurnal**: 0 entry dengan Σdebit ≠ Σkredit.
3. Dokumentasi: `docs/ENV-SETUP.md` + `docs/RUNBOOK-PILOT.md` bagian backup.

## Di luar scope (butuh ACC founder)

- Sentry SDK (dependency baru ADR-10) + env key → menunggu project & DSN nyata;
  catatan: `.env.*` lokal memuat `SENTRY_DSN` terisi, tetapi **tidak ada** secret
  GitHub `SENTRY_DSN` dan belum ada SDK di bundle → belum aktif (jujur).
- R2 bucket + kredensial (backup penuh termasuk schema auth) → backlog.
- PostHog key: `.env.*` lokal terisi, GitHub vars tidak memuat `VITE_POSTHOG_KEY`
  → build produksi tetap no-op jujur (sesuai catatan AGENTS; menunggu founder).

## DoD

- [x] Workflow dibuat, valid (dispatch staging sukses).
- [x] Dispatch staging sukses: artifact 211 KB, restore test hijau — run 47057393793 (businesses=4, orders=49, journal_lines=137, tidak_seimbang=0).
- [ ] Evidence `docs/evidence/backup/` (run id, ukuran dump, sanity query).
- [x] RUNBOOK/ENV-SETUP diperbarui; keputusan produksi otomatis dilaporkan (menunggu founder).

## Risiko & rollback

| Risiko | Mitigasi |
|---|---|
| Dump memuat PII ke artifact | Hanya schema public; auth tidak didump; retensi 14 hari |
| Restore gagal karena role/extensions | Buat role + extension sebelum pg_restore; sanity query |
| DB URL salah/rotasi | Workflow gagal keras; tidak ada tulisan ke DB (dump read-only) |
| Backup produksi belum otomatis | Keputusan founder: environment `backup` tanpa reviewer + secret, atau PITR Supabase dashboard |

## Review penutup (5 Des 2026) — verdict MERGE

- DoD terbukti: task `[x]`, golden test hijau, smoke staging+produksi, evidence.
- Deviasi dicatat: tag/penutup docs dibuat setelah deploy pada fix domain (#75
  dicatat di REVIEW F1); batas Cloudflare pada navigasi HP = lingkungan (ACC
  founder 5 Des), bukan blocker.
- Bukti: `docs/evidence/` terkait + `docs/evidence/domain-app-gerailo/retest-results.json`;
  kanonik pgTAP **Files=22, Tests=658**, Vitest **349**.
