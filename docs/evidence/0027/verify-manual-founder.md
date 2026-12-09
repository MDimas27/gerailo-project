# Verify manual founder — 0027 Saldo Operasional

> Dibuat 9 Des 2026 (produksi `0531560`, bundle `index-C0uhw415.js`, Worker
> `094b8666-…`). **WAJIB incognito + refresh ×2** (pola #91/#113).
> Acuan visual: `docs/evidence/0027/perbandingan.md` +
> `produksi/after/keuangan-hp.png`.

| # | Cek | Langkah | Harapan |
|---|---|---|---|
| V1 | Hero | Buka **Laporan & Keuangan** (setelah chips periode) | Kartu teal **"Total Saldo Operasional Tercatat"** + ikon wallet; nominal besar = **Σ Kas+Bank** (bandingkan dengan kedua pill) |
| V2 | Pill breakdown | Lihat bawah nominal | 2 pill: **"Kas: Rp…"** + **"Bank / e-wallet: Rp…"** (nama COA; jumlah = saldo nyata) |
| V3 | Caption | Lihat bawah pill | "Berdasarkan transaksi tercatat di aplikasi." |
| V4 | Mata (sembunyi) | Klik ikon mata | **SEMUA angka saldo** jadi "Rp ••••" (hero + pill) dan tidak ada angka di halaman; tidak tersimpan (refresh → tampil lagi) |
| V5 | Mata (kembali) | Klik lagi | Angka kembali eksak |
| V6 | Saldo modal | Buka **Catat Keluar** → lihat kartu Kas | Baris "Saldo: Rp…" = saldo nyata; kartu Bank ikut |
| V7 | Dampak keluar | Isi nominal 25.000 (sumber Kas) | Baris **"Dampak Saldo Otomatis"**: "Pengeluaran ini akan langsung memotong Kas menjadi Rp<(saldo−25.000)> dan memperbarui rekap laba kotor hari ini." |
| V8 | Dampak hilang | Kosongkan nominal | Baris Dampak hilang (tidak tampil tanpa nominal) |
| V9 | Dampak masuk | Buka **Catat Masuk** → nominal 65.000 (Kas) | "Pemasukan ini akan langsung menambah Kas menjadi Rp<(saldo+65.000)> dan memperbarui arus kas hari ini." |
| V10 | Mata di modal | Klik mata (di halaman), lalu buka modal | "Saldo: Rp…" & angka Dampak juga tersembunyi ("Rp ••••") — SEMUA angka saldo |
| V11 | Kartu Uang Masuk | Lihat kartu | Termasuk T13 modal (financing) — angka = arus kas, bukan pendapatan (N4; caption hero + catatan API-CONTRACTS) |

Catatan: saldo = **net debit−kredit** — reversi otomatis terhitung; kas bisa
minus (tampil "-Rp…", jujur, tanpa error).

Hasil: (diisi founder ≤24 jam)
