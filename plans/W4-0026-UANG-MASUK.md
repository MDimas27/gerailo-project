# W4-0026 — Catat Uang Masuk (modal masuk + T13 Tambah Modal + akun 4-4030 + pemilih pelunasan)

> dibuat 9 Des 2026 · status: **SELESAI — PRODUKSI 9 Des (tag
> `0026-production-v1` → `6b7d137`, review MERGE)** · cycle **BER-DB**
> (migrasi `0026` additive ter-apply) · GATE PREP **ACC founder 9 Des
> (5 ruling)** + GATE PLAN **ACC founder 9 Des (N1–N4)** · label commit
> `0026: T<n>` · tag `0026-production-v1` SEBELUM docs (#75) · merge ≤ 14 Des.

## 0. Ruling GATE PREP yang mengikat (ACC founder 9 Des)

1. **Penjualan Tunai → T14, kredit 4-4010** — dengan 2 ikatan: (a) **SSoT v2.4**
   mencatat pengecualian pengakuan: "Penjualan Tunai = pengakuan langsung untuk
   penjualan non-order (kas & serah terima bersamaan)"; rules/01 §5 (pengakuan
   saat DIKIRIM) tetap berlaku untuk alur order; (b) **caption jujur stok** di
   form: "Stok tidak terpotong — sesuaikan via menu Stok" (deviasi mikro,
   dinyatakan §8; seller koreksi via M5).
2. **Lain-lain → T14, kredit akun baru 4-4030** — satu kejadian T14, akun kredit
   per kategori (Penjualan Tunai→4-4010, Lain-lain→4-4030).
3. **Tambah Modal → T13, kredit 3-3010** (akun existing "Modal pemilik").
4. **Pelunasan COD / DP = pemilih pesanan DI DALAM modal**: daftar = pesanan
   ber-piutang (`v_piutang_ump` piutang > 0) saja → `record_payment(PELUNASAN,
   sisa, MANUAL)`; **COD TIDAK ditawarkan di modal** (penerimaan kas COD = alur
   order sendiri "Catat COD diterima" → auto-SELESAI per 0013) — menghindari
   dobel-posting T5/T6.
5. **CUT dari scope**: template `_journal_event` T13/T14 — `catat_pemasukan`
   memakai **lines eksplisit via `post_journal`** (pola G8/#112-1). Perubahan
   mesin tersisa: whitelist post_journal + CHECK kejadian + akun baru + RPC +
   edit `v_pnl_bulan` saja.
- **Koreksi mikrocopy (ruling)**: "Batal & Kembali" TIDAK diverifikasi ada di
  remote — semua mikrocopy dikutip **eksak dari file saat T0**, bukan ingatan;
  label tombol yang tak ditemukan eksak → dipakai label yang ADA di desain
  (jujur, tanpa karangan).

## 1. Tujuan sesi

Setelah sesi: halaman **Laporan & Keuangan** punya CTA **"Catat Masuk"** +
modal bottom-sheet pemasukan ala desain `f6f855fa` (4 chip kategori, quick
chips, catatan ≤200, sumber Kas/Bank tanpa saldo, tanggal WIB) yang menulis
jurnal **T13 (Tambah Modal → 3-3010)** dan **T14 (Penjualan Tunai → 4-4010 /
Lain-lain → 4-4030)** via RPC baru `catat_pemasukan` (lines eksplisit), chip
**"Pelunasan COD / DP"** membuka **pemilih pesanan ber-piutang** →
`record_payment`; `v_pnl_bulan` menghitung pendapatan termasuk 4-4030; akun
4-4030 ter-seed untuk usaha lama DAN baru (`create_business` 19→20 COA);
**SSoT v2.4** terbit (pengecualian pengakuan Penjualan Tunai + caption stok);
staging & produksi hijau dengan angka kanonik **pgTAP Files=26** + Vitest ≥426;
tag `0026-production-v1` sebelum docs.

**Elemen DROPPED tetap** (ACC 0026, sesuai desain):
hero saldo/"Saldo: Rp" → **0027** · bukti transfer/struk → **0028** ·
"Dampak Saldo Otomatis" → **0027**.

## 2. Konteks yang dibaca

- [x] AGENTS.md · [x] sop/HARD-RULES.md · [x] LESSONS-LEARNED #76 #84 #91 #98
  #99 #101 #104 #105 #108 #111–#113
- [x] docs/ACCOUNTING-RULES.md (COA 3-3010/4-4010/4-4020; §5 pengakuan DIKIRIM;
  §6 stok di pengiriman) · [x] rules/01-accounting-safety.md · [x] rules/00
- [x] docs/DATA-MODEL.md (journal_entries kejadian T1..T12; accounts) ·
  [x] docs/API-CONTRACTS.md (§B record_payment/post_journal/catat_pengeluaran)
- [x] docs/SSOT/Gerailo_Blueprint.md v2.3-r2 (v2.4 = hasil cycle ini)
- [x] paket referensi implementasi: migrasi `0025` (post_journal 7-arg +
  catat 5-arg + grants K2) · `0024` (catat_pengeluaran pola mapping 1:1) ·
  `0015` (def `v_pnl_bulan`/`v_piutang_ump` security_invoker) ·
  `0001` (seed 19 COA + `SEED_COA_GAGAL` count-check) · `0011:646` (def
  `v_rekap_harian`) · test `0025_catatan_guard_draft_test.sql` (pola plan(N))
- [x] UI: `apps/web/src/routes/reports-daily.tsx` (ModalCatatKeluar + Catat
  Lunas `record_payment` G8c = komponen yang dipakai ulang) ·
  `apps/web/src/hooks/use-reports.ts` (useKasRentangWib/usePiutangUmp) ·
  `packages/shared/src/pengeluaran.ts` (pola schema/label/tanggal)
- [x] desain: Stitch `catat_uang_masuk` project aktif `9722280792257201400`
  (remote 230.399 B — **UNCHANGED** vs baseline arsip; mikrocopy 4 chip +
  field terverifikasi PREP; "Batal & Kembali" belum terverifikasi)

## 3. Task berurutan (urutan beku — satu penulis, serial)

| # | Task | Jenis | File utama | Label commit | Selesai |
|---|---|---|---|---|---|
| 0 | **Ekspor desain in-place** (code.html `catat_uang_masuk` 230 KB + render PNG 390×844 & desktop) — metode §8 (base64-chunk via node, ASCII-safe; tanpa bucket/secret) — + **prep-visual evidence**: paritas hash, mikrocopy eksak dari file (termasuk verdict tombol "Batal…"), render | riset+evidence | `docs/evidence/0026/prep-visual/` (paritas-metrik, mikrocopy, render-hp/desktop, code.html arsip) | `0026: T0` | [x] |
| 1 | **Migrasi `0026`** (detail §4) + **`supabase gen types`** (commit types, API-CONTRACTS, DATA-MODEL, SSoT v2.4 **dalam commit yang sama** — #98) | migrasi | `packages/supabase/migrations/0026_catat_uang_masuk.sql` · `packages/supabase/types/db.ts` · `docs/API-CONTRACTS.md` · `docs/DATA-MODEL.md` · `docs/SSOT/Gerailo_Blueprint.md` (v2.4) | `0026: T1` | [x] |
| 2 | **pgTAP RED dulu** — file test baru `0026_catat_uang_masuk_test.sql` (matrix §5) DITULIS & DIJALANKAN **sebelum migrasi dieksekusi lokal** → bukti RED tersimpan (`docs/evidence/0026/red-pgtap.txt`); lalu terapkan migrasi → HIJAU; **regresi penuh** `supabase test db --workdir packages` → `Files=26` | test | `packages/supabase/tests/0026_catat_uang_masuk_test.sql` (+ update test `0001` 19→20) | `0026: T2` | [x] |
| 3 | **Vitest RED dulu** — `packages/shared/src/pemasukan.ts` (peta kategori + schema + label fallback) test RED tersimpan; implement → HIJAU; `pnpm test` | test+kode | `packages/shared/src/pemasukan.ts` · `packages/shared/src/pengeluaran.ts` (ekstensi `labelRiwayatKas`) · test di `packages/shared/src/pemasukan.test.ts` | `0026: T3` | [x] |
| 4 | **Wiring UI** — CTA "Catat Masuk" + `ModalCatatMasuk` + pemilih pesanan (detail §6) di halaman Keuangan; **tanpa** menyentuh `money.ts`/worker/`vite.config.ts`/`auth.tsx`/`main.tsx` | UI | `apps/web/src/routes/reports-daily.tsx` (+ pemilih sebagai sub-komponen file sama, pola ModalCatatKeluar) | `0026: T4` | [x] |
| 5 | **CI staging** (`quality`+`db-tests`+`db-migrate-staging`+`deploy-staging`) → smoke spec RED dulu (CEK12–CEK18) → smoke staging PASS + regresi (`--workers=1`, fixture write) → evidence BEFORE/AFTER + perbandingan berdampingan | ops | `tests/g8-smoke.spec.ts` · `docs/evidence/0026/` | `0026: T5` | [x] |
| 6 | **ACC produksi** → `production.yml` + approval → migrasi `0026` ter-apply produksi → smoke produksi + regresi → **tag `0026-production-v1` SEBELUM docs (#75)** → rollback target Worker `5be3bd15-…` (G8d) | ops | — | `0026: T6` | [x] |
| 7 | **Review + laporan**: `/ecc-review` CEK1–CEK10 + `review.json` + **LESSONS #114** + ROADMAP L2 + AGENTS status + plan SELESAI | docs | AGENTS · LESSONS-LEARNED · ROADMAP · plan | `0026: T7` | [x] |

## 4. Migrasi `0026` (detail — additive, satu penulis)

1. **Akun 4-4030** untuk usaha LAMA (idempotent):
   `insert into public.accounts (business_id, kode, nama, tipe)
   select id, '4-4030', 'Pendapatan lain-lain', 'PENDAPATAN' from public.businesses b
   where not exists (select 1 from public.accounts where business_id = b.id and kode = '4-4030');`
2. **Seed usaha BARU**: `create or replace function public.create_business(...)`
   — seed COA 19→**20** (tambah `('4-4030','Pendapatan lain-lain','PENDAPATAN')`)
   + count-check `<> 20 → SEED_COA_GAGAL` (P0001). Signature tidak berubah.
3. **CHECK kejadian**: drop constraint `journal_entries_kejadian_check`
   (nama diverifikasi pgTAP/pg_constraint saat T2) + recreate dengan
   `'T1'..'T12','T13','T14'` (T0 tetap ditolak).
4. **`post_journal` whitelist** (create or replace — signature 7-arg 0025
   SAMA, aman per ruling Q2/#112): `not in ('T1'..'T12','T13','T14')` +
   REVOKE/GRANT ulang persis 0025 (K2 — REVOKE public/anon/authenticated/
   service_role).
5. **RPC baru `catat_pemasukan`** (pola `catat_pengeluaran` 0025):
   `catat_pemasukan(p_kategori text, p_jumlah bigint, p_sumber text,
   p_tanggal timestamptz, p_keterangan text default null) returns uuid`
   — SECURITY DEFINER, `search_path=public`; business **selalu** dari
   `auth.uid()` (IDOR by construction; `USAHA_TIDAK_DITEMUKAN` 42501);
   guard: jumlah > 0 (`JUMLAH_TIDAK_VALID`), keterangan trim ≤200
   (`KETERANGAN_TIDAK_VALID`), whitelist kategori jurnal
   `PENJUALAN_TUNAI`/`TAMBAH_MODAL`/`LAIN_LAIN` (`KATEGORI_TIDAK_VALID`),
   sumber `KAS`→1-1010 / `BANK`→1-1020 (`SUMBER_TIDAK_VALID`), akun tujuan
   wajib ada (`AKUN_JURNAL_TIDAK_DITEMUKAN` via post_journal); lines
   **eksplisit** T13 (debit Kas/Bank, kredit **3-3010**) / T14 (debit
   Kas/Bank, kredit **4-4010** atau **4-4030**) via `post_journal`;
   grants: `grant execute ... to authenticated` + REVOKE
   public/anon/service_role (K2, persis 0025:247–250).
6. **Edit `v_pnl_bulan`** (create or replace, def 0015 verbatim + additive):
   `a.kode in ('4-4010','4-4020')` → `in ('4-4010','4-4020','4-4030')`;
   **grants ulang** (revoke public/anon + grant authenticated/service_role —
   persis 0015).
7. **TIDAK diubah (ruling #5 CUT + scope)**: `_journal_event` template;
   `_post_payment`; `v_rekap_harian` (0011:646); `v_arus_kas`; `v_piutang_ump`;
   `beranda.ts` `AKUN_PENDAPATAN`; `useKasRentangWib` filter pendapatan.
   **Konsekuensi jujur (dinyatakan §10)**: pemasukan T14-Lain-lain ikut
   **P&L bulanan** (`v_pnl_bulan`) & **kartu Uang Masuk** (Σ journal_lines
   Kas/Bank — otomatis), tapi TIDAK di agregat "pendapatan" harian
   (rekap/beranda); T13 Tambah Modal bukan pendapatan (ekuitas) di semua
   agregat — sesuai desain.
8. **Rollback** (forward-only, dinyatakan): drop `catat_pemasukan`;
   restore `post_journal` 0025 + CHECK T1..T12 (terblokir bila sudah ada
   entri T13/T14 — entri jurnal sah = forward-only); drop baris akun
   4-4030 (baris data — hanya bila belum ada `journal_lines` yang
   merujuk; hilang = diterima); restore `v_pnl_bulan` def 0015;
   `create_business` restore seed 19.

## 5. Golden test matrix (ditetapkan di fase PLAN)

Fixture dari **dokumentasi** (rules/01 §4/§5, ACCOUNTING-RULES COA, API-
CONTRACTS §B, blueprint v2.4): 2 usaha (JWT pattern 0025), produk + order
ber-sisa untuk jalur pelunasan. RED proof = jalankan test SEBELUM migrasi
diterapkan (lokal `supabase db reset --workdir packages` + `docker exec
psql`), log tersimpan.

| # | Test | Fixture | Assert | RED proof (sebelum migrasi) | File |
|---|---|---|---|---|---|
| 1 | Akun 4-4030 ter-seed | create_business (lama+baru) | usaha lama & baru punya akun `4-4030` tipe PENDAPATAN; count = **20** | `42703`/count 19 (akun tak ada; seed 19) | 0026 test |
| 2 | create_business seed 20 | usaha baru | count accounts = 20; test `0001` diperbarui 19→20 | count 19 (test lama; fungsi belum 20) | 0026 test + 0001 |
| 3 | CHECK kejadian T13/T14 | def constraint via pg_constraint | definisi CHECK memuat `'T13'` & `'T14'`; T0 tetap ditolak | def lama tanpa T13/T14 | 0026 test |
| 4 | post_journal whitelist | pg_get_functiondef | def memuat `'T14'`/`'T13'`; T13/T14 via post_journal (role postgres) **lolos** pasca-migrasi | `KEJADIAN_JURNAL_TIDAK_VALID` (whitelist lama) | 0026 test |
| 5 | catat_pemasukan ada + grants | pg_proc | has_function 5-arg; definer + search_path pin; EXECUTE authenticated=true, anon=false, service_role=false (K2) | `42883` fungsi tidak ada | 0026 test |
| 6 | Penjualan Tunai → T14 4-4010 | `catat_pemasukan('PENJUALAN_TUNAI', 50000, 'KAS', now(), 'Penjualan gerai')` | entry T14; lines debit 1-1010 = kredit 4-4010 = 50.000; seimbang; keterangan tersimpan | `42883` | 0026 test |
| 7 | Lain-lain → T14 4-4030 | `catat_pemasukan('LAIN_LAIN', …, 'BANK', …)` | kredit 4-4030; seimbang | `42883` (dan `42703` akun) | 0026 test |
| 8 | Tambah Modal → T13 3-3010 | `catat_pemasukan('TAMBAH_MODAL', …, 'KAS', …)` | entry T13 kredit 3-3010; **P&L pendapatan TIDAK bertambah** (#10) | `42883` | 0026 test |
| 9 | `v_pnl_bulan` memuat 4-4030 | T14-LAIN_LAIN posted | pendapatan bulan berjalan = +jumlah (laba kotor ikut) | pendapatan tidak bertambah (def lama 2 akun) | 0026 test |
| 10 | T13 bukan pendapatan | T13 posted | `v_pnl_bulan` pendapatan TIDAK berubah oleh T13 (ekuitas ≠ pendapatan) | — (pasca-hijau saja, dipasangkan #8) | 0026 test |
| 11 | Guard input | 0/negatif; kategori asing; sumber asing; keterangan 201 | `JUMLAH_TIDAK_VALID` / `KATEGORI_TIDAK_VALID` / `SUMBER_TIDAK_VALID` / `KETERANGAN_TIDAK_VALID` (22023) | — (pasca-hijau; fungsi belum ada) | 0026 test |
| 12 | Tanggal lampau + trim + default | tanggal lampau ISO; keterangan spasi; tanpa keterangan | tersimpan eksak; spasi→NULL; default NULL (#76 trailing) | `42883` | 0026 test |
| 13 | Reversi salin keterangan (0025 tetap) | post_journal reversi T14 w/o keterangan | keterangan asli tersalin; REVERSI_JURNAL_TIDAK_VALID untuk mismatch | def post_journal lama TIDAK punya jalur salin (0025 RED) | 0026 test |
| 14 | RLS lintas usaha | usaha B | usaha B melihat 0 entri/akun usaha A | — (pasca-hijau) | 0026 test |
| 15 | Tabel immutable tetap | grants journal_entries | authenticated tanpa UPDATE/DELETE | — (regresi) | 0026 test |
| 16 | Pemilih pelunasan: PELUNASAN ok | order DIKONFIRMASI/DP_DITERIMA ber-sisa → `record_payment(PELUNASAN, sisa, MANUAL)` | payment tersimpan; jurnal sesuai template 0013 (T1 pre-kirim / T4 DIKIRIM); guard DRAFT tetap `TRANSISI_TIDAK_VALID` (0025); COD saat bukan DIKIRIM → `COD_HANYA_SAAT_KIRIM` | — (pasca-hijau; guard 0025 RED-nya ada di bukti G8c/0025) | 0026 test |
| 17 | **Regresi penuh** | semua 26 file | `Files=26, Tests=738+N` tanpa regresi | — | CI db-tests |

**Vitest (T3)** — RED dulu (module not found):

| Test | Assert | File |
|---|---|---|
| Peta kategori 4 chip | `penjualan_tunai→{kejadian:'T14',akun:'4-4010'}` · `pelunasan_cod_dp→{jalur:'pemilih'}` · `tambah_modal→{kejadian:'T13',akun:'3-3010'}` · `lain_lain→{kejadian:'T14',akun:'4-4030'}` | pemasukan.test.ts |
| Schema form | jumlah bigint > 0 (tanpa `Number()`); keterangan trim ≤200→optional; sumber KAS/BANK; kategori enum 3 jurnal + 1 pemilih | pemasukan.test.ts |
| Quick chips | [+50.000, +100.000, +250.000, +500.000] BIGINT (reuse CHIP_QUICK) | pemasukan.test.ts |
| Sumber tanpa saldo | label = nama COA ("Kas"/"Bank / e-wallet" — pola F2 G8d, tanpa karangan "BCA Bisnis") | pemasukan.test.ts |
| labelRiwayatKas (ekstensi) | prioritas **reversi→Pesanan→keterangan→fallback**; fallback baru: T14→"Pemasukan", T13→"Tambah Modal" (jujur: kategori asli T14 tidak tersimpan per kolom; keterangan opsional) — **flag GATE PLAN** | pengeluaran.test.ts |
| Tanggal WIB | reuse `tanggalPengeluaranIso` (import, tanpa duplikasi) | pemasukan.test.ts |

Target: **Vitest 416 → ≥426** (angka final dari log CI).

## 6. Wiring UI (T4 — `reports-daily.tsx`, pola ModalCatatKeluar 0025/G8b)

- **CTA "Catat Masuk"** samping "Catat Keluar" (solid; label & posisi persis
  render desain; desain menempatkan keduanya di header section).
- **`ModalCatatMasuk`** bottom-sheet `z-[60]` (temuan G8b) — field urut desain:
  1. hero **Nominal Pemasukan** + badge "Uang Masuk (+)" + 4 quick chips (BIGINT)
  2. **Kategori Pemasukan** — 4 chip: 💳 Penjualan Tunai · 🧾 Pelunasan COD/DP ·
     🏦 Tambah Modal · ✨ Lain-lain (mikrocopy eksak T0)
  3. **Catatan Pemasukan / Keterangan** — textarea 2 baris + counter ≤200
     (pola 0025) + **caption stok** (ruling 1b): "Stok tidak terpotong —
     sesuaikan via menu Stok" (hanya tampil saat kategori Penjualan Tunai)
  4. **Masuk ke Rekening Tujuan** — 2 kartu sumber (BANK/KAS; **tanpa saldo**
     → 0027; label nama COA)
  5. **Tanggal & Waktu Transaksi** — input native + label WIB (pola C3
     `tanggalPemasukanIso`; "Ubah" bila ada di desain)
  6. DROPPED: "Bukti Transfer / Catatan Kas" (0028), "Dampak Saldo
     Otomatis" (0027), "Saldo: Rp"
  7. Simpan Pemasukan (validasi schema → `supabase.rpc("catat_pemasukan",
     …)`) + tombol tutup (**label eksak dari file T0**)
- **Chip "Pelunasan COD / DP" → pemilih pesanan** (di dalam modal):
  - daftar = `v_piutang_ump` rows **piutang > 0** (hook `usePiutangUmp`
    existing; komponen alur Catat Lunas G8c dipakai ulang — jangan duplikasi
    `record_payment`);
  - pilih order → `record_payment(order_id, 'PELUNASAN', sisa, 'MANUAL')`
    → invalidate queries;
  - **COD tidak ditawarkan**; order DRAFT otomatis absen (piutang 0);
  - mask PII di evidence/smoke (nama/telepon pemilih TIDAK masuk log — rules/00 §13).
- **Riwayat Kas**: fallback label T14/T13 via ekstensi `labelRiwayatKas`
  (pengeluaran.ts — satu sumber, tanpa duplikasi).

## 7. Definition of Done

- [ ] pgTAP **Files=26, Tests=738+N** (regresi penuh) — angka dari log CI
- [ ] Vitest ≥426 — angka dari log CI
- [ ] Golden RED terbukti: pgTAP log RED tersimpan + Vitest RED tersimpan +
      smoke RED pertama tersimpan (log file)
- [ ] Smoke staging PASS (CEK12–CEK18 baru + regresi `--workers=1`: beranda
      + m8-t10 + order-stitch) + smoke produksi PASS dua-mode
- [ ] Verify manual founder ≤24 jam: modal masuk 3 jalur jurnal + pemilih
      pelunasan; **incognito + refresh ×2** (pola #91); bandingkan render desain
- [ ] `/ecc-review` verdict MERGE; area terlarang NOL (`money.ts`, parser,
      worker, `vite.config.ts`, `auth.tsx`, `main.tsx`)
- [ ] Evidence `docs/evidence/0026/` (prep-visual, red-pgtap/red-vitest/
      red-smoke, smoke-results staging+produksi mask-PII, before-after +
      berdampingan, verify-manual-founder.md, review.json)
- [ ] Tag `0026-production-v1` → commit ter-deploy, SEBELUM docs (#75);
      provenance: CI run, bundle hash, Worker Version ID, rollback ID
- [ ] SSoT **v2.4** (pengecualian pengakuan + caption stok + kejadian T13/T14)
      + API-CONTRACTS + DATA-MODEL commit SAMA dengan migrasi (#98)
- [ ] Status AGENTS + LESSONS #114 + ROADMAP diperbarui; merge ≤14 Des

## 8. Metode T0 ekspor (tanpa secret, tanpa bucket)

`execute` → `tools.stitch.download_file` → potong string html menjadi
`~12` chunk → masing-masing chunk di-encode **base64** (ASCII murni — emoji
aman dari mojibake PowerShell #84/#109) → kumpulkan chunk via beberapa panggilan
→ satu script `node -e` menulis buffer gabungan ke
`docs/evidence/0026/prep-visual/catat_uang_masuk/code.html` → verifikasi
panjang = 230.399 B + hash = `f6f855fa` (raw) → render PNG 390×844 + desktop
via Playwright `file://` → copy ke `docs/evidence/0026/prep-visual/`.
Fallback bila chunking gagal: minta founder jalankan MCP Stitch → bucket tmp
(ruling PREP §8). **Mikrocopy dikutip eksak dari file ini** (ruling koreksi).

## 9. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Kejadian baru menyentuh mesin jurnal (HARD-RULES #2/#4) | ACC eksplisit ada (ruling); pgTAP **regresi penuh Files=26** wajib hijau; whitelist + CHECK + template CUT (lines eksplisit) = permukaan mesin minimal |
| `create_business` 19→20 menyentuh fungsi existing + test mengunci 19 | update test `0001` 19→20 di commit yang sama (#112); count-check `SEED_COA_GAGAL` tetap |
| Reversi ganda T13/T14 | `post_journal` tidak mencegah double-reversi — UI tombol reversi TIDAK dibuat di cycle ini (backlog); guard `SUDAH_DIREVERSI` hanya ada di `reversi_pengeluaran` (T9) — dinyatakan jujur |
| Stok tidak terpotong Penjualan Tunai (laba menyesatkan diam-diam) | caption wajib di form (ruling 1b) + SSoT v2.4 + seller koreksi via M5 |
| Pemilih pesanan = duplikasi `record_payment` | memakai ulang alur/hook Catat Lunas G8c; tanpa RPC baru untuk pelunasan |
| `v_rekap_harian`/beranda tidak memuat 4-4030 | ruling CUT eksplisit; konsekuensi dinyatakan jujur §4.7 + backlog |
| Kategori T14 tak terbedakan di riwayat (fallback) | fallback "Pemasukan" jujur + keterangan didorong di UI; flag ke ACC |
| Enkoding/emoji (mojibake #84/#109) | ekspor via base64-chunk node; `check:mojibake` di CI; edit file hanya via edit/write tool |
| Rollback DB terblokir bila entri T13/T14 sudah ada | forward-only dinyatakan §4.8; tag sebelum docs; Worker rollback `5be3bd15-…` |
| Cache PWA device ("masih sama" #91/#113) | verify founder **incognito + refresh ×2** + checklist server-side |

## 9. Hasil produksi (T6, 9 Des)

- Tag **`0026-production-v1` → `6b7d137`** (SEBELUM docs, #75).
- CI `48212078295` (workflow_dispatch + approval founder environment
  production); **migrasi `0026` ter-apply produksi** (additive); bundle
  `index-BydyC3q1.js`; Worker `daaca750-9ae5-4293-8f71-fe0283e91c10`;
  rollback `5be3bd15-…` (G8d).
- Smoke produksi: **g8 23/23 PASS 25,7 dtk** — modal masuk desain, T14-4010 /
  T14-4030 / T13-3010 eksak, P&L pendapatan = basis + 135.000 (T13 eksklusi),
  pemilih pesanan → record_payment T4 50.000 sisa 0 status DIKIRIM, guard ×4,
  label N2 · beranda + m8-t10 **2/2 18,5 dtk**.
- Staging: PASS **23/23 19,6 dtk** (CI `48211139466` @ `e8e2491`)+ regresi
  2/2 17,5; bundle `index-CfPJIPje.js`.
- Angka kanonik: **pgTAP `Files=26, Tests=775`** (738+37) · **Vitest `446`**
  (416+30; dari log CI).
- Health produksi `{status:ok,service:gerailo-worker}`.

## 10. Review (/ecc-review, 9 Des) — verdict: **MERGE**

Bukti: `docs/evidence/0026/review.json` (CEK1–CEK10, 10 pass, 5 temuan
non-blokir). Area terlarang **nol** (N1 tertegakkan — migrasi `0001` tidak
disentuh, hanya test-nya 19→20); tag sebelum docs; mask PII; soak ≤14 Des.

Temuan: F1 db-tests flake docker registry (rerun #107) · F2 pemilih staleness
→ invalidate-on-open · F3 label N2 tidak hidup (prop `akunLawanKode` tidak
diteruskan render → fix 1 baris) · F4 capture produksi salah ENV_FILE (rerun)
· F5 verdict mikrocopy "Batal & Kembali" ADA verbatim (entity `&amp;` —
koreksi atas ruling GATE PREP).

## 11. Deviasi dari plan (dinyatakan saat berjalan)

- Label tombol tutup = **"Batal & Kembali"** (ADA verbatim di desain via
  entity `&amp;` — bukan label pengganti).
- Fallback label T14/T13 = **akun lawan** (N2 GATE PLAN — bukan "Pemasukan"
  generik; "Pemasukan" hanya fallback terakhir tanpa counterpart).
- "Ubah Kategori" = toggle ringkas↔4 chip (pola modal pengeluaran — semua
  4 chip desain tetap tampil saat terbuka).
- P&L test memakai assert eksak **basis + 135.000** (bukan 120.000 — smoke
  pakai 65.000+70.000; pgTAP tetap 120.000 dengan fixture 50.000+70.000).
- RED smoke ter-lampaui deploy otomatis staging — bukti RED = statik bundle
  pra-0026 + RED pgTAP/Vitest asli (dinyatakan §spec-changes).

## 12. BACKLOG (temuan sesi ini yang di luar scope)

- Tombol **batalkan pemasukan** (reversi UI) — mirror `reversi_pengeluaran`
  dengan guard `SUDAH_DIREVERSI` untuk T13/T14 (butuh putusan mesin)
- Agregat pendapatan harian memuat 4-4030 (`v_rekap_harian` + `beranda.ts`
  + `useKasRentangWib`) — ruling CUT saat ini; konsistensi harian vs bulanan
- Bukti transfer/struk pemasukan (0028); hero saldo + dampak saldo (0027);
  **G8e** = fidelity 100% (hero + Catat Masuk) setelah 0027; **G8f** = poles
  warna kartu + header toko di laporan (founder ACC 9 Des: menyusul)
