# W4-0025-CATATAN-GUARD-DRAFT — Catatan Pengeluaran (kolom keterangan) + guard DRAFT

> dibuat 8 Des 2026 · status: **SELESAI — PRODUKSI 8 Des (tag
> `0025-production-v1` → `dc89de9`, review MERGE)** · cycle **BER-DB** (migrasi
> `0025` additive + 3 fungsi mesin) · GATE PREP+PLAN **ACC founder 8 Des** ·
> label commit `0025: T<n>` · tag `0025-production-v1` SEBELUM docs (#75) ·
> merge ≤ 14 Des.
>
> **Dijalankan di bawah Ruling L1/L2 (ACC founder 8 Des):** L1 = go-live produksi
> (sudah terjadi) → MVP blueprint kanonik + design Stitch aktif wajib tuntas,
> backlog = pekerjaan sekarang; L2 = launch promosi, gate = Track D bisnis +
> security; 19 Des = checkpoint stabilisasi, bukan tenggat L2; soak ≥2 hari tetap
> praktik wajib; konsep "paska-launch" DIHAPUS; konsep "pilot" DIHAPUS; freeze
> diamendemen "scope = blueprint kanonik + desain aktif".
>
> **Lurusan 1 — fakta mesin (ACC; menunjuk baris benar)**: `_post_payment`
> `0013:44–58` — `0013:48–50` **SUDAH menolak `SELESAI`/`BATAL`**
> (`TRANSISI_TIDAK_VALID` 22023); celah **hanya DRAFT yang lolos** (0013:52–58
> hanya menolak DP saat SIAP_DIKIRIM/DIKIRIM + COD saat ≠DIKIRIM). Jadi guard
> 0025 = satu perubahan kecil: daftar tolak `0013:48` menjadi
> **`('DRAFT', 'SELESAI', 'BATAL')`** — tidak perlu diskusi tambahan BATAL.
> **Lurusan 2 — permukaan tampil yang jujur**: entri **T9 pengeluaran
> `order_id = NULL`** → tidak tampil di detail order manapun; klaim "tampil di
> detail order (jurnal T9)" **salah target**. Permukaan 0025 = ① **textarea di
> modal Catat Keluar** (ala desain `code.html:101–112`) ② **label Riwayat Kas
> Terbaru memakai keterangan bila ada** (fallback N1). "Tampil di detail order"
> hanya relevan untuk entri **ber-order** (T1 DP/T4 pelunasan) — param keterangan
> pembayaran = cycle berikutnya (0026+), **bukan 0025**.
>
> **Penegasan regresi (ACC Q3)**: karena create or replace menyentuh mesin,
> pgTAP WAJIB menjalankan **SELURUH suite** — **708 assertion lama tetap hijau**
> (regresi penuh; `Files=24→25`), bukan hanya assertion baru.
>
> **STEP 0 (selesai, `36aa11f`)**: paritas 3 layar UNCHANGED (`catat_uang_keluar`
> `222aae5f`/1116-`2faa69f1`; `keuangan_sederhana` `c4ff77e1`/2068-`480866a1`;
> `catat_uang_masuk` arsip `f6f855fa`/230.399 — 0026) + render 390/desktop +
> **analisis SEKSI FORM keterangan** (`prep-visual/analisis-form-visual.md` —
> posisi persis: **setelah kategori, sebelum "Sumber Dana"**; label semibold;
> wadah `bg-surface-container-low rounded-xl p-3 shadow-inner`; textarea
> `rows=2` transparan `resize-none`; **counter "n karakter"** kanan-bawah
> `text-[11px] text-secondary`). Mekanisme dipegang: **hash = bukti, render =
> alat melihat**; `screen.png` lokal terpotong → bukan acuan.

## 0. Keputusan pengikat PREP (ACC founder 8 Des)

- **Q1 Scope**: ① kolom `journal_entries.keterangan text null` (additive; tabel
  immutable) ② `post_journal(+p_keterangan text default null)` ③
  `catat_pengeluaran(+p_keterangan)` ④ guard DRAFT `_post_payment` ⑤ UI field
  catatan ala desain (posisi persis + counter) ⑥ label Riwayat memakai
  keterangan bila ada. **Limit ≤200 karakter setuju** (konsisten CHECK
  `deskripsi_singkat ≤200` di `0020`): CHECK kolom + validasi RPC + Vitest.
  **Reversi membawa keterangan asli — implementasi disarankan**: **di dalam
  `post_journal`**, bila `p_reversi_dari_id` terisi **dan** `p_keterangan` null →
  **salin keterangan entri asli** (logika dalam fungsi, pgTAP-tested); label UI
  tetap **"Reversi pengeluaran"** via `reversi_dari_id`, **tanpa prefix**.
- **Q2 Data & safety**: migrasi additive; REVOKE/GRANT tabel **tidak berubah**
  (tabel lama) — tetap **asertakan pgTAP "grant tidak berubah"**; **grants pada
  fungsi ter-replace tetap** — signature baru wajib revoke/grant ulang (pola
  #89/#90 default privileges). **Rollback**: fungsi kembali ke versi tanpa
  param/guard + `drop column keterangan` — **data keterangan hilang saat
  rollback, diterima** (additive, forward-only; jurnal utuh; immutable tidak
  disentuh). Penulis tunggal **serial**; `gen types` commit bersama migrasi
  (#98).
- **Q3 Golden test**: RED `42703` (kolom) / `42P13`/`42883` (param trailing
  `p_keterangan text default null` — **#76**) → HIJAU; **probe hazard DRAFT G8c
  (CEK10 `DITERIMA-HAZARD`) dikonversi jadi assertion pgTAP baru** (order DRAFT →
  sebelum guard lolos, sesudah guard ditolak); guard DRAFT **tidak diuji via UI**
  (CTA tak muncul) — pgTAP saja, **jujur**.
- **Q4 Bukti**: `docs/evidence/0025/` kanonik sejak T0 (prep-visual sudah) +
  catatan jujur guard-DRAFT-via-pgTAP.
- **Q5 Risiko/stop**: konfirmasi nama param `record_stock_move`
  (**`p_type`/`p_unit_price`/`p_reason`** — LESSONS #111-7) saat fixture;
  stop condition tetap (foto 0028/saldo 0027/label masuk 0026); edit file HANYA
  edit tool (#84/#109).
- **N1 (pengikat, ACC GATE PLAN 8 Des) — buat ulang fungsi = fungsi BARU**:
  `post_journal` 7-arg & `catat_pengeluaran` 5-arg = **signature beda → bukan
  replace**. Wajib: ① deklarasikan ulang **`security definer` + `set
  search_path = public`** persis aslinya (`0010:83–84`; pola `0024`) — CREATE
  baru TIDAK mewarisi atribut; ② **DROP overload lama**: `post_journal` 6-arg
  **DAN `catat_pengeluaran` 4-arg** — tanpa drop, panggilan UI 4-arg tetap
  mengarah ke overload lama (exact-match menang) → **keterangan tidak pernah
  tersimpan = bug senyap**; ③ **REVOKE public/anon/service_role + GRANT
  authenticated ulang** untuk kedua signature baru (pola K2 0024) + **asert
  pgTAP**. `_post_payment` signature sama → `create or replace` aman (atribut &
  grant dipertahankan).
- **N2 (pengikat, ACC GATE PLAN 8 Des) — prioritas label riwayat eksplisit**:
  `labelRiwayatKas`: **reversi → Pesanan (nomor) → keterangan → fallback
  ("Pengeluaran"/"Jurnal kas")**. Reversi tetap prioritas tertinggi walau entri
  asli punya keterangan (label "Reversi pengeluaran"; keterangan asli terbawa di
  data entri reversi). **Kedua cabang diuji Vitest T3** (reversi
  dengan-keterangan & tanpa).

## 1. Tujuan sesi

Penjual bisa menulis **catatan pengeluaran** ("Beli cabai rawit 5kg…") di modal
Catat Uang Keluar; catatan tersimpan **di jurnal** (`journal_entries.keterangan`,
T9) — bukan tabel paralel; **tampil kembali** di label **Riwayat Kas Terbaru**;
entri reversi membawa keterangan asli; **order DRAFT tidak lagi bisa
dibayar** (guard mesin) — hazard F4 G8c tertutup. Kondisi staging setelah sesi:
modal punya field catatan (ala desain), catatan tersimpan & terbaca via REST,
pgTAP **`Files=25, Tests=708+N`** (regresi penuh 708 hijau), Vitest
**400→400+N**, order uji permanen (pola #99).

## 2. Konteks yang dibaca

[x] AGENTS.md (status + Ruling L1/L2)  [x] sop/HARD-RULES.md (#1–#6; §1 sudah
dikoreksi ke 0013 pada G8c)  [x] LESSONS #50–#111 (khusus #76, #89/#90, #92/#94,
#98, #99, #101–#103, #105, #107–#111)
[x] plans/W4-G8-UANG-KELUAR.md + W4-G8B + W4-G8C (kontrak 0024 + hazard)
[x] docs/MODULES/M7-REPORTS.md + skills/m7-reports/SKILL.md
[x] docs/ACCOUNTING-RULES.md (T9; keterangan bukan bagian template — additive)
[x] docs/DATA-MODEL.md §journal (kolom; MIGRASI=SSoT — sync di T2)
[x] docs/API-CONTRACTS.md (post_journal INTERNAL + catat_pengeluaran §B)
[x] rules/00 (§2 jurnal, §7 uang) + rules/01 (§1 posting tunggal, §4 reversi,
§8 BIGINT) + rules/03 (migrasi satu-per-task)
[x] migrasi: `0010:73–190` (post_journal signature + INSERT entries
`0010:167–169` + grants `0010:205–209`), `0013:1–115` (`_post_payment`; daftar
tolak `0013:48`; fakta 0013:44–58 — Lurusan 1), `0024:15–120`
(`catat_pengeluaran` 4-arg + `reversi_pengeluaran`), `0020` (CHECK ≤200 pola)
[x] `packages/supabase/tests/0024_*` (pola fixture/plan) + `docs/evidence/0025/
prep-visual/` (STEP 0)
[x] kode: `ModalCatatKeluar` (G8b/G8c), `labelRiwayatKas` (shared),
`useRiwayatKas` (select `journal_entries(…)`), spec g8 (CEK1 absensi
`catatan-textarea` — **akan direvisi**, dinyatakan §8)

## 3. Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Commit | Selesai |
|---|---|---|---|---|---|
| 0 | **Re-paritas STEP 0** (selesai pra-gate, `36aa11f`): 3 layar UNCHANGED + analisis FORM + render — evidence `docs/evidence/0025/prep-visual/` | docs | `docs/evidence/0025/prep-visual/*` | (T0) | [x] |
| 1 | **pgTAP MERAH dulu**: file baru `packages/supabase/tests/0025_catatan_guard_draft_test.sql` plan(~30) — RED `42703` (kolom) + `42883`/`42P13` (param/fungsi 5-arg); **jalur regresi penuh: seluruh suite 24 file dijalankan** (708 tetap hijau = bukti tidak merusak existing) | test | `packages/supabase/tests/0025_*.sql`, `docs/evidence/0025/red-pgtap.txt` | `0025: T1` | [x] |
| 2 | **Migrasi `0025_catatan_uang_keluar.sql`** (satu task): ① `alter table journal_entries add column keterangan text null` + **CHECK `char_length(btrim(keterangan)) <= 200`** ② **`drop function` post_journal 6-arg + create or replace 7-arg** (`p_keterangan text default null` trailing — #76): INSERT entries memuat keterangan; **bila `p_reversi_dari_id` terisi & `p_keterangan` null → salin keterangan entri asli** (Q1b) ③ **`catat_pengeluaran` drop 4-arg + create 5-arg** (`p_keterangan` — trim; kosong→null; >200 → `KETERANGAN_TIDAK_VALID` 22023) + kirim ke post_journal ④ **`_post_payment` create or replace (signature sama)**: daftar tolak `0013:48` → **`('DRAFT','SELESAI','BATAL')`** (Lurusan 1) ⑤ REVOKE/GRANT ulang untuk signature baru (post_journal 7-arg REVOKE semua; `catat_pengeluaran` 5-arg GRANT authenticated + REVOKE public/anon/service_role; grant tabel **tidak berubah** — asertakan) ⑥ **`supabase gen types --local --workdir packages`** commit bersama (#98) ⑦ API-CONTRACTS (post_journal/catat_pengeluaran keterangan; _post_payment guard DRAFT) + DATA-MODEL (kolom) + SSoT changelog **v2.3-r2** — commit sama ⑧ **pgTAP HIJAU penuh: `Files=25, Tests=708+N`** (regresi 708 tetap hijau) | migrasi | `packages/supabase/migrations/0025_*.sql`, `packages/supabase/types/db.ts`, `docs/API-CONTRACTS.md`, `docs/DATA-MODEL.md`, `docs/SSOT/Gerailo_Blueprint.md` | `0025: T2` | [x] |
| 3 | **Vitest RED dulu** (`is not exported`): `packages/shared/src/pengeluaran.ts` — schema keterangan (**opsional; trim; ≤200; kosong→null**) + `labelRiwayatKas` param `keterangan` (**prioritas: reversi → keterangan bila ada → order → T9 → Jurnal kas**; N1 tetap) | kode | `packages/shared/src/pengeluaran.ts` + `.test.ts`, `docs/evidence/0025/red-vitest.txt` | `0025: T3` | [x] |
| 4 | **Wiring UI**: `ModalCatatKeluar` — seksi catatan **posisi persis** (label semibold + wadah pastel + textarea 2 baris + counter `n karakter` kanan-bawah; `maxLength=200` + guard schema); mutation kirim `p_keterangan`; `useRiwayatKas` select `journal_entries(keterangan)` + `labelRiwayatKas` memakainya; detail order **TIDAK disentuh** (Lurusan 2 — T9 tanpa order) | UI | `apps/web/src/routes/reports-daily.tsx`, `apps/web/src/hooks/use-reports.ts` | `0025: T4` | [x] |
| 5 | **Smoke spec update (RED dulu)**: guard absensi direvisi — hapus pola `catatan-textarea` (seksi kini sah), **tambah assert keterangan**: textarea + counter ala desain (posisi persis) → simpan dengan catatan → REST `journal_entries.keterangan` tersimpan; label riwayat memakai keterangan; CEK G8b/G8c lain tetap (Catat Lunas end-to-end dll.); **guard DRAFT: kini DITOLAK → assert probe REST** | test | `tests/g8-smoke.spec.ts`, `docs/evidence/0025/red-smoke.txt` | `0025: T5` | [x] |
| 6 | lint + typecheck + test + build + `check:mojibake`; CI staging hijau (catat bundle + **pgTAP `Files=25` dari log**) | ops | — | (T4) | [x] |
| 7 | **Smoke staging**: g8-smoke PASS + regresi `beranda` + `m8-t10` **sekuenrial `--workers=1`** | ops | — | (T7) | [x] |
| 8 | **Evidence tutup + AFTER**: retest kanonik + AFTER capture + `verify-manual-founder.md` (catatan tersimpan & tampil di riwayat; **guard DRAFT via pgTAP — dinyatakan jujur**) | docs | `docs/evidence/0025/` | `0025: T8` | [x] |
| 9 | **ACC produksi** → `production.yml` + approval → smoke produksi dua-mode (#96/#97) → **tag `0025-production-v1` SEBELUM docs (#75)** → rollback per Q2 | ops | — | `0025: T9` | [x] |
| 10 | **Review + laporan**: `/ecc-review` (CEK1–CEK10; area suci diubah DENGAN test hijau — grep terverifikasi) + `review.json` + **LESSONS #112** + ROADMAP L2 status + AGENTS + plan SELESAI | docs | AGENTS, LESSONS, ROADMAP, plans | `0025: T10` | [x] |

## 4. Golden test matrix (ditetapkan di fase PLAN)

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| 1 | Kolom keterangan ada | `0020` (pola CHECK ≤200) + Q1a | `journal_entries.keterangan text null` + CHECK `char_length(btrim(...)) <= 200`; immutable tetap (REVOKE UPDATE/DELETE) | pgTAP MERAH `42703` (kolom belum ada) | `packages/supabase/tests/0025_*.sql` |
| 2 | **post_journal 7-arg (trailing)** | #76 (signature trailing) + `0010:73–84` + **N1** | panggilan 6-arg LAMA tetap bekerja (default null) — **WAJIB drop 6-arg** agar tidak ada overload ganda; 7-arg **`security definer` + `set search_path = public`** dideklarasikan ulang; keterangan tersimpan & terbaca; **REVOKE public/anon/service_role, GRANT tidak** (7-arg internal) — asert | MERAH `42883`/`42P13` (fungsi 5-param keterangan belum ada) + 6-arg lama di-drop | sama |
| 3 | catat_pengeluaran + keterangan | `0024` + Q1a + **N1** | 5-arg: keterangan tersimpan di entry T9; trim; kosong→null; **>200 → `KETERANGAN_TIDAK_VALID`**; **DROP 4-arg** (tanpa drop, UI 4-arg tetap memakai overload lama = bug senyap); **`security definer` + `set search_path` dideklarasikan ulang**; **GRANT authenticated + REVOKE public/anon/service_role** (signature baru); **grant tabel tidak berubah** (assert) | MERAH `42P13` (fungsi 4-arg tidak menerima p_keterangan) | sama |
| 4 | Reversi membawa keterangan asli | Q1b + rules/01 §4 + `0024` reversi | `reversi_pengeluaran` tanpa p_keterangan → entri reversi `keterangan = entri asli` (salinan otomatis post_journal); label UI dari `reversi_dari_id` (unit) | MERAH bersama #2 (sebelum migrasi) | sama + `pengeluaran.test.ts` |
| 5 | Guard DRAFT | **Lurusan 1** (`0013:48` → `('DRAFT','SELESAI','BATAL')`) + hazard G8c (CEK10) | order **DRAFT** → `record_payment` ditolak `TRANSISI_TIDAK_VALID`; **SELESAI/BATAL tetap ditolak** (regresi); DP setelah `confirm_order` tetap sah | **probe hazard dikonversi assertion**: pgTAP MERAH (DRAFT lolos = gagal assert) — bukti G8c dikutip | sama |
| 6 | Entri lama tanpa keterangan | jurnal existing (immutable) | entri lama `keterangan IS NULL` tetap valid & terbaca (tanpa backfill) | MERAH bersama #1 | sama |
| 7 | Regresi penuh suite | HARD-RULES #5 + ACC Q3 | **SELURUH suite pgTAP hijau: `Files=25, Tests=708+N`** (24 file lama tidak berubah perilaku) | guard permanen CI (`db-tests`) | CI |
| 8 | Vitest — schema + label | `code.html:101–112` (counter karakter) + N1 G8b + **N2** | schema: opsional/trim/≤200/kosong→null; `labelRiwayatKas` **prioritas: reversi → Pesanan → keterangan → fallback**; **dua cabang reversi** (dengan-keterangan tetap "Reversi pengeluaran"; tanpa keterangan tetap "Reversi pengeluaran") | Vitest MERAH `is not exported`/`not a function` (tersimpan `red-vitest.txt`) | `packages/shared/src/pengeluaran.test.ts` |
| 9 | Smoke — catatan end-to-end UI | `code.html:101–112` (posisi/gaya/counter) + Lurusan 2 | textarea + counter ala desain (posisi persis); simpan dengan catatan → REST `journal_entries.keterangan` = isi; label riwayat = keterangan; absensi 4 pola lain tetap; **guard DRAFT tidak via UI (jujur)** | smoke MERAH: selector catatan belum ada (tersimpan `red-smoke.txt`) | `tests/g8-smoke.spec.ts` |
| 10 | Regresi smoke | bundle staging/produksi; bisnis TEST | `beranda` + `m8-t10` + CEK G8b/G8c lain PASS (`--workers=1`) | suite existing hijau; gagal = blokir | `tests/*.spec.ts` |
| 11 | Kanonik CI | HARD-RULES #5 + #101 | pgTAP `Files=25, Tests=708+N` + Vitest `400+N` dari log CI; `check:mojibake` hijau | guard CI permanen | CI |

**Test pendukung (negatif/edge)**: keterangan hanya spasi → null; keterangan
200 karakter pas (diterima) & 201 (ditolak); entri non-T9 dengan keterangan via
post_journal (internal — tidak dipakai UI 0025; keterangan pembayaran = 0026+);
negatif RLS: keterangan usaha lain tidak terbaca; order uji TIDAK dihapus
(pola #99); `record_stock_move` fixture param **`p_type`/`p_unit_price`/`p_reason`**
(Q5/#111-7).

## 5. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| **Suci — DB/jurnal (satu penulis serial)** | model utama | `packages/supabase/migrations/0025_*`, `packages/supabase/tests/0025_*`, `packages/supabase/types/db.ts`, `docs/API-CONTRACTS.md`, `docs/DATA-MODEL.md`, SSoT changelog | **serial** | pgTAP RED dulu → HIJAU **regresi penuh**; CI |
| Aman — shared | model utama | `packages/shared/src/pengeluaran.ts` (+`.test.ts`) | serial per file | Vitest RED dulu |
| Aman — UI | model utama | `apps/web/src/routes/reports-daily.tsx`, `apps/web/src/hooks/use-reports.ts` | serial per file | T2 hijau; T3 hijau |
| Aman — smoke/evidence | model utama | `tests/g8-smoke.spec.ts`, `docs/evidence/0025/` | paralel dengan docs | spec RED sejak T5 |
| Dokumentasi | model utama | `plans/…`, AGENTS/LESSONS, ROADMAP | paralel | — |
| **NOL lane** | — | `_post_payment` (di luar perubahan guard DRAFT yang di-ACC), parser, `money.ts`, worker, `vite.config.ts`, `auth.tsx`, `main.tsx`, tabel lain, enum | — | dilarang |

## 6. Definition of Done

- [ ] pgTAP **`Files=25, Tests=708+N`** hijau — **regresi penuh: 708 assertion lama tetap hijau** (ACC Q3); angka dari log CI; dicatat LESSONS #112
- [ ] Vitest **400+N** hijau (angka dari log CI)
- [ ] RED terbukti: pgTAP `42703`+`42883`/`42P13` (`red-pgtap.txt`) + Vitest (`red-vitest.txt`) + smoke (`red-smoke.txt`)
- [ ] Guard DRAFT hijau (pgTAP; **tidak via UI — jujur**); hazard G8c tertutup
- [ ] Catatan tersimpan & terbaca (REST) + label riwayat memakai keterangan; textarea ala desain (posisi/gaya persis + counter)
- [ ] Smoke staging g8 + regresi beranda/m8-t10 hijau (`--workers=1`); produksi dua-mode pasca-tag
- [ ] Verify manual founder ≤24 jam (checklist: catatan tersimpan/tampil; guard DRAFT pgTAP — jujur)
- [ ] `/ecc-review` MERGE (area suci berubah **dengan** golden hijau; grep bukti)
- [ ] Evidence `docs/evidence/0025/` kanonik + provenance (CI, bundle, Worker ID, **tag `0025-production-v1` sebelum docs**, rollback)
- [ ] ROADMAP L2 status + LESSONS **#112** + AGENTS; SSoT **v2.3-r2** + DATA-MODEL + API-CONTRACTS sinkron (commit sama #98)

## 7. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Menyentuh mesin posting merusak 708 assertion lama | **pgTAP regresi penuh WAJIB hijau** (Files=25); perubahan post_journal additive-only perilaku (param trailing default null = perilaku lama identik); guard DRAFT hanya mempersempit |
| Signature baru meninggalkan fungsi lama 6-arg/4-arg | **drop function lama** + revoke/grant ulang signature baru (pola #89/#90); pgTAP assert grant |
| Data keterangan hilang saat rollback | Diterima ACC Q2 (additive, forward-only; jurnal utuh) — dicatat di evidence |
| Guard DRAFT memutus alur sah | DP sah hanya setelah `confirm_order` (DIKONFIRMASI); DRAFT memang tidak boleh dibayar — smoke CTA tidak muncul (jujur, pgTAP saja) |
| `gen types` drift | `--local --workdir packages` (#89); commit bersama migrasi (#98) |
| Spec G8c guard `catatan-textarea` jadi false-positive | Direvisi eksplisit di T5 (RED diperbarui) — seksi kini sah |
| Fixture salah param (`record_stock_move`) | Gunakan **`p_type`/`p_unit_price`/`p_reason`** (#111-7) |
| Flake CI infra | rerun `--failed` (#79/#107); log UTF-16→UTF-8 via node |
| Mojibake roundtrip | edit tool saja; cek baris `+` (#84/#109) |

**Rollback**: fungsi kembali ke versi tanpa `p_keterangan`/guard DRAFT (create or
replace versi `0010`/`0024`/`0013` yang tersimpan di git) + `drop column
keterangan` — **data keterangan hilang saat rollback (diterima)**; jurnal lama
utuh; forward-only tanpa down-migration. Tag menunjuk SHA ter-deploy.

**Timeline**: tanpa tanggal (Rule Refresh + L1/L2); merge ≤ 14 Des (soak ≥2
hari); 19 Des = checkpoint stabilisasi.

## 8. Deviasi dari plan (diisi saat berjalan, dengan alasan)

- (pra-isi, **sadar — Lurusan 2**) Teks "tampil di detail order" di PREP dikoreksi
  menjadi **permukaan jujur**: textarea modal + label Riwayat Kas; detail order
  **tidak disentuh** (T9 tanpa order); keterangan pembayaran ber-order = 0026+.
- (pra-isi, **sadar**) Guard absensi G8b/G8c pola `catatan-textarea` **direvisi**
  di T5 (seksi kini sah) — RED spec diperbarui dulu.
- (pra-isi) `post_journal` 6-arg & `catat_pengeluaran` 4-arg di-**drop** (signature
  baru trailing) — pgTAP assert grant + pemanggilan 6-arg tetap bekerja via
  default; bila ternyata drop bermasalah (dependensi), stop & tanya founder.

## 9. Hasil produksi (T9, 8 Des)

- Tag **`0025-production-v1` → `dc89de9`** (SEBELUM docs, #75).
- CI `48034247430` (quality + deploy-production + approval); **migrasi `0025`
  ter-apply produksi** (additive); bundle `index-yR8LMmk0.js`; Worker
  `6299817d-9acf-4bb0-bb48-f6ba94de8cf2`; rollback
  `f6f30d9e-e05d-4c7e-a6b0-179560716e9a`.
- Smoke produksi: **g8 PASS 16,0 dtk** (catatan+counter, keterangan T9
  tersimpan via REST, **draftProbe=DITOLAK**, Catat Lunas T4 tetap) · beranda
  4,5 · m8-t10 12,3.
- Staging: PASS 13,7 dtk + regresi 3,5/13,1; bundle `index-pAKsqopv.js`
  (CI `48031448955`).
- Angka kanonik: **pgTAP `Files=25, Tests=738`** (708 lama + 30 baru) ·
  **Vitest `409`** (400+9; LESSONS #112).

## 10. Review (/ecc-review, 8 Des) — verdict: **MERGE**

Bukti: `docs/evidence/0025/review.json` (CEK1–CEK10, 10 pass, 3 temuan
non-blokir). **Area suci berubah DENGAN golden hijau** (HARD-RULES #4):
post_journal 7-arg + `_post_payment` guard DRAFT + catat 5-arg; regresi penuh
738 hijau; file terlarang (money/parser/worker/vite/auth/main) **nol**; RLS +
grant tabel utuh (#27–#30); N1 (drop overload) & N2 (prioritas label) teruji;
RED tersimpan (pgTAP/Vitest/smoke); tag sebelum docs (#75).

Temuan: F1 patch test via node one-liner (ASCII terverifikasi; edit tool
ditegakkan kembali); F2 test existing mengunci signature — diperbarui karena
signature ACC berubah (regresi menangkap); F3 screen.png terpotong → mekanisme
hash-vs-render terbukti.

**F4 (9 Des — feedback device founder)**: "halaman Keuangan masih sama /
tidak sesuai UI Stitch". Investigasi: kedua domain produksi
(workers.dev + app.gerailo.com) menyajikan **bundle terbaru
`index-yR8LMmk0.js`** dengan semua marker 0025/G8c (`Catatan Pembelian /
Keterangan`, `Ringkasan Laba Rugi (Bulan Ini)`, `Bulan Ini (`, `Catat Keluar`,
`Pilih Tanggal`, `Ya, catat lunas`) dan **sw.js precache menunjuk bundle
terbaru** → bukan deploy/cache server. Kesimpulan: (a) **gap visual = G8d
(poles Keuangan ala Stitch) yang memang BELUM dieksekusi** (analisis STEP 0
G8c: shell "Rekap harian" vs desain "Laporan & Keuangan", kartu item piutang
polos, dsb. — `docs/evidence/prep-keuangan-lanjutan/prep-visual/
analisis-visual.md`); (b) device founder mungkin masih memakai **SW/cache lama**
(pola #91: refresh ×2 / incognito). Tindakan: founder meminta "perbaiki" →
**ACC membuka G8d** (PREP disusun setelah ini); verifikasi device tetap
dilakukan dalam checklist G8d (incognito + refresh ×2 + cek fitur 0025:
field Catatan di modal).

## 11. BACKLOG (temuan sesi ini yang di luar scope)

- **Keterangan pembayaran ber-order** (T1 DP/T4 pelunasan → tampil di detail
  order) = param `p_keterangan` `_post_payment` — **0026+** (bersama Catat Uang
  Masuk + SSoT v2.4).
- **0026**: layar Catat Uang Masuk (`f6f855fa` arsip) + T13 Tambah Modal + akun
  4-4030 + keterangan modal masuk.
- **0027**: view saldo (hero "Total Saldo" + "Saldo: Rp…" + kalimat dampak).
- **0028**: bukti struk/foto pengeluaran (bucket privat).
- **Track B**: REVOKE `bank_accounts`; perbaikan view WIB; kuota AI RPC; gateway
  billing (ADR-6); OTP custom; R2 backup; "Batalkan pengeluaran" UI.
- **G8d polish Keuangan** (kartu piutang/badge/ikon/chip %/banner) — ACC
  "setelah 0025/0026/0027".
