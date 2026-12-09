# Perbandingan berdampingan — 0026 (staging @ `e8e2491`, bundle `index-CfPJIPje.js`)

| Kolom | File | Sumber |
|---|---|---|
| BEFORE (G8d terakhir) | `before-0026-keuangan-desktop.png` / `before-0026-keuangan-hp.png` | `docs/evidence/g8d/after/` (314.539 / 288.544 B) |
| AFTER (0026) | `after/keuangan-desktop.png` / `after/keuangan-hp.png` | capture staging (364.284 / 333.946 B) |
| Desain (SSoT visual) | `perbandingan-render-desain-hp.png` + `prep-visual/render-desain-*.png` | code.html `f6f855fa` |

Delta AFTER vs BEFORE (0026):
1. Grid 2 CTA — **"Catat Masuk"** (solid primary) + "Catat Keluar".
2. Modal **Catat Uang Masuk** ala desain: hero nominal + badge "Uang Masuk (+)",
   quick chips +Rp50/100/250/500rb, 4 chip kategori (Penjualan Tunai aktif
   default), catatan + counter ≤200, caption stok (Penjualan Tunai), kartu
   sumber Kas/Bank **tanpa saldo**, tanggal WIB, Simpan Pemasukan + Batal & Kembali.
3. Chip "Pelunasan COD / DP" → **pemilih pesanan** (piutang > 0) → Catat Lunas
   via `record_payment`.
4. Riwayat masuk label fallback akun lawan ("Tambah Modal"/"Penjualan tunai"/
   "Pendapatan lain").

Masih terbuka (bukan scope 0026 — ACC):
- **Hero teal "Total Saldo"** + "Saldo: Rp" pada kartu sumber + "Dampak Saldo
  Otomatis" → **0027** (view saldo) → **G8e**.
- **"Bukti Transfer / Catatan Kas"** + lampirkan foto → **0028**.
- Warna kartu/hero + header toko di halaman laporan → **G8f** (kandidat kecil).

Verify manual founder ≤24 jam (incognito + refresh ×2 — pola #91):
1. Buka Laporan & Keuangan — CTA "Catat Masuk" tampil.
2. Catat Penjualan Tunai (contoh 65.000, Kas) → status "Pemasukan tersimpan";
   Riwayat memuat keterangan.
3. Chip Tambah Modal (tanpa catatan) → Riwayat label "Tambah Modal".
4. Chip Pelunasan COD/DP → daftar pesanan ber-sisa; pilih → "Pelunasan
   tercatat"; pesanan hilang dari daftar.
5. Modal TANPA "Saldo: Rp", "Bukti Transfer", "Dampak Saldo" (dropped).
