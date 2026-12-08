# VERIFY MANUAL FOUNDER — G8b Keuangan ala Stitch · ≤24 jam

> Founder memverifikasi di HP sungguhan; screenshot hasil masuk folder ini
> (`CEK-<n>.png`). Lokasi: **Keuangan → Rekap Harian** (`/reports/daily`).
> Pengganti checklist lama: verify W3 (tautan WA) & panel G8 digantikan
> checklist ini untuk area Keuangan; tautan WA tetap dicek terpisah saat
> kesempatan (item terakhir).

## Checklist (7 menit)

- [ ] **M1 — CTA "Catat Keluar"**: buka Keuangan → Rekap Harian; tombol merah
      **"Catat Keluar"** tampil (panel collapsible lama sudah TIDAK ada). Klik →
      **modal bottom-sheet** naik dari bawah (drag handle, judul "Catat Uang
      Keluar", subtitle "Pengeluaran belanja operasional & bahan baku", tombol ✕).
      Tutup via ✕ / tap area gelap / tombol "Batal & Kembali".
- [ ] **M2 — Nominal + quick chip**: isi nominal (mis. 25.000) atau ketuk
      **+Rp50.000/+Rp100.000/+Rp250.000/+Rp500.000** (nominal bertambah, bukan
      mengganti); badge kecil **"Uang Keluar (-)"** tampil.
- [ ] **M3 — Kategori 7 chip**: 🌶️ Bahan Baku · 📦 Kemasan & Kardus ·
      🛵 Ongkir & Kurir · ⚡ Listrik & Gas · 🛠️ Lain-lain · 📣 Promosi/Iklan ·
      🧾 Platform/Fee. Pilih satu → chip ter-highlight.
- [ ] **M4 — Sumber dana tanpa saldo**: pilih **Kas Tunai** / **Bank / e-wallet**.
      **TIDAK boleh ada** tulisan "Saldo: Rp…", hero "Total Saldo Operasional
      Tercatat", tombol "Catat Masuk", "Bukti Struk", kolom catatan, atau kalimat
      "…memotong Kas Tunai menjadi Rp…" di mana pun di halaman/modal.
- [ ] **M5 — Tanggal**: baris "Tanggal & Waktu Transaksi" menampilkan
      "Hari Ini, … · Pukul … WIB"; ketuk **Ubah** → input tanggal native; pilih
      **kemarin** → simpan → angka beban muncul di tanggal yang dipilih di tabel
      rekap (bukan H−1 atau hari ini).
- [ ] **M6 — Simpan**: tombol **"Simpan Pengeluaran"** dapat diketuk (tidak
      tertutup bottom-nav); pesan hijau "Pengeluaran tersimpan — laporan di bawah
      ikut diperbarui."; modal menutup; tabel rekap + kartu Uang Keluar berubah.
      Nominal kosong/0 → pesan galat jelas, tidak tersimpan.
- [ ] **M7 — Kartu & Riwayat**: kartu **Uang Masuk / Uang Keluar** (angka +
      "N transaksi") sama dengan tab **Arus Kas** untuk bulan yang sama;
      **Riwayat Kas Terbaru** menampilkan ≤5 item dengan label jujur
      ("Pesanan ORD-…", "Pengeluaran", "Reversi pengeluaran", "Jurnal kas") +
      chip filter Semua/Uang Masuk/Uang Keluar + "Lihat Semua" → Arus Kas.
      Layar HP 390px rapi, tombol ≥44px.

## Catatan
- **Koreksi salah catat** = entri reversi via RPC (`reversi_pengeluaran`);
  tombol UI "Batalkan pengeluaran" belum ada (backlog ACC terpisah).
- **Ringkasan Laba Rugi / hero saldo / Piutang & UMP / Catat Lunas / quick
  period chips** = di luar scope G8b (G8c kandidat / backlog ACC) — jangan
  dilaporkan sebagai bug.
- Data uji ada di bisnis **TEST** — jangan uji di data dogfooding.
- Tautan **WA toko** (verify W3 lama): cek sekali lagi saat di HP — nomor
  `08…`/`+628…` harus membuka chat, bukan "chat not found".

## Bukti
Simpan screenshot `CEK-M<n>.png` di folder ini; tambahkan baris hasil ke
`retest-results.json` (format README evidence, angka/status nyata).
