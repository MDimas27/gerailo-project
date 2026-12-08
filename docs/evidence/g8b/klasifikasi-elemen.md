# T1 — Klasifikasi elemen desain G8b (audit read-only)

> Sumber: `design/stitch/keuangan_sederhana/code.html` (2068/480866a1) +
> `design/stitch/catat_uang_keluar/code.html` (1116/2faa69f1) — keduanya
> UNCHANGED via re-paritas T0 (`re-paritas.json`). Klasifikasi mengikuti scope
> ACC GATE PREP/PLAN (4 item + kategori (c) + 6 DROPPED + N1/N2).

## A. `catat_uang_keluar` — modal bottom-sheet

| # | Elemen desain | Klasifikasi | Rencana implementasi / alasan |
|---|---|---|---|
| 1 | Scrim + sheet `rounded-t-[28px]` + drag handle + header (titik merah + judul "Catat Uang Keluar" + subtitle "Pengeluaran belanja operasional & bahan baku") + tombol tutup | **BUILDABLE** | T4 — modal di `reports-daily.tsx` (tanpa router/`main.tsx`) |
| 2 | Hero "Nominal Pengeluaran" + badge "Uang Keluar (-)" + "Rp" + input besar | **BUILDABLE** | T4 — `parseRupiah` money.ts; BIGINT |
| 3 | Quick chips +Rp50.000/+Rp100.000/+Rp250.000/+Rp500.000 | **BUILDABLE** | T3 `CHIP_QUICK` + T4 penambahan bigint |
| 4 | Label "Kategori Pengeluaran" + link "Ubah Kategori" | **BUILDABLE (link DIBUANG)** | 7 chip langsung tampil — link dekoratif tanpa fungsi nyata |
| 5 | Chips 5 desain: 🌶️ Bahan Baku · 📦 Kemasan & Kardus · 🛵 Ongkir & Kurir · ⚡ Listrik & Gas · 🛠️ Lain-lain (emoji + `check_circle` aktif) | **BUILDABLE** | keputusan (c): mapping Bahan Baku→6-6020, Kemasan→6-6020, Ongkir→6-6010, Listrik&Gas→6-6040, Lain-lain→6-6040 |
| 6 | Chips tambahan (keputusan (c)): 📣 Promosi/Iklan · 🧾 Platform/Fee | **BUILDABLE** | 6-6030 & 6-6050 — tanpa akun/enum baru |
| 7 | "Catatan Pembelian / Keterangan" textarea + counter 78 karakter | **DROPPED** | kolom `journal_entries.keterangan` tidak ada; `post_journal` tanpa param — ACC terpisah |
| 8 | "Sumber Dana (Rekening Pembayar)" radio-cards grid-2 (Kas Tunai / BCA Bisnis) | **BUILDABLE (label shared)** | T4 — label "Kas Tunai" / "Bank / e-wallet" (`SUMBER_PENGELUARAN`); "BCA Bisnis" = nama bank spesifik karangan |
| 9 | "Saldo: Rp4.250.000" / "Rp14.200.000" di kartu sumber | **DROPPED** | butuh view saldo per akun = migrasi (rules/01 §10) |
| 10 | "Dampak Saldo Otomatis — Pengeluaran ini akan langsung memotong Kas Tunai menjadi Rp3.800.000…" | **DROPPED** | angka saldo hasil = angka paralel (code.html:209 — terverifikasi) |
| 11 | "Tanggal & Waktu Transaksi" — "Hari Ini, 24 Okt 2024 · Pukul 08:30 WIB" + "Ubah" | **BUILDABLE** | T4 + N2: "Ubah" = input date native; label via formatter WIB existing (pola beranda); C3: lampau → 12:00 WIB |
| 12 | "Bukti Struk / Nota Belanja" (Opsional) + foto terverifikasi 1.2 MB | **DROPPED** | butuh bucket privat + RLS + signed URL — ACC terpisah |
| 13 | "Simpan Pengeluaran" + "Batal & Kembali" | **BUILDABLE** | T4 — mutation `catat_pengeluaran` tidak berubah |

## B. `keuangan_sederhana` — halaman `/reports/daily`

| # | Elemen desain | Klasifikasi | Rencana implementasi / alasan |
|---|---|---|---|
| 1 | Header toko + chip "Buka" + notifikasi badge "3" | **EXISTING / TOLAK badge** | `HeaderToko` AppShell dipertahankan (NOL lane); badge angka = tanpa sumber data |
| 2 | Tab 4 laporan (Arus Kas/Laba Rugi/Piutang & UMP/Rekap Harian) | **EXISTING** | nav chips halaman existing — tidak diubah |
| 3 | Quick period chips (Bulan Ini / 7 Hari Terakhir / Hari Ini / Pilih Tanggal) | **DI LUAR SCOPE (G8c)** | halaman sudah punya pemilih bulan `LaporanShell`; chips = keputusan produk baru |
| 4 | Hero "Total Saldo Operasional Tercatat" + breakdown BCA/Kas + "Berdasarkan transaksi tercatat di aplikasi" | **DROPPED** | butuh view saldo (migrasi) — ACC terpisah |
| 5 | Split "Uang Masuk +Rp… 14 transaksi masuk" / "Uang Keluar -Rp… 8 operasional" | **BUILDABLE** | T5 — Σ `masuk`/`keluar` `v_arus_kas` bulan berjalan + count transaksi journal_lines kas/bank (read-only; security_invoker) |
| 6 | "Ringkasan Laba Rugi (Bulan Ini)" (laba kotor %, pendapatan, HPP, laba bersih) | **DI LUAR SCOPE (G8c)** | data existing (v_pnl_bulan/v_rekap_harian) tetapi bukan 4-item ACC |
| 7 | CTA "Catat Keluar" (merah, `remove_circle_outline`) | **BUILDABLE** | T4 — menggantikan panel collapsible (dihapus) |
| 8 | CTA "Catat Masuk" (primer, `add_circle_outline`) | **DROPPED — FITUR-BARU** | tidak ada RPC pasangan; pembayaran masuk hanya via `record_payment`/`_post_payment` |
| 9 | Seksi "Piutang & UMP" (3 belum lunas, kartu, "Tagih via WA", "Kirim Pengingat", "Catat Lunas") | **DI LUAR SCOPE (G8c)** | halaman `/reports/receivables` existing; CTA "Catat Lunas" = wiring `record_payment` baru |
| 10 | "Riwayat Kas Terbaru" + "Lihat Semua" + filter chips Semua/Masuk/Keluar | **BUILDABLE** | T5 — 5 item journal_lines kas/bank; "Lihat Semua" → `/reports/cashflow`; filter client-side |
| 11 | Item riwayat: deskripsi bebas ("Belanja Cabai & Bawang Segar") / nama pelanggan ("Hendra Wijaya (#ORD-1051)") / "Lunas QRIS" | **BUILDABLE (label jujur, N1)** | `labelRiwayatKas`: ber-`reversi_dari_id` → "Reversi pengeluaran"; ber-order → "Pesanan `<orders.nomor>`"; pengeluaran polos → "Pengeluaran"; T9 → "Beban `<accounts.nama>`" — tanpa teks karangan |
| 12 | Banner "Butuh rekap pembukuan bulanan? Ekspor CSV" | **EXISTING** | export sudah ada di `LaporanShell` — banner tambahan tidak perlu |
| 13 | Bottom nav 5 tujuan | **EXISTING** | AppShell (NOL lane) |

## C. Guard absensi smoke (6 pola DROPPED — ditegakkan T2)

1. `Saldo: Rp` (kartu sumber) · 2. `Total Saldo Operasional Tercatat` (hero) ·
3. `Catat Masuk` (CTA) · 4. `Bukti Struk` (foto) · 5. label/placeholder textarea
catatan (`Catatan Pembelian` / `Beli cabai rawit`) · 6. `memotong Kas` / `Dampak
Saldo` (kalimat dampak). RED proof = arsip kutipan `code.html` di atas (pola
#103) karena panel lama juga tidak memuat pola ini (bukan false-positive).
