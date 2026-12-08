# VERIFY MANUAL FOUNDER — G8c Keuangan lanjutan · ≤24 jam

> Founder memverifikasi di HP sungguhan; screenshot hasil masuk folder ini
> (`CEK-<n>.png`). Lokasi: **Keuangan → Rekap Harian** (`/reports/daily`).

## Checklist (8 menit)

- [ ] **V1 — Chips periode**: baris chip **Bulan Ini (…) / 7 Hari Terakhir /
      Hari Ini / Pilih Tanggal** tampil. Ketuk tiap chip → angka kartu **Uang
      Masuk/Keluar** berubah dan chip aktif ter-highlight. "Pilih Tanggal" →
      input tanggal native; pilih kemarin → kartu ikut angka kemarin.
- [ ] **V2 — Kartu Ringkasan Laba Rugi (Bulan Ini)**: card menampilkan
      Pendapatan, HPP (Modal), Laba Kotor, Biaya operasional, **Laba bersih**
      (= laba kotor − biaya), label bulan berjalan + **"mengacu SAK EMKM"**.
      Angka sama dengan menu **Laba Rugi** untuk bulan yang sama; TIDAK berubah
      saat chip diganti (bulan berjalan).
- [ ] **V3 — Piutang & UMP**: total Piutang + UMP tampil; daftar item memuat
      nomor pesanan + status + sisa. **Baris UMP (DP diterima) TIDAK punya
      tombol "Catat Lunas"**; baris piutang > 0 punya tombol.
      Item dengan jatuh tempo hari ini berlabel **"Jatuh Tempo Hari Ini"**
      (hanya dari tanggal jatuh tempo yang diisi di pesanan).
- [ ] **V4 — Catat Lunas end-to-end di HP** (W AJIB): siapkan satu pesanan
      **sudah dikirim** dengan sisa tagihan (atau pakai data uji) → ketuk
      **Catat Lunas** → tombol konfirmasi **"Ya, catat lunas"** → pesan
      "Pembayaran tercatat". Cek: item hilang dari daftar piutang, sisa 0,
      status pesanan **tetap DIKIRIM** (BUKAN otomatis "Selesai" — selesai
      hanya lewat tombol terima/COD), dan di detail pesanan ada pembayaran baru
      + jurnal pelunasan di laporan.
- [ ] **V5 — Guard galat**: (opsional) coba pelunasan pada pesanan berstatus
      tidak valid (mis. setelah lunas) → pesan galat jelas, bukan "Aksi gagal".
- [ ] **V6 — Ubah Kategori (modal)**: Keuangan → **Catat Keluar** → modal
      menampilkan **1 chip kategori aktif** + tautan **"Ubah Kategori"** →
      ketuk → muncul **7 chip** (Bahan Baku, Kemasan & Kardus, Ongkir & Kurir,
      Listrik & Gas, Lain-lain, Promosi/Iklan, Platform/Fee) → pilih satu →
      kembali 1 chip. Simpan tetap bekerja.
- [ ] **V7 — Absensi elemen DROPPED**: di halaman/modal **TIDAK ADA**
      "Saldo: Rp…", "Total Saldo Operasional Tercatat", "Catat Masuk", modal
      "Catat Uang Masuk", "Bukti Struk", kolom catatan, atau kalimat "memotong
      Kas…".
- [ ] **V8 — W3 tautan WA** (jika belum tuntas): di Pengaturan, tombol WA
      membuka chat dengan nomor yang diisi (`08…`/`+628…`), bukan "chat not
      found".

## Catatan
- **Lunas ≠ Selesai**: pelunasan tidak menandai pesanan selesai (kode 0013
  COD-only completion); selesai lewat "Tandai diterima" (`receive_order`) atau
  alur COD.
- Koreksi salah catat = entri reversi (`reversi_pengeluaran`); tombolnya belum
  ada (backlog).
- Data uji ada di bisnis **TEST** — jangan uji di data dogfooding.
- "Jatuh Tempo Hari Ini" hanya label dari `orders.due_date`; tidak ada
  pengelompokan/penagihan otomatis (Tagih via WA = backlog).

## Bukti
Simpan screenshot `CEK-V<n>.png` di folder ini; tambahkan baris hasil ke
`retest-results.json` (format README evidence, unit/angka nyata).
