# T1 — Klasifikasi elemen desain G8c (audit read-only)

> Sumber: `design/stitch/keuangan_sederhana/code.html` (2068/480866a1 — UNCHANGED
> T0) + `design/stitch/catat_uang_keluar/code.html` (1116/2faa69f1). Scope ACC
> GATE PREP/PLAN: 4 item (chips, P&L, Piutang+Catat Lunas, Ubah Kategori) +
> DROPPED (hero saldo → 0027; Catat Masuk/modal masuk → 0026; Tagih via WA) +
> N1 (UMP tanpa CTA) + N2 (Jatuh Tempo).

## A. `keuangan_sederhana` — halaman `/reports/daily`

| # | Elemen desain | Klasifikasi | Rencana |
|---|---|---|---|
| 1 | Header toko + chip "Buka" + badge notifikasi | **EXISTING / TOLAK badge** | `HeaderToko` AppShell dipertahankan (NOL lane); badge angka tanpa sumber data |
| 2 | Tab 4 laporan | **EXISTING** | nav chips existing — tidak diubah |
| 3 | Quick Period Chips: "Bulan Ini (Oktober)" / "7 Hari Terakhir" / "Hari Ini" / "Pilih Tanggal" | **BUILDABLE** | T4 — chips 4 state (`data-chip-periode`); "Pilih Tanggal" = input date native (pola N2 G8b); label "Bulan Ini" dinamis |
| 4 | Hero "Total Saldo Operasional Tercatat" + breakdown BCA/Kas + "Berdasarkan transaksi tercatat di aplikasi" | **DROPPED (0027)** | butuh view saldo — guard absensi |
| 5 | Split "Uang Masuk +Rp… N transaksi masuk" / "Uang Keluar -Rp… N operasional" | **BUILDABLE** | T4 — refactor basis ke `journal_lines` rentang **WIB eksak** (Q1c); count dari data sama |
| 6 | "Ringkasan Laba Rugi (Bulan Ini)" — Laba Kotor %, Pendapatan, HPP, Laba Kotor, Biaya operasional, Laba bersih | **BUILDABLE** | T5 — `v_pnl_bulan` row bulan WIB berjalan (month-based, tidak ikut chips non-Bulan); laba bersih = laba_kotor − beban; label "mengacu SAK EMKM" (rules/01 §11) |
| 7 | CTA "Catat Keluar" | **EXISTING (G8b)** | dipertahankan |
| 8 | CTA "Catat Masuk" (hijau) | **DROPPED (0026)** | FITUR-BARU; layar `catat_uang_masuk` diarsip T0; **jangan buat elemen mati** — guard absensi |
| 9 | Seksi "Piutang & UMP": "3 Belum Lunas", Rp360.000 piutang, Rp300.000 UMP, daftar item (Ibu Dewi — #ORD-1052 — Menunggu Pelunasan — DP 200rb — Sisa 180rb; Rina — #ORD-1048 — Jatuh Tempo Hari Ini; Toko Berkah — Tempo 3 Hari Lagi) | **BUILDABLE (subset)** | T5 — total piutang/UMP = Σ `v_piutang_ump` (saldo live, TIDAK ikut chips); item nomor + badge status + sisa; **N1: CTA Catat Lunas HANYA baris piutang sisa > 0; baris UMP tanpa CTA** |
| 9b | Label **"Jatuh Tempo Hari Ini"** (dan "Tempo 3 Hari Lagi") | **BUILDABLE — N2 terpenuhi** | kolom existing `orders.due_date` (0003) cukup untuk label/sort sederhana: label "Jatuh Tempo Hari Ini" bila `tanggalWib(due_date)` = hari ini WIB (tanpa kolom/logika pengelompokan baru); `due_date` null → tanpa label. **Tidak mengarang.** Bila T5 menemukan butuh logika baru → stop, tunda G8d |
| 9c | "Tagih via WA" / "Kirim Pengingat" / "Hubungi" per item | **DROPPED / backlog** | keputusan pemilih pesanan = 0026; tidak dibuat (bukan pola guard) |
| 9d | "Catat Lunas" per item | **BUILDABLE** | T5 — `record_payment(order_id, "PELUNASAN", piutang, "MANUAL")` (jurnal T4 via `_post_payment`); nominal = sisa; guard galat eksplisit; konfirmasi; **lunas ≠ selesai** |
| 10 | "Riwayat Kas Terbaru" + "Lihat Semua" + filter Semua/Masuk/Keluar | **EXISTING (G8b) + chips** | T4 — item 5 terbaru **dalam rentang chip**; label N1 tetap; "Lihat Semua"→`/reports/cashflow` |
| 11 | Item riwayat deskripsi bebas / nama pelanggan / "Lunas QRIS" | **TIDAK ditiru** | label jujur N1 (`labelRiwayatKas`) — tanpa teks karangan |
| 12 | Banner "Butuh rekap pembukuan bulanan? Ekspor CSV" | **EXISTING** | export di `LaporanShell` — banner tambahan tidak perlu |
| 13 | Bottom nav 5 tujuan | **EXISTING** | AppShell (NOL lane) |

## B. `catat_uang_keluar` — modal (hanya delta G8c)

| # | Elemen | Klasifikasi | Rencana |
|---|---|---|---|
| 1 | Link **"Ubah Kategori"** di samping label "Kategori Pengeluaran" | **BUILDABLE** | T6 — pure UI: default ringkas (chip aktif + link) → daftar penuh 7 chip → pilih → tutup; tanpa mutation |
| 2 | Semua elemen lain (hero, quick chip, sumber tanpa saldo, tanggal, Simpan/Batal) | **EXISTING (G8b)** | tidak diubah; absensi 6 pola G8b tetap |

## C. Guard absensi G8c (4 pola — ditegakkan T2)

1. `Saldo: Rp` (kartu sumber & hero) · 2. `Total Saldo Operasional Tercatat`
(hero) · 3. `Catat Masuk` (CTA) · 4. modal masuk (tidak ada elemen/tombol).
RED proof = arsip kutipan `code.html` (§A.4/§A.8) — panel G8b juga bersih
(tidak false-positive). Plus **N1**: baris UMP tidak punya tombol pelunasan.
