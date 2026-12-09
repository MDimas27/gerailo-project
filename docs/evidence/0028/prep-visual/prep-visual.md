# STEP 0 PREP — 0028 Bukti Transfer / Struk (9 Des 2026)

## 1. Project Stitch aktif

| Field | Nilai |
|---|---|
| name | `projects/9722280792257201400` |
| title | GERAILO WhatsApp Business Ops Platform |
| projectType | DESIGN_V2 · origin REMIX |
| **updateTime** | **2026-12-08T05:28:44.762519Z** (tidak berubah sejak 0027 — desain beku) |
| instance | 24 layar (list_screens; semuanya DESIGN) |

Layar terkait 0028: **Catat Uang Keluar** (`node_a8663333c2b7461fb585fefd95acbc47`,
390×884) · **Catat Uang Masuk** (`node_10293540873728401090`, 390×884).

## 2. Paritas 3 layar — remote vs aset lokal — HASIL: IDENTIK

Metode = `teks()` strip + FNV-1a 32-bit UTF-16 (padStart 8; `scripts/rebaseline-delta.mjs`),
raw = seluruh string. Unit = jumlah KARAKTER node (`s.length`), bukan byte disk
(file disk lebih besar beberapa B karena karakter multibyte — pola #110).

| Layar | Sumber aset lokal | raw_len | raw_hash | teks_len | teks_hash | Status |
|---|---|---|---|---|---|---|
| Keuangan Sederhana | `design/stitch/keuangan_sederhana/code.html` | 241070 | `c4ff77e1` | 2068 | `480866a1` | **IDENTIK** |
| Catat Uang Keluar | `design/stitch/catat_uang_keluar/code.html` | 486938 | `222aae5f` | 1116 | `2faa69f1` | **IDENTIK** |
| Catat Uang Masuk | `docs/evidence/0026/prep-visual/catat_uang_masuk/code.html` | 230399 | `f6f855fa` | 970 | `105f937f` | **IDENTIK** |

- Angka = persis arsip 0027 STEP 0 + prompt founder (`f6f855fa/105f937f` =
  raw_hash/teks_hash aset masuk; `222aae5f/1116` = raw_hash/teks_len keluar).
- Remote diunduh via `download_file` (konten HTML inline `html`) — 3/3 sama.
- **TANPA refresh in-place** (#104 hanya bila berubah — tidak terjadi).
- Catatan penempatan: aset SSoT layar masuk tetap di arsip
  `docs/evidence/0026/prep-visual/catat_uang_masuk/code.html` (folder
  `design/stitch/catat_uang_masuk/` tidak ada; tidak diperlukan — paritas
  terbukti).

## 3. Mikrocopy EKSAK dari FILE (kutip literal — entity `&amp;`)

### 3a. Modal Catat Uang Keluar — seksi `<!-- Lampiran Bukti / Struk Belanja -->`

- Label: **`Bukti Struk / Nota Belanja`** · badge: **`Opsional`** (11px, text-secondary)
- Grid `grid-cols-2 gap-2.5` (DUA kartu):
  1. Tombol unggah: ikon `add_a_photo` (lingkaran bg-secondary-container, text-primary
     20px) + **`Foto Nota Baru`** (label-sm semibold text-primary) +
     **`Kamera / Galeri`** (body-sm 10px text-secondary); `min-h-[94px]`,
     bg-surface-container-low, `hover:bg-surface-container active:scale-95`.
  2. Kartu preview terunggah (contoh desain): thumbnail 56×64 object-cover +
     nama file **`nota_pasar_24okt.jpg`** (11px bold, truncate) + status
     **`Terlampir`** (ikon `verified` 12px, warna status-success) + ukuran
     **`1.2 MB`** (10px secondary) + tombol hapus `close` 13px,
     `aria-label="Hapus Nota"`, lingkaran bg-error-container, pojok kanan-atas.
- Posisi: SETELAH "Tanggal & Waktu Transaksi", SEBELUM "Dampak Saldo Otomatis".

### 3b. Modal Catat Uang Masuk — seksi `<!-- Lampiran Bukti Transfer -->`

- Label: **`Bukti Transfer / Catatan Kas`** · badge: **`Opsional`** (sama 11px)
- SATU kartu tombol (bukan grid): ikon `add_a_photo` (text-primary 20px) +
  **`Lampirkan Foto Bukti Transfer`** (label-sm semibold text-primary);
  `p-3 rounded-xl bg-surface-container-low`, hover bg-surface-container;
  KISI: `flex items-center justify-center gap-2` — TANPA preview card
  (desain hanya menampilkan state kosong).
- Posisi: SETELAH "Tanggal & Waktu Transaksi", SEBELUM "Dampak Saldo Otomatis".

## 4. Render + analisis visual posisi & gaya

Bukti: `docs/evidence/0028/prep-visual/` —
`render-keluar-hp.png` (390×844) + `render-keluar-desktop.png` (1280×800),
`render-masuk-hp.png` + `render-masuk-desktop.png`,
`seksi-bukti-keluar.png` (element) + `seksi-bukti-masuk.png` (element),
`konteks-keluar-hp.png` + `konteks-masuk-hp.png` (setelah scroll ke seksi),
`dom-analisis-bukti.json` (innerText + bounding box).

| Analisis | Keluar | Masuk |
|---|---|---|
| Urutan seksi | …→ Sumber Dana → Tanggal → **Bukti** → Dampak → Simpan | …→ Rekening Tujuan → Tanggal → **Bukti** → Dampak → Simpan |
| Gaya seksi | label semibold + badge kanan "Opsional"; kartu bg-surface-container-low rounded-xl | identik |
| State kosong | tombol kamera 2-kolom | tombol kamera 1-kolom penuh |
| State terisi (desain) | kartu preview: thumbnail + nama file + "Terlampir" + ukuran + ✕ hapus | TIDAK digambarkan (keputusan PLAN: samakan pola preview/kartu dengan keluar + QRIS) |
| Dampak ikon | `savings` | `trending_up` |
| Box seksi (HP) | top 858, w 358, h 122 | top 809, w 358, h 72 |

Gaya konsisten dengan kartu unggah QRIS (`0019`) dan `KartuUploadGambar`
(slice A) yang sudah ada — implementasi bisa reuse pola komponen.

## 5. Catatan fungsi (dari desain, untuk PLAN)

- Badge **"Opsional"** = bukti TIDAK wajib — jurnal tetap sah tanpa bukti
  (selaras scope brief: "gagal upload = pesan jujur, entry tetap sah").
- Preview card menampilkan **nama file + ukuran** (desain: "1.2 MB") → batas
  ukuran perlu konsisten dengan bucket (brief: ≤1 MB; desain memakai contoh
  1.2 MB — angka desain = ilustrasi, bukan spec ukuran).
- Kedua seksi berada di modal INTERNAL (bukan halaman publik buyer) — bukti
  seller-only, sesuai brief ("TANPA Worker/endpoint publik; bukti = PRIVAT
  seller").
