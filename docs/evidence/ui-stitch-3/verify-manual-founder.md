# VERIFY MANUAL FOUNDER — UI-STITCH-3 (4 layar seller + 2 layar publik) · ≤24 jam

> Founder memverifikasi di HP sungguhan; screenshot hasil masuk folder ini.
> Tidak memblokir ACC produksi jika founder memberi ACC eksplisit, tetapi wajib
> selesai sebelum pilot 17 Des (gate pra-pilot).

## Persiapan
Login sebagai seller uji di staging/produksi (akun TEST-UI-* atau akun sendiri);
buka aplikasi dari homescreen (standalone).

## Checklist Beranda (`/`)
- [ ] B1 Chip hijau "Buka · {jenis usaha}" tampil di atas sapaan.
- [ ] B2 Kartu "Penjualan Hari Ini" bergaya (badge "dari jurnal · WIB") + 3 kartu kecil (Pesanan Masuk/Tunggu Bayar/Perlu Kirim).
- [ ] B3 Aksi Cepat: Smart Paste besar + Order Manual + Cek Stok berfungsi.
- [ ] B4 Perlu Ditangani + Aktivitas + Ringkasan bulanan tampil rapi.
- [ ] B5 **TIDAK ada** badge notifikasi berangka / menu Jadwal Jasa / Catat Kas (belum ada sumber data / backlog).

## Checklist Produk & Stok (`/products`)
- [ ] P1 Ringkasan (Produk aktif/Stok aman/Menipis/Habis) benar vs data.
- [ ] P2 Chip stok per produk **berwarna** (hijau/amber/merah) sesuai saldo.
- [ ] P3 Thumbnail foto, harga, badge "Tampil di katalog" tampil.
- [ ] P4 Tambah produk + edit + catat stok jalan (tidak berubah).

## Checklist Pengaturan (`/settings`)
- [ ] S1 Kartu profil (inisial + nama toko + status katalog) tampil di atas.
- [ ] S2 Label seksi "Profil usaha", "Identitas toko", "Rekening pembayaran", "QRIS toko", "Langganan" TIDAK berubah.
- [ ] S3 Simpan identitas toko → halaman pembeli ikut berubah.

## Checklist Keuangan (`/reports/daily`)
- [ ] K1 Tab Arus Kas / Laba Rugi / Piutang & UMP / Rekap Harian tampil; tab aktif "Rekap Harian".
- [ ] K2 Tabel rekap harian + unduh CSV + cetak PDF tetap jalan.
- [ ] K3 Angka = REST/formatter money.ts (tanpa NaN/Rp ganda).

## Checklist publik (ulang cepat, ≤2 menit)
- [ ] Pub1 `/toko/<slug>`: header/bio/WA per produk; tanpa angka stok/rating/keranjang.
- [ ] Pub2 `/t/<token>`: stepper + rekening salin + tanpa "Estimasi".

## Bukti
Simpan screenshot `CEK-<kode>.png` di folder ini + tambah baris hasil ke
`retest-results.json` (format README evidence).
