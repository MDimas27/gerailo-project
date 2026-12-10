# W4-0029 — Tab Keuangan ala Stitch (4 tab state + 3 layar baru + view laba produk)

> W4-0029-TAB-KEUANGAN.md · dibuat oleh /ecc-plan pada 10 Des 2026 · status:
> **SELESAI — PRODUKSI 10 Des** (tag `0029-production-v1` → `e421529`, review
> MERGE; CI `48465512645` + approval founder; bundle `index-HU4gIvm-.js`;
> Worker `f03603f6-29e8-42ad-8ea3-6be3a243da04`; rollback `cff9f179-…`) ·
> GATE PREP **ACC founder 10 Des (Q1–Q5 + 4 ruling)** · GATE PLAN **ACC final
> + N1 re-ship / N2 routing / N3 WIB diterapkan** · kanonik **pgTAP `Files=29,
> Tests=879` · Vitest `491`** · smoke staging 42/42 + produksi 42/42 · regresi
> 5/5 keduanya · merge ≤ 14 Des (soak ≥2 hari) · checkpoint 19 Des tetap.

## Tujuan sesi

Halaman Keuangan `/reports/daily` dibangun ulang sesuai desain Stitch:
**4 tab state** di halaman yang sama (Arus Kas · Laba Rugi · Piutang & UMP ·
Rekap Harian — grid-cols-4, chip aktif `bg-surface text-primary font-semibold
shadow-sm`, default **Arus Kas**, state TIDAK persisten) dengan konten per tab
sesuai peta founder. Tab Laba Rugi butuh **view baru `v_laba_produk_bulan`**
(migrasi 0029 — additive, satu-satunya perubahan DB) untuk "Paling Menguntungkan
Bulan Ini"; sisanya = data existing. Riwayat kas jadi clickable (bottom-sheet
detail); urutan CTA pindah ke bawah kartu Masuk/Keluar; badge "Seimbang"
DIHILANGKAN (ruling Q5-i). Staging setelah sesi: halaman Keuangan = 4 tab ala
desain eksak (angka tetap = REST/fixture), pgTAP `Files=29`, Vitest +N, smoke
g8 hijau + regresi lengkap; rute laporan lama tetap ada (deep-link).

## Konteks yang dibaca

[x] AGENTS.md (PROSES WAJIB + status) [x] sop/HARD-RULES.md
[x] LESSONS-LEARNED #50–#117 [x] rules/00 (§13–§14 — publik tetap beku) +
rules/01 (§1 core posting, §4 HPP, §10 laporan=view, §11 label SAK EMKM)
[x] docs/MODULES/M7-REPORTS.md [x] docs/DATA-MODEL.md (§Views, order_items,
stock_movements, orders, journal_entries.order_id/kejadian) [x]
docs/ACCOUNTING-RULES.md (COA + fixture Siti) [x] docs/API-CONTRACTS.md
(tanpa RPC baru — cek saja) [x] docs/STITCH-DESIGN.md (SSoT visual; ikon =
Lucide; Material Symbols = N1 G8g) [x] docs/evidence/0029/prep-visual/
(parity 4/4 + mikrocopy + DOM tab) [x] migrations/0015 (pola view) + 0012
(gagal_kirim: KELUAR qty negatif, harga_beli snapshot, MASUK retur order_id;
**hpp_rata_rata=0 → TANPA movement**) + 0003 (orders/order_items kolom) [x]
tests/0027 (pola pgTAP jwt.claims + RPC fixture) [x] hooks/use-reports.ts
(useKasRentangWib WIB + rumus akun) [x] routes/reports-daily.tsx (2.105 baris,
LaporanShell, chips, modal) [x] packages/shared (money.ts, schemas/reports.ts
`jenisExportSchema` pnl, kurir/wa-update) [x] scripts/ekspor-0029.mjs +
render-desain-0029.mjs

## Keputusan GATE PREP (ACC founder 10 Des — mengikat)

1. **Q1**: ACC — elemen BARU struktur tab wajib token desain EKSAK dari
   code.html (`surface-container-low`, `bg-surface`, `text-primary`, skala
   label); yang ditunda ke G8f-2 HANYA polish elemen lama di luar struktur
   tab. Struktur tab = **rebuild layout**, bukan poles kosmetik.
2. **Q2**: ACC view `v_laba_produk_bulan` sebagai laporan view sah
   (perluasan §Views — per-produk tak bisa dari journal_lines; T3 tidak
   menyimpan product_id) **dengan syarat pengakuan eksak & pgTAP-tested**:
   pendapatan HANYA order yang pernah DIKIRIM dengan pengakuan aktif; order
   gagal-kirim/retur (MASUK pengembalian) TIDAK dihitung; BATAL pra-kirim
   tidak dihitung; HPP = **snapshot `harga_beli` movement KELUAR**
   (HARD-RULES §4 — bukan rata-rata bergerak); layanan tanpa movement = HPP 0
   (ship_order tidak membuat movement bila hpp_rata_rata = 0 — bukti 0012);
   security_invoker + grants + lintas usaha 0 + dicatat DATA-MODEL §Views.
3. **Q3**: ACC + tambah fixture filter edge pgTAP: order terkirim dihitung,
   gagal-kirim tidak, BATAL tidak (**assert eksak tiga skenario** — risiko
   akuntansi terbesar view ini).
4. **Q4**: ACC bukti lengkap; fixture dari Siti (240.000/165.000/75.000) +
   T1–T3.
5. **Q5**: (i) **Badge "Seimbang" DIHILANGKAN v1** ("selisih kas seimbang"
   butuh tutup kas fisis = FITUR-BARU; dinyatakan deviasi + backlog); label
   unit → **"Terjual 12"** tanpa kolom satuan ✓. (ii) **Ruling struktur**:
   pecah komponen per tab — **file baru di folder routes** `tab-arus-kas.tsx`
   / `tab-laba-rugi.tsx` / `tab-piutang-ump.tsx` / `tab-rekap-harian.tsx`,
   BUKAN menumpuk 2.105 baris; `LaporanShell`/komponen shared tetap tak
   disentuh. (iii) Stop condition ✓.

## Keputusan GATE PLAN (verdict arsitek 10 Des — 3 ruling)

1. **N1 (re-ship / HPP dobel — WAJIB diputuskan)**: order gagal-kirim lalu
   dikirim ulang = 2 movement `KELUAR` + 1 `MASUK` retur. Definisi Σ(−qty ×
   harga_beli) menghitung HPP dobel padahal `order_items` qty sekali → laba
   per produk meleset diam-diam. **Ruling: HPP per produk = `oi.qty` ×
   `harga_beli` dari movement `KELUAR` TERAKHIR per (order, produk)** — bukan
   Σ semua KELUAR; **fixture re-ship di pgTAP** (assert eksak); dilarang
   meninggalkan kasus ini tanpa test.
2. **N2 (routing GLM penuh — butuh ketukan founder)**: `sop/MODEL-ROUTING.md`
   menetapkan implementasi UI = DeepSeek; agent meminta GLM penuh demi
   konsistensi satu-penulis pada rebuild besar. Arsiktek **merekomendasikan
   ACC** (satu penulis = lebih aman untuk refactor 2.105 baris; kualitas GLM
   terbukti 0025–0028), tetapi routing = ruling founder → **menunggu ketukan
   founder sebelum T1**; putusan dinyatakan di §Lane setelah ACC.
3. **N3 (utang penyatuan WIB)**: view baru memakai bulan WIB, `v_pnl_bulan`
   masih UTC → dua laporan bisa selisih di boundary bulan (dideklarasikan
   ✓); backlog: `v_pnl_bulan → WIB` (Track B) agar akhirnya konsisten —
   dicatat di BACKLOG + ROADMAP saat T7.

## Kontrak view `v_laba_produk_bulan` (migrasi 0029 — additive)

- Kolom: `business_id, bulan (YYYY-MM WIB dari tanggal T2 aktif), product_id,
  nama_produk, qty (Σ oi.qty), pendapatan (Σ qty×harga_satuan), hpp, laba`.
- Basis order = **status ∈ ('DIKIRIM','SELESAI')** (pernah DIKIRIM dan tidak
  gagal/batal) **DAN** retur tersaring secara movement: TIDAK ada movement
  `MASUK` (pengembalian) dengan `order_id` yang sama, **ATAU** ada movement
  `KELUAR` yang dibuat SETELAH `MASUK` retur terakhir (**kasus re-ship N1 —
  dikirim ulang tetap dihitung**); gagal-kirim tersaring **meski status
  dipaksa DIKIRIM** (guard movement, bukan status saja) — memenuhi Q2+Q3+N1.
- Tanggal pengakuan = `journal_entries.kejadian='T2'` **aktif** (TANPA
  `reversi_dari_id` menunjuknya) per order — pengakuan pendapatan saat
  barang DIKIRIM (M7 doc §36); bulan = `to_char(tanggal at time zone
  'Asia/Jakarta', 'YYYY-MM')` — selaras chips WIB (delta vs `v_pnl_bulan`
  UTC dinyatakan jujur; utang WIB Track B tidak melebar).
- HPP per (order, product) = **`oi.qty` × `harga_beli` dari movement `KELUAR`
  TERAKHIR** per (order, produk) (urut `created_at DESC, id DESC` — determinis;
  **BUKAN Σ semua KELUAR — anti HPP dobel re-ship, ruling N1**); snapshot
  `harga_beli` = HPP rata-rata saat pengiriman paling akhir (semangat
  HARD-RULES §4); tanpa movement (layanan/hpp 0) = HPP 0.
- `security_invoker = on` + `revoke all from public, anon` + `grant select to
  authenticated, service_role` (pola 0015) — tanpa RPC/tabel/kolom baru.
- Σ pendapatan produk = **subtotal items** (tanpa ongkir — ongkir tidak
  beraerasi ke produk); kartu P&L tetap `v_pnl_bulan` (pendapatan jurnal
  termasuk ongkir) — selisih Σ-ongkir dinyatakan jujur di evidence.
- Penjualan tunai T14 (0026, tanpa order_id) TIDAK masuk view (view = alur
  order) — dinyatakan.

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 0 | STEP 0 (paritas 4/4 EKSAK + 3 layar ekspor in-place + mikrocopy + DOM tab + 8 PNG) | riset+evidence | `docs/evidence/0029/prep-visual/` · `scripts/ekspor-0029.mjs` · `scripts/render-desain-0029.mjs` · `design/stitch/tab_*/code.html` | [x] |
| 1 | **T1 migrasi 0029** — pgTAP `tests/0029_laba_produk_test.sql` DITULIS & DIJALANKAN MERAH dulu (`42P02` RED probe vs DB lokal; bukti log) → migrasi `packages/supabase/migrations/0029_laba_produk_bulan.sql` (SQL §Kontrak) → HIJAU (`1..58` 0 not ok — plan dikoreksi 30→58; temuan RED: unique index 0011:9 = P9a/P9b) → `supabase gen types` (`packages/supabase/types/db.ts` — commit bersama) + **DATA-MODEL §Views** (+ SSoT rujukan) di commit SAMA (#98) | migrasi+test | migrations/0029 · tests/0029_*.sql · types/db.ts · docs/DATA-MODEL.md | [x] |
| 2 | **T2 helper RED-first** — Vitest MERAH (`Cannot find module`) → implement 3 helper shared baru di `apps/web/src/lib/`: `laba-produk.ts` (margin % guard pendapatan ≤0 → null, label "Terjual N" tanpa unit), `piutang-filter.ts` (`saringPiutang`: SEMUA/JATUH TEMPO/COD/DP_MASUK + count live), `rekap-harian.ts` (`groupingRekapWib` 7 hari dari baris kas WIB neto reversi + per metode bayar mapping kanal→label jujur "Transfer"/"Kas Tunai / COD"/"QRIS"/"Lainnya" — TANPA "BCA Bisnis", backlog #115-9; `formatRekapWa` template teks nol PII/token) → HIJAU | kode+test | apps/web/src/lib/{laba-produk,piutang-filter,rekap-harian}.ts + test | [x] |
| 3 | **T3 smoke RED (anti-overtake #115-1)** — CEK30+ DITULIS & DIJALANKAN vs bundle **pra-0029 yang live** (CEK0 bukti + log tersimpan) SEBELUM T4 di-push: FAIL struktur tab (tanpa bar tab / konten Laba Rugi) | test | tests/g8-smoke.spec.ts (CEK30–CEK39) · docs/evidence/0029/red-run/ | [x] |
| 4 | **T4 UI rebuild** — `reports-daily.tsx` dipecah: 4 file tab baru di `apps/web/src/routes/` (ruling Q5-ii) + rewire halaman (bar tab grid-cols-4 ala desain; default Arus Kas; state tanpa persisten; konten per tab: Arus Kas = hero+cards+CTA **di bawah kartu**+riwayat clickable **bottom-sheet** (detail: kejadian/tanggal/akun/keterangan/nominal + lightbox bukti bila ada + "Lihat pesanan" bila ber-order); Laba Rugi = kartu v_pnl_bulan rincian + margin + **daftar produk teruntung dari v_laba_produk_bulan** + Unduh CSV `/api/export/pnl`; Piutang = 2 kartu + filter + daftar + catatan pemula + CTA record_payment/WA; Rekap = Tutup Kas hari ini WIB + per metode bayar + Kirim Rekap ke WA + riwayat 7 hari **tanpa badge Seimbang**) — token desain EKSAK code.html (Q1); `check:mojibake` hijau; build + typecheck | UI | reports-daily.tsx + tab-*.tsx ×4 + tests/g8-smoke.spec.ts (CEK30+ HIJAU) | [x] |
| 5 | **T5 staging** — CI hijau 4/4 (quality+db-tests+migrate+deploy; pgTAP `Files=29` dari log) + smoke g8 staging penuh (CEK0–CEK39) + regresi `--workers=1` (beranda/m8-t10/katalog/M8 suite) + BEFORE/AFTER capture + evidence | ops | docs/evidence/0029/staging/ | [x] |
| 6 | **T6 produksi** — `gh workflow run Production` + ACC founder → migrasi 0029 ter-apply → smoke produksi (g8 + regresi) → **tag `0029-production-v1` SEBELUM docs** → provenance (CI, bundle, Worker Version ID, rollback) | ops | tag + docs/evidence/0029/produksi/ | [x] |
| 7 | **T7 review + laporan** — /ecc-review CEK1–CEK10 (area terlarang = `git diff --name-only`) + LESSONS #118 (angka pgTAP BARU dicatat #5) + **SSoT changelog v2.6** + AGENTS + ROADMAP + plan SELESAI + verify-manual-founder V1–V12 | docs | docs/evidence/0029/review.json · LESSONS · SSoT · AGENTS · ROADMAP | [x] |

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

Fixture sumber = `docs/ACCOUNTING-RULES.md` (fixture Siti T1–T3: ongkir 15.000,
DP 50.000; produk 2× Sosis @75.000; HPP 165.000... angka aliran) + M7 doc
§36 (pendapatan saat DIKIRIM) + HARD-RULES §4 (snapshot HPP) + ruling Q2/Q3.
Angka pgTAP fixture DIBANGUN via RPC nyata (pola G8c-7): `create_business` →
`create_product` → `create_manual_order` → `confirm_order` → `mark_ready` →
`ship_order` → `receive_order` / `record_payment` / `gagal_kirim` — DILARANG
INSERT langsung `journal_*` (rules/01 §1). Satu-satunya penulisan langsung
fixture test = movement `KELUAR` kedua + `UPDATE orders.status` untuk SIMULASI
re-ship (P9 — tabel non-jurnal, konteks test lokal; tidak pernah dipakai di
runtime UI).

| # | Test | Fixture (sumber dok) | Assert | RED proof | File |
|---|---|---|---|---|---|
| P1 | RED probe view | ruling Q2 (kontrak §Kontrak) | sebelum migrasi: query `v_laba_produk_bulan` gagal `42P02` | RED = log run lokal (docker psql) pra-migrasi | tests/0029 |
| P2 | view + invoker + grants | pola 0015 (0015_m7:93-100) | `has_view` + `security_invoker=true` (reloptions string) + authenticated SELECT ✓ + anon SELECT ✗ + service_role ✓ | P1 | tests/0029 |
| P3 | order terkirim dihitung | Siti T1–T3 (ACC 0027-2: pendapatan saat DIKIRIM; HARD §4) | order SELESAI: baris produk — qty=2, pendapatan=150000 (2×75.000), hpp=60000 (= oi.qty 2 × harga_beli movement KELUAR TERAKHIR 30.000 — N1), laba=90000, bulan=YYYY-MM WIB T2 | P1 | tests/0029 |
| P4 | layanan HPP 0 | ruling Q2 + bukti 0012 (`if hpp_rata_rata > 0`) | produk hpp_rata_rata=0 (tanpa movement): baris ADA, hpp=0, laba=pendapatan | P1 | tests/0029 |
| P5 | gagal-kirim TIDAK dihitung | ruling Q3 + gagal_kirim 0012 (BATAL + MASUK retur) | setelah `gagal_kirim`: baris order itu NOL (jumlah baris view turun eksak) **+ simulasi status dipaksa DIKIRIM (UPDATE fixture test) TETAP tersaring** — guard movement, bukan status saja (phrase arsitek) | P1 | tests/0029 |
| P6 | BATAL pra-kirim TIDAK dihitung | ruling Q3 + cancel_order pra-kirim | order BATAL (tanpa movement): NOL baris | P1 | tests/0029 |
| P7 | lintas usaha 0 (RLS) | rules/00 §5 + DATA-MODEL §Views | jwt usaha B → `is((select count(*)),0)` — security_invoker mengikuti RLS | P1 | tests/0029 |
| P8 | angka kumulatif 2 order 2 bulan | fixture Siti (2 order beda tanggal T2) | 2 baris produk/2 bulan; Σ pendapatan/hpp/laba = Σ fixture; kolom bulan eksak per tanggal T2 WIB | P1 | tests/0029 |
| P9 | **re-ship anti-HPP-dobel (N1)** | ruling N1 + **temuan RED**: unique index `stock_movements_keluar_order_produk_key` (`0011:9` — KELUAR unik per (order, product)) | **P9a**: INSERT movement `KELUAR` kedua untuk (order, produk) sama → `throws_ok 23505` (HPP dobel **mustahil struktural** — jalur "nyatakan keterbatasan + assert eksplisit" per ruling); **P9b**: order_reship (gagal-kirim → retur) dengan status dipaksa DIKIRIM → **0 baris** (guard movement retur-terakhir); kontrak view tetap KELUAR TERAKHIR × qty (future-proof) | P1 | tests/0029 |
| V1 | RED helper module | ruling Q5 + peta tab | Vitest MERAH `Cannot find module './laba-produk.js'/'./piutang-filter.js'/'./rekap-harian.js'` | run log | lib *.test.ts |
| V2 | `saringPiutang` 4 filter | desain tab_piutang_ump (mikrocopy §3c prep) | SEMUA=3; JATUH TEMPO=1 (due_date lewat, belum lunas); COD = metode_bayar array includes COD; DP_MASUK = uang_muka>0; count live mengikuti filter | V1 | piutang-filter.test.ts |
| V3 | `groupingRekapWib` | pola G8c `useKasRentangWib` (#111: Σ journal_lines WIB neto) | 7 hari WIB; neto reversi (debit−kredit per baris); order selesai count per hari; selisih masuk−keluar | V1 | rekap-harian.test.ts |
| V4 | per metode bayar mapping | kanal payments (DATA-MODEL enum: MANUAL/COD/QRIS/VA/E_WALLET/MIDTRANS/LAINNYA) | MANUAL→"Transfer"; COD→"Kas Tunai / COD"; QRIS→"QRIS"; lainnya→"Lainnya" — TANPA nama bank (backlog #115-9, dinyatakan) | V1 | rekap-harian.test.ts |
| V5 | `formatRekapWa` | pola wa-update.ts (nol PII/token) | teks berisi tanggal + masuk/keluar/selisih + metode; TANPA token/nomor/PII; uang via money.ts | V1 | rekap-harian.test.ts |
| V6 | margin guard | pola G8d N3 (pendapatan ≤0 → hidden) | margin % = laba/pendapatan (BigInt); pendapatan 0 → null (chip disembunyikan); label "Terjual N" tanpa unit | V1 | laba-produk.test.ts |
| C30 | bar tab desain eksak (computed) | code.html tab_laba_rugi (STEP 0 §3a) | container `rgb(237,244,255)` surface-container-low; chip aktif `bg-surface` + color `rgb(0,92,85)` + fontWeight 600; non-aktif `rgb(102,112,133)` text-secondary; 4 chip; grid-cols-4 | C30 vs bundle pra-0029 (T3) | g8-smoke |
| C31 | tab state + default | putusan founder (a) | default Arus Kas aktif saat buka; klik chip → konten berganti (aktif berpindah); state TIDAK persisten setelah reload | C30 (T3) | g8-smoke |
| C32 | angka tab = REST | CEK7 pola (angka bukan karangan) | Laba Rugi: Laba Bersih/Margin/pendapatan = `v_pnl_bulan` REST eksak via data-nilai; daftar produk = `v_laba_produk_bulan` REST (nama+qty+pendapatan+laba); Piutang/UMP = `v_piutang_ump` REST | C30 (T3) | g8-smoke |
| C33 | filter tab Piutang | desain `Semua (3)/Jatuh Tempo (1)/COD / Bayar Nanti/DP Masuk` | klik filter → daftar berubah + count; CTA Catat Lunas memanggil record_payment (lunas ≠ selesai — status tetap per 0013); CTA WA = href tautan | C30 (T3) | g8-smoke |
| C34 | bottom-sheet riwayat | usulan founder (b) + pola modal z-[60] (#110-1) | tap item riwayat → sheet: kejadian/tanggal/akun/keterangan/nominal + bukti lightbox bila ada + "Lihat pesanan" bila ber-order | C30 (T3) | g8-smoke |
| C35 | Rekap Harian + kirim WA | desain §3d + putusan founder | Tutup Kas hari ini = REST eksak (rentang WIB); per metode bayar = REST; "Kirim Rekap ke WA" = href wa.me dengan teks formatRekapWa; riwayat 7 hari = REST; **badge Seimbang ABSEN** (guard absensi) | C30 (T3) | g8-smoke |
| C36 | Unduh CSV Laba Rugi | jenisExportSchema `pnl` (schemas/reports.ts) | tombol Unduh → href `/api/export/pnl?bulan=...` (auth); CSV = existing | C30 (T3) | g8-smoke |
| C37 | urutan CTA baru | founder (c) + desain keuangan_sederhana | hero → kartu Masuk/Keluar → baris CTA (DOM order: CTA SETELAH kartu) | C30 (T3) | g8-smoke |
| C38 | regresi tab Arus Kas | G8b/G8c/G8d/0025-0028 fitur tetap | modal Catat Keluar/Masuk + bukti (LightboxBukti) + saldo + Dampak + chips periode masih jalan di tab Arus Kas | — (regresi) | g8-smoke |

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| DB (migrasi+pgTAP+types+DATA-MODEL) | GLM 5.3 Flash (penulis tunggal) | migrations/0029, tests/0029, types/db.ts, docs/DATA-MODEL.md §Views | SERIAL (T1) | RED `42P02` → HIJAU + regresi penuh |
| Helper lib | GLM 5.3 Flash | apps/web/src/lib/{laba-produk,piutang-filter,rekap-harian}.ts (+test) | SERIAL (T2, setelah T1) | Vitest RED→HIJAU |
| Smoke RED | GLM 5.3 Flash | tests/g8-smoke.spec.ts (CEK30+) | SERIAL (T3, antara T2 dan T4) | log run + CEK0 bundle |
| UI rebuild | GLM 5.3 Flash | reports-daily.tsx + routes/tab-*.tsx ×4 | SERIAL (T4, setelah RED) | computed HIJAU + build |
| Evidence/docs | GLM 5.3 Flash | docs/evidence/0029/*, LESSONS, SSoT, AGENTS, ROADMAP, plan | paralel-aman | review |

Satu penulis semua lane (seri tunggal) — routing model **putusan N2 = ACC
founder 10 Des: routing GLM penuh untuk semua lane 0029** (satu penulis =
lebih aman untuk refactor 2.105 baris; arsitek merekomendasikan ACC; kualitas
GLM terbukti 0025–0028). `sop/MODEL-ROUTING.md` tetap untuk sesi lain; deviasi
ini sesi-spesifik dan dicatat di LESSONS saat T7.

## Test pendukung

- **Regresi penuh pgTAP** (suite lama ikut jalan — angka baru `Files=29`;
  #112-2: test yang mengunci angka lama diperbarui bila terkena).
- **Regresi smoke** `--workers=1`: g8 (CEK0–39) + beranda + m8-t10 + katalog
  22 CEK + M8 suite (kuitansi/buyer/p1/t10) — pola #103-5.
- **Guard absensi**: badge "Seimbang" ABSEN (ruling Q5-i); label "BCA Bisnis"
  ABSEN (backlog #115-9); angka stok/HPP TIDAK tampil di halaman buyer
  (regresi katalog tetap).
- **Edge**: order multi-produk + layanan campur (HPP campur); qty 1; pendapatan
  0 produk (laba negatif tampil jujur); bukti hilang di bottom-sheet (pesan
  jujur, bukan broken image — pola 0028 N3).
- `check:mojibake` hijau; `git diff --check`; typecheck + build hijau.

## Definition of Done

- [ ] pgTAP **`Files=29`** (regresi penuh 821 + baru; dari log CI — dicatat
      LESSONS #5) · Vitest **463 + N** (RED dulu).
- [ ] RED terbukti MERAH dulu di TIGA lapis: pgTAP `42P02` (log lokal),
      Vitest (module missing), smoke CEK30 vs bundle pra-0029 SEBELUM T4 push
      (#115-1; bukti CEK0 + log).
- [ ] Smoke g8 staging **CEK0–CEK39 hijau** + regresi lengkap + produksi.
- [ ] `check:mojibake` hijau; lint/typecheck/build hijau; `git diff --name-only`
      area terlarang = kosong (jurnal/_post_payment/money/parser/worker/
      vite.config/auth/main/routing/enum — view SQL = satu-satunya DB).
- [ ] DATA-MODEL §Views + SSoT changelog v2.6 commit terkait (#98).
- [ ] Tag `0029-production-v1` → SHA ter-deploy SEBELUM docs (#75); merge
      ≤14 Des; provenance (CI run, bundle hash, Worker Version ID, rollback).
- [ ] Verify manual founder ≤24 jam (incognito + refresh ×2; V1–V12).
- [ ] Review MERGE; evidence kanonik `docs/evidence/0029/` sejak T0 (#101).
- [ ] Status AGENTS + LESSONS #118 + ROADMAP diperbarui.

## Risiko & mitigasi + rollback

| Risiko | Mitigasi |
|---|---|
| Salah pengakuan laba produk (risiko akuntansi terbesar — Q3+N1) | pgTAP 4 skenario eksak (P3/P5/P6/**P9 re-ship anti-HPP-dobel**) + HPP snapshot via KELUAR TERAKHIR (P3) + lintas usaha (P7); view TANPA mutasi data |
| Rebuild halaman 2.105 baris merusak fitur G8b–0028 | ruling Q5-ii pecah per tab; smoke C38 regresi tab Arus Kas; LaporanShell/shared tak disentuh; bottom-sheet overlay `z-[60]` di atas nav (#110-1) |
| Angka UI ≠ DB (karangan) | C32 assert REST eksak via `data-nilai` (bigint, NaN→null — #111-5) |
| RED-overtake | T3 vs bundle pra-0029 live SEBELUM T4 (bukti CEK0 + log) |
| Month boundary WIB vs UTC | bulan = WIB (`at time zone 'Asia/Jakarta'`) dinyatakan; delta vs v_pnl_bulan UTC ditulis jujur |
| HPP campur (produk + layanan 1 order) | fixture P4 multi-item; layanan = tanpa movement (bukti 0012) |
| getComputedStyle kebab-case / oklab alpha (#117-4) | helper konversi + assert prefix untuk alpha modifier |
| Fixtur memutasi jurnal uji permanen | pola #99-6: fixture usaha uji sendiri; assert before/after bila menumpang lintas-run (#116-7) |
| Mojibake (#84) | edit tool saja + `check:mojibake` |
| **Rollback** | DB: view SAJA additive → `drop view public.v_laba_produk_bulan;` aman (tanpa dependen); Worker = `wrangler versions rollback` ke versi pra-0029; UI = git revert commit T4; migrasi forward-only (tanpa down-migration) |

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **T1 — RED menemukan unique index `0011:9`**: fixture P9 awal (INSERT
  movement `KELUAR` kedua untuk re-ship) GAGAL `23505` —
  `stock_movements_keluar_order_produk_key` menegakkan **satu KELUAR per
  (order, product)**; re-ship dengan KELUAR kedua **mustahil struktural** →
  HPP dobel dijaga DB (lebih kuat dari pick terakhir di view). P9
  direalisasikan: P9a `throws_ok 23505` + P9b guard retur-terakhir pada
  order_reship (status dipaksa DIKIRIM → 0 baris). Kontrak view tetap
  "harga_beli KELUAR TERAKHIR × oi.qty" (future-proof). Dinyatakan di plan
  §matrix + DATA-MODEL.
- **T1 — plan(30) → plan(58)**: miscount awal (28 `lives_ok` + 30 assert);
  koreksi sebelum commit, run final `1..58` 0 not ok (bukti
  `docs/evidence/0029/hijau-pgtap/`).
- **T1b — lint CI** (`html`/import tak terpakai di skrip STEP 0) — rerun
  hijau.
- **T2b/T2c — lint + tsc strict** pada file test baru (`hariIniWib`,
  guard `noUncheckedIndexedAccess`) — rerun hijau.
- **T4b–T4m — lima temuan smoke besar** (semua dinyatakan + fix RED-first
  bila testable): (1) attr kontrak `data-sheet-riwayat` + bulan view
  `YYYY-MM` + CEK30 sisi aktif + CEK33 `data-angka`; (2) **filter embed
  PostgREST tidak menyaring parent** → guard klien kode (RED
  90000n/65000n; shape `accounts.kode`); (3) reload + expect.poll (stale
  #111-4); (4) **paginasi PGRST 1000** (data 1.282 baris) di kasRows/orderRows;
  (5) **scope business_id** SEMUA REST pembanding (multi-usaha) + CEK8
  `limit=200`→`1000` (211 baris) + urutan jwt/idUsaha.
- **Spec N2 (dinyatakan)**: helper `bukaTab0029` + navigasi tab pada
  CEK7b/7c/8/9/11/12 — panel MOUNTED-hidden; `gotoKeuangan` cache-buster
  (CF edge cache #96).

## Hasil produksi (T6, 10 Des)

- Tag **`0029-production-v1` → `e421529`** (SEBELUM docs, #75).
- CI `48465512645` (Production; approval founder); **migrasi `0029`
  ter-apply** (view SAJA — additive; drop view = rollback DB aman);
  bundle `index-HU4gIvm-.js`; Worker `f03603f6-29e8-42ad-8ea3-6be3a243da04`;
  rollback Worker `cff9f179` (G8f-1); health OK.
- Smoke produksi: **42/42 PASS** (CEK0 bundle fresh; CEK30–37 computed/REST
  eksak: Laba Bersih 1.747.024; Rekap masuk 435.000/keluar 50.000; Seimbang
  ABSEN) + regresi **5/5 suite (56,6 dtk)**.
- Angka kanonik: **pgTAP `Files=29, Tests=879`** (CI `48461471640`; regresi
  penuh 821+58) · **Vitest `491`** (Production quality).

## Review (/ecc-review, 10 Des) — verdict: **MERGE**

Bukti: `docs/evidence/0029/review.json` (CEK1–CEK10, 10 pass, 5 temuan
non-blokir F1–F5). Area terlarang **nol** (`git diff 2738ec2..e421529
--name-only` pola eksplisit kosong); N1–N3 ditegakkan; tag sebelum docs;
mask PII; soak ≤14 Des (produksi 10 Des ≥2 hari sebelum 14 Des ✓).

## BACKLOG (temuan sesi ini yang di luar scope — tanpa ACC tidak dibuka)

- **Badge "Seimbang" / Tutup kas fisis** (ruling Q5-i): butuh penghitungan kas
  fisik = FITUR-BARU — ROADMAP L2 Track B/C.
- **Pemetaan rekening** (`bank_accounts` → label "Transfer BCA Bisnis" +
  saldo per metode): backlog #115-9 yang sudah ada.
- Kolom satuan produk ("12 proyek" vs "Terjual 12") — FITUR-BARU bila
  dikehendaki.
- Perbaikan `v_rekap_harian` + **`v_pnl_bulan` → WIB (N3)** (Track B) — tab
  Rekap 0029 + view baru memakai grouping WIB, view lama belum diubah
  (forward-only); sampai disatukan, dua laporan bisa selisih di boundary
  bulan (dideklarasikan).
- G8f-2 sweep halaman lain + G8g ikon (pasca-checkpoint 19 Des).
- Utang "42 order selesai" pada desain = angka jumlah order per rentang
  (data: count orders selesai) — pastikan sumber = REST, bukan angka desain.
