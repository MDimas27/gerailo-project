# 0029 — PREP STEP 0 (Verifikasi Stitch + paritas + mikrocopy + analisis tab)

> 10 Des 2026 · project aktif `9722280792257201400` "GERAILO WhatsApp Business Ops
> Platform" · metode paritas = `teks()` strip + **FNV-1a 32-bit UTF-16 padStart-8**
> (`scripts/rebaseline-delta.mjs`) — unit = jumlah KARAKTER node (`s.length`),
> bukan byte disk. Skrip: `scripts/ekspor-0029.mjs` + `scripts/render-desain-0029.mjs`.

## 1. Verifikasi project MCP

- `get_project` → updateTime **`2026-12-09T23:25:02.342418Z`** (project BERUBAH —
  founder benar) · 27 layar.
- **3 layar baru** (DESIGN, MOBILE):
  - "Keuangan — Tab Laba Rugi" = `node_14554535001328017095`
  - "Keuangan — Tab Piutang & UMP" = `node_10795381479263503046`
  - "Keuangan — Tab Rekap Harian" = `node_12289695464707561677`
- "Keuangan Sederhana" = `node_5b8784471c434b53bfb1954fe06c35b4` (tidak berubah).

## 2. Paritas EMPAT layar (remote via `download_file` vs arsip)

| Layar | Raw len | Raw hash | Teks len | Teks hash | Baris | Status |
|---|---|---|---|---|---|---|
| tab_laba_rugi | 229010 | **`27c19208`** | 1247 | `7a920472` | 196 | **EKSAK vs founder** |
| tab_piutang_ump | 229733 | **`6a54a38c`** | 1144 | `bf65ef4f` | 191 | **EKSAK vs founder** |
| tab_rekap_harian | 227190 | **`64c0c517`** | 984 | `03fae5c9` | 171 | **EKSAK vs founder** |
| keuangan_sederhana | 241070 | `c4ff77e1` | 2068 | `480866a1` | — | **IDENTIK modulo-EOL** vs aset lokal (UNCHANGED — tanpa ekspor ulang) |

Ekspor in-place: `design/stitch/tab_laba_rugi|tab_piutang_ump|tab_rekap_harian/code.html`
(+ arsip salinan di folder ini). `get_screen` html_code name = `projects/…/files/node_*`.

## 3. Mikrocopy EKSAK dari FILE (kutip literal — entity `&amp;`)

### 3a. Tab chips (SAMA di 4 layar — grid 4 kolom, bukan scroll)

- Container: `grid grid-cols-4 gap-1 p-1 rounded-xl bg-surface-container-low`
- Chip aktif: `py-2 px-1 rounded-lg bg-surface text-primary font-label-sm
  text-label-sm font-semibold shadow-sm text-center`
- Chip non-aktif: `py-2 px-1 rounded-lg text-text-secondary hover:text-on-surface
  font-label-sm text-label-sm text-center transition-colors`
- Label: **`Arus Kas`** · **`Laba Rugi`** · **`Piutang &amp; UMP`** · **`Rekap Harian`**
- Posisi (HP): bar top **138** (3 layar baru) / 122 (keuangan_sederhana), w 358,
  h 52 — setelah header "Laporan & Keuangan" + subjudul
  **`Jurnal otomatis · Laba rugi, arus kas, piutang &amp; UMP`** + tombol
  `help_outline`. Chips periode (`Bulan Ini (Oktober) | 7 Hari Terakhir | Hari Ini |
  Pilih Tanggal`) HANYA di tab Arus Kas & tab Laba Rugi (tab Piutang & tab Rekap
  tanpa chips periode).

### 3b. Tab Laba Rugi (`tab_laba_rugi`)

- Hero: ikon `insights` + **`Laba Bersih (Setelah HPP &amp; Biaya)`** + delta
  **`+14,2% vs Sep`** + **`Rp3.770.000`**; **`Margin Kotor 37,5%`** /
  **`Margin Bersih 20,4%`**.
- Seksi **`Rincian Hitungan Laba Rugi Otomatis`**:
  1. **`Pendapatan Penjualan`** — `42 order produk &amp; jasa selesai` — `Rp18.450.000`
  2. **`HPP (Modal Produk &amp; Bahan)`** — `Dihitung dari modal tiap item` — `-Rp11.530.000`
  - **`Laba Kotor Rp6.920.000`**
  3. **`Biaya Operasional Keluar`** — `-Rp3.150.000` + rincian beban:
     `Bahan baku tambahan Rp1.650.000` · `Kemasan, kardus &amp; plastik Rp620.000` ·
     `Ongkir kurir &amp; bensin Rp540.000` · `Listrik, gas &amp; lain-lain Rp340.000`
  - **`Laba Bersih`** + `Keuntungan bersih masuk kantong` + `Rp3.770.000`
- Seksi **`Paling Menguntungkan Bulan Ini`**: `Rendang Paru 500g — Terjual 34 pcs •
  Margin 42% +Rp1.428.000`; `Servis Cuci AC Split — 12 proyek • Margin 64%
  +Rp1.150.000`; `Gamis Silk Floral — Terjual 18 pcs • Margin 31% +Rp890.000`.
- Tombol: **`Unduh Laporan Laba Rugi`** + `Siap buka di Excel / Google Sheets` +
  **`CSV`** (ikon `description`/`download`).

### 3c. Tab Piutang & UMP (`tab_piutang_ump`)

- Dua kartu ringkasan: **`Piutang (Sisa Tagihan) Rp360.000`** + `3 pelanggan belum
  lunas`; **`UMP (DP Diterima) Rp300.000`** + `Tercatat aman di kas`.
- Filter chips: **`Semua (3)`** · **`Jatuh Tempo (1)`** · **`COD / Bayar Nanti`** ·
  **`DP Masuk`**.
- Kartu pelanggan (contoh mikrocopy): `DA Ibu Dewi Anggraini #ORD-1052` —
  `Gamis Silk Floral • Total Rp380.000` — badge `DP Masuk` — `UMP / DP: Rp200.000`
  — `Sisa Tagihan: Rp180.000` — CTA `Tagih via WA` + `Catat Lunas`; `RS Rina
  Sasmita #ORD-1048` — badge `Jatuh Tempo` — `Sudah Dibayar: Rp100.000` — CTA
  `Pengingat WA`; `BS Toko Berkah Snack` — `COD 10 Toples Sambal (#ORD-1039)` —
  `Tempo 3 Hari` — CTA `Hubungi WA`.
- Catatan pemula: **`Catatan: UMP adalah uang muka (DP) yang sudah Anda terima,
  sedangkan Piutang adalah sisa uang yang masih harus dibayar pembeli saat barang
  tiba (COD) atau proyek selesai.`**

### 3d. Tab Rekap Harian (`tab_rekap_harian`)

- Kartu **`Tutup Kas Hari Ini`** — `Kamis, 24 Oktober 2024` · `12 Order` ·
  `Uang Masuk +Rp2.450.000` · `Uang Keluar -Rp655.000` · `Selisih Bersih
  +Rp1.795.000`.
- Seksi **`Penerimaan per Metode Bayar`**: `Transfer BCA Bisnis Rp1.350.000` ·
  `QRIS Otomatis Rp680.000` · `Kas Tunai / COD Rp420.000`.
- CTA **`Kirim Rekap Tutup Kas ke WA`** (ikon `share`).
- Seksi **`Riwayat Rekap Per Hari`** + `7 hari terakhir`: per hari `Rabu, 23 Okt
  2024` · `9 order selesai • 2 pengeluaran` · badge `Seimbang`
  (`px-2 py-0.5 rounded-full bg-secondary-container text-status-success text-[11px]
  font-semibold`) · `Masuk +Rp1.890.000 / Keluar -Rp205.000 / Selisih +Rp1.685.000`.

## 4. Render + analisis DOM

Bukti: `docs/evidence/0029/prep-visual/` — `render-{tab_laba_rugi,tab_piutang_ump,
tab_rekap_harian,keuangan_sederhana}-{hp,desktop}.png` (8 PNG fullpage 390×844 +
1280×800) + `dom-analisis-tab.json` (bar tab + chip aktif + chips periode).

## 5. Catatan fungsi & gap data (untuk PLAN — bukan keputusan di PREP)

- **Tab = STATE** (grid-cols-4; tanpa rute baru) — default Arus Kas; konten 4 tab
  sesuai peta founder; rute laporan lama tetap ada (deep-link).
- **v_laba_produk_bulan (opsi a)**: pendapatan per item = `order_items`
  (harga_satuan × qty); HPP per item = snapshot `stock_movements` KELUAR
  (`harga_beli` — HARD-RULES §4; layanan/jasa = tanpa movement → HPP 0);
  nama produk = `products.nama`. Pengakuan pendapatan = saat barang DIKIRIM
  (M7 doc: pendapatan saat DIKIRIM, bukan kas) → filter status ditetapkan di PLAN.
- **Margin % per produk** = laba/pendapatan (guard pendapatan ≤ 0 → sembunyikan
  chip, pola G8d).
- **Delta label unit jujur**: desain menulis `12 proyek` (jasa) — tabel `products`
  TIDAK punya kolom satuan → tampilkan `Terjual 12` (tanpa unit) ATAU label
  generik `pcs`; butuh kolom baru = FITUR-BARU (stop condition).
- **Badge `Seimbang` per hari (Rekap)**: definisi tak ada di blueprint (bukan
  rekonsiliasi kas fisis) → usulan: hilangkan badge ATAU definisi jelas dari
  founder; tanpa definisi = karangan (dilarang).
- **Filter tab Piutang**: `Semua / Jatuh Tempo / COD / DP Masuk` = filter KLIEN
  atas data existing (`orders.due_date`, `metode_bayar`, `payments` DP) — desain
  menampilkan angka `(3)/(1)` = jumlah hasil filter (bukan angka karangan; hitung
  live). CTA `Catat Lunas` = `record_payment` existing (P1 pola); `Tagih/Pengingat/
  Hubungi WA` = link template data nyata (pola G8d; UMP tanpa WA).
- **Tab Rekap**: `Tutup Kas` = rentang hari ini WIB (pola G8c `rentangChipsWib` —
  bonus: menutup sebagian utang `v_rekap_harian` WIB, backlog Track B); per
  metode bayar = grouping `payments`/`orders.metode_bayar` (metode = array);
  `Kirim Rekap ke WA` = link template nol backend; riwayat 7 hari = grouping
  `journal_lines`+`orders` WIB.
- **Unduh CSV Laba Rugi** = export Worker existing (M7 whitelist zod) — bila
  laporan bulanan laba rugi sudah punya CSV; cek endpoint di PLAN.
