AUDIT DELTA — UI-STITCH-2 (7 Des 2026, Task 1, read-only)
Stitch = SSoT visual; blueprint (docs/UI-UX + rules/00) = SSoT fungsional. Setiap elemen
diklasifikasi: POLES (diimplementasi) / GAP-LOGIC (butuh logika baru -> backlog, freeze)
/ TOLAK-ATAU-C (dilarang/putusan gate) / OMIT (klaim tanpa sumber data).

=== KATALOG: design/stitch/katalog_produk_publik/code.html -> apps/web/src/routes/katalog-toko.tsx

| Elemen Stitch | Klasifikasi | Keputusan |
|---|---|---|
| Header toko: logo 16 rounded-xl, nama, lokasi, bio, tombol Chat Toko | POLES | DIPAKAI (logo 14->16; kartu sudah ada) |
| Verified badge + "Buka • Respon Cepat" | OMIT | klaim tanpa sumber data (prinsip "tanpa karangan") |
| Badge ekspedisi (SiCepat/J&T/Paxel) | OMIT | tidak ada data kurir di store_profiles |
| Quick action "Salin Link" | OMIT | jalur share/QR sudah di sisi seller (Slice B) |
| Search bar + category filter chips | GAP-LOGIC | butuh state/filter baru -> BACKLOG B (freeze) |
| Banner promo "Garansi Segar..." | OMIT | konten karangan |
| Rating 4.9 + "(120+ terjual)" | TOLAK | STITCH-DESIGN divergensi (rating TOLAK; terjual = P2) |
| Angka stok "Ready Stock: 48 pcs" / "Tersisa 8" | TOLAK | rules/00 §14 (chip status saja) |
| Badge "Terlaris" | OMIT | klaim tanpa data penjualan |
| Kartu: strip bawah chip ketersediaan + CTA ringkas | POLES | DIPAKAI (strip border-t, CTA h-8) |
| Harga promo dicoret + nominal tabular | POLES | sudah ada; dipertegas (text-base) |
| Grid produk 2 kolom mobile | KONFLIK-DOK | UI-UX §9.2 "grid 2 kolom mobile" MENANG atas list 1 kolom Stitch (dipertahankan) |
| Bottom bar keranjang "N Item dipilih" | TOLAK | putusan gate B (logika baru; backlog) |
| Footer "Katalog diterbitkan melalui Gerailo." + legal | POLES | sudah ada; dipertahankan |

=== PELACAKAN: design/stitch/pelacakan_pesanan_pembeli/code.html -> apps/web/src/routes/transaction.tsx

| Elemen Stitch | Klasifikasi | Keputusan |
|---|---|---|
| Header toko + badge "Aman" | POLES | sudah ada (badge "Aman · tanpa login") |
| "Pesanan Aktif" chip + verified/"Toko Resmi" | OMIT | klaim/duplikasi status |
| Kartu sambutan "Terima kasih berbelanja" + nomor + tanggal | POLES | DIPAKAI (sapaan generik, tanpa nama pembeli — PII) |
| "Status terkini" + label besar + chip kurir | POLES | DIPAKAI (tahapAktif + chip kurir saat pengiriman) |
| Banner "Estimasi Tiba di Alamat" | TOLAK | putusan gate C (FITUR-BARU; tanpa sumber ETA) -> DIHILANGKAN |
| Stepper vertikal (centang/titik + detail per tahap) | POLES | sudah ada (tahapanBuyer kanonik, LESSONS #80) |
| Rincian pembayaran total/dibayar/sisa + kotak pelunasan | POLES | sudah ada (panel DP warning + baris angka) |
| Kartu rekening + tombol Salin + toast | POLES | sudah ada (SalinRekening); toast = microcopy tombol |
| Daftar barang + foto item | OMIT | payload publik tidak memuat foto item; menambah foto = perubahan API -> stop condition, tidak dilakukan |
| Tombol "Tanya/konfirmasi via WhatsApp" | POLES | sudah ada; teks TIDAK diubah (jalur beli) |
| Footer powered-by | POLES | sudah ada |

Kesimpulan: nol elemen memblokir; semua yang diimplementasi = presentasi.
Stop condition tidak terpicu (tidak ada kebutuhan backend/enum/FITUR-BARU).
