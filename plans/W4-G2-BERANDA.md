# W4-G2-BERANDA — PREP (dibuka 3 Des, ceiling ≤16 Des)

## Ringkasan pemahaman (PREP)

- G2 = Beranda seller belum mengikuti Stitch `beranda_operasional`
  (wajib-sebelum-pilot): tanpa hero sapaan, tanpa "Perlu Ditangani Segera",
  tanpa "Aktivitas Terkini". `home.tsx` kini: HeaderToko "Beranda" + ringkasan
  bulanan (4 angka jurnal + 4 link laporan) + kartu "Buku usaha siap" +
  "Langkah berikutnya" hardcoded.
- Struktur Stitch 5 bagian: ① hero sapaan ("Halo, Bu Rena! 👋" + subteks)
  ② pulse hari ini (Penjualan Hari Ini + Pesanan Masuk + Tunggu Bayar + Perlu
  Kirim) ③ Aksi Cepat (hero Smart Paste + Order Manual/Catat Kas/Cek Stok)
  ④ Perlu Ditangani Segera (badge jumlah + kartu tugas) ⑤ Aktivitas Terkini.
- Data tersedia: `usePrimaryBusiness` (nama usaha), `useOrders` (status,
  sudah_dibayar, total, items, payments, adaLaporanPending), hook reports
  (ringkasan jurnal bulanan existing di home.tsx:1-85).
- Divergensi mengikat dipertahankan: ikon Lucide (bukan Material Symbols),
  tanpa gambar Google, tanpa angka stok di katalog.

## Usulan scope G2 (untuk ACC founder)

1. Hero sapaan: "Halo, {nama usaha}! 👋" + subteks hari ini.
2. Pulse hari ini: Penjualan Hari Ini (pendapatan jurnal hari ini) +
   Pesanan Masuk (count hari ini) + Tunggu Bayar (Rp sisa order aktif) +
   Perlu Kirim (lunas belum SIAP_DIKIRIM).
3. Aksi Cepat: hero Smart Paste (/paste) + Order Manual (/orders/new) +
   Cek Stok (/stock). **"Catat Kas" = TOLAK** (layar G8 belum dibuat → backlog;
   G2 tidak menambah layar baru).
4. Perlu Ditangani (maks 3 + Lihat Semua → /orders): DRAFT konfirmasi;
   DP_DITERIMA tunggu pelunasan; bukti bayar DILAPORKAN perlu dikonfirmasi;
   lunas perlu ditandai SIAP_DIKIRIM.
5. Aktivitas Terkini (maks 5): order baru (Smart Paste/manual) + pembayaran
   dicatat + bukti bayar masuk — dengan waktu.
6. Ringkasan bulanan existing: KOMPRES jadi kartu kecil di bawah aktivitas
   (4 angka + link laporan tetap) — fungsi tidak dihilangkan.

## Pertanyaan gate PREP (mohon ACC)

1. ACC scope 1–6 di atas (termasuk TOLAK "Catat Kas" → backlog G8)?
2. Sapaan memakai **nama usaha** (tidak ada kolom nama pemilik) — cukup?
3. "Penjualan Hari Ini" = dari jurnal (akun pendapatan hari ini, SAK EMKM),
   bukan dari orders — setuju definisinya?
4. Metrik "Perlu Kirim" = pesanan lunas (sudah_dibayar ≥ total) yang statusnya
   masih DIKONFIRMASI/DP_DITERIMA — setuju?
5. TANPA route/layar baru & TANPA migrasi (murni home.tsx + test) — setuju?
