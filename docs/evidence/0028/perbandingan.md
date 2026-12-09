# Perbandingan berdampingan — 0028 (staging @ `593f044`, bundle `index-PZy6VK-j.js`)

| Kolom | File | Sumber |
|---|---|---|
| BEFORE (0027 terakhir) | `docs/evidence/0027/after/keuangan-desktop.png` / `keuangan-hp.png` | capture staging 0027 (402.907 / 367.487 B) |
| AFTER (0028) | `after/keuangan-desktop.png` / `after/keuangan-hp.png` | capture staging (501.795 / 457.055 B) |
| Desain (SSoT visual) | `docs/evidence/0028/prep-visual/seksi-bukti-*.png` + `konteks-*.png` | code.html arsip (keluar 222aae5f / masuk f6f855fa) |

Delta AFTER vs BEFORE (0028):
1. **Seksi "Bukti Struk / Nota Belanja" + "Opsional"** di modal Catat Keluar —
   posisi persis desain (setelah "Tanggal & Waktu Transaksi", sebelum "Dampak
   Saldo Otomatis").
2. **Seksi "Bukti Transfer / Catatan Kas" + "Opsional"** di modal Catat Masuk —
   posisi sama.
3. **Chip "Bukti terlampir"** di item Riwayat Kas → lightbox (signed URL
   privat 10 mnt) + tombol Hapus Bukti.
4. BUKAN di halaman publik — bukti hanya milik seller (Q3c; C26 0 bocor).

Deviasi mikro dinyatakan (§8, ACC):
- State kosong modal keluar = tombol tunggal "Foto Nota Baru / Kamera /
  Galeri" (desain hanya menggambar state terisi grid 2 kolom); state terisi =
  grid 2 kolom sesuai desain.
- Preview pending memakai ukuran KB (bukan "1.2 MB" ilustrasi desain) dan
  badge "Terlampir" hanya di chip riwayat setelah tersimpan (jujur).
- Modal masuk state terisi = preview-card satu kartu (ACC Q1 — pola keluar;
  desain hanya menggambar state kosong).

Masih terbuka (bukan scope 0028): lampir bukti pasca-simpan (chip tambah
kemudian) = backlog; verify manual founder ≤24 jam (incognito + refresh ×2).
