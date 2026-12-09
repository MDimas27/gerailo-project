# Verify manual founder — 0026 Catat Uang Masuk

> Dibuat 9 Des 2026 (produksi `6b7d137`, bundle `index-BydyC3q1.js`, Worker
> `daaca750-…`). **WAJIB incognito + refresh ×2** (pola #91 — keluhan device
> G8d/G8d-F4 terbukti dua penyebab: gap + cache).
> Acuan visual: `docs/evidence/0026/perbandingan.md` +
> `produksi/after/keuangan-hp.png`.

| # | Cek | Langkah | Harapan |
|---|---|---|---|
| V1 | CTA | Buka **Laporan & Keuangan** | Grid 2 CTA: **"Catat Masuk"** (solid) + "Catat Keluar" |
| V2 | Modal masuk | Klik "Catat Masuk" | Bottom-sheet: hero "Nominal Pemasukan" + badge "Uang Masuk (+)", quick chips +Rp50/100/250/500rb, "Kategori Pemasukan" (chip aktif Penjualan Tunai), catatan + counter, "Masuk ke Rekening Tujuan" (Kas / Bank / e-wallet), tanggal, **Simpan Pemasukan** + **Batal & Kembali** |
| V3 | Absensi (dropped) | Lihat modal | TIDAK ada "Saldo: Rp…", "Bukti Transfer", "Dampak Saldo" (0027/0028) |
| V4 | Penjualan Tunai | Isi 65.000 + catatan → Simpan | Status "Pemasukan tersimpan"; Riwayat Kas memuat **keterangan** +Rp65.000 |
| V5 | Caption stok | Chip Penjualan Tunai aktif | Teks kecil "Stok tidak terpotong — sesuaikan via menu Stok" |
| V6 | Tambah Modal | "Ubah Kategori" → chip Tambah Modal → 100.000 → Simpan | Riwayat label **"Tambah Modal"** (fallback akun lawan; tanpa keterangan) |
| V7 | P&L | Lihat Ringkasan Laba Rugi | Pendapatan bertambah oleh Penjualan Tunai/Lain-lain, **TIDAK** oleh Tambah Modal |
| V8 | Pemilih pelunasan | Chip "Pelunasan COD / DP" | Daftar pesanan ber-piutang saja (DRAFT absen); pilih → "Pelunasan tercatat"; pesanan hilang dari daftar; tidak ada tombol COD |
| V9 | Lain-lain | Chip Lain-lain + Bank → Simpan | Riwayat label **"Pendapatan lain"** +Rp… |
| V10 | Kartu Uang Masuk | Cek kartu | Termasuk semua arus kas masuk **termasuk modal (financing)** — bukan angka pendapatan (N4 SSoT v2.4) |

Catatan: jurnal produksi uji smoke PERMANEN (pola #99) — entri T13/T14 uji
dari smoke produksi tampil di Riwayat Kas (label SMOKE); aman, tidak
mempengaruhi data usaha nyata selain sebagai entri jurnal sah.

Hasil: (diisi founder ≤24 jam)
