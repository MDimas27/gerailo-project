# VERIFY MANUAL FOUNDER — G8 Catat Uang Keluar · ≤24 jam

> Founder memverifikasi di HP sungguhan; screenshot hasil masuk folder ini.
> Lokasi fitur: **Keuangan → Rekap Harian → panel "Catat Uang Keluar"** (K3:
> panel, bukan layar penuh — disetujui arsitek).

## Checklist (5 menit)
- [ ] G1 Buka Keuangan (`/reports/daily`), panel **Catat Uang Keluar** tampil; klik **Buka**.
- [ ] G2 Isi Nominal (mis. 25.000 — bisa lewat chip +Rp), pilih **Kategori**
      (5 opsi: Pengiriman/Bahan Baku & Kemasan/Promosi/Iklan/Operasional &
      Listrik/Platform/Fee), **Sumber Dana** (Kas Tunai / Bank), **Tanggal** →
      **Simpan Pengeluaran** → pesan "Pengeluaran tersimpan".
- [ ] G3 Tabel **Rekap Harian** bertambah baris beban hari ini; **Arus Kas** &
      **Laba Rugi** ikut berubah (tab di atas).
- [ ] G4 Tanggal **kemarin/lampau**: catat 1× → angka muncul di tanggal yang
      dipilih (bukan H−1) di rekap harian.
- [ ] G5 Nominal kosong/0 → pesan galat jelas (tidak tersimpan).
- [ ] G6 Panel rapi di HP 390px (tombol ≥44px); label seksi lain Pengaturan/
      Keuangan tidak berubah.

## Catatan
- **Koreksi salah catat** = entri reversi via RPC (`reversi_pengeluaran`) —
  belum ada tombol UI (dipakai lewat smoke/REST; tombol "Batalkan pengeluaran"
  = backlog bila founder minta). Jurnal tidak pernah di-edit/hapus.
- Catatan/keterangan bebas + bukti foto = backlog (butuh kolom/bucket baru).
- Nomor uji di bisnis TEST; jangan uji di data dogfooding.

## Bukti
Simpan screenshot `CEK-G<n>.png` di folder ini + tambah baris hasil ke
`retest-results.json` (format README evidence).
