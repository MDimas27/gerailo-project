# W4-TRACK-B-DB — Cycle B-1: View WIB (3 view) + REVOKE `bank_accounts`

> Dibuat oleh `/ecc-plan` pada 23 Des 2026 · status: **SELESAI PRODUKSI INTERNAL BETA 23 Des 2026 — tag `track-b1-production-v1` → `7c44da0` (ACC founder "ACC PRODUCTION TRACK B-1")**
> Sumber ACC: GATE PREP Track B disetujui founder 23 Des 2026 (Q1-Q5; Cycle B-1 DB
> dipisah dari Cycle B-2 Infra R2/restore test produksi).
> Penulis tunggal: DeepSeek 4.1 Flash (serial). CI satu-satunya hakim.

## Tujuan sesi

Setelah sesi ini (staging-only, tanpa production deploy/tag):
1. Tiga view laporan — `v_rekap_harian`, `v_arus_kas`, `v_pnl_bulan` — mengelompokkan
   tanggal/bulan berdasarkan **WIB (`Asia/Jakarta`)**, bukan UTC sesi DB. Kolom,
   nama, tipe, definisi agregat, `security_invoker = true`, dan grant tidak berubah.
2. `public.bank_accounts` di-REVOKE dari `public`, `anon`, `service_role` (celah
   default privileges Supabase, LESSONS #74/#89); `authenticated` tetap
   `select, insert, update` dengan RLS owner-only; `get_public_order` (SECURITY
   DEFINER) tetap satu-satunya jalur baca anon untuk instruksi pembayaran.
3. Migrasi `0038_wib_revoke.sql` ter-apply staging via CI, pgTAP
   **Files=37, Tests=1217** (kanonik 36/1194 + 23 assertion baru), Vitest **598**
   (81 file) hijau, regresi `probe-guard-publik-m1x` 10/10 + `smoke-tahap-c-ringan`
   18/18 hijau, evidence kanonik `docs/evidence/wib-rekap/` +
   `docs/evidence/bank-accounts-revoke/`, review MERGE.
4. Verify manual HP staging (incognito + reload x2) untuk tanggal Rekap Harian
   dilakukan sebelum gate produksi Cycle B-1 (gate produksi = langkah terpisah).

Di luar scope: Cycle B-2 infra (R2 + restore test produksi), production deploy/tag,
suite basi (sudah selesai 18 Des, LESSONS #146), fitur baru apa pun.

## Konteks yang dibaca

- [x] AGENTS.md (PROSES WAJIB + status landing-v4-copy produksi 23 Des)
- [x] `sop/HARD-RULES.md` (§1-§6 + checklist), `sop/SWARM-DISCIPLINE.md`
- [x] `rules/00-iron-rules.md`, `rules/01-accounting-safety.md`, `rules/03-git-deploy-discipline.md`
- [x] `docs/DATA-MODEL.md` (§Views baris 39 + relasi + aturan MIGRASI=SSoT)
- [x] `docs/ACCOUNTING-RULES.md` (tidak ada bagian WIB — akan ditambah di T3)
- [x] `docs/API-CONTRACTS.md` (§views/export — catatan WIB ditambah bila perlu di T3)
- [x] `docs/MODULES/M7-REPORTS.md` (5 laporan; view = sumber angka)
- [x] `docs/ROADMAP.md` (Track B: "perbaikan v_rekap_harian ke WIB; REVOKE bank_accounts (celah #89)")
- [x] `plans/TEMPLATE-PLAN.md`, `plans/W4-BACKUP-SENTRY.md`
- [x] `plans/W4-G2-BERANDA.md` (temuan UTC + rencana forward-only),
  `plans/W4-0029-TAB-KEUANGAN.md` (utang N3 penyatuan view WIB)
- [x] LESSONS #74, #76, #87, #89, #92, #112, #115, #118, #119, #146, #150, #152
  (kunci: default privileges Supabase; `create or replace` tidak mewarisi
  `security_invoker` bila tidak ditulis ulang; `now()` konstan per transaksi)
- [x] Kode existing: `packages/supabase/migrations/0011:639` (`v_rekap_harian`),
  `0015:8/37` (`v_pnl_bulan`, `v_arus_kas`), `0017:29-112` (`bank_accounts`),
  `0020:19-24` (pola REVOKE anon/service_role), `0037:36` (`post_journal` 8-arg),
  `packages/supabase/tests/0011/0012/0015/0017`, `apps/web/src/hooks/use-reports.ts`,
  `apps/worker/src/lib/supabase.ts:381-406,585-588` (export CSV),
  `apps/web/src/routes/{reports-daily,tab-rekap-harian,home,reports-pnl,reports-cashflow}.tsx`
- [x] `docs/evidence/README.md` (format JSON kanonik `stamp`/`shotDir`/`results[]`)

## Technical spec

### 1. Migrasi `packages/supabase/migrations/0038_wib_revoke.sql` (additive, forward-only)

Urutan di file:
1. `v_rekap_harian` (menggantikan `0011:639-674`): semua agregat & pin akun IDENTIK;
   kolom `tanggal` dan `GROUP BY` menjadi `timezone('Asia/Jakarta', jl.tanggal)::date`;
   tetap `with (security_invoker = true)`; `revoke all ... from public, anon` +
   `grant select ... to authenticated, service_role` diulang.
2. `v_arus_kas` (menggantikan `0015:37-54`): `tanggal` =
   `timezone('Asia/Jakarta', jl.tanggal)::date`; `GROUP BY` ikut WIB; filter akun
   `1-1010/1-1020` dan definisi `masuk`/`keluar` tetap; `security_invoker = true`;
   REVOKE/GRANT ulang.
3. `v_pnl_bulan` (menggantikan `0015:8-34`): `bulan` =
   `date_trunc('month', timezone('Asia/Jakarta', jl.tanggal))::date`; `GROUP BY`
   ikut; definisi `pendapatan` (4-4010/4-4020), `hpp` (5-5010), `beban` (6-%) dan
   `laba_kotor = pendapatan - hpp` tetap; `security_invoker = true`; REVOKE/GRANT ulang.
4. REVOKE `bank_accounts`:
   ```sql
   revoke all on public.bank_accounts from public, anon, service_role;
   grant select, insert, update on public.bank_accounts to authenticated;
   ```
   (tidak ada policy/grant DELETE — tetap `authenticated` 3 hak, RLS owner-only
   4 policy existing tidak disentuh; `service_role` kehilangan akses langsung —
   jalur buyer via RPC SECURITY DEFINER `get_public_order` yang memiliki fungsi.)

Catatan:
- Nol tabel/kolom/enum/RPC/trigger baru; nol perubahan signature fungsi; nol jurnal
  application code; nol UI/Worker code.
- `create or replace view` mempertahankan kolom/urutan; tipe kolom tetap `date`.
- `0038` adalah nomor urut berikut setelah `0037` (0032 tidak pernah dipakai).
- Bukti postur: `revoke` eksplisit wajib karena default privileges Supabase
  memberi `anon`/`service_role` hak pada tabel baru (LESSONS #74/#89).

### 2. `supabase gen types`

Jalankan `npx supabase gen types --local --workdir packages` (koreksi cara #89-3).
Bentuk view tidak berubah → drift diharapkan NOL; bila ada diff → commit
`packages/supabase/types/db.ts` bersama T1.

### 3. Perubahan kode aplikasi

TIDAK ADA perubahan aplikasi (UI/Worker/shared) pada cycle ini. Dampak hanya
semantik waktu view. Konsumen yang terdampak dan diverifikasi regresi/smoke:
- `useRekapHarian`/`usePnlBulan`/`useArusKas` (`use-reports.ts`) — bentuk kolom sama;
- export CSV Worker `rekap-harian`/`pnl`/`arus-kas` — filter bulan
  `gte(bulanKolom, 'YYYY-MM-01')` tetap valid karena kolom tetap `date` WIB;
- `reports-daily.tsx` (tabel rekap kolapsibel + P&L), `tab-rekap-harian.tsx`
  (rekap bulanan), `home.tsx`, `reports-pnl.tsx`, `reports-cashflow.tsx`;
- `usePendapatanHariIni`/`beranda.ts` tetap memakai query WIB manual (hasil identik;
  komentar "view UTC" = backlog docs kecil, bukan scope cycle).
- `get_public_order` + `get_public_catalog` (jalur anon buyer) wajib tetap hidup
  setelah REVOKE — diuji pgTAP + smoke.

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| T0 | Plan disetujui ACC PLAN → commit plan | docs | `plans/W4-TRACK-B-DB.md` | [x] `22021d2` |
| T1 | Golden test 0038 (23 assertion) + migrasi `0038_wib_revoke.sql` + sinkron fixture deterministik test lama (0011/0012/0015/0017) + `supabase gen types` + log RED/GREEN lokal. Commit `B1: T1 migrasi 0038 WIB + REVOKE bank_accounts + pgTAP 0038` | migrasi+test | `packages/supabase/migrations/0038_wib_revoke.sql`, `packages/supabase/tests/0038_wib_revoke_test.sql`, `packages/supabase/tests/{0011,0012,0015,0017}_*_test.sql`, `packages/supabase/types/db.ts` (bila drift), `docs/evidence/wib-rekap/{red-run,green-run}/T1-*.log`, `docs/evidence/bank-accounts-revoke/{red-run,green-run}/T1-*.log` | [x] `f77f77e` (CI `51251654229` 4/4; types identik) |
| T2 | Probe REST + smoke staging: `scripts/wib-revoke-probe.mjs` (read-only anon GET `bank_accounts`, status code) + `tests/wib-rekap-smoke.spec.ts` (Playwright read-only HP 390x844 + desktop 1366x900). Urutan: siapkan skrip → jalankan probe RED ke staging **sebelum** push T1 → push T1 → tunggu CI 4/4 (`db-migrate-staging` menerapkan 0038; catat Worker Version ID + rollback) → probe GREEN + smoke GREEN + regresi `probe-guard-publik-m1x` 10/10 + `smoke-tahap-c-ringan` 18/18. Commit `B1: T2 smoke staging WIB + REVOKE + evidence` | test+evidence | `scripts/wib-revoke-probe.mjs`, `tests/wib-rekap-smoke.spec.ts`, `docs/evidence/wib-rekap/{red-run,green-run,staging,screenshots}`, `docs/evidence/bank-accounts-revoke/{red-run,green-run,staging}` | [x] `02ba80f` (CI `51253189678` 4/4; smoke 6/6; regresi 10/10 + 18/18) |
| T3 | Evidence penutup ringan + docs sync + review MERGE + plan `[x]`: `retest-results.json` kanonik (2 folder), `review.json` MERGE CEK1-CEK10, docs sync (DATA-MODEL/ACCOUNTING-RULES/M7-REPORTS/API-CONTRACTS/ROADMAP/AGENTS), LESSONS entri baru (append-only), plan `[x]`. Commit `B1: T3 evidence penutup + docs sync + review MERGE` | docs/evidence | `docs/DATA-MODEL.md`, `docs/ACCOUNTING-RULES.md`, `docs/MODULES/M7-REPORTS.md`, `docs/API-CONTRACTS.md`, `docs/ROADMAP.md`, `AGENTS.md`, `LESSONS-LEARNED.md`, `docs/evidence/*/review.json`, `docs/evidence/*/retest-results.json`, `plans/W4-TRACK-B-DB.md` | [x] (commit T3; CI dicatat laporan akhir) |
| T4 | Verify manual HP staging (agent-assisted raw CDP 9223 HP `e8c955c3` incognito, SW/cache clear, reload x2, bundle staging terverifikasi) untuk tanggal Rekap Harian + checklist `verify-manual-founder.md` — **prasyarat gate produksi terpisah** (bukan production deploy). Commit `B1: T4 verify device HP staging + checklist` | ops/evidence | `docs/evidence/wib-rekap/verify-manual-founder.md`, `docs/evidence/wib-rekap/device/*` | [x] 23 Des — `scripts/device-verify-wib-rekap.mjs` **15/15 PASS** vs bundle `index-CFfQ0gfN.js` / Worker `02820cfb-33a7-4868-8ebf-5e647246c3bc`; device `e8c955c3` Chrome 159 incognito id `288`, reload ×2, console/page/bad 0; V3 tanggal UI = REST `v_rekap_harian` WIB (13=13) + V4 export CSV 13 baris = view; screenshot `CEK-D1/D2/D3`; `verify-manual-founder.md` terisi (agent-assisted, bukan personal founder) |

Catatan urutan: T1 di-push setelah log RED lokal tersimpan; T2 butuh CI T1 hijau
(migrasi masuk staging) — jangan push T2 sebelum CI head T1 hijau (LESSONS #146-2
`cancel-in-progress`). Satu task satu commit; jangan gabung T1+T2.

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

Semua fixture diturunkan dari `docs/DATA-MODEL.md` (§Views, §bank_accounts),
`docs/ACCOUNTING-RULES.md` (pemetaan akun), `rules/00` §6/§14, LESSONS #74/#89/#92/#119
(bukan dari implementasi). File baru: `packages/supabase/tests/0038_wib_revoke_test.sql`
(`begin; ... rollback;`, `select plan(23)`).

Fixture tetap (deterministik, tidak bergantung jam run):
- Owner A `38383838-aaaa-aaaa-aaaa-aaaaaaaaaaaa` → `create_business('Toko WIB A','makanan','TRANSFER')` (seed 20 COA); Owner B `38383839-bbbb-bbbb-bbbb-bbbbbbbbbbbb` (`Toko WIB B`).
- Jurnal via `post_journal` 8-arg (signature 0037; superuser test) dengan `p_tanggal` EKSPLISIT:
  - J1 `T9` `2026-01-15 17:30:00+00` (= 2026-01-16 00:30 WIB): debit `6-6010` 50000 / kredit `1-1010` 50000.
  - J2 `T9` `2026-01-15 16:59:59+00` (= 2026-01-15 23:59:59 WIB, batas): debit `6-6010` 20000 / kredit `1-1010` 20000.
  - J3 `T2` `2026-01-31 17:30:00+00` (= 2026-02-01 00:30 WIB): debit `1-1030` 100000 / kredit `4-4010` 100000.
  - J4 `T2` `2026-01-31 16:59:59+00` (= 2026-01-31 23:59:59 WIB, batas): debit `1-1030` 30000 / kredit `4-4010` 30000.
- Bank account owner A: `bank_accounts` (business A, bank `BCA`, nomor `1234567890`, atas_nama `Toko WIB A`, aktif true) via JWT owner A (RLS owner).
- Untuk A22: `store_profiles` owner A (wajib kolom NOT NULL 0017:12 → nama_toko + slug) + order owner A via `create_manual_order` (produk fixture) + `orders.share_token` diambil dari REST/test_ids → `get_public_order(token)` sebagai `anon`.

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| 1 | 0038-W1 rekap harian WIB shift | J1, J2, J3 (fixed timestamp) + `docs/DATA-MODEL.md` §Views + LESSONS #92 | A1 `v_rekap_harian` biz A `tanggal='2026-01-16'::date` beban = `50000`; A2 `tanggal='2026-01-15'` beban = `20000`; A3 `tanggal='2026-02-01'` pendapatan = `100000` | DB 0037 (view UTC): J1 masuk 2026-01-15 → A1 NULL/0, A2 = 70000, A3 0 baris → 3 FAIL; log `docs/evidence/wib-rekap/red-run/T1-0038-red.log` | `0038_wib_revoke_test.sql` |
| 2 | 0038-W2 arus kas WIB shift | J1, J2 + `docs/DATA-MODEL.md` §Views | A4 `v_arus_kas` `tanggal='2026-01-16'` `akun_kode='1-1010'` keluar = `50000`; A5 `tanggal='2026-01-15'` keluar = `20000` | DB 0037: baris 16 Jan tidak ada → A4 0 baris; A5 = 70000 → FAIL | idem |
| 3 | 0038-W3 pnl bulan WIB shift | J3, J4 + `docs/MODULES/M7-REPORTS.md` (laba rugi bulanan) | A6 `v_pnl_bulan` biz A `bulan='2026-02-01'::date` pendapatan = `100000`; A7 `bulan='2026-01-01'` pendapatan = `30000`; A8 count baris `v_pnl_bulan` biz A = `2` | DB 0037 (date_trunc UTC): J3 masuk Jan → A6 NULL, A7 = 130000, A8 = 1 → FAIL | idem |
| 4 | 0038-W4 postur view pasca replace | pg_class.reloptions + has_table_privilege + owner B | A9-A11 `security_invoker=true` di reloptions untuk `v_rekap_harian`/`v_arus_kas`/`v_pnl_bulan`; A12 `anon` tidak punya SELECT di 3 view; A13 `authenticated` punya SELECT di 3 view; A14 owner B lihat 0 baris ketiga view untuk biz A | Guard regresi (hijau sebelum & sesudah; membuktikan `create or replace` tidak menghilangkan security_invoker/grant/RLS) | idem |
| 5 | 0038-R1 REVOKE `bank_accounts` | `docs/DATA-MODEL.md` baris 14 + LESSONS #74/#89 + pola test 0020 (P4) | A15 `not has_table_privilege('anon','public.bank_accounts','SELECT')`; A16 `not has_table_privilege('service_role',...,'SELECT')`; A17 `has_table_privilege('authenticated',...,'SELECT')`; A18 `throws_ok('set role anon; select count(*) from bank_accounts','42501')`-pola (set local role anon); A19 `throws_ok` sama untuk `service_role`; A23 `not has_table_privilege('authenticated','public.bank_accounts','DELETE')` | DB 0037: A15/A16 `has_table_privilege` = true → FAIL; A18/A19 tidak melempar (anon dapat 0 baris, 200) → FAIL; log `docs/evidence/bank-accounts-revoke/red-run/T1-0038-red.log` | idem |
| 6 | 0038-R2 owner path + RLS + definer | owner A row bank_accounts; owner B; order + store_profiles + token | A20 owner A `lives_ok` insert/select row sendiri (RLS owner utuh); A21 owner B select `bank_accounts` = 0 baris (RLS negatif lintas usaha); A22 `set local role anon` + `lives_ok` `select public.get_public_order(token)` mengembalikan jsonb (jalur definer tidak rusak oleh REVOKE) | A20/A21/A22 lulus sebelum & sesudah (guard regresi); RED utama ada di baris 5 | idem |
| 7 | Fixture deterministik test lama 0011/0012/0015 | `packages/supabase/tests/0011` baris 283,289,295,301,307,313 (6); `0012` 174,180,186,192,198,204 (6); `0015` 79,87,95,103,131 (5 bulan) + 155,163,171 (3 tanggal) | Ganti `tanggal = current_date` → `tanggal = (now() at time zone 'Asia/Jakarta')::date`; `bulan = date_trunc('month', now())::date` → `bulan = date_trunc('month', now() at time zone 'Asia/Jakarta')::date`. Deterministik tiap jam karena `now()` = transaction_timestamp (konstan di `begin..rollback`) | Tanpa update: setelah migrasi test lama merah bila CI berjalan 17:00-24:00 UTC (tanggal UTC ≠ WIB) → flaky; bukti: probe SQL lokal `current_date` vs `(now() at time zone 'Asia/Jakarta')::date` pada jam tersebut dicatat di evidence | 3 file test existing |
| 8 | Update test 0017 G6 anon `bank_accounts` | `0017` baris 280-284 (`is(count(*),0)`) | Ubah menjadi `throws_ok($$ select count(*)::int from public.bank_accounts $$,'42501',null,'G6 anon ditolak SELECT bank_accounts (REVOKE 0038)')` (pola 0017 store_profiles baris 273-278); plan(34) tetap 34 (1 assertion) | Setelah 0038 tanpa update: query anon melempar 42501 → pgTAP error/FAIL; sebelum 0038: `throws_ok` FAIL (tidak melempar) | `0017_m8_public_order_test.sql` |
| 9 | Smoke staging `tests/wib-rekap-smoke.spec.ts` | staging bundle terverifikasi (CEK0 hash); sesi owner fixture smoke-sesi; `docs/evidence/README.md` format kanonik | CEK0 bundle staging = HTML; CEK1 `/reports/daily` → tab Rekap Harian → buka tabel rekap bulanan (`data-toggle="rekap-harian"`), label tanggal tampil, tidak ada error; CEK2 export CSV `GET /api/export/rekap-harian?periode=<bulan WIB>` JWT owner → 200, header kolom `tanggal,pendapatan,...`, baris tanggal terbaca; CEK3 buyer `/t/:token` (token fixture masked) + katalog `/toko/:slug` → 200 & konten; CEK4 anon REST `GET /rest/v1/bank_accounts?select=id` (anon key) → status 401/403 (bukan 200); CEK5 console/page/REST tak terduga = 0 | RED: probe `scripts/wib-revoke-probe.mjs` ke staging **pra-migrasi** → `bank_accounts` anon = 200 (0 baris) → bukti `bank-accounts-revoke/red-run/probe-staging-pre.json`; bukti pergeseran WIB live = pgTAP poin 1-3 (data staging mungkin tidak punya baris 17:00-24:00 UTC — dinyatakan jujur di evidence) | `tests/wib-rekap-smoke.spec.ts` |
| 10 | Regresi staging | suite existing | `probe-guard-publik-m1x` 10/10; `smoke-tahap-c-ringan` 18/18 | (baseline hijau sebelum; hijau sesudah) | log regresi di evidence |

Total assertion baru: **23** (A1-A23) di `0038_wib_revoke_test.sql`.
Test lama diubah: 21 assertion (0011: 6, 0012: 6, 0015: 8, 0017: 1) — jumlah tetap.
Target kanonik: pgTAP **Files=37, Tests=1217** (36/1194 + 23) · Vitest **598** (81 file).

## Test pendukung

- Negatif RLS lintas usaha: owner B membaca `v_rekap_harian`/`v_arus_kas`/`v_pnl_bulan`
  (A14) dan `bank_accounts` (A21) → 0 baris.
- Edge batas hari/bulan WIB: J2 (`16:59:59+00` = 23:59:59 WIB) dan J4
  (`2026-01-31 16:59:59+00`) — tidak boleh bergeser (A2, A5, A7);
  J1 (`17:30:00+00`) dan J3 (`2026-01-31 17:30:00+00`) — harus bergeser (A1, A4, A6).
- Edge akses: anon & service_role ditolak pada tabel (A18/A19) tetapi anon tetap bisa
  membaca instruksi pembayaran lewat RPC definer (A22); owner A tetap CRUD-select/insert
  (A20); `authenticated` tidak punya DELETE (A23); grant SELECT view tidak bocor ke anon (A12).
- Edge konsumen: export CSV rekap/pnl/arus-kas tetap 200 dan tanggal valid (CEK2)
  — filter bulan Worker `gte(bulanKolom,'YYYY-MM-01')` tidak berubah karena tipe kolom
  tetap `date`.

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Lane 1 — DB tunggal | DeepSeek 4.1 Flash (penulis tunggal) | `packages/supabase/migrations/0038_wib_revoke.sql`, `packages/supabase/tests/0038_wib_revoke_test.sql`, `packages/supabase/tests/{0011,0012,0015,0017}_*_test.sql`, `packages/supabase/types/db.ts` | Serial (migrasi/RLS/view = penulis tunggal, SWARM-DISCIPLINE) | ACC PLAN + CI 4/4 |
| Lane 2 — Test/smoke/evidence (setelah T1) | DeepSeek 4.1 Flash | `scripts/wib-revoke-probe.mjs`, `tests/wib-rekap-smoke.spec.ts`, `docs/evidence/wib-rekap/**`, `docs/evidence/bank-accounts-revoke/**` | Serial setelah T1 (butuh staging ter-migrasi) | CI 4/4 + review MERGE |
| Lane 3 — Docs penutup | DeepSeek 4.1 Flash | `docs/*.md`, `AGENTS.md`, `LESSONS-LEARNED.md`, `plans/W4-TRACK-B-DB.md` | Serial setelah T2/T4 | review MERGE |

Tidak ada lane paralel menulis pada cycle ini (semua serial, satu penulis).
Nol kode `apps/**`/`packages/shared/**` ditulis.

## Definition of Done (staging)

- [x] T0 plan di-ACC founder lalu di-commit (`22021d2`).
- [x] T1: bukti RED lokal (`0038` di DB 0037: A1-A19 FAIL — 13/23 FAIL)
  + migrasi `0038_wib_revoke.sql` + pgTAP **Files=37, Tests=1217** hijau lokal;
  `supabase gen types` identik (nol drift).
- [x] T1: CI 4/4 hijau (`quality`, `db-tests`, `db-migrate-staging` menerapkan 0038,
  `deploy-staging`) — run `51251654229`; Worker Version ID staging
  `bd89d0cc-1af1-4588-9bd3-ca09e7cedcf6` + rollback `de501585-27e4-46b1-af03-5628f0a4efbf`
  (`staging/hasil-staging.json`).
- [x] T2: probe pasca-migrasi staging = 401/403 (GREEN: 401 kode 42501);
  `tests/wib-rekap-smoke.spec.ts` GREEN 6/6 HP 390x844 + desktop 1366x900;
  screenshot tab Rekap Harian + export CSV; bundle staging terverifikasi CEK0.
  (Deviasi: probe live pra-migrasi staging terlewat — migrasi CI lebih cepat dari
  skrip; RED dibuktikan pgTAP lokal 13/23 FAIL.)
- [x] T2: regresi `probe-guard-publik-m1x` 10/10 + `smoke-tahap-c-ringan` 18/18 hijau.
- [x] Gates: `pnpm lint` (0 error; 9 warning pre-existing), `pnpm typecheck`,
  `pnpm test` (Vitest 598/81 file), `pnpm build`, `pnpm check:mojibake` hijau.
- [x] T3: evidence kanonik 2 folder — `docs/evidence/wib-rekap/` dan
  `docs/evidence/bank-accounts-revoke/` berisi: `README.md`, `red-run/`, `green-run/`,
  `retest-results.json` (format `docs/evidence/README.md`: `stamp`/`shotDir`/`results[]`
  `nama`/`lulus`/`detail` — LESSONS #101), `staging/hasil-staging.json` (CI run,
  bundle, Worker Version ID, rollback, nol/perubahan migrasi), `screenshots/`,
  `review.json` MERGE CEK1-CEK10.
- [x] T3: docs sync — `docs/DATA-MODEL.md` (3 view berbasis WIB + catatan grant
  `bank_accounts`), `docs/ACCOUNTING-RULES.md` (catatan basis tanggal WIB),
  `docs/MODULES/M7-REPORTS.md`, `docs/API-CONTRACTS.md`, `docs/ROADMAP.md`
  (Track B: WIB + REVOKE selesai; R2 tetap terbuka), `AGENTS.md` status,
  `LESSONS-LEARNED.md` entri baru append-only (#153).
- [x] T4: verify manual HP staging (incognito + reload x2) tanggal Rekap Harian
  terisi di `verify-manual-founder.md` — **prasyarat gate produksi**.
  **Terbukti 23 Des**: agent-assisted raw CDP 9223 HP `e8c955c3` Chrome 159
  incognito id `288` **15/15 PASS** (`device/hasil-device-verifikasi.json`,
  screenshot `CEK-D1/D2/D3`) — bukan verifikasi personal founder; sign-off +
  ACC production tetap milik founder.
- [x] Production deploy/tag **TIDAK** dilakukan di cycle ini (gate terpisah: ACC
  eksplisit + `production.yml` + smoke produksi + tag sebelum docs penutup #75).

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Artefak baca historis bergeser: entri 00:00-07:00 WIB yang sebelumnya muncul di tanggal/bulan UTC sebelumnya kini di tanggal/bulan WIB | Koreksi baca (bukan migrasi data, nol UPDATE jurnal); dinyatakan jujur di evidence + DATA-MODEL + ACCOUNTING-RULES + LESSONS; angka total tidak berubah (hanya bucket tanggal/bulan) |
| Test pgTAP flaky tergantung jam CI (17:00-24:00 UTC) | Fixture 0038 memakai timestamp tetap (`+00` eksplisit) → deterministik; test lama memakai `(now() at time zone 'Asia/Jakarta')` — `now()` konstan per transaksi pgTAP (`begin..rollback`); stop condition bila terpaksa mengubah semantik yang di-ACC |
| `create or replace view` menghilangkan `security_invoker`/grant | Ditulis ulang eksplisit di 0038 + assertion A9-A13; pola LESSONS #115-3 |
| REVOKE `bank_accounts` memutus pemakai sah tanpa JWT | Grep klien/Worker untuk `bank_accounts` (harus hanya lewat `get_public_order` definer) + test A22 + smoke buyer `/t/:token` CEK3; stop condition bila ditemukan pemakai sah tanpa JWT |
| Export CSV/bulan filter Worker rusak oleh pergantian basis tanggal | Kolom tetap `date`; verifikasi CEK2 + regresi ringan; nol perubahan kode Worker |
| Drift types / CI gagal karena file migrasi lama tidak boleh diedit (HARD-RULES) | 0038 file baru; file lama 0011/0015/0017 TIDAK diedit (hanya test-nya yang disinkronkan); gen types `--local --workdir packages` |
| Dua push beruntun membatalkan CI (`cancel-in-progress`, #146-2) | Tunggu CI head hijau sebelum push commit berikutnya; T2 baru setelah CI T1 hijau |
| Log CI/evidence membocorkan secret (Push Protection #118-6) | Evidence hanya JSON/teks hasil probe read-only tanpa header/apikey; sanitasi log sebelum commit; PII masked |

### Rollback

- DB forward-only — **tanpa down-migration**. Bila insiden: tulis migrasi berikutnya
  (mis. `0039`) yang mengembalikan definisi view UTC dari `0011:639-674` + `0015:8-54`
  dan (bila perlu) `grant select on public.bank_accounts to anon, service_role`.
  Belum ditulis kecuali insiden nyata.
- Aplikasi/Worker: nol perubahan kode → rollback Worker tidak relevan; deploy staging
  tetap menerbitkan Worker Version ID baru walau source tidak berubah (catat jujur,
  LESSONS #89-5).

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **Commit prefix** memakai `track-b: T<n> ...` sesuai instruksi ACC PLAN founder
  (plan menulis `B1: T<n> ...`) — isi & urutan task sama.
- **`v_pnl_bulan` memakai definisi terbaru 0026:384** (pendapatan
  4-4010/4-4020/4-4030) + WIB, bukan definisi 0015 polos — SSoT = migrasi;
  tertangkap RED test 0026 #20 pada GREEN pertama.
- **REVOKE juga dari `authenticated`** (`revoke all ... from public, anon,
  service_role, authenticated` lalu `grant select, insert, update to authenticated`):
  RED A23 membuktikan default privileges Supabase memberi DELETE ke authenticated.
- **Probe live pra-migrasi staging tidak tertangkap** — T1 di-push dan CI
  menerapkan 0038 sebelum skrip probe selesai ditulis; RED pra-migrasi dibuktikan
  pgTAP lokal (13/23 FAIL termasuk A15/A16/A18/A19/A23). Probe GREEN pasca-migrasi
  diambil dari staging live (401 kode 42501).
- **Parameter export CSV = `bulan`** (bukan `periode`) sesuai
  `apps/worker/src/routes/export.ts`; header CSV `tanggal,pendapatan,hpp,laba_kotor,
  kas_masuk,piutang,uang_muka,beban`.
- **Smoke CEK1 memakai lower-case** karena CSS `uppercase` mengubah `innerText`
  (LESSONS #115-5).
- **T2 dieksekusi mendahului checkpoint** "menunggu hasil T0/T1" — dilaporkan jujur
  di laporan progres; T1 & T2 masing-masing CI 4/4 hijau.

## Hasil singkat (staging, 23 Des 2026)

- T0 `22021d2` → T1 `f77f77e` → T2 `02ba80f` → T3 (commit ini).
- pgTAP **Files=37, Tests=1217** (36/1194 + 23; RED 13/23 FAIL → GREEN 1217 PASS).
- Vitest **598 (81 file)**; staging bundle `index-CFfQ0gfN.js`; Worker
  `bd89d0cc-1af1-4588-9bd3-ca09e7cedcf6` (T1) / `d8afad56-12d4-4bb3-b853-123cc42dbc0e`
  (T2 source sama); rollback `de501585-27e4-46b1-af03-5628f0a4efbf`; migrasi 0038
  ter-apply staging; smoke staging 6/6; regresi 10/10 + 18/18; evidence 2 folder +
  review MERGE CEK1-CEK10; LESSONS #153.

## BACKLOG (temuan sesi ini di luar scope)

- **Fixture `tests/katalog-pelacakan-smoke.spec.ts:108-116` memakai `service_role`
  untuk baca/insert `bank_accounts`** — ditolak pasca REVOKE 0038 (temuan T2; bukan
  pemakai produksi sah — Worker hanya via `get_public_order` definer, klien via JWT
  owner); ganti ke JWT owner di cycle test-refresh terpisah.

- Komentar `apps/web/src/hooks/use-reports.ts:135` ("view rekap mengelompokkan tanggal
  UTC") usang setelah 0038 — update komentar/docs-only di cycle lain (nol ubah logika).
- Penyederhanaan `usePendapatanHariIni`/`beranda.ts` agar membaca `v_rekap_harian`
  WIB (saat ini query manual WIB, hasil identik) — backlog refactor.
- Cycle B-2 Infra (ACC sudah diberikan): R2 bucket `gerailo-backups` + secret
  `R2_ACCOUNT_ID`/`R2_ACCESS_KEY_ID`/`R2_SECRET_ACCESS_KEY` (environment `backup` +
  repo secrets) + job `restore-test-production` di `backup.yml` — plan terpisah.
- Production deploy/tag Cycle B-1 (gate terpisah).
- Hardening rate-limit route publik existing (#148-4) dan suite `pwa-smoke` (butuh CDP).

## Production gate (T5 — terpisah, ACC founder 23 Des 2026 "ACC PRODUCTION TRACK B-1")

| Item | Hasil |
|---|---|
| ACC + dispatch | "ACC PRODUCTION TRACK B-1" → `production.yml` run **`51278441088`** @ `7c44da0` (quality + deploy-production success; approval env production `28735554315` via API `pending_deployments` JSON integer, deployment `8784231293`) |
| Migrasi | `0038_wib_revoke.sql` ter-apply produksi (`Applying migration 0038_wib_revoke.sql... Finished supabase db push.`) |
| Bundle / CSS | `index-DOy5rJQc.js` / `index-De7tLWPC.css` — identik bundle produksi sebelumnya (nol perubahan source web; beda dari staging `index-CFfQ0gfN.js` env build) |
| Worker / rollback | `34d15bbc-5226-4d31-8bcc-d1d1340c859d` / `b3cb4620-336d-4aa6-900c-3fc06a448a09` |
| Health + HTML | 200 ok kedua domain (`gerailo-production.mdimas-jobs.workers.dev` & `app.gerailo.com`); HTML keduanya `/assets/index-DOy5rJQc.js` |
| Smoke produksi | **READ-ONLY 15/15 PASS** (`scripts/wib-rekap-produksi-smoke.mjs`; Rekap Harian WIB = REST 7=7, export CSV 7 baris = view, anon `bank_accounts` 401/42501, console/page 0, info katalog `test-ui-mxcohejx` 200 + buyer `/t/:token` API 200) + probe anon 2/2 (`wib-revoke-probe.mjs --env .env.production`) |
| Evidence | `docs/evidence/wib-rekap/produksi/{hasil-produksi.json,retest-results.json,screenshots/,README.md}` + `docs/evidence/bank-accounts-revoke/produksi/{probe-produksi.json,hasil-produksi.json}` |
| Tag | annotated **`track-b1-production-v1` → `7c44da0`** dibuat SEBELUM docs penutup (#75); docs penutup = commit terpisah setelah tag |
| Angka kanonik | pgTAP **Files=37, Tests=1217** · Vitest **598 (81 file)** tetap |
| Sisa | Go-Publish Track D gate terpisah; Cycle B-2 infra R2 `gerailo-backups` + `restore-test-production` (plan terpisah `/ecc-prep` baru) |

## Gate

Ringkasan untuk ACC:
- **Task**: T0 plan → T1 migrasi `0038` + pgTAP 0038 + sinkron fixture test lama + types →
  T2 probe/smoke staging + regresi → T3 evidence penutup + docs sync + review MERGE →
  T4 verify device HP staging (prasyarat gate produksi). Semua serial, penulis tunggal
  DeepSeek 4.1 Flash.
- **Golden test**: 23 assertion baru (`0038_wib_revoke_test.sql`; 8 WIB fixture tetap,
  6 postur view, 6 REVOKE, 3 owner/RLS/definer) + 21 assertion lama disinkronkan
  deterministik WIB (0011=6, 0012=6, 0015=8, 0017=1). Target kanonik pgTAP
  **Files=37, Tests=1217** · Vitest **598**.
- **Lane**: 1 lane serial (DB → test/smoke/evidence → docs), nol kode aplikasi.

**GATE PLAN: MENUNGGU ACC**
