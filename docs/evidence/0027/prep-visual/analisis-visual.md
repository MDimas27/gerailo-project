# Analisis visual STEP 0 — 0027 Saldo Operasional

> Sumber: `design/stitch/keuangan_sederhana/code.html` (241.070/`c4ff77e1`)
> + kedua modal (`222aae5f`/`f6f855fa`) — semua UNCHANGED vs arsip.

## 1. Hero "Total Saldo" (target utama — G8e)

- **Posisi**: SETELAH chips periode, SEBELUM kartu Uang Masuk/Keluar
  (verifikasi index: chips @219334 → hero @220862 → inflow @222273).
- **Anatomi** (dari file): kartu `bg-primary` (teal) penuh lebar dengan:
  1. label ikon `account_balance_wallet` + teks **"Total Saldo Operasional Tercatat"** (label-sm, on-primary-container)
  2. tombol bulat ikon **mata** (`visibility`, bg-on-primary/10) — SEMBUNYIKAN/TAMPILKAN angka (desain hanya punya satu ikon; toggle = state lokal, ikon tetap `visibility` — mata terbuka/tutup diimplementasi dari ikon yang ADA, tanpa mengarang ikon baru)
  3. nominal besar `font-currency-display` headline-lg (**Rp18.450.000** contoh)
  4. **2 pill breakdown** (`bg-on-primary/10`, titik bulat berwarna): **"BCA Operasional: Rp14.200.000"** + **"Kas Tunai: Rp4.250.000"**
  5. caption info (ikon `info`): **"Berdasarkan transaksi tercatat di aplikasi."**
- **Data**: Σ saldo akun 1-1010 + 1-1020 dari `journal_lines` — sumber = view baru `v_saldo_akun` (migrasi 0027).
- **Keputusan tetap (dari G8d N1)**: tab "Arus Kas/Laba Rugi/…" di desain TIDAK dikembalikan — navigasi 4 laporan sudah jadi rute; hero langsung setelah chips.

## 2. "Saldo: Rp…" di kartu sumber (kedua modal)

- Desain: label akun instance ("BCA Bisnis"/"Kas Tunai" — data toko) + baris
  `Saldo: Rp<saldo>` (11px, secondary).
- Implementasi (pola F2 G8d — tanpa karangan): label = **nama COA**
  ("Kas" / "Bank / e-wallet"); "Saldo: Rp…" = saldo AKUN dari `v_saldo_akun`
  (angka nyata, BigInt); modal masuk & keluar sama-sama dapat baris ini.
- Dampak ke angka desain contoh: "Saldo: Rp14.200.000"/"Rp4.250.000" = instance
  data (bukan mikrocopy tetap) — yang tetap = format "Saldo: Rp…"

## 3. "Dampak Saldo Otomatis" (kedua modal)

- Struktur desain: kotak `bg-secondary-container/50` + ikon (`savings`
  keluar / `trending_up` masuk) + judul **"Dampak Saldo Otomatis"** + kalimat:
  - **keluar**: "Pengeluaran ini akan langsung memotong **<nama akun>** menjadi **Rp<nominal saldo − jumlah>** dan memperbarui rekap laba kotor hari ini."
  - **masuk**: "Pemasukan ini akan langsung menambah **<nama akun>** menjadi **Rp<saldo + jumlah>** dan memperbarui arus kas hari ini."
- Implementasi: angka = **BigInt eksak** `saldo_akun_terpilih ± jumlah`
  (ter-update saat nominal/sumber berubah — recompute per render); nama akun
  = nama COA terpilih (Kas/Bank); baris disembunyikan saat nominal 0/invalid.
- **Catatan jujur**: kalimat desain menyebut "rekap laba kotor hari ini" /
  "arus kas hari ini" — implementasi memakai kalimat EKSAK desain; kartu kas
  memang memperbarui live (angka = journal_lines).

## 4. Guard absensi (diperbarui)

"Total Saldo" / "Saldo: Rp" / "Dampak Saldo" KELUAR dari `POLA_TERLARANG`
(kini sah — koreksi 0026); tersisa "Bukti Struk" + "Bukti Transfer" (0028).
Redaksi perubahan = bukti (spec-changes.md, pola #113-4).

## 5. Yang TIDAK dibangun (di luar scope 0027)

- "Bukti Transfer / Catatan Kas" + foto → **0028** (stop condition).
- Nominal contoh desain (Rp18.450.000 dst.) = instance data — angka nyata
  dari REST (pola CEK7 data-nilai bigint).
