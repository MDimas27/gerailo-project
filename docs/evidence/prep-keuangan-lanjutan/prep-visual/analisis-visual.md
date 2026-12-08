# Analisis Visual PREP — Keuangan (Stitch aktif vs aplikasi)

> Sumber desain: `design/stitch/keuangan_sederhana/code.html` (2068/`480866a1`) +
> `design/stitch/catat_uang_keluar/code.html` (1116/`2faa69f1`) — keduanya
> **UNCHANGED** (paritas metrik: `paritas-metrik.json`; project updateTime
> 2026-12-08T05:28:44Z). Render: `keuangan_sederhana-{390,desktop}.png`,
> `catat_uang_keluar-{390,desktop}.png`. BEFORE aplikasi: `before-app/`.
> Catatan: `design/stitch/keuangan_sederhana/screen.png` = **varian lama**
> ("Keuangan Usaha"/"Tagihan Pelanggan") — bukan acuan; `catat_uang_keluar/screen.png`
> terpotong. SSoT = `code.html` + hash.

## A. `keuangan_sederhana` — aplikasi (BEFORE) vs desain aktif

| # | Seksi | Layout | Warna | Tipografi | Jarak | Status |
|---|---|---|---|---|---|---|
| 1 | Header halaman | App: `LaporanShell` "← Beranda / Rekap harian"; Desain: toko + "Laporan & Keuangan" + subtitle + ikon notif | App netral; Desain hijau/brand | App judul kecil; Desain judul besar | App padat; Desain lega | **BERBEDA** — struktur shell beda (AppShell vs header desain); bukan target tanpa keputusan |
| 2 | Tab 4 laporan | Keduanya baris tab; bentuk beda (App chip rounded teks; Desain segmen lebar) | Sama (aktif teal) | Sama | Desain lebih tinggi | **BERBEDA (kecil)** |
| 3 | Quick period chips | Sama-sama 4 chip (Bulan Ini/7 Hari/Hari Ini/Pilih Tanggal) | Sama | Desain chip filled saat aktif; App sama | Sama | **COCOK** (G8c) |
| 4 | Hero "Total Saldo Operasional Tercatat" + BCA/Kas + info | App: TIDAK ADA; Desain: kartu teal besar + breakdown + baris info | — | — | — | **HILANG** (DROPPED → 0027; guard absensi) |
| 5 | Split Uang Masuk/Keluar + count | App: 2 kartu grid; Desain: 2 kartu lebar + ikon arah bulat | App: angka hijau/merah; Desain sama + bg ikon pastel | App 18px; Desain 20px | App rapat; Desain lega | **COCOK (fungsi)** / beda polish ikon+jarak |
| 6 | Ringkasan Laba Rugi (Bulan Ini) | App: 2 kolom + baris laba bersih; Desain: 3 kolom + chip "Laba Kotor 37,5%" (persentase TIDAK ada di app) | Sama (kartu putih, angka gelap) | Sama | App lebih padat | **BERBEDA (kecil)** — chip % = data turunan (laba kotor/pendapatan) bisa dihitung tanpa baru; **keputusan scope** |
| 7 | CTA "Catat Keluar" | App: 1 tombol outline merah penuh; Desain: tombol outline merah (kiri) + "Catat Masuk" solid (kanan) | Sama | Sama | Sama | Catat Keluar **COCOK**; Catat Masuk **HILANG (DROPPED → 0026)** |
| 8 | Seksi Piutang & UMP | App: judul + 2 kartu total + list polos (status mentah, tanpa kartu/avatar); Desain: 2 kartu total + kartu item ber-avatar/badge status/2 kolom DP-sisa | App tanpa warna status; Desain badge kuning/merah | App teks kecil; Desain dominan | App sangat padat (12 item); Desain lega (3 item contoh) | **BERBEDA** — polish kartu item/badge/2 kolom = kandidat; data & CTA Logika sudah cocok (N1) |
| 9 | CTA per item piutang | App: "Catat Lunas" hanya piutang>0; Desain: "Tagih via WA" + "Catat Lunas" / "Kirim Pengingat" / "Hubungi" | — | — | — | **COCOK (N1)**; Tagih/Pengingat/Hubungi **HILANG (backlog 0026)** |
| 10 | Label jatuh tempo | App: badge merah "Jatuh Tempo Hari Ini" di banyak item (fixture due_date hari ini); Desain: badge kuning/merah per item | App merah; Desain kuning untuk "Menunggu Pelunasan" | Sama | Sama | **COCOK (N2)**, warna badge belum bervariasi |
| 11 | Riwayat Kas Terbaru | App: list + filter 3 + nominal ±; Desain: sama + ikon arah bulat pastel | Sama (hijau/merah) | Sama | App padat | **COCOK (polish ikon kecil)** |
| 12 | Banner ekspor | App: "Unduh CSV" di header + tombol; Desain: banner bawah "Butuh rekap pembukuan bulanan?" + Ekspor CSV | App netral; Desain kartu pastel | Sama | — | **BERBEDA (kecil)** — ada export, tanpa banner |
| 13 | Tabel rekap harian | App: tabel per tanggal di bawah; Desain: TIDAK ADA | — | — | — | **EKSTRA APP** (bagian M7; dipertahankan) |
| 14 | Bottom nav | Sama | Sama | Sama | Sama | **COCOK** |

**Temuan visual penting (data)**: aplikasi menampilkan baris **order DRAFT**
dengan `UMP Rp1.000` (sisa 0) — konsekuensi **hazard `record_payment` DRAFT**
yang tercatat BACKLOG G8c (bukan bug UI G8c; urgensinya naik karena terlihat
di layar Keuangan).

## B. `catat_uang_keluar` — modal aplikasi (G8b/G8c) vs desain

| # | Seksi | Layout | Warna | Tipografi | Jarak | Status |
|---|---|---|---|---|---|---|
| 1 | Sheet + drag handle + header (titik merah/judul/subtitle/X) | Sama | Sama | Sama | Sama | **COCOK** |
| 2 | Hero nominal + badge "Uang Keluar (-)" + Rp + input | Sama (badge kanan atas) | Sama (danger pastel) | App 30px; Desain 36px | Desain lebih besar | **COCOK (beda skala angka)** |
| 3 | Quick chips 4 | Sama | Sama | Sama | Desain chip lebih lebar | **COCOK** |
| 4 | Kategori chips | App: **7 chip** (keputusan c) ringkas↔expand; Desain: 5 chip + tautan "Ubah Kategori" | Sama (aktif teal) | Sama | Sama | **BERBEDA SENGAJA** (ACC keputusan c) + affordance Ubah Kategori **COCOK** |
| 5 | Catatan Pembelian textarea | App: TIDAK ADA; Desain: textarea + counter | — | — | — | **HILANG (DROPPED; target 0025)** |
| 6 | Sumber dana 2 kartu | App: 2 kartu tanpa angka; Desain: 2 kartu + "Saldo: Rp…" | Sama; Desain aktif pastel hijau | Sama | Sama | **COCOK (tanpa saldo)**; saldo **HILANG (DROPPED → 0027)** |
| 7 | Tanggal "Hari Ini … WIB" + Ubah | App: baris + input native (N2); Desain: baris + Ubah | Sama | Sama | Sama | **COCOK** |
| 8 | Bukti Struk/Nota | App: TIDAK ADA; Desain: kartu upload + preview | — | — | — | **HILANG (DROPPED → 0028)** |
| 9 | Kalimat dampak saldo | App: TIDAK ADA; Desain: teks "memotong Kas … Rp3.800.000" | — | — | — | **HILANG (DROPPED → 0027)** |
| 10 | Simpan + Batal | Sama | Sama | Sama | Sama | **COCOK** |
| 11 | Bottom nav di belakang sheet | App: modal z-[60] menutup nav; Desain: nav masih tampak di bawah sheet | — | — | — | **BERBEDA (kecil)** — App lebih benar (aksi tidak terhalang) |

## C. `catat_uang_masuk` (0026 — arsip saja)

- Metrik remote: raw 230.399/`f6f855fa`/226 baris; teks 970/`105f937f`.
- **Belum diekspor lokal** (step read-only); render visual menunggu cycle 0026
  (ekspor in-place saat itu). Tidak dianalisis detail di sini.

## D. Kesimpulan visual (bahan keputusan PREP berikutnya)

1. **Fungsi Keuangan kini sudah ≈ desain** (chips, split, P&L, piutang+Catat
   Lunas, riwayat, Ubah Kategori); selisih yang tersisa = **polish** (kartu item
   piutang, badge status berwarna, ikon arah, jarak/typografi, chip % laba kotor,
   banner ekspor) + **elemen DROPPED** (hero saldo → 0027, Catat Masuk → 0026,
   catatan → 0025, bukti struk → 0028).
2. **Bukan bug**: status mentah (DIKIRIM/DRAFT) di list piutang = belum dipoles;
   DRAFT ber-UMP = hazard DB tercatat (bukan UI).
3. **Kandidat cycle berikut (perlu ACC scope)**: G8d polish kartu piutang/badge
   + chip % laba kotor + banner ekspor (murni UI) — atau langsung 0025 (catatan,
   DB) sesuai urutan yang disetujui.
