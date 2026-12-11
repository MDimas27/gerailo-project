# Verify manual founder — G8f-2 Tahap B (sweep publik + auth + admin)

> Tag `g8f-2-production-v2` → `41f3a54` · produksi bundle `index-B_9SiOxl.js` ·
> Worker `d13d009c-…` · CI `48696964019` · **Wajib: incognito + refresh ×2**
> · lewat `app.gerailo.com`.

| # | Cek | Halaman | Harapan |
|---|---|---|---|
| V-b1 | Header toko + kartu produk | `/toko/:slug` (tanpa login) | kartu putih shadow tanpa border; nama headline-sm; chip ketersediaan = teks warna status + dot kecil (BUKAN latar pastel); strip latar biru muda halus |
| V-b2 | CTA katalog | `/toko/:slug` | "Pesan via WhatsApp" per-produk = hijau tua pill + teks putih; "Chat Toko" sama; **TANPA keranjang/angka stok/Estimasi Tiba/rating** |
| V-b3 | Halaman pembeli utama | `/t/:token` | avatar mint + nama toko; badge "Aman · tanpa login"; badge status warna; **chip kurir (J&T dll.) = mint `secondary-container` teks gelap + UPPERCASE** (desain eksak); stepper = lingkaran hijau tua dengan titik/centang putih |
| V-b4 | Masking PII | `/t/:token` | "Penerima: 0815-****-9999" tetap TERMASK; tanpa alamat penuh/HPP; "Lacak paket" link aktif bila kurir terisi |
| V-b5 | Lapor bayar & salin rekening | `/t/:token` (order menunggu bayar) | kartu instruksi putih shadow; rekening item `surface-container-low` tanpa border; tombol "Saya sudah transfer" tetap jalan (alur tidak berubah) |
| V-b6 | Auth + onboarding + admin | `/auth`, onboarding, `/admin/billing` | input rounded-xl shadow + focus terang (tanpa ring); kartu info mint; admin tetap menolak non-admin & pelanggan list tampil utk admin (guard tidak berubah); legal `/privasi` konten tetap penuh |

**Risiko visual diterima (jujur)**: halaman publik dulu warna chip dari palet
Tailwind default (emerald/amber/red) — kini teks status + dot; buyer readability
terjaga (kontras sama, layout identik).
