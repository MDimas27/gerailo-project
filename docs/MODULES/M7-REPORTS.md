# M7 — Laporan & Export

## Status
- **SELESAI PRODUKSI 28 Nov 2026** (tag `m7-production-v1` → `f6e1be6`): pgTAP
  `Files=15, Tests=475`; Vitest 158; CI produksi `46111829074` 4/4, migrasi `0015`
  ter-apply, Worker Version `3b4e9c52-6013-4ef5-bd36-e41c79cbbabb`, bundle
  `index-q9tXteDE.js`; smoke HP `e8c955c3` staging 9/9 + produksi 10/10 (dashboard =
  REST JWT, rekap per-akun, Σ CSV = kartu persediaan, PII masked, print PDF);
  timing 90,4 ms @ ~80k journal_lines; evidence `docs/evidence/m7/` +
  `docs/evidence/m7/production/`.
- Urutan deviasi (ACC): M7 sebelum M6 (`docs/ROADMAP.md`, LESSONS #69).

## Tujuan & nilai
Lima laporan yang BISA DIPERCAYA karena semuanya SQL views atas journal_lines —
tidak ada angka paralel. Export CSV/PDF untuk akuntan/pembeli potensial.

## Laporan MVP (tepat 5)
1. **Rekap harian**: penjualan, kas masuk, estimasi laba kotor hari itu.
2. **Laba rugi bulanan** (akrual sederhana): pendapatan (4-40xx) − HPP (5-5010) − beban (6-60xx).
3. **Arus kas metode langsung**: masuk/keluar per kategori kas (1-1010/1-1020).
4. **Piutang & UMP**: daftar order belum lunas + saldo uang muka menggantung.
5. **Dashboard beranda**: 4 angka — penjualan bulan ini, laba kotor bulan ini,
   kas tersedia, pesanan belum lunas.

## Halaman & data
- Routes: `/` (dashboard), `/reports/daily`, `/reports/pnl`, `/reports/cashflow`,
  `/reports/receivables`; tombol export di tiap laporan.
- Data: query views `v_rekap_harian`, `v_pnl_bulan`, `v_arus_kas`, `v_piutang_ump`
  via supabase-js (views `security_invoker` → RLS otomatis; `docs/DATA-MODEL.md` §Views).
- Export CSV: route Worker `GET /api/export/:jenis?bulan=YYYY-MM` (streaming, RFC-4180
  + BOM UTF-8, auth JWT; `jenis` = `rekap-harian`/`pnl`/`arus-kas`/`piutang-ump`/
  `persediaan`; kode `apps/worker/src/routes/export.ts`). PDF: cetak dari browser
  (window.print + CSS cetak) untuk MVP — render PDF server = ADR terpisah jika
  benar-benar dibutuhkan.

## Aturan khusus
- NERACA & CaLK BUKAN MVP (bulan ke-2, SSoT 6.2) — jangan tampilkan setengah jadi.
- Laba rugi akrual sederhana: pendapatan saat DIKIRIM (bukan kas); beban saat dibuat.
- Arus kas = metode langsung dari jurnal kas; posisi keuangan menunggu bulan ke-2.
- Label copywriting: "mengacu SAK EMKM" (rules/01 §11).
- Basis tanggal/bulan view laporan (rekap harian, arus kas, laba rugi) = **WIB**
  (`Asia/Jakarta`) sejak migrasi 0038 — kolom `tanggal`/`bulan` view dan export CSV
  mengikuti WIB (sebelumnya UTC; koreksi baca LESSONS #153). `v_piutang_ump` per order.
- Performa: index journal_lines (business_id, account_id, tanggal); BIGINT → string
  di klien diformat via `money.ts`.

## Golden tests
- Laba rugi dari fixture Siti (bulan penuh) = pendapatan 240.000, HPP 165.000, laba 75.000.
- Arus kas = kas masuk 240.000; tidak ada item non-kas di arus kas.
- Piutang: order dikirim belum lunas muncul; setelah pelunasan hilang.
- Export CSV dibuka di Excel tanpa angka rusak (BOM + kutip); RLS: laporan A ≠ data
  usaha B.

## DoD
5 laporan + export jalan di HP; cocok dengan fixture; performa oke; RLS; status
diperbarui.

## Urutan build
W3 terakhir (butuh M4+M5). Rekap harian boleh mulai saat M4 selesai.
