# W4-G8B-KEUANGAN-ALASTITCH — Poles Keuangan ala Stitch (modal Catat Uang Keluar + kartu kas)

> dibuat 8 Des 2026 · status: **SELESAI — PRODUKSI 8 Des (tag
> `g8b-production-v1` → `d1df93a`, review MERGE)** · cycle **MURNI UI**
> (nol migrasi/RPC/RLS/enum/view/bucket; G8 = 0024 produksi tag `g8-production-v1`
> → `75cc76a` tetap satu-satunya jalur tulis jurnal) · GATE PREP+PLAN **ACC founder
> 8 Des** · merge ≤ 14 Des (soak ≥2 hari; 19 Des = checkpoint stabilisasi).
>
> **Dijalankan di bawah Ruling L1/L2 (ACC founder 8 Des):** L1 = go-live produksi
> (sudah terjadi) → MVP blueprint kanonik + design Stitch aktif wajib tuntas,
> backlog = pekerjaan sekarang; L2 = launch promosi, gate = Track D bisnis +
> security; 19 Des = checkpoint stabilisasi, bukan tenggat L2; soak ≥2 hari tetap
> praktik wajib; konsep "paska-launch" DIHAPUS; konsep "pilot" DIHAPUS (DoD #11
> diamendemen).
>
> **SSoT visual**: `design/stitch/keuangan_sederhana/code.html` +
> `design/stitch/catat_uang_keluar/code.html` (project aktif
> `9722280792257201400`; delta-map 7 Des: `480866a1`/lenTeks 2068 &
> `2faa69f1`/lenTeks 1116; **project berubah 08 Des 03:27Z** → T0 re-paritas
> wajib, refresh in-place #104). **SSoT fungsional**: blueprint v2.2 +
> `docs/API-CONTRACTS.md` §B + `rules/01`. Kontrak RPC 0024 **TIDAK berubah**.

## 0. Keputusan pengikat PREP (ACC founder 8 Des — jawaban 5 pertanyaan gate)

- **Q1 Scope gabungan "Keuangan ala Stitch"** (tetap nol DB, data existing):
  ① modal bottom-sheet catat uang keluar; ② CTA "Catat Keluar" bergaya desain
  (**panel collapsible G8 DIHAPUS**, bukan ditambah); ③ kartu Inflow/Outflow dari
  `v_arus_kas` (0015:40–54 punya kolom `masuk`/`keluar` per tanggal per akun
  1-1010/1-1020 — TERVERIFIKASI); ④ Riwayat Kas Terbaru (journal_lines kas/bank
  + `money.ts`). Sejalan Ruling L1/L2: backlog dikerjakan sekarang; satu file
  `reports-daily.tsx` tidak disentuh dua cycle berturut-turut.
- **Q1 kategori = pilihan (c): 7 chip** — 5 chip desain (🌶️ Bahan Baku,
  📦 Kemasan & Kardus, 🛵 Ongkir & Kurir, ⚡ Listrik & Gas, 🛠️ Lain-lain) +
  📣 Promosi/Iklan + 🧾 Platform/Fee; mapping 7→5 akun existing di
  `packages/shared/src/pengeluaran.ts` (Bahan Baku→6-6020, Kemasan→6-6020,
  Ongkir→6-6010, Listrik&Gas→6-6040, Lain-lain→6-6040, Promosi/Iklan→6-6030,
  Platform/Fee→6-6050) — **tanpa akun/enum baru** (HARD-RULES #2); form tetap
  mengirim `beban_kode` (kode akun) — kontrak RPC utuh.
- **Q1 DROPPED final (6 elemen) + guard absensi 6 pola di smoke (bukan 3)**:
  (1) catatan/textarea; (2) bukti struk/foto; (3) "Saldo: Rp…" kartu sumber;
  (4) hero "Total Saldo Operasional Tercatat"; (5) CTA "Catat Masuk"
  (FITUR-BARU — tak ada RPC pasangan; pembayaran masuk selalu via `record_payment`);
  (6) kalimat dampak "…memotong Kas Tunai menjadi Rp3.800.000…" (code.html:209
  — angka saldo hasil; TERVERIFIKASI; rules/01 §10).
- **Q2 Data & safety**: nol DB — grep-diff bukti di review. Rollback =
  `wrangler versions rollback` ke `71a9a81e-37bd-41d4-836d-9ae5a5a2657e`
  (versi produksi G8) + revert UI commit; jurnal/DB tak tersentuh.
- **Q3 Golden test**: RED dulu smoke modal + guard absensi 6 pola + Vitest RED
  mapping 7 chip→5 akun (+ helper quick-chip; + helper label riwayat); assert
  semantik `g8-smoke` TETAP (form kategori, Kas/Bank, jurnal T9 REST seimbang,
  negatif RPC, reversi+double, tanggal `::date`); regresi beranda + m8-t10
  sekuenrial `--workers=1`. Query Inflow/Outflow/Riwayat = read-only via
  view/tabel existing (security_invoker — RLS utuh, tanpa policy baru).
- **Q4 Bukti**: `docs/evidence/g8b/` format kanonik sejak T0 (stamp/shotDir/
  results; UNIT angka eksplisit #101/#107).
- **Q5 Titik potong bersih**: modal + CTA = **inti wajib**; Inflow/Outflow +
  Riwayat Kas = **boleh dipotong ke G8c bila sesi membengkak** — potongan
  dinyatakan eksplisit §8, bukan dipotong diam-diam.
- **N1 (pengikat, ACC GATE PLAN 8 Des)** — `labelRiwayatKas` WAJIB menangani
  reversi: entri dengan `reversi_dari_id` terisi → label **"Reversi pengeluaran"**
  (bukan "Pengeluaran", bukan kode mentah "T9"); entri ber-order →
  `orders.nomor`; entri pengeluaran polos → **"Pengeluaran"**. Kasus reversi
  WAJIB ada di Vitest T3 (data PASTI muncul di riwayat — fixture reversi G8 di
  bisnis TEST).
- **N2 (pengikat, ACC GATE PLAN 8 Des)** — tombol **"Ubah" tanggal = input date
  native** (bukan picker karangan); label tanggal "Hari Ini, <tanggal> · Pukul
  HH:MM WIB" memakai **formatter WIB yang sudah ada (pola beranda)**; kontrak C3
  tetap: tanggal lampau dikirim 12:00 WIB (05:00 UTC → `::date` tetap).
- **Stop condition tetap**: elemen desain butuh backend/kolom/bucket/view =
  berhenti, tanya founder. Larangan: roundtrip PowerShell (#84/#109 — edit
  tool saja), sentuh `post_journal`/`money.ts`/parser/worker, deploy manual.

## 1. Tujuan sesi

Halaman **Keuangan** (`/reports/daily`) tampil & berperilaku sesuai desain aktif
dalam batas scope ACC: CTA **"Catat Keluar"** bergaya desain (merah, ikon
remove) membuka **modal bottom-sheet** `rounded-t-[28px]` penuh mikrocopy Stitch
(scrim + drag handle + header + hero nominal + badge "Uang Keluar (-)" + quick
chips +Rp50/100/250/500rb + kategori chips 7 emoji + radio-card sumber dana
TANPA angka saldo + baris tanggal + Simpan/Batal) — panel collapsible G8
dihapus; kartu **Uang Masuk/Uang Keluar** (bulan berjalan, dari `v_arus_kas` +
count transaksi kas/bank) dan **Riwayat Kas Terbaru** (5 item jurnal kas/bank,
label hanya dari data nyata: `orders.nomor` / `accounts.nama`) ditambahkan di
atas tabel rekap existing. Angka jurnal/pgTAP **tidak berubah** (708); Vitest
naik 385→385+N; jurnal uji tetap permanen di bisnis TEST (pola #99).

**Kondisi staging setelah sesi**: bundel baru ter-deploy staging; CTA+modal
jalan di desktop & HP (390px); tanpa elemen 6-polak DROPPED di halaman/modal;
CI hijau; evidence `docs/evidence/g8b/` terisi sejak T0.

## 2. Konteks yang dibaca

[x] AGENTS.md (status + Ruling L1/L2)  [x] sop/HARD-RULES.md (#1–#6)
[x] LESSONS #50–#109 (khusus #84/#96/#97/#99/#101/#102/#103/#104/#107/#108/#109)
[x] plans/W4-G8-UANG-KELUAR.md (SELESAI — kontrak C1/C2/C3 + K1/K2/K3)
[x] docs/MODULES/M7-REPORTS.md + skills/m7-reports/SKILL.md (views journal-pure)
[x] docs/ACCOUNTING-RULES.md (COA 6-6010..6050, 1-1010/1-1020) + rules/01
(§4 reversi, §8 BIGINT, §10 angka-paralel, §11 label)
[x] rules/00 (§4 no-fabrication, §13/§14)  [x] docs/API-CONTRACTS.md §B
(catat_pengeluaran/reversi_pengeluaran)  [x] docs/STITCH-DESIGN.md (divergensi
mengikat)  [x] docs/ROADMAP.md (G8 B→A; dasar restrukturisasi L2 di T10)
[x] migrasi `0010:1–16` (journal_entries.order_id — label riwayat nyata) +
`0015:40–54` (v_arus_kas masuk/keluar) + `0001:179–183` (COA)  [x] kode:
`apps/web/src/routes/reports-daily.tsx` (panel G8 existing + hook arus-kas
existing), `packages/shared/src/pengeluaran.ts` (C1/C3 + schema), `hooks/
use-reports.ts` (queryKey `arus-kas` existing)  [x] mikrocopy desain
(ekstrak teks 2 code.html — chips, hero, riwayat, modal).

## 3. Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Commit | Selesai |
|---|---|---|---|---|---|
| 0 | **Re-paritas 2 layar** via MCP Stitch (`get_screen` + `download_file`): hash **FNV-1a UTF-16 code units tanpa padding + lenTeks — UNIT eksplisit** (#107/#109) vs delta-map (`480866a1`/2068, `2faa69f1`/1116) & file lokal; **bila berubah → refresh aset `design/stitch/<layar>/` in-place** (#104, bukan folder paralel) + bukti. TERSIMPAN di `docs/evidence/g8b/re-paritas.json` + klasifikasi buildable/dropped | test/docs | `docs/evidence/g8b/re-paritas.json` (+ aset bila berubah) | `g8b: T0` | [x] |
| 1 | **Audit delta read-only**: klasifikasi final tiap elemen desain (buildable / dropped-ACC / di-luar-scope-backlog) + **BEFORE capture** desktop+HP `/reports/daily` bundle saat ini (pola `scripts/capture-*.mjs`; bisnis TEST fixture existing, tanpa data baru) + evidence kanonik mulai | docs | `docs/evidence/g8b/` (klasifikasi + before/) | `g8b: T1` | [x] |
| 2 | **Smoke spec RED dulu**: perbarui `tests/g8-smoke.spec.ts` — CEK0 bundle · **selector modal belum ada → GAGAL (RED)** · guard absensi **6 pola** (RED proof = arsip kutipan code.html pola terlarang, pola #103) · assert semantik tetap (7 chip, Kas/Bank, jurnal T9 REST seimbang, negatif RPC, reversi+double, tanggal `::date`); run RED tersimpan | test | `tests/g8-smoke.spec.ts`, `docs/evidence/g8b/red-smoke.txt` | `g8b: T2` | [x] |
| 3 | **Vitest RED dulu** (`Cannot find export`): di `packages/shared/src/pengeluaran.ts` tambah `CHIP_KATEGORI_PENGELUARAN` (7 chip → kode akun existing, emoji + label) · `CHIP_QUICK` (4 bigint) · `labelRiwayatKas()` (label jujur N1: entri ber-`reversi_dari_id` → "Reversi pengeluaran"; baris ber-order → "Pesanan `<orders.nomor>`"; pengeluaran T9 polos → "Pengeluaran"; non-T9 non-order → "Jurnal kas"); `KATEGORI_PENGELUARAN` (5 akun) & schema zod **TIDAK berubah** (cermin whitelist RPC) | kode | `packages/shared/src/pengeluaran.ts` + `.test.ts`, `docs/evidence/g8b/red-vitest.txt` | `g8b: T3` | [x] |
| 4 | **Modal + CTA** (inti wajib): hapus `PanelCatatPengeluaran` collapsible → CTA "Catat Keluar" bergaya desain membuka `ModalCatatKeluar` (scrim+tap-tutup+Esc+drag handle+header titik merah+judul+subtitle+tombol tutup; hero nominal label+badge "Uang Keluar (-)"+Rp+input; quick chips 4 (tambah ke nominal, BIGINT); kategori chips 7 emoji+`check_circle` aktif; radio-card grid-2 Kas Tunai/Bank **tanpa angka saldo** (label shared, bukan "BCA Bisnis" karangan); baris tanggal (default hari ini WIB; **N2: "Ubah" = input date native**; label "Hari Ini, <tanggal> · Pukul HH:MM WIB" via **formatter WIB existing pola beranda**; lampau → 12:00 WIB C3 via `tanggalPengeluaranIso`); Simpan + "Batal & Kembali"; sukses/galat eksplisit; mutation `catat_pengeluaran` TIDAK berubah; fokus+viewport HP; tanpa 6 pola DROPPED) | UI | `apps/web/src/routes/reports-daily.tsx` | `g8b: T4` | [x] |
| 5 | **Inflow/Outflow + Riwayat Kas** (titik potong bersih): kartu Uang Masuk (Σ`masuk`) & Uang Keluar (Σ`keluar`) bulan berjalan via `useArusKas` existing + count transaksi (SELECT read-only journal_lines kas/bank bulan sama); **Riwayat Kas Terbaru** (5 item journal_lines kas/bank join `accounts`+`entries`→`orders.nomor` bila ada; chips filter Semua/Masuk/Keluar client-side; "Lihat Semua"→`/reports/cashflow`; label via `labelRiwayatKas`; uang HANYA `money.ts`); dipasang di atas tabel rekap; **bila membengkak → potong ke G8c, dinyatakan §8** | UI | `apps/web/src/routes/reports-daily.tsx` (+ hook kecil bila perlu) | `g8b: T5` | [x] |
| 6 | lint + typecheck + test + build + `check:mojibake`; CI staging hijau (catat bundle) | ops | — | (T5) | [x] |
| 7 | **Smoke staging**: `g8-smoke` (updated) PASS + regresi `beranda` + `m8-t10` **sekuenrial `--workers=1`** (#103) | ops | — | (T7) | [x] |
| 8 | **Evidence tutup + AFTER**: `retest-results.json` format kanonik + AFTER capture desktop+HP + `verify-manual-founder.md` (checklist modal M1–M7) | docs | `docs/evidence/g8b/` | `g8b: T8` | [x] |
| 9 | **ACC produksi** → `production.yml` + approval founder → smoke produksi **dua-mode** (desktop; HP best-effort #96/#97) → **tag `g8b-production-v1` SEBELUM docs (#75)** → rollback = `wrangler versions rollback` ke `71a9a81e-…` | ops | — | `g8b: T9` | [ ] |
| 10 | **Review + laporan**: `/ecc-review` (CEK1–CEK10; locked-area grep `post_journal/_post_payment/money.ts/parser/worker/vite.config/auth.tsx/main.tsx/migrations` = kosong) + `review.json` + **LESSONS #110** + **ROADMAP restrukturisasi "ROADMAP L2"** (tabel triage Track A/B/C/D + urutan + estimasi) + **SSoT changelog v2.3** (ruling L1/L2 + amendemen DoD #11 + freeze diamendemen "scope = blueprint kanonik + desain aktif") + AGENTS status + plan SELESAI | docs | AGENTS, LESSONS, ROADMAP, SSoT, plans | `g8b: T10` | [x] |

> Plan file ini dikommit bersama T0 (satu task satu commit) SETELAH GATE PLAN ACC.

## 4. Golden test matrix (ditetapkan di fase PLAN)

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| 1 | Smoke RED — modal ada | desain `catat_uang_keluar/code.html` (modal bottom-sheet; header+drag handle) | selector modal "Catat Uang Keluar" (role dialog/scrim+header) TERLIHAT; panel collapsible lama TIDAK ada lagi | run `g8-smoke` di bundle sebelum T4 → `TimeoutError` selector modal (tersimpan `red-smoke.txt`) | `tests/g8-smoke.spec.ts` |
| 2 | Guard absensi 6 pola | kutipan code.html (RED-arsip, pola #103): `Saldo: Rp4.250.000`/`Rp14.200.000` (catat:130,143); `Total Saldo Operasional Tercatat` (keuangan:59); `Catat Masuk` (keuangan:152); `Bukti Struk / Nota Belanja` (catat:172); textarea catatan `Beli cabai rawit` (catat:106); `memotong`+`Dampak Saldo` (catat:209) | di `/reports/daily` + modal TERBUKA: 6 pola `getByText` = 0 (exact/false-positive-safe) + string-check bundle negatif | arsip kutipan baris terlarang + pola guard sudah ditegakkan sejak T2 (panel lama juga bersih — bukti tidak-false-positive) | `tests/g8-smoke.spec.ts` |
| 3 | Assert semantik tetap (7 chip) | kontrak `API-CONTRACTS.md` §B + `rules/01` §4/§8 + `tanggalPengeluaranIso` (C3) | pilih chip (mis. 🛵 Ongkir→6-6010) Kas 25.000 via UI → jurnal T9 REST 2 baris seimbang akun benar; jumlah 0 → `JUMLAH_TIDAK_VALID`; beban asing → `BEBAN_TIDAK_VALID`; reversi + panggil 2× → `SUDAH_DIREVERSI`; tanggal lampau → `::date` tanggal terpilih | tetap dari cycle G8 (hijau; regresi harus tetap hijau) + negatif RPC | `tests/g8-smoke.spec.ts` |
| 4 | Vitest RED — mapping 7 chip → 5 akun | COA `0001:179–183` (5 akun BEBAN) | setiap `CHIP_KATEGORI_PENGELUARAN[*].akun` ∈ whitelist; **kelima akun terwakili**; zod schema tetap menolak kode di luar 5 akun | `CHIP_KATEGORI_PENGELUARAN is not exported` (tersimpan `red-vitest.txt`) | `packages/shared/src/pengeluaran.test.ts` |
| 5 | Vitest — quick chips | desain `+Rp50.000/+Rp100.000/+Rp250.000/+Rp500.000` (code.html) | `CHIP_QUICK` = 4 bigint [50.000,100.000,250.000,500.000]; penambahan ke nominal tetap bigint (tanpa `Number()`, money.ts) | not exported (RED bersama #4) | `packages/shared/src/pengeluaran.test.ts` |
| 6 | Vitest — label riwayat jujur + **N1 reversi** | `0010:6` (journal_entries.order_id) + `0010:7` (`reversi_dari_id`) + `orders.nomor` (0003/0017) + COA `accounts.nama` | baris ber-order → `Pesanan ORD-…`; **entri ber-`reversi_dari_id` → "Reversi pengeluaran"** (bukan "Pengeluaran"/"T9"); pengeluaran T9 polos → "Pengeluaran"; non-T9 non-order → "Jurnal kas"; tanpa teks karangan | not exported (RED bersama #4) | `packages/shared/src/pengeluaran.test.ts` |
| 7 | Regresi — beranda + m8-t10 | bundle staging/produksi; bisnis TEST fixture | kedua suite PASS; jurnal pengeluaran tidak mengganggu beranda/laporan/settings | suite existing hijau — gagal = blokir | `tests/beranda-smoke.spec.ts`, `tests/m8-t10-smoke.spec.ts` |
| 8 | Kanonik CI | HARD-RULES #5 + #101 | pgTAP **`Files=24, Tests=708` tetap** (nol DB; db-tests tetap jalan) + Vitest **385+N** dari log CI + `check:mojibake` hijau | guard CI permanen | CI |

**Test pendukung (negatif/edge)**: nominal kosong/0 → galat eksplisit tanpa
submit; tanggal lampau → 05:00 UTC (C3, assert CEK5 existing); double-reversi
(CEK4 existing); read-only RLS: REST `v_arus_kas` + `journal_lines` kas/bank
dengan JWT bisnis TEST HANYA mengembalikan data TEST (security_invoker; pgTAP
0015 sudah menutup — tidak ada test DB baru); viewport HP: modal terbuka &
tombol ≥44px (CEK6 existing diperluas).

## 5. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Suci — UI inti (satu penulis) | model utama | `apps/web/src/routes/reports-daily.tsx` | serial | T2 RED tersimpan; T3 hijau |
| Aman — shared/logika | model utama | `packages/shared/src/pengeluaran.ts` (+`.test.ts`) | serial per file | Vitest RED dulu |
| Aman — smoke/evidence | model utama | `tests/g8-smoke.spec.ts`, `docs/evidence/g8b/` | paralel dengan docs | spec RED sejak T2 |
| Dokumentasi | model utama | `plans/…`, `docs/ROADMAP.md`, AGENTS/LESSONS, SSoT changelog | paralel | — |
| **NOL lane** | — | `packages/supabase/migrations/*`, `post_journal`, `_post_payment`, parser, `money.ts`, worker, `vite.config.ts`, `auth.tsx`, `main.tsx`, AppShell/routing, jenis kejadian T1–T12 | — | dilarang |

> Nol migrasi → tanpa `gen types`; tanpa perubahan `packages/supabase/types/db.ts`.

## 6. Definition of Done

- [ ] pgTAP **`Files=24, Tests=708` tetap** hijau (bukti nol-DB dari log CI)
- [ ] Vitest **385+N** hijau (N riil dari log CI; dicatat LESSONS #110 — #5)
- [ ] RED terbukti: smoke selector modal (`red-smoke.txt`) + Vitest export (`red-vitest.txt`) tersimpan
- [ ] Guard absensi 6 pola di smoke + string-check bundle
- [ ] Smoke staging: g8-smoke + beranda + m8-t10 hijau (`--workers=1`, unit dtk dicatat)
- [ ] Smoke produksi dua-mode pasca-tag (#96/#97; unit dtk dicatat)
- [ ] Verify manual founder ≤24 jam (checklist modal M1–M7)
- [ ] `/ecc-review` MERGE (locked-area grep = kosong; money/RPC tidak berubah)
- [ ] Evidence `docs/evidence/g8b/` kanonik: re-paritas, klasifikasi, RED, smoke staging+produksi, BEFORE/AFTER desktop+HP, `verify-manual-founder.md`, `review.json`
- [ ] ROADMAP "L2" + SSoT changelog **v2.3** + LESSONS **#110** + AGENTS status
- [ ] Tag `g8b-production-v1` SEBELUM docs (#75); merge ≤ 14 Des (soak ≥2 hari)

## 7. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Panel lama diganti merusak smoke existing | T2 update spec dengan assert semantik dipertahankan; RED tersimpan; assert angka jurnal tidak berubah |
| Desain berubah lagi sejak 03:27Z | T0 re-paritas wajib; bila berubah → refresh in-place + sesuaikan mikrocopy T4; bukti hash |
| Modal aksesibilitas/fokus di HP | scrim-tap + Esc + tombol tutup ≥44px; fokus ke input saat buka; smoke viewport HP; tanpa `main.tsx`/router |
| Count transaksi journal_lines berat | index existing `(business_id, account_id, tanggal)`; rentang bulan berjalan saja; bila berat → potong count (dinyatakan §8) |
| Label riwayat karangan | `labelRiwayatKas` golden-test — hanya `orders.nomor`/`accounts.nama`; desain ("Lunasis QRIS", nama pelanggan) tidak dipakai tanpa sumber |
| Flake CI infra (Docker/port) #79/#107 | rerun `--failed`; log UTF-16 → UTF-8 via node |
| Roundtrip PowerShell #84/#109 | edit file HANYA via edit tool; cek mojibake baris `+` sebelum commit |
| Sesi membengkak | titik potong bersih: Inflow/Outflow + Riwayat → G8c (dinyatakan §8, tidak diam-diam) |

**Rollback**: `wrangler versions rollback` ke **`71a9a81e-37bd-41d4-836d-9ae5a5a2657e`**
(versi produksi G8) + revert UI commit(s); DB/jurnal tak tersentuh (forward-only,
tanpa migrasi); bundle kembali `index-BVpMZDqv.js`. Tag menunjuk SHA yang
ter-deploy.

**Timeline**: tanpa tanggal (Rule Refresh + L1/L2); merge ≤ 14 Des (soak ≥2
hari); 19 Des = checkpoint stabilisasi.

## 8. Deviasi dari plan (diisi saat berjalan, dengan alasan)

- (pra-isi, **sadar**) Titik potong bersih ACC founder: T5 = Inflow/Outflow +
  Riwayat Kas **boleh dipotong ke G8c** bila sesi membengkak — potongan wajib
  dicatat di sini + evidence; modal + CTA tidak boleh dipotong.
- (pra-isi) Mikrocopy T4 mengikuti desain dalam batas data nyata: "BCA Bisnis"
  diganti label shared "Bank / e-wallet" (nama bank spesifik = karangan); link
  "Ubah Kategori" dibuang (7 chip langsung tampil); "Pukul HH:MM WIB" hanya
  bila memakai waktu nyata `now()`.
- (pra-isi) Elemen desain lain di luar scope 4-item (Ringkasan Laba Rugi, quick
  period chips, seksi Piutang & UMP + Catat Lunas, hero saldo) **TIDAK
  dikerjakan** — daftar di §9; bukan DROPPED stop-condition (semuanya
  buildable nanti), hanya di luar ACC scope G8b.

## 9. Hasil produksi (T9, 8 Des)

- Tag **`g8b-production-v1` → `d1df93a`** (SEBELUM docs, #75).
- CI `47991604521` (quality + deploy-production + approval founder) — **nol
  migrasi** (DB "up to date"; 0024 G8 tidak disentuh); bundle
  `index-DlGpRoIj.js`; Worker `f6f30d9e-e05d-4c7e-a6b0-179560716e9a`; rollback
  `71a9a81e-37bd-41d4-836d-9ae5a5a2657e`.
- Smoke produksi (fixture `TEST-UI-mxcohejx`): **g8b PASS 14,3 dtk** CEK0–CEK8
  (modal 7 chip, absensi 6 pola bocor=0, jurnal T9 25.000 6-6010/1-1010,
  reversi+double 400, tanggal lampau ::date, inflow/outflow UI=REST
  530.000/225.000, riwayat 5 item label jujur) · beranda 6,4 dtk · m8-t10 14,3 dtk.
- Staging: g8b PASS 12,6 dtk (UI=REST 910.000/390.000) + regresi 6,6/16,8;
  bundle `index-DWoCj0F3.js` (CI `47988254078` + `47990427898` + `47991106225`).
- Angka kanonik: **pgTAP `Files=24, Tests=708` TETAP** · **Vitest `385→393`**
  (+8; dicatat LESSONS #110).
- Temuan smoke → fix: bottom-nav AppShell z-50 menutupi tombol Simpan →
  overlay modal `z-[60]` + `pb-8` (`ce15af4`).

## 10. Review (/ecc-review, 8 Des) — verdict: **MERGE**

Bukti: `docs/evidence/g8b/review.json` (CEK1–CEK10, 10 pass, 3 temuan
non-blokir). Locked-area **nol** (`git diff --name-only` 2b63355..HEAD: hanya
reports-daily/use-reports/pengeluaran/test/plan/evidence); `money.ts`,
`post_journal`, RPC 0024, worker, migrasi TIDAK disentuh; jurnal/RLS utuh;
secret-scan bersih; RED terbukti (smoke CTA + Vitest export); guard absensi
6 pola 0 bocor di staging+produksi; N1 reversi label teruji unit + smoke;
tag sebelum docs (#75); merge 8 Des ≤ 14 Des.

Temuan: F1 bottom-nav z-50 vs modal (fixed `z-[60]`); F2 action Playwright
tanpa timeout → semua action smoke diberi timeout 15s; F3 patch node one-liner
via PowerShell kena quoting → edit tool; label T9 direkonsiliasi N1.

## 11. BACKLOG (temuan sesi ini yang di luar scope)

- **G8c kandidat** (data existing, nol migrasi): Ringkasan Laba Rugi (bulan ini)
  di Keuangan; quick period chips (Bulan Ini/7 Hari/Hari Ini/Pilih Tanggal);
  seksi Piutang & UMP di Keuangan + CTA "Catat Lunas" (wiring `record_payment`)
  + "Tagih via WA"/"Kirim Pengingat".
- **Butuh ACC terpisah (stop condition)**: CTA "Catat Masuk" (FITUR-BARU — RPC
  pasangan tak ada); hero "Total Saldo Operasional Tercatat" + "Saldo: Rp…"
  kartu sumber + kalimat dampak (butuh view saldo baru = migrasi); catatan/
  keterangan pengeluaran tersimpan (kolom `journal_entries.keterangan` + param
  `post_journal`); bukti struk/foto (bucket privat); tombol UI "Batalkan
  pengeluaran" (RPC reversi sudah ada).
- Backlog lama tetap: perbaikan `v_rekap_harian` ke WIB; label sub-laporan
  highlight parent di AppShell (F4 #88).
