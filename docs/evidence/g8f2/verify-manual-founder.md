# Verify manual founder — G8f-2 Tahap A (sweep halaman seller)

> Tag `g8f-2-production-v1` → `15a113d` · produksi bundle `index-B9llGoe-.js` ·
> Worker `39034d25-…` · CI `48498848924` · **Wajib: incognito + refresh ×2**
> (cache PWA device — pola #91/#113) · lewat `app.gerailo.com`.

| # | Cek | Halaman | Harapan |
|---|---|---|---|
| V1 | Hero + kartu Penjualan Hari Ini | Beranda | kartu putih shadow halus (tanpa border); angka besar tegas (currency 24px/700); label kecil abu #667085 (BUKAN hijau keabu); chip "dari jurnal · WIB" |
| V2 | CTA Smart Paste | Beranda | kartu hijau `primary-container` dengan judul putih + subteks + **tombol putih "Tempel Chat Sekarang"** (teks hijau tua); Order Manual & Cek Stok = chip abu surface-container |
| V3 | Badge angka + heading seksi | Beranda | badge merah dengan angka putih; heading "Perlu Ditangani Segera"/"Aksi Cepat"/"Aktivitas Terkini" 15px tegas |
| V4 | Tab kelompok pekerjaan | Pesanan | tab pill rounded-full; aktif = hijau tua `primary-container` + count chip; nonaktif = putih shadow + teks abu gelap on-surface-variant |
| V5 | Kartu pesanan | Pesanan | kartu putih shadow (tanpa border); baris item latar `surface-container-low`; badge Lunas = teks HIJAU polos (bukan pill mint); "DP masuk" hijau; "Sisa" oranye |
| V6 | Detail pesanan | Orders/detail | stepper 5 tahap (dot aktif/selesai hijau tua, pending abu); kartu pelanggan avatar mint; CTA sekunder chip abu |
| V7 | Chip stok | Produk | chip "Stok: N" = putih dengan dot warna status (hijau/amber/merah sesuai kondisi — BUKAN latar pastel palet default); 4 kartu ringkasan angka warna status |
| V8 | Form produk + stok | Produk/form, Stock | input rounded-xl shadow tanpa border; alert status-danger/10; CTA sekunder chip abu |
| V9 | Kartu profil + langganan | Pengaturan | kartu profil putih shadow; chip paket = hijau tua `primary-container` teks putih; input shadow focus terang; TANPA elemen baru (kuota AI/Mode Operasional dsb. tidak muncul) |
| V10 | Smart Paste + konfirmasi | /paste | kartu "Hasil deteksi" latar mint sekunder; textarea di kotak abu muda (`bg-background`) yang terang saat fokus; pelanggan daftar/detail = pola bersama |

**Risiko visual diterima (jujur)**: nilai token lama sudah dipetakan sejak G8f-1
(ink/primary) sehingga perubahan paling terasa = lapisan surface-container,
shadow menggantikan border, skala label, chip status; halaman laporan lama
(`/reports/*`) & publik belum di-sweep (Tahap B/C).
