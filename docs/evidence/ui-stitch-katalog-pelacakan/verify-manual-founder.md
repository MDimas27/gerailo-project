# VERIFY MANUAL FOUNDER — UI-STITCH-2 (2 layar publik) · ≤24 jam

> Pola Modul 1: founder memverifikasi di HP sungguhan; hasil (screenshot) masuk
> folder ini. Tidak memblokir ACC produksi jika founder memberi ACC eksplisit,
> tetapi wajib selesai sebelum pilot 17 Des (gate pra-pilot).

## Persiapan (2 menit)

1. Buka produksi `https://app.gerailo.com` di **Chrome HP** (incognito bila perlu;
   SW cache tidak relevan untuk halaman publik baru).
2. Seller: pastikan usaha uji punya **slug katalog** + minimal 1 produk
   `Tampil di katalog` + **kontak toko** + **rekening aktif**
   (Pengaturan → Identitas toko / Rekening pembayaran).
3. Salin link katalog `/toko/<slug>` dan link transaksi `/t/<token>` (dari
   detail pesanan → Share/ Salin link).

## Checklist layar KATALOG (`/toko/:slug`)

- [ ] CEK-K1 Header: logo/ inisial + nama toko + lokasi singkat + bio tampil rapi.
- [ ] CEK-K2 Tombol **Chat Toko** membuka WhatsApp dengan pesan pembuka.
- [ ] CEK-K3 Grid produk 2 kolom di HP; foto tampil (bila ada); kartu rapi.
- [ ] CEK-K4 Harga promo tampil + harga lama dicoret.
- [ ] CEK-K5 Chip ketersediaan tampil **TANPA angka stok** (Tersedia/Menipis/Habis).
- [ ] CEK-K6 **TIDAK ada** rating, "terjual N", keranjang "Item dipilih", badge "Terlaris".
- [ ] CEK-K7 **Pesan via WhatsApp** per produk → teks berisi "Pesanan dari katalog,
      Produk, Qty, Sumber link" → tempel ke Smart Paste seller → draft order.
- [ ] CEK-K8 Footer "Katalog diterbitkan melalui Gerailo." + link legal.

## Checklist layar PELACAKAN (`/t/:token`)

- [ ] CEK-P1 Header toko + badge "Aman · tanpa login".
- [ ] CEK-P2 Sapaan + nomor pesanan + tanggal; tombol Perbarui status + Cetak/Simpan PDF.
- [ ] CEK-P3 "Status terkini" + stepper 5 tahap sesuai status order (centang/titik + detail).
- [ ] CEK-P4 Kartu rekening + tombol **Salin nomor** (clipboard asli di HP).
- [ ] CEK-P5 Panel DP (total/DP dibayar/sisa/jatuh tempo) tampil hanya bila ada sisa.
- [ ] CEK-P6 Kartu Pengiriman (kurir + resi + Lacak paket) hanya setelah dikirim.
- [ ] CEK-P7 **TIDAK ada** "Estimasi Tiba"/tanggal karangan.
- [ ] CEK-P8 **TIDAK ada** telepon/alamat penuh pembeli (masking).
- [ ] CEK-P9 CTA "Tanya / konfirmasi ke toko via WhatsApp" membuka WA terisi nomor+nominal.
- [ ] CEK-P10 Print native menghasilkan PDF rapi (print CSS).

## Bukti

Simpan screenshot tiap CEK sebagai `CEK-K<n>-<slug>.png` / `CEK-P<n>-<slug>.png`
di folder ini dan tambahkan baris hasil ke `retest-results.json` (format README).
