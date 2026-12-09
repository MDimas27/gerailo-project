# N2 0026 — Daftar perubahan spec (RED dulu, bukan dihapus diam-diam)

> Prabanding: spec G8d (`tests/g8-smoke.spec.ts` @ `443e484`) vs 0026 (T5).
> Bukti RED: `red-smoke.txt`. **Catatan jujur (RED overtake)**: CI auto-deploy
> staging (run `48205349525` @ `2f26eae`, 4/4 — db-migrate-staging + deploy)
> memasang bundle 0026 SEBELUM run RED pertama yang env-nya lengkap selesai,
> sehingga CEK12–CEK15 lulus di "run RED" (RED terlampaui oleh deploy otomatis).
> Bukti RED elemen baru: **statik** — bundle pra-0026 `index-SbY9iaX0.js`
> TIDAK memuat string "catat-masuk"/"catat_pemasukan" (probe tersimpan di
> `red-smoke.txt`), plus RED asli via CI: job deploy pra-migrasi `c9bbc69`
> (run `48203793281` cancelled saat T1, di-ambil-alih T2 `aa7a978`) dan RED
> pertama CEK16 gagal `[data-pilih-order]` (stale piutang) → diperbaiki
> invalidate-on-open (bukan spec).

| # | Perubahan | Jenis | Baris |
|---|---|---|---|
| 1 | **N3 (ACC GATE PLAN)**: pola `catat-masuk` & `catat-uang-masuk` DILEPAS dari `POLA_TERLARANG` (kini sah); pola baru **`bukti-transfer`** (0028) ditambahkan; saldo/dampak tetap | ubah | POLA_TERLARANG |
| 2 | CEK7c regex label + **4 fallback baru** (`Penjualan tunai|Pendapatan lain|Tambah Modal|Pemasukan`) — entri 0026 permanen (#99) muncul di riwayat rerun | ubah | CEK7c |
| 3 | Baru **CEK12**: modal masuk ala desain (4 chip, catatan+counter, 2 kartu sumber, Simpan Pemasukan + Batal & Kembali, absensi dropped 0027/0028 di dialog) | tambah | sebelum write |
| 4 | Baru **CEK13/CEK14/CEK15**: T14-4-4010 (Kas, keterangan), T14-4-4030 (BANK), T13-3-3010; **P&L pendapatan = basis + 135.000 saja** (T13 eksklusi pendapatan) | tambah | CEK15 |
| 5 | Baru **CEK16**: pemilih pesanan (chip Pelunasan COD/DP) — daftar `[data-pilih-order]`, DRAFT absen, COD tidak ditawarkan, klik → `record_payment` PELUNASAN → T4 + sisa 0 (status DIKIRIM per 0013) | tambah | CEK16 |
| 6 | Baru **CEK17**: guard negatif `catat_pemasukan` (jumlah/kategori/sumber/keterangan, 22023) | tambah | CEK17 |
| 7 | Baru **CEK18**: label riwayat N2 — fallback akun lawan "Tambah Modal", keterangan menimpa, pelunasan "Pesanan <nomor>" | tambah | CEK18 |
| 8 | Mask PII: pemilih pesanan memakai nama pelanggan (data usaha sendiri, seller-side) tapi smoke-results TIDAK memuat telepon/href | dinyatakan | CEK16 |
| 9 | `scripts/smoke-sesi.mjs` — generator sesi dua-lingkungan (pemilik bisnis uji = order terbanyak; email TIDAK dicetak) | tambah | scripts |

Assert yang **dipertahankan** (tidak dihapus): CEK1 modal keluar + 7 chip,
CEK2 keterangan T9, CEK3/CEK4 guard pengeluaran, CEK7 angka `data-nilai`
eksak, CEK7b P&L + persen, CEK8 piutang/UMP eksak + N1, CEK9 Catat Lunas
end-to-end, CEK10 guard (overpay/kanal/DRAFT), CEK11 navigasi N1.
