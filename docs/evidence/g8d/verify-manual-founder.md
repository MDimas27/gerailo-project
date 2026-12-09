# VERIFY MANUAL FOUNDER — G8d Poles Visual Keuangan · ≤24 jam

> Founder memverifikasi di HP sungguhan. **Wajib: lakukan di INCOGNITO atau
> refresh ×2** (pola #91 — service worker bisa menyajikan bundle lama; "masih
> sama" kemarin akibat cache + G8d belum dieksekusi). Lokasi: **Keuangan**
> (`/reports/daily`).

## Checklist (7 menit) — C1–C8

- [ ] **V1 — Header ala desain (C1)**: judul **"Laporan & Keuangan"** +
      subtitle "Jurnal otomatis · Laba rugi, arus kas, piutang & UMP"; baris
      tab lama (Arus Kas/Laba Rugi/…) TIDAK ada lagi.
- [ ] **V2 — Ikon arah (C3)**: kartu Uang Masuk (panah turun, hijau) & Uang
      Keluar (panah naik, merah) ber-icon bulat.
- [ ] **V3 — Chip "Laba Kotor X%" (C4)**: kartu P&L punya chip persen (mis.
      "Laba Kotor 52,8%") yang cocok dengan angka Pendapatan/Laba Kotor; tautan
      **"Lihat detail"** membuka Laba Rugi penuh.
- [ ] **V4 — Kartu Tagihan Pelanggan (C2/C7)**: header **"Tagihan Pelanggan"**
      + badge **"N Belum Lunas"** + total sisa; tiap item = kartu dengan
      **avatar inisial**, nama pelanggan, nomor, **badge status manusiawi**
      ("Dikirim"/"Draf"/…), dua kolom **DP diterima / Sisa tagihan**, label
      jatuh tempo. Tombol **"Tagih via WA"** membuka chat WA (nomor terformat
      internasional, pesan memuat nomor order & sisa). **"Kirim Pengingat WA"**
      hanya ada pada item ber-jatuh tempo. **Baris UMP tetap tanpa tombol
      Catat Lunas.**
- [ ] **V5 — Riwayat Kas kaya (C6)**: tiap item = **avatar ikon arah** + teks
      (catatan pengeluaran bila ada, "Pesanan ORD-…", "Pengeluaran", "Reversi
      pengeluaran") + **chip akun** ("Kas"/"Bank / e-wallet") + **waktu
      relatif** ("Hari Ini · HH:MM", "Kemarin · HH:MM", "DD MMM · HH:MM").
- [ ] **V6 — Rekap Harian collapsible + footer (C8)**: tombol **"Rekap
      Harian — Buka"** menampilkan pemilih bulan + tabel rekap; **footer card
      "Butuh rekap pembukuan bulanan?"** dengan Unduh CSV + Cetak/PDF
      berfungsi.
- [ ] **V7 — Sisa 2 elemen (jujur, G8e)**: **hero "Total Saldo Operasional
      Tercatat"** dan **tombol "Catat Masuk"** memang BELUM ada — keduanya
      menunggu DB (0026/0027) dan akan ditutup di **G8e**. Jangan laporkan
      sebagai bug.
- [ ] **V8 — Fitur 0025 tetap**: field **Catatan Pembelian / Keterangan** di
      modal Catat Keluar (posisi/gaya desain + counter) dan guard DRAFT tetap
      (tak ada tombol bayar untuk Draf).

## Bukti
Simpan screenshot HP (`V<n>-hp.png`) **dan** bandingkan dengan
`render-desain-hp.png` di folder ini. Screenshot diambil di **incognito**.
