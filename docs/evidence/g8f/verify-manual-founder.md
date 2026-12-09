# Verify manual founder — G8f-1 Adopsi Design System (Keuangan)

> Dibuat 9 Des 2026 (produksi `473f67a`, bundle `index-D3nyhPek.js`, Worker
> `cff9f179-…`). **WAJIB incognito + refresh ×2** (pola #91/#113).
> Acuan visual: `docs/evidence/g8f/after/keuangan-hp.png` +
> `docs/evidence/0028/prep-visual/` (desain).

**Peta nilai global (dinyatakan jujur)**: semua halaman (termasuk yang belum
di-sweep) memakai nilai token baru seketika — teks `ink` lebih tepat
(#121c26), primary lebih dalam (#005c55). Halaman lain akan tampak sedikit
lebih pekat **tanpa di-sweep** — itu bukan regresi, dan **bukan** klaim
"semua sudah Stitch" (sweep per halaman = G8f-2 pasca-checkpoint 19 Des).

| # | Cek | Langkah | Harapan |
|---|---|---|---|
| V1 | Hero | Buka **Laporan & Keuangan** | Kartu hero **hijau teal #0f766e** (primary-container) + **teks putih** + label kecil mint (**on-primary-container**) + ikon mata |
| V2 | Angka hero | Lihat nominal | **30px tebal** (headline-lg) — lebih besar dari sebelumnya; saldo = Σ Kas+Bank |
| V3 | Pill | Lihat 2 pill | Pill semi-transparan putih dengan titik warna (mint = Kas, sekunder = Bank) — font label kecil |
| V4 | Caption | Bawah pill | "Berdasarkan transaksi tercatat di aplikasi." — mint, bukan abu-abu |
| V5 | Kartu Masuk/Keluar | Lihat 2 kartu | Label **13px** warna **ink baru** (#121c26); angka status; count abu-abu |
| V6 | CTA halaman | Lihat tombol "Catat Keluar/Masuk" | Hijau **#005c55** (lebih dalam) + teks putih; hover → warna teal lebih terang |
| V7 | Modal keluar | Buka **Catat Keluar** | Judul 22px; label seksi **13px ink** (tanpa uppercase besar); kartu **biru muda lapisan** (surface-container-low #edf4ff) — bukan abu-abu datar |
| V8 | Tombol kamera | Lihat seksi Bukti | Tombol = **surface-container-low** (#edf4ff) — selaras desain |
| V9 | Dampak | Isi nominal 25.000 | Label **"Dampak Saldo Otomatis"** hijau #005c55 + teks **on-surface-variant** (#3e4947) |
| V10 | CTA modal | Lihat "Simpan Pengeluaran" | **primary-container #0f766e** + teks putih (hover → #005c55) + bayangan |
| V11 | Halaman lain (N2) | Buka Beranda/Pesanan/Produk/Pengaturan | Tetap berfungsi; warna teks/primary lebih pekat — **belum di-sweep** (G8f-2) |
| V12 | Buyer & katalog | Buka `/t/…` + `/toko/…` | Tidak rusak; **tanpa bukti-seller** di manapun |

**Sisa delta jujur**: ikon desain = **Material Symbols**, aplikasi = **Lucide**
(bukan bagian G8f — backlog G8g); halaman lain belum di-sweep (G8f-2).

Hasil: (diisi founder ≤24 jam)
