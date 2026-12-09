# Verify manual founder — 0028 Bukti Transfer / Struk

> Dibuat 9 Des 2026 (produksi `2f685d0`, bundle `index-Ddn4PWy6.js`, Worker
> `f8bf3e1b-…`). **WAJIB incognito + refresh ×2** (pola #91/#113).
> Acuan visual: `docs/evidence/0028/perbandingan.md` + `prep-visual/
> seksi-bukti-*.png` + `produksi/after/keuangan-hp.png`.

| # | Cek | Langkah | Harapan |
|---|---|---|---|
| V1 | Seksi keluar | Buka **Laporan & Keuangan** → **Catat Keluar** → scroll ke bawah | Seksi **"Bukti Struk / Nota Belanja"** + badge **"Opsional"** + tombol **"Foto Nota Baru"** / "Kamera / Galeri" — posisi Tanggal → **Bukti** → Dampak → Simpan |
| V2 | Pilih foto | Klik tombol → pilih JPG/PNG/WEBP ≤1 MB | Kartu preview muncul (thumbnail + nama file + ukuran KB + ✕) di kanan tombol |
| V3 | Simpan + bukti | Isi nominal 25.000 → **Simpan Pengeluaran** | Toast "Pengeluaran & bukti tersimpan…"; di **Riwayat Kas** item terbaru punya chip **"Bukti terlampir"** |
| V4 | Lightbox | Klik chip | Overlay muncul dengan **foto bukti** (signed URL privat 10 menit) + tombol **Hapus Bukti** |
| V5 | Hapus bukti (N2) | Klik **Hapus Bukti** | Lightbox tutup; chip **hilang** dari item riwayat; buka ulang lightbox via item lain = tetap bekerja |
| V6 | Tanpa bukti (Opsional) | Catat keluar TANPA pilih foto → Simpan | Toast "Pengeluaran tersimpan…" (tanpa "& bukti"); entry tetap sah; **tanpa** chip |
| V7 | File besar | Pilih foto >1 MB | Pesan **"Maksimal 1 MB"** (jujur; tidak tersimpan) |
| V8 | Tipe salah | Pilih file .gif/.pdf | Pesan **"Format harus JPG, PNG, atau WEBP"** |
| V9 | Seksi masuk | Buka **Catat Masuk** → scroll | Seksi **"Bukti Transfer / Catatan Kas"** + **"Opsional"** + tombol **"Lampirkan Foto Bukti Transfer"**; pilih foto → preview pola keluar |
| V10 | Simpan masuk + bukti | Isi 65.000 (Lain-lain) → Simpan | Toast "Pemasukan & bukti tersimpan…"; chip "Bukti terlampir" di riwayat |
| V11 | Bukan halaman publik | Buka halaman pembeli (`/t/…`) + katalog (`/toko/…`) | **TIDAK ada** seksi/chip/foto bukti di manapun (privat seller) |
| V12 | Nama file (N1) | (opsional, via DB) Cek `journal_bukti.bukti_path` | Nama file = UUID `.jpg/.png/.webp` — **nama asli dari perangkat tidak pernah tersimpan** |

Catatan: lampiran = tabel terpisah `journal_bukti` — menghapus bukti **TIDAK
pernah mengubah jurnal** (immutable utuh; HARD-RULES #1).

Hasil: (diisi founder ≤24 jam)
