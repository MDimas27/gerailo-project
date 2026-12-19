# Verifikasi Manual Founder — Work Order (Fase 7) di HP

> **Status: BELUM diverifikasi founder.** Wajib selesai SEBELUM gate production Work Order
> (production deploy/tag terpisah; staging sudah REVIEW MERGE 19 Des 2026).
> Domain staging: `https://gerailo-staging.mdimas-jobs.workers.dev`
> Gunakan tab incognito + refresh ×2 (pola #96); catat hasil per V-item di bawah.
> Jangan menyalin token/sesi/email ke file ini — hanya status PASS/FAIL + catatan singkat.

Fixture staging yang disiapkan smoke (data sintetis, tidak menyentuh data founder):
bisnis `Toko WO Smoke <stamp>` + work order `Servis AC Siti Smoke` (total Rp500.000,
DP Rp100.000, material Rp150.000, upah teknisi Rp100.000), teknisi `Budi Smoke`,
penerima `Ibu Ratna`; sudah completed + lunas + biaya operasional `Transport` Rp50.000.

| # | Cek | Langkah | Harapan | Hasil |
|---|---|---|---|---|
| V0 | Bundle staging | Buka `/`, cek `/assets/index-Z1Tx-mqm.js` (atau bundle staging terbaru saat verifikasi) | bundle = catatan CI terakhir | [ ] PASS / FAIL |
| V1 | Mode Switcher | Login akun uji → `/orders` | tampil segmen `Semua \| Produk \| Jasa & Proyek`; mode Produk tetap daftar pesanan existing | [ ] |
| V2 | Dashboard Jasa & Proyek | Ketuk `Jasa & Proyek` | banner `Jadwal Hari Ini` + kartu work order + nama teknisi/status; filter status berfungsi | [ ] |
| V3 | Buat Work Order | `/work-orders/new` → isi judul/PIC/tanggal/estimasi 500000/material 150000/fee 100000 + 2 checklist → Simpan | tersimpan → detail dengan nomor `WRK-…`, status Survei, token tidak tampil di layar publik | [ ] |
| V4 | Assign + DP | Detail owner: pilih teknisi + tanggal/jam → simpan; `Catat Pembayaran` DP 100000 | status `Dijadwalkan`; badge `DP Diterima`; tombol WA Dijadwalkan/Penawaran menghasilkan teks berisi link `/t/wrk_…` tanpa HP penuh/alamat/HPP | [ ] |
| V5 | Tampilan teknisi (HP) | Login user teknisi di HP yang sama → `/orders` | hanya tugas yang di-assign (RLS UI); TANPA menu/angka Keuangan/Laba Rugi/HPP; `Mulai Kerjakan`, checklist centang/tambah, catatan, foto sebelum/sesudah (kompresi), `Ajukan Selesai` (nama penerima) | [ ] |
| V6 | Owner review & selesai | Owner refresh detail → `Tandai Selesai` | status `Selesai`, blok Selesai & Serah Terima menampilkan nama penerima + timestamp; panel keuangan owner menampilkan estimasi/material/upah; jurnal Tj2/Tj3 terbentuk (bukan diuji di HP) | [ ] |
| V7 | Pelunasan + biaya | Owner `Catat Pembayaran` 400000 → badge `Lunas`; `Catat Biaya` 50000 `6-6040` KAS | status tetap Lunas; baris biaya tampil | [ ] |
| V8 | Pelacakan publik | Buka `/t/wrk_…` di tab incognito (tanpa login) | progres 4 tahap, checklist, foto signed ≥1, PIC + telepon termasking `0812-****-…`, penerima + timestamp, `Pembayaran lunas.`; TIDAK ada HPP/material/lokasi/HP penuh/tombol internal | [ ] |
| V9 | Rotasi token | Owner rotasi tautan (bila tombol tersedia via UI; RPC `rotate_work_share_token`) | tautan lama 404/`Pekerjaan tidak ditemukan`, tautan baru tampil | [ ] |
| V10 | Kebersihan | Tab console/network saat alur V1–V8 | 0 console error, 0 page error pada alur utama | [ ] |

Catatan founder (opsional):

- ______________________________________________
- ______________________________________________

Setelah V0–V10 PASS + ACC founder: jalankan `production.yml` (approval environment
production), verifikasi bundle/Worker production, smoke produksi read-only, lalu tag
`work-order-production-v1` SEBELUM commit docs penutup produksi (#75). Go-Publish tetap
gate Track D terpisah.
