# ACCOUNTING-RULES.md — Aturan Mesin Jurnal (AREA PALING SUCI)

> Sumber: SSoT Bab 8 + Lampiran B. Setiap baris di sini adalah kontrak implementasi
> DAN daftar kasus uji golden. Melanggar satu baris = bug akuntansi = produk gagal.

## Prinsip mesin

1. **Double-entry wajib**: setiap kejadian bernilai uang → 1 `journal_entries` +
   baris `journal_lines` (debit/kredit) yang totalnya seimbang.
2. **Balance assertion server-side** sebelum simpan; ditolak kalau tidak seimbang.
   Klien tidak pernah menghitung/menyimpan jurnal langsung.
3. **Jurnal immutable**: tidak ada UPDATE/DELETE. Koreksi/batal = entri reversi
   (referensi ke entry asal).
4. **1 kejadian = maksimal 1 jurnal**; setiap kejadian punya template tetap,
   didefinisikan di satu tempat: `packages/supabase/migrations/0011_m4_journal_integration.sql` (`_journal_event`).
5. **Pengakuan pendapatan saat barang DIKIRIM**, bukan saat DP masuk atau tombol
   bayar diklik. DP mengendap di akun Uang Muka Pelanggan.
6. **Stok berkurang di momen pengiriman** (konsisten dengan pengakuan pendapatan).
7. **HPP = rata-rata bergerak** per produk: setiap pembelian memperbarui rata-rata;
   pengiriman mengeluarkan HPP dengan rata-rata saat itu.
8. Angka uang **integer rupiah** di seluruh sistem.

## COA minimal (19 akun — seed otomatis per usaha)

| Kode | Nama | Tipe |
|---|---|---|
| 1-1010 | Kas | Aset |
| 1-1020 | Bank / e-wallet | Aset |
| 1-1030 | Piutang usaha | Aset |
| 1-1040 | Persediaan barang | Aset |
| 2-2010 | Uang muka pelanggan | Liabilitas |
| 2-2020 | Utang supplier | Liabilitas |
| 2-2030 | Utang biaya / kurir | Liabilitas |
| 2-2040 | Utang pajak (cadangan) | Liabilitas |
| 3-3010 | Modal pemilik | Ekuitas |
| 3-3020 | Prive | Ekuitas |
| 3-3030 | Laba (tutup tahun) | Ekuitas |
| 4-4010 | Pendapatan penjualan | Pendapatan |
| 4-4020 | Pendapatan ongkir | Pendapatan |
| 5-5010 | HPP | HPP |
| 6-6010 | Beban pengiriman | Beban |
| 6-6020 | Beban bahan baku / produksi | Beban |
| 6-6030 | Beban promosi / iklan | Beban |
| 6-6040 | Beban operasional lain | Beban |
| 6-6050 | Beban platform / fee gateway | Beban |

## Template event → jurnal (kontrak + fixture)

| # | Kejadian | Debit | Kredit |
|---|---|---|---|
| T1 | DP diterima | Kas/Bank | Uang muka pelanggan |
| T2 | Barang dikirim: pendapatan | UMP (DP) + Piutang (sisa) | Pendapatan penjualan + Pendapatan ongkir |
| T3 | Barang dikirim: HPP | HPP | Persediaan |
| T4 | Pelunasan diterima | Kas/Bank | Piutang usaha |
| T5 | COD lunas saat kirim, tanpa DP | Kas/Bank (total) | Pendapatan penjualan + Pendapatan ongkir |
| T6 | COD dengan DP sebelumnya | Kas (sisa) + UMP (DP) | Pendapatan penjualan + Pendapatan ongkir |
| T7 | Ongkir ditanggung penjual | Beban pengiriman | Kas/Utang kurir |
| T8 | Pembelian stok | Persediaan | Kas/Bank atau Utang supplier |
| T9 | Beban operasional | Beban sesuai jenis | Kas/Bank |
| T10 | Prive | Prive | Kas/Bank |
| T11 | Batal pra-kirim via `cancel_order`; gagal kirim via `gagal_kirim` | Reversi jurnal order (pra: T1/T4/T7/T12; kirim: T2/T3 + T4/T5/T6/T7) | stok KELUAR dibatalkan via MASUK |
| T12 | Fee gateway/QRIS | Beban platform | Bank |
| T0 | Order draft/dikonfirmasi | — tanpa jurnal — | |

## Fixture golden utama (order Siti — WAJIB lulus sebagai test)

Order: 3 × Rp75.000 = Rp225.000; ongkir Rp15.000; total Rp240.000; DP Rp100.000
transfer; HPP Rp55.000/pcs; dikirim lalu dilunasi Rp140.000.

1. T1: Kas 100.000 / UMP 100.000
2. T2: UMP 100.000 + Piutang 140.000 / Pendapatan penjualan 225.000 + Pendapatan ongkir 15.000
3. T3: HPP 165.000 / Persediaan 165.000
4. T4: Kas 140.000 / Piutang 140.000
5. Hasil laporan: pendapatan 240.000; HPP 165.000; laba kotor 75.000; kas masuk 240.000;
   piutang & UMP kembali nol.

Fixture tambahan yang wajib ada di test suite: T5 (COD tanpa DP), T6 (COD + DP),
T7 (ongkir penjual), T11 pra-kirim (reversi `cancel_order`, tanpa stok KELUAR) dan
T11 setelah kirim (`gagal_kirim`: reversi T2/T3/T4/T5/T6/T7 + stok MASUK),
T12 (fee platform dari `p_biaya_gateway`, input manual — bukan persentase hardcode),
T10 (prive), dan pembelian stok yang mengubah rata-rata bergerak.
T8 tersedia sebagai template `_journal_event('T8')`; `record_stock_move` MASUK baru
memperbarui `products.hpp_rata_rata`, belum memposting jurnal pembelian otomatis
(akun lawan/Kas vs Utang belum menjadi input RPC). Keputusan Gate #3: saat UI jurnal
manual dibangun, qty/harga T8 DI-PREFILL dari `stock_movements` MASUK terakhir; seller
boleh mengubah, sehingga ledger dapat diverge dari stok bila T8 tidak dipost/diedit —
risiko ini wajib tampil di UI. T9 dikonfirmasi sebagai template beban operasional manual
internal (`_journal_event('T9')` → 6-6040), bukan jalur order.

## Kasus khusus yang sering salah (uji semua)

- **DP bukan pendapatan** — sampai pengiriman ia liabilitas (UMP).
- **HPP tidak boleh dobel** — 1 pengiriman = 1 baris HPP; reversi mengembalikan.
- **Snapshot HPP retur** — `gagal_kirim` memakai `harga_beli` dari movement KELUAR asli,
  bukan `products.hpp_rata_rata` saat ini, agar pembelian di antara kirim dan retur tidak
  mengubah nilai pengembalian.
- **Ongkir 3 skenario**: ditagih pembeli → Pendapatan ongkir (4-4020) + Beban
  pengiriman saat diteruskan kurir; ditanggung penjual → hanya Beban pengiriman;
  ditagih langsung kurir ke pembeli → catatan order saja, tidak masuk jurnal.
- **Batal sebelum kirim** → `cancel_order`: hanya reversi pembayaran yang sudah masuk.
- **Gagal kirim setelah kirim** → `gagal_kirim`: status `DIKIRIM→BATAL`, reversi T2/T3
  (+T4/T5/T6/T7 yang relevan), `stock_movements` MASUK pengembalian. DP T1 tetap di UMP
  sampai direfund/dicatat manual, jadi UMP `2-2010` tidak ikut net-zero.
- **Basis tanggal laporan = WIB** — view `v_rekap_harian`, `v_arus_kas`, dan
  `v_pnl_bulan` mengelompokkan `journal_lines.tanggal` memakai
  `timezone('Asia/Jakarta', jl.tanggal)` (migrasi 0038); `journal_lines.tanggal`
  tetap `timestamptz` (instan UTC) — hanya bucket tanggal/bulan laporannya WIB
  (koreksi baca historis 00:00-07:00 WIB dinyatakan di LESSONS #153).
- **Saldo awal** (bulan ke-2): wizard mengisi akun via jurnal pembuka terpisah.

## Label kepatuhan (copywriting produk)

Gunakan "laporan keuangan **mengacu SAK EMKM**" sampai validasi praktisi (bulan ke-2).
Laporan wajib SAK EMKM = posisi keuangan + laba rugi + CaLK; arus kas = fitur
manajerial, bukan bagian klaim kepatuhan.

## Work Order / Jasa & Proyek (Fase 7 — ACC Blueprint v2.9, 19 Des 2026)

> Mengamendemen **khusus modul Work Order**; aturan Order Mode (termasuk pengakuan
> pendapatan saat `DIKIRIM` pada butir 5) **tidak berubah**. Acuan lengkap:
> `docs/SSOT/Blueprint_v2.9_Amendment_WorkOrder.md`.

- **Satu mesin jurnal**: Work Order memakai mesin double-entry yang sama (bukan modul
  terpisah); jurnal tetap immutable; koreksi/batal/reversi lewat entri reversi; debit =
  kredit dijaga ganda (assertion RPC + constraint trigger DEFERRED); posting hanya via
  `post_journal`/`_journal_event` (whitelist kejadian diperluas untuk Tj1–Tj5) —
  **dilarang menyalin logika `_post_payment`**.
- **Tanpa akun COA baru**: pemetaan memakai akun existing — `5-5010` = **HPP Jasa**,
  `6-6020` = **Biaya Tenaga**, `2-2020` = **Utang Supplier**; akun lain mengikuti COA
  existing (Kas/Bank 1-1010/1-1020, Piutang usaha 1-1030, Persediaan 1-1040, UMP 2-2010,
  Pendapatan 4-4010, Beban operasional 6-6040).
- **Pengakuan pendapatan Work Order**: nilai proyek diakui sebagai omzet **HANYA saat
  status `completed` final — Owner review → `mark completed`** (teknisi dibatasi
  `in_progress → completed`; aksi final pemicu jurnal adalah Owner/Admin setelah review
  bukti). **DP bukan pendapatan** — mengendap di UMP `2-2010` sampai completion.
- **HPP Jasa** = `material_cost` + `technician_fee` (input per work order), tanpa payroll
  atau stok gudang rumit.
- **Pembayaran**: `work_payments` = satu-satunya sumber kebenaran (RPC atomik);
  `work_orders.dp_received` / `payment_status` = cache saja. Status pembayaran
  independen dari progres kerja (`unpaid`/`dp_received`/`pending`/`paid`).

| Event | Kejadian | Debit | Kredit |
|---|---|---|---|
| Tj1 | DP Diterima (Work Order) | Kas/Bank (1-1010/1-1020) | Uang Muka Pelanggan (2-2010) |
| Tj2 | Selesai & Serah Terima: Revenue (dipicu Owner `mark completed` final) | UMP (2-2010) + Piutang (1-1030) | Pendapatan Jasa (4-4010) |
| Tj3 | Selesai & Serah Terima: HPP Jasa | HPP Jasa (5-5010) | Persediaan Material (1-1040) / Biaya Tenaga (6-6020) |
| Tj4 | Pelunasan Diterima | Kas/Bank (1-1010/1-1020) | Piutang Usaha (1-1030) |
| Tj5 | Biaya Operasional (material, upah teknisi) | HPP Jasa (5-5010) / Beban Operasional (6-6040) | Kas/Bank / Utang Supplier (2-2020) |

- **Koreksi mundur dari `completed`**: jurnal Tj2/Tj3 wajib direversi (entri reversi;
  tidak pernah UPDATE/DELETE) — detail guard transisi ditetapkan technical spec.
- **Golden test wajib (di technical spec + implementasi)**: seimbang ganda untuk
  Tj1–Tj5, DP bukan pendapatan, revenue hanya saat completed final Owner, HPP jasa =
  material + upah, reversi koreksi mundur, isolasi RLS teknisi/keuangan; fixture angka
  final ditetapkan technical spec.
- **Implementasi 19 Des 2026 (migrasi 0037)**: `post_journal` **8-arg** (`p_work_order_id`
  default null; overload 7-arg di-drop), `journal_entries.work_order_id` terisi untuk
  seluruh entri `Tj*`; helper `_journal_work_event` membangun lines Tj1–Tj5 lalu memanggil
  `post_journal` (tanpa menyalin `_post_payment`); `submit_completion_proof` hanya
  menandai bukti + Tj5 biaya tambahan (status tetap `in_progress`); `mark_completed`
  Owner/Admin memposting Tj2+Tj3; `koreksi mundur` (`update_work_progress`
  `completed→in_progress`) me-reverse Tj2/Tj3 aktif via `post_journal`
  `p_reversi_dari_id` (guard `SUDAH_DIREVERSI`; Tj1 DP tetap di UMP); `record_work_payment`
  `dp`→Tj1, `payment`→Tj4 (wajib `completed`), `expense`→Tj5 (`5-5010`/`6-6040`; sumber
  `KAS`/`BANK`/`UTANG_SUPPLIER`; tanpa ubah cache). Catatan dampak view: kredit `6-6020`
  (Biaya Tenaga) menurunkan beban `v_pnl_bulan` sebesar `technician_fee` saat completion —
  view tidak diubah (keputusan ACC GATE PLAN; golden menjamin laba kotor 250.000 dari
  pendapatan 500.000 − HPP Jasa 250.000).
