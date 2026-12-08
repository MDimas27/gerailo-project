# VERIFY MANUAL FOUNDER — 0025 Catatan Pengeluaran + guard DRAFT · ≤24 jam

> Founder memverifikasi di HP sungguhan; screenshot masuk folder ini
> (`CEK-<n>.png`). Lokasi: **Keuangan → Rekap Harian → Catat Keluar**.

## Checklist (6 menit)

- [ ] **C1 — Field catatan (posisi persis desain)**: buka modal **Catat Keluar**;
      di antara **Kategori Pengeluaran** dan **Sumber Dana** ada seksi
      **"Catatan Pembelian / Keterangan"** — label semibold, wadah abu pastel
      membulat, textarea 2 baris, placeholder "Contoh: Beli cabai rawit 5kg…",
      dan **counter "n karakter"** kanan-bawah (berubah saat mengetik).
- [ ] **C2 — Simpan catatan**: isi nominal (mis. 25.000) + kategori + catatan
      (mis. "Beli cabai rawit 5kg") → **Simpan Pengeluaran** → pesan
      "Pengeluaran tersimpan"; catatan **tidak hilang** dari jurnal (buka
      riwayat kas, lihat C3).
- [ ] **C3 — Riwayat Kas memakai catatan**: item terbaru di **Riwayat Kas
      Terbaru** menampilkan **teks catatan** yang tadi ditulis (bukan
      "Pengeluaran"); item lama tanpa catatan tetap "Pengeluaran"; item
      pembayaran pesanan tetap "Pesanan ORD-…"; entri hasil koreksi tetap
      "Reversi pengeluaran".
- [ ] **C4 — Batas 200**: ketikan berhenti di 200 karakter; menyimpan tetap
      berhasil. Catatan kosong → tersimpan tanpa catatan (tidak error).
- [ ] **C5 — Guard DRAFT (jujur: tidak bisa diuji lewat UI)**: order berstatus
      **DRAFT** tidak menampilkan tombol bayar di detail order, dan tombol
      **Catat Lunas** di Keuangan hanya muncul untuk piutang (order terkirim).
      Pembuktian teknis guard = pgTAP (#25/#26); **tidak ada tombol yang bisa
      ditekan untuk membayar DRAFT** — itulah bukti UX-nya.
- [ ] **C6 — Regresi cepat**: Catat Lunas pada pesanan terkirim masih bekerja
      (T4; status tetap DIKIRIM — bukan Selesai); chips/P&L/Piutang tidak
      berubah; modal 7 chip + "Ubah Kategori" tetap.

## Catatan
- Catatan adalah **teks bebas** ≤200 karakter, tersimpan di jurnal
  (`journal_entries.keterangan`); **bukan** bukti struk/foto (0028) dan bukan
  saldo (0027).
- Catatan **tidak** tampil di detail order (pengeluaran tidak terikat order —
  desain jujur 0025); catatan pembayaran ber-order = 0026+.
- Koreksi salah catat = reversi (catatan asli ikut tersalin di entri reversi,
  label tetap "Reversi pengeluaran").
- Data uji di bisnis **TEST**; jangan uji di data dogfooding.

## Bukti
Simpan screenshot `CEK-C<n>.png` di folder ini; tambahkan baris hasil ke
`retest-results.json` (format README evidence, angka/status nyata).
