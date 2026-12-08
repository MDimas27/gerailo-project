# W4-G8-UANG-KELUAR — Catat Pengeluaran (G8) + reversi koreksi

> dibuat 8 Des 2026 · status: **SELESAI — PRODUKSI 8 Des (tag
> `g8-production-v1` → `75cc76a`, review MERGE)** · cycle **ber-DB**
> (migrasi `0024` additive + 2 RPC) · dibuka via **ACC founder eksplisit 8 Des**
> (amendemen freeze: naik B→A dari backlog — catat ROADMAP + changelog ringkas,
> C4) · SSoT visual = `design/stitch/catat_uang_keluar/code.html` (unchanged,
> hash ada di delta-map) · SSoT fungsional = blueprint + `docs/ACCOUNTING-RULES.md`
> (T9, COA 6-6010..6-6050) + `rules/01` · merge target **sebelum 14 Des** (soak).

## 0. Catatan pengikat PREP (C1–C4, ACC 8 Des)

- **C1 — Kategori = 5 akun BEBAN existing, mapping 1:1** (COA `0001:179–183`):
  `6-6010` Pengiriman · `6-6020` Bahan Baku & Kemasan · `6-6030` Promosi/Iklan ·
  `6-6040` Operasional & Listrik · `6-6050` Platform/Fee. Label manusiawi di
  `packages/shared` + golden test per kategori. **Tanpa akun baru, tanpa enum DB**
  (HARD-RULES #2).
- **C2 — Koreksi = reversi, MASUK di `0024`**: RPC `reversi_pengeluaran(p_entry_id)`
  — validasi entry milik usaha + `kejadian='T9'` + **belum pernah direversi**
  (guard di RPC; post_journal TIDAK mencegah double-reversi) → panggil
  `post_journal` mirror lines + `p_reversi_dari_id`. Guard double-reversi
  **wajib RED-tested** (panggil 2× → ditolak).
- **C3 — Tanggal vs rekap harian UTC** (jebakan #92/#94): `v_rekap_harian`
  memakai `jl.tanggal::date` = UTC. Mitigasi v1 tanpa menyentuh view: default
  tanggal = `now()`; **tanggal lampau dikirim 12:00 WIB** (05:00 UTC → `::date`
  tetap tanggal terpilih). Perbaikan view WIB = backlog migrasi terpisah.
- **C4 — Freeze & soak tercatat**: ROADMAP (B→A + changelog ringkas); angka
  kanonik BARU (pgTAP 678→N, Vitest 375→N) **wajib dicatat LESSONS saat berubah**
  (#5). Merge ≤ 14 Des.

## 1. Tujuan sesi

Seller dapat mencatat pengeluaran operasional dari halaman **Keuangan**
(`design/stitch/catat_uang_keluar/code.html`): nominal, kategori (5 akun BEBAN
existing), sumber dana (Kas/Bank), tanggal → RPC baru membuat **jurnal T9
seimbang** (debit akun BEBAN, kredit Kas/Bank) → angka otomatis tampil di
**Arus Kas** (`v_arus_kas` membaca 1-1010/1-1020) dan **Laba Rugi**
(`v_pnl_bulan` beban `6-%`) — **tanpa mengubah view** (aritektur journal-pure,
rules/01 §10). Koreksi salah catat = **entri reversi** (bukan edit/hapus).
Staging setelah sesi: form jalan, jurnal uji di bisnis TEST tersimpan permanen
sebagai bukti, angka laporan berubah benar.

**Di luar scope v1 (putusan di gate PREP + jebakan kolom)**: **catatan/keterangan
form DROPPED** — `journal_entries`/`journal_lines` TIDAK punya kolom keterangan
(`0010`) dan `post_journal` hanya mem-parse `account_kode/debit/kredit` →
menyimpan catatan butuh kolom baru di tabel jurnal = **stop condition** (backlog,
butuh ACC: `journal_entries.keterangan` + `post_journal` param opsional).
**Bukti foto & chips Saldo DROPPED** (butuh bucket+RLS / view baru).

## 2. Konteks yang dibaca

[x] AGENTS.md (status + Rule Refresh)  [x] sop/HARD-RULES.md (#1–#6)
[x] LESSONS #50–#108  [x] docs/MODULES/M7-REPORTS.md (laporan journal-pure)
[x] skills/m7-reports/SKILL.md  [x] rules/00 (§1 scope, §2 jurnal, §7 uang)
[x] rules/01 (reversi §4, BIGINT §8, laporan=views §10, label §11)
[x] rules/03 (migrasi satu-per-task + gen types commit sama + rollback)
[x] docs/ACCOUNTING-RULES.md (T9, COA BEBAN, template)
[x] docs/DATA-MODEL.md (journal_entries/lines immutable, views)  [x]
docs/API-CONTRACTS.md (post_journal INTERNAL)  [x] docs/ROADMAP.md (G8 paska-
launch → dibuka ACC)  [x] plans/TEMPLATE-PLAN.md  [x] sop/SWARM-DISCIPLINE.md
[x] Bukti migrasi: `0010:73-…` post_journal (SECURITY DEFINER, kejadian
T1–T12 whitelist, reversi bisnis-paritas), `0011:263-267` T9 template (6-6040/
1-1010 — TIDAK dipakai langsung; lines eksplisit per C1), `0015:29/37` views
beban `6-%` & kas 1-1010/1-1020, `0003:373-…` pola business-dari-auth.uid.

## 3. Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Commit | Selesai |
|---|---|---|---|---|---|
| 1 | **pgTAP MERAH dulu**: `0024_g8_uang_keluar_test.sql` plan(~30) — assert `catat_pengeluaran`/`reversi_pengeluaran` tidak ada (RED `42883`) + seluruh matrix §4 (fixture bisnis TEST; JWT owner) | test | `packages/supabase/tests/0024_g8_uang_keluar_test.sql` | `g8: T1` | [x] |
| 2 | **Migrasi `0024_g8_uang_keluar.sql`**: RPC `catat_pengeluaran(p_beban_kode text, p_jumlah bigint, p_sumber text, p_tanggal timestamptz)` **(K1: tanpa `p_catatan` — inkonsisten dengan putusan DROP)** + `reversi_pengeluaran(p_entry_id uuid)` SECURITY DEFINER pin `search_path`, business dari `auth.uid()` (pola `claim_ai_quota`), whitelist beban/sumber (`BEBAN_TIDAK_VALID`/`SUMBER_TIDAK_VALID` 22023), jumlah > 0 (`JUMLAH_TIDAK_VALID` 22023), guard double-reversi (`SUDAH_DIREVERSI`), lines eksplisit ke `post_journal`; **REVOKE EXECUTE dari PUBLIC, anon, service_role + GRANT authenticated (K2 — default privileges #89/#90)**; **`supabase gen types` (workdir packages, `--local`) commit bersama migrasi** + kontrak RPC di API-CONTRACTS (commit sama, #98) + ROADMAP B→A/changelog (C4) | migrasi | `packages/supabase/migrations/0024_g8_uang_keluar.sql`, `packages/supabase/types/db.ts`, `docs/API-CONTRACTS.md`, `docs/ROADMAP.md` | `g8: T2` | [x] |
| 3 | **pgTAP HIJAU**: rerun test → kanonik baru `Files=24, Tests=678+N` (angka riil dicatat) | test | `packages/supabase/tests/0024_g8_uang_keluar_test.sql` | (T2) | [ ] |
| 4 | **Vitest RED dulu** (`Cannot find module './pengeluaran.js'`): `packages/shared/src/pengeluaran.ts` — `KATEGORI_PENGELUARAN` (5 akun + label, C1), `SUMBER_PENGELUARAN` (KAS→1-1010, BANK→1-1020), zod `pengeluaranFormSchema` (jumlah bigint > 0 via money.ts, whitelist) + test golden per kategori/sumber; **target Vitest 375→375+N** | kode | `packages/shared/src/pengeluaran.ts` + `.test.ts` | `g8: T4` | [x] |
| 5 | **Wiring UI**: panel "Catat Uang Keluar" di `/reports/daily` (Card collapsible): nominal (parse money.ts), kategori 5, sumber Kas/Bank, tanggal (default now; **lampau → 12:00 WIB**, C3); TanStack mutation `supabase.rpc('catat_pengeluaran', …)` (BIGINT cast pola #76) + invalidate arus kas/pnl; pesan sukses/galat eksplisit; **tanpa catatan/saldo/bukti foto**; label seksi existing tidak berubah | UI | `apps/web/src/routes/reports-daily.tsx` (+ hook kecil inline) | `g8: T5` | [x] |
| 6 | lint + typecheck + test + build + `check:mojibake`; CI staging hijau (catat bundle) | ops | — | (T5) | [x] |
| 7 | **Smoke baru `tests/g8-smoke.spec.ts`** (bisnis TEST, desktop): CEK0 bundle · CEK1 form ada (5 kategori + Kas/Bank) · CEK2 catat via UI → sukses + jurnal terverifikasi REST (T9, 2 baris seimbang, akun benar) · CEK3 negatif RPC (jumlah 0 → 22023; beban asing → ditolak) · CEK4 reversi via REST (mirror + `reversi_dari_id` + panggil 2× → `SUDAH_DIREVERSI`) · CEK5 tanggal lampau → `::date` tanggal terpilih (REST `jl.tanggal`) · **regresi: beranda-smoke + m8-t10** (jurnal berubah; `--workers=1`) | test | `tests/g8-smoke.spec.ts` | `g8: T7` | [x] |
| 8 | Evidence kanonik `docs/evidence/g8/` sejak task pertama (#101; unit angka eksplisit #107): retest-results.json, hasil pgTAP/Vitest dari log CI, screenshot form+laporan, checklist founder | docs | `docs/evidence/g8/` | `g8: T8` | [x] |
| 9 | **ACC promosi produksi** → `production.yml` + approval → smoke produksi (g8 + regresi ringkas) → **tag `g8-production-v1` SEBELUM docs (#75)** | ops | — | `g8: T9` | [x] |
| 10 | Laporan penutup: `/ecc-review` + `/ecc-laporan` — AGENTS status, **LESSONS #109** (angka kanonik baru + pelajaran), ROADMAP, plan SELESAI, review.json | docs | AGENTS, LESSONS, ROADMAP, plans | `g8: T10` | [ ] |

## 4. Golden test matrix (ditetapkan di fase PLAN)

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| 1 | RPC ada + jurnal seimbang | rules/01 §2 + ACCOUNTING-RULES T9 | 1 entri `T9`, 2 baris: debit akun BEBAN = p_jumlah, kredit Kas/Bank = p_jumlah; `debit=kredit`; entry dari `post_journal` (bukan INSERT manual — CI grep) | pgTAP MERAH `42883 function public.catat_pengeluaran does not exist` (plan) | `packages/supabase/tests/0024_g8_uang_keluar_test.sql` |
| 2 | Mapping kategori 1:1 (C1) | COA `0001:179–183` | 5 kategori → 6-6010/6020/6030/6040/6050 masing-masing benar | RED sebelum mapping ada (pgTAP + Vitest) | sama + `packages/shared/src/pengeluaran.test.ts` |
| 3 | Sumber dana | COA 1-1010 Kas / 1-1020 Bank | `KAS`→kredit 1-1010; `BANK`→kredit 1-1020; `SUMBER_TIDAK_VALID` untuk lainnya | RED (pgTAP) | pgTAP |
| 4 | Guard jumlah | rules/01 §8 (BIGINT > 0) | `p_jumlah <= 0` → `JUMLAH_TIDAK_VALID` 22023; beban di luar whitelist → `BEBAN_TIDAK_VALID` | RED (pgTAP — sebelum guard dipasang gagal terbuka) | pgTAP |
| 5 | Kepemilikan (RLS-pola) | #95/#98 (auth.uid → business) | tanpa JWT → `AUTH_REQUIRED` 28000; user usaha lain → `USAHA_TIDAK_DITEMUKAN` 42501; **EXECUTE anon DAN service_role ditolak (REVOKE, K2)** | RED (pgTAP) | pgTAP |
| 6 | Reversi + double (C2) | rules/01 §4 + verifikasi arsitek 0010:113–157 | reversi: mirror debit↔kredit, `reversi_dari_id` terisi, business sama; **panggil 2× → `SUDAH_DIREVERSI`**; reversi entry asing → ditolak | RED (pgTAP — guard double-reversi belum ada → reversi ganda LOLOS = bukti bahaya) | pgTAP |
| 7 | Laporan otomatis | M7 doc + `0015` views | `v_arus_kas` menampilkan keluar kas/bank; `v_pnl_bulan` beban masuk kategori `6-%` — tanpa ubah view | assert pada fixture reversi (neto = 0 setelah reversi) | pgTAP |
| 8 | Zod + mapping (shared) | rules/00 §7 + money.ts | schema menolak jumlah ≤ 0/aksara non-angka; whitelist beban/sumber; label manusiawi | Vitest RED `Cannot find module './pengeluaran.js'` | `packages/shared/src/pengeluaran.test.ts` |
| 9 | Smoke UI end-to-end | design catat_uang_keluar + TEST bisnis | form → simpan → jurnal REST benar; tanggal lampau → 12:00 WIB (C3); regresi beranda + m8-t10 hijau | CEK2 gagal sebelum wiring (bukti run) | `tests/g8-smoke.spec.ts` |
| 10 | Kanonik CI | HARD-RULES #5 | pgTAP `Files=24, Tests=678+N` + Vitest `375+N` dari log CI; `check:mojibake` hijau | guard permanen CI | CI |

**Test pendukung (negatif/edge)**: jumlah nol/negatif; kategori asing; sumber
asing; business kosong; reversi atas entry BATAL/salah kejadian (T1) → ditolak;
reversi entry usaha lain → ditolak; fixture ditulis **via JWT owner** (store
grant pattern #95); **jurnal uji TIDAK dihapus** (immutable; pola #99).

## 5. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Suci — DB/jurnal (satu penulis) | model utama | `packages/supabase/migrations/0024_*`, `packages/supabase/tests/0024_*`, `packages/supabase/types/db.ts`, `docs/API-CONTRACTS.md` | **serial** | pgTAP RED dulu → HIJAU; CI |
| Aman — shared/UI | model utama | `packages/shared/src/pengeluaran.ts` (+test), `apps/web/src/routes/reports-daily.tsx`, hook inline | serial per file | T2 selesai; Vitest RED dulu |
| Aman — test smoke | model utama | `tests/g8-smoke.spec.ts`, evidence `docs/evidence/g8/` | paralel dgn docs | RPC hijau dulu |
| Dokumentasi | model utama | `plans/…`, `docs/ROADMAP.md`, AGENTS/LESSONS | paralel | — |
| **Nol lane** | — | `post_journal` body, `_post_payment`, parser, `money.ts`, `vite.config.ts`, `auth.tsx`, worker, tabel/order/pelanggan | — | dilarang |

## 6. Definition of Done

- [ ] pgTAP **`Files=24, Tests=678+N`** hijau (angka riil dari log CI; dicatat LESSONS #109 — #5/C4)
- [ ] Vitest **375+N** hijau (guard schema/mapping)
- [ ] Golden RED terbukti: pgTAP `42883` + reversi-ganda LOLOS-pra-guard (bukti tersimpan)
- [ ] Smoke `g8-smoke` + regresi beranda/m8-t10 hijau staging; produksi pasca-tag
- [ ] Verify manual founder ≤24 jam (catat pengeluaran → laporan berubah; coba reversi?)
- [ ] `/ecc-review` MERGE (locked-area: `post_journal` body & money.ts tak tersentuh — grep)
- [ ] Evidence `docs/evidence/g8/` + provenance (CI run, bundle, Worker Version ID, tag, rollback)
- [ ] ROADMAP B→A + changelog ringkas (C4); AGENTS + LESSONS diperbarui
- [ ] Tag `g8-production-v1` SEBELUM docs (#75); merge ≤ 14 Des (soak)

## 7. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Salah mapping akun/kategori | pgTAP assert per kategori + sumber; label dari satu sumber shared (C1) |
| Double-reversi merusak laporan | guard di RPC + RED test ganda (C2); koreksi selalu reversi (rules/01 §4) |
| Tanggal lampau jatuh H−1 di rekap (UTC) | C3: lampau → 12:00 WIB (05:00 UTC); assert smoke CEK5; perbaikan view = backlog |
| Jurnal uji permanen di bisnis TEST | by design (#99); jumlah kecil (25.000), kategori jelas, tetap bukti |
| `gen types` drift CI | jalankan `--local --workdir packages` (#89); commit types = commit migrasi (#98) |
| Flake CI (Docker registry/port) | rerun `--failed` (pola #79/#107) |
| Freeze fitur | G8 = ACC founder eksplisit 8 Des (amendemen; C4) — catat ROADMAP/SSoT changelog |
| Mojibake | edit tool + cek baris `+` diff (#84/#106); log UTF-16 → node UTF-8 |

**Rollback**: migrasi additive — `drop function if exists …` saja + revert UI
commit; jurnal yang sudah terbentuk **tetap** (immutable; neto 0 setelah reversi
jika perlu); DB forward-only tanpa down-migration. Worker tidak berubah kecuali
build web.

**Timeline**: tanpa tanggal (Rule Refresh); merge produksi **≤ 14 Des** (soak ≥2
hari sebelum launch 19 Des); pilot 17 Des.

## 8. Deviasi dari plan (diisi saat berjalan, dengan alasan)

- (pra-isi, **K3 — sadar**): UI v1 = **panel collapsible di `/reports/daily`**, bukan
  layar penuh `catat_uang_keluar/code.html` — jejak lebih kecil, tanpa route/nav
  baru (AppShell tidak disentuh saat freeze); layar penuh = BACKLOG bila diminta.
  Checklist verify-founder wajib menyebut "panel" & lokasinya (Keuangan → Rekap
  Harian → Catat Uang Keluar). ACC arsitek 8 Des: pilihan panel disetujui.
- (runtime T1/T2, 8 Des) pgTAP lokal **30/30 HIJAU** setelah migrasi (RED artefak
  `docs/evidence/g8/red-pgtap.txt`: `not ok 1/2` + `42883`). 3 perbaikan saat
  RED→HIJAU: (a) `LIKE 'cat[_]%'` TIDAK valid di PostgreSQL (bracket = sintaks
  T-SQL; `[` literal) → `LIKE 'cat\_%'`; (b) assert arus kas "neto 0" harus
  `sum(masuk) - sum(keluar)` — reversi menambah baris **masuk**, bukan mengurangi
  "keluar"; (c) fixture entri non-T9/hazard dibuat via `post_journal` (bukan INSERT
  langsung ke `journal_*`, rules/01 §1). Types di-regenerasi
  `supabase gen types --local --workdir packages` (commit bersama migrasi, #98).
  Insiden: roundtrip PowerShell pada file plan mengorupsi BOM+mojibake (kambuh
  #84) → dipulihkan via peta balik cp1252 + verifikasi node; sejak ini edit plan
  HANYA via edit tool.
- (runtime T7, 8 Des) Smoke staging HIJAU: g8-smoke PASS **11,6 dtk** (CEK0–CEK6;
  jurnal T9 seimbang terverifikasi REST, negatif RPC, reversi+double, tanggal
  lampau ::date) + regresi beranda 6,4 + m8-t10 15,4 (sekuenrial). Bundle staging
  `index-ChQl3RKK.js` (CI `47972804429` 4/4; pgTAP **Files=24, Tests=708** —
  angka kanonik baru, dicatat LESSONS #109).

## 9. Hasil produksi (Task 9, 8 Des)

- Tag `g8-production-v1` → `75cc76a` (SEBELUM docs, #75).
- CI `47974396877` (quality + deploy-production + approval founder); migrasi
  **`0024_g8_uang_keluar.sql` ter-apply produksi** (additive); bundle
  `index-BVpMZDqv.js`; Worker `71a9a81e-37bd-41d4-836d-9ae5a5a2657e`; rollback
  `30909055-8cc1-40bd-a38c-53db4b13441c`.
- Smoke produksi (fixture `TEST-UI-mxcohejx`): **g8 PASS 13,3 dtk** · beranda
  6,3 dtk · m8-t10 14,0 dtk.
- Angka kanonik BARU: pgTAP `Files=24, Tests=708` · Vitest `385` (LESSONS #109).
- Open item: verify manual HP founder ≤24 jam (`verify-manual-founder.md`).

## 10. Review (/ecc-review, 8 Des) — verdict: **MERGE**

Bukti: `docs/evidence/g8/review.json` (CEK1–CEK10, 10 pass, 3 temuan non-blokir).
Locked-area **nol** (money.ts/_post_payment/parser/vite.config/auth/main/worker);
`post_journal` **tidak diubah** — hanya dipanggil (grep diff); jurnal/RLS utuh;
secret-scan bersih; RED terbukti (pgTAP 42883 + Vitest module-missing + hazard
reversi-ganda terverifikasi); tag sebelum docs (#75); merge 8 Des ≤ 14 Des.
Temuan: F1 `LIKE 'cat[_]%'` bukan PostgreSQL → `cat\_%`; F2 assert neto arus kas
= masuk−keluar; F3 roundtrip PowerShell pada plan (kambuh #84) → dipulihkan,
LESSONS #109.

## 11. BACKLOG (di luar scope - stop condition, butuh ACC terpisah)

- **Catatan/keterangan pengeluaran tersimpan**: butuh `journal_entries.keterangan`
  (kolom baru di tabel jurnal) + `post_journal` param opsional — kolom baru di
  tabel immutable = ACC founder; desain lengkap tersimpan di sini.
- **Chips Saldo Kas/Bank di form**: butuh view saldo per akun (angka paralel
  dilarang — rules/01 §10; view baru = migrasi).
- **Bukti struk/foto pengeluaran**: butuh bucket privat + RLS + signed URL
  (pola qris-seller) = slice terpisah.
- **Perbaikan `v_rekap_harian` ke WIB** (backlog #92/#94 yang sudah ada).
- Form berulang/templating pengeluaran rutin (langganan bulanan, dsb.).
