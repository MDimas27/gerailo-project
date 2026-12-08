# Analisis Visual SEKSI FORM — modal Catat Uang Keluar (0025)

> Sumber kebenaran: `design/stitch/catat_uang_keluar/code.html` (1116/`2faa69f1`,
> UNCHANGED) + render `catat_uang_keluar-390.png` / `-desktop.png` (390 + desktop).
> BEFORE aplikasi (G8c): `before-app-g8c-hp.png` — modal **tanpa** seksi catatan.
> `screen-stitch-lokal.png` = terpotong; **bukan** acuan (pola #100).

## Posisi & gaya field "Catatan Pembelian / Keterangan" (persis desain — code.html:101–112)

| Aspek | Desain (kode) |
|---|---|
| **Posisi** | Blok ketiga di dalam form: setelah seksi **Kategori Pengeluaran** (chips + link "Ubah Kategori"), **sebelum** seksi "Sumber Dana (Rekening Pembayar)" — di atas baris "Tanggal & Waktu Transaksi" |
| Komentar sumber | `<!-- Catatan / Rincian Belanja -->` |
| Label | `Catatan Pembelian / Keterangan` — `font-label-md text-label-md text-on-surface font-semibold`, `for="expense-notes"` |
| Wadah | `<div class="relative bg-surface-container-low rounded-xl p-3 shadow-inner">` — kartu abu mint pastel, radius xl, padding 3, bayangan dalam |
| Input | `<textarea id="expense-notes" rows="2" class="w-full bg-transparent font-body-md text-body-md text-on-surface focus:outline-none resize-none placeholder:text-outline">` — transparan di dalam wadah, tanpa resize |
| Placeholder | "Contoh: Beli cabai rawit 5kg, bawang merah 3kg, dan minyak goreng di Pasar Induk" |
| Isi demo | "Beli cabai rawit 5kg, bawang merah 3kg, dan minyak goreng di Pasar Induk Kramat Jati" |
| **Counter** | kanan-bawah dalam wadah: `<div class="flex justify-end pt-1"><span class="font-label-sm text-[11px] text-text-secondary">78 karakter</span></div>` — hitung **karakter** dari isi |

## Pembanding seksi FORM lain (konteks posisi)

1. Hero "Nominal Pengeluaran" + badge "Uang Keluar (-)" + Rp + input besar + 4 quick chips (+Rp50/100/250/500rb) — sudah ada di app (G8b) **COCOK**.
2. "Kategori Pengeluaran" + **"Ubah Kategori"** (kanan atas) + chips emoji — app 7 chip (ACC keputusan c) **BERBEDA SENGAJA**; posisi **persis** di atas catatan.
3. **[BARU 0025]** Catatan (tabel di atas) — app **BELUM ADA** (before-app).
4. "Sumber Dana (Rekening Pembayar)" 2 kartu — app ada **TANPA saldo** (DROPPED → 0027) **COCOK**.
5. "Tanggal & Waktu Transaksi" + Hari Ini…WIB + Ubah — app ada (N2) **COCOK**.
6. Bukti Struk (DROPPED → 0028) + kalimat dampak (DROPPED → 0027) — tidak dibuat.
7. "Simpan Pengeluaran" + "Batal & Kembali" — app ada **COCOK**.

## Implikasi implementasi 0025 (UI)

- Tambahkan seksi catatan **di posisi persis**: antara kategori dan sumber dana.
- Struktur: label semibold + wadah `rounded-xl bg-surface-container-low p-3` +
  textarea 2 baris + counter **n karakter** (kanan bawah) — counter menghitung
  panjang **teks** (bukan byte); limit maksimal ditetapkan di PLAN (usulan
  **≤200 karakter**, diuji Vitest + pgTAP CHECK).
- Guard absensi G8b/G8c tetap: "Saldo: Rp", "Total Saldo…", "Catat Masuk",
  "Catat Uang Masuk", "Bukti Struk", kalimat "memotong Kas…" — seksi catatan
  **HANYA keterangan teks** (bukan foto); pola catatan di guard `catatan-textarea`
  (`Catatan Pembelian|Beli cabai rawit`) **harus dilepas/direvisi** setelah
  implementasi karena seksi kini sah — update spec di T2 (dinyatakan eksplisit).
