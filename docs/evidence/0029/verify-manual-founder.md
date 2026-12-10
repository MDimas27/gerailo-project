# Verify manual founder — 0029 Tab Keuangan ala Stitch

> Dibuat 10 Des 2026 (staging lengkap; produksi menyusul — tag
> `0029-production-v1`). **WAJIB incognito + refresh ×2** (pola #91/#113) —
> service worker menyajikan bundle lama; cek juga bundle di DevTools Network
> (`index-*.js` = hash produksi di evidence T6).

**Peta yang diperiksa**: 4 tab = state di halaman yang sama (default **Arus
Kas**; reload → kembali ke Arus Kas); konten per tab sesuai peta founder;
rute laporan lama (`/reports/pnl|cashflow|receivables|daily`) tetap ada
(deep-link).

| # | Cek | Langkah | Harapan |
|---|---|---|---|
| V1 | Bar tab | Buka **Laporan & Keuangan** | 4 chip dalam kapsul abu muda (grid 4 kolom); chip aktif = putih + teks teal + bayangan; non-aktif abu |
| V2 | Default | Halaman dibuka | Tab **Arus Kas** aktif; hero saldo teal + kartu Masuk/Keluar + CTA **di bawah kartu** (bukan paling atas) |
| V3 | Switch | Klik Laba Rugi → Piutang & UMP → Rekap Harian → Arus Kas | Konten berganti tanpa pindah halaman; URL tetap `/reports/daily` |
| V4 | Tab Laba Rugi | Lihat | Hero "Laba Bersih (Setelah HPP & Biaya)" + kartu rincian (Pendapatan/HPP/Laba Kotor/Biaya/Laba Bersih) + **Paling Menguntungkan Bulan Ini** (daftar produk, "Terjual N", margin %) |
| V5 | Unduh CSV | Klik CSV di tab Laba Rugi | File CSV terunduh (Excel/Sheets rapi); angka = jurnal |
| V6 | Angka Laba Rugi | Bandingkan dengan `/reports/pnl` | Angka sama (satu sumber = jurnal); delta Σ produk vs P&L = ongkir (dinyatakan) |
| V7 | Tab Piutang & UMP | Lihat | 2 kartu (Piutang / UMP) + 4 filter chip dengan angka live + catatan pemula "UMP adalah uang muka (DP)…" |
| V8 | Filter piutang | Klik Jatuh Tempo / COD / DP Masuk | Daftar berubah; angka chip = jumlah hasil filter; CTA Tagih/Pengingat WA + Catat Lunas tetap jalan (lunas ≠ selesai) |
| V9 | Bottom-sheet riwayat | Tab Arus Kas → tap satu item riwayat | Sheet dari bawah: Kejadian/Tanggal/Akun/Keterangan (bila ada)/Nominal + tombol **Lihat bukti** (bila ada) + **Lihat pesanan** (bila ber-order); tutup via ✕ |
| V10 | Bukti 0028 | Dari sheet → Lihat bukti | Lightbox signed URL muncul (TTl 10 mnt) |
| V11 | Tab Rekap Harian | Lihat | Kartu **Tutup Kas Hari Ini** (masuk/keluar/selisih + jumlah order) + Penerimaan per Metode Bayar (Transfer/QRIS/Kas Tunai / COD — tanpa nama bank) + tombol **Kirim Rekap Tutup Kas ke WA** + Riwayat Rekap 7 hari **TANPA badge "Seimbang"** |
| V12 | Kirim Rekap WA | Klik tombol WA | WhatsApp terbuka dengan teks rekap (tanggal, Masuk/Keluar/Selisih + metode) — tanpa link/token |

**Delta jujur yang memang disengaja (bukan bug)**:
- Badge "Seimbang" dihilangkan (butuh tutup kas fisis = FITUR-BARU — backlog).
- Label metode = "Transfer" (bukan "Transfer BCA Bisnis" — pemetaan
  rekening = backlog #115-9); unit produk = "Terjual N" tanpa satuan.
- Riwayat rekap menampilkan "N order" (order dibuat hari itu — kolom
  tanggal_selesai tidak ada; desain "order selesai" = karangan).
- Ikon tetap Lucide (Material Symbols = backlog G8g).

Hasil: (diisi founder ≤24 jam)
