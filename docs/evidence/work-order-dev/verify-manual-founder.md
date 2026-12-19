# Verifikasi Manual Founder — Work Order (Fase 7) di HP

> **Status: TERISI — agent-assisted device verification 19 Des 2026 via raw CDP 9223, 36/36 PASS**
> (HP `e8c955c3`, Chrome 159 Android, tab incognito; metode: interaksi DOM via CDP tanpa `adb shell input`,
> sesi disuntik localStorage dari akun uji sintetis, foto via `File`/`DataTransfer` PNG 1x1).
> **Bukan verifikasi personal founder** — founder tetap memutuskan ACC production setelah meninjau evidence.
> Evidence: `docs/evidence/work-order-dev/device/hasil-device-verifikasi.json` + `device/V*-hp.png`.
> Domain staging: `https://gerailo-staging.mdimas-jobs.workers.dev` · bundle **`index-Z1Tx-mqm.js`**.

Fixture device (data sintetis, tidak menyentuh data founder): bisnis `Toko WO Device <stamp>` +
work order **`Servis AC Siti Device`** (`WRK-20261219-002`; total Rp500.000, DP Rp100.000, material
Rp150.000, upah teknisi Rp100.000), teknisi **`Budi Device`**, penerima **`Ibu Ratna`**; work order
kedua `Servis Lain Device` (tanpa teknisi) untuk uji RLS UI.

| # | Cek | Langkah | Harapan | Hasil |
|---|---|---|---|---|
| V0 | Bundle staging | Buka `/`, cek `/assets/index-Z1Tx-mqm.js` + tab CDP `Android-Package: com.android.chrome` | bundle = catatan CI terakhir | **[x] PASS** — `index-Z1Tx-mqm.js`; Chrome/159.0.8154.107 (`com.android.chrome`) |
| V1 | Mode Switcher | Login owner uji → `/orders` | segmen `Semua \| Produk \| Jasa & Proyek`; mode Produk tetap daftar pesanan existing | **[x] PASS** — teks switcher lengkap; mode Produk → heading pesanan existing; screenshot `V1-orders-mode-produk-hp.png` |
| V2 | Dashboard Jasa & Proyek | Ketuk `Jasa & Proyek` | banner `Jadwal Hari Ini` + kartu work order + nama teknisi/status; filter status berfungsi | **[x] PASS** — banner tampil, kartu work order usaha tampil (`Servis Lain Device`), filter Semua..Selesai ada; screenshot `V2-dashboard-jasa-hp.png` |
| V3 | Buat Work Order | `/work-orders/new` → isi judul/PIC/tanggal/estimasi 500000/material 150000/fee 100000 + 2 checklist → Simpan | tersimpan → detail dengan nomor `WRK-…`, status Survei | **[x] PASS** — `WRK-20261219-002`, status `survey`, checklist 2 item; screenshot `V3-form-buat-hp.png`, `V3b-detail-survey-hp.png` |
| V4 | Assign + DP | Detail owner: pilih teknisi `Budi Device` + tanggal/jam → simpan; `Catat Pembayaran` DP 100000; tombol WA | status `Dijadwalkan`; badge `DP Diterima`; teks WA memuat link `/t/wrk_…` tanpa HP penuh/alamat/HPP | **[x] PASS** — status `scheduled`; WA penawaran `Rp500.000`+DP+link; WA dijadwalkan `Budi Device`+`21 Des 2026`+link; badge `dp_received`; screenshot `V4-scheduled-dp-hp.png` |
| V5 | Tampilan teknisi (HP) | Login user teknisi → `/orders` → detail → `Mulai Kerjakan`, checklist centang/tambah, catatan, foto sebelum/sesudah, `Ajukan Selesai` (Ibu Ratna) | hanya tugas assigned (RLS UI); TANPA menu/angka Keuangan/Laba Rugi/HPP; bukti terkirim, status tetap `in_progress` | **[x] PASS** — hanya `Servis AC Siti Device` tampil (`Servis Lain Device` absen), nol elemen keuangan/HPP, panel `wo-keuangan` absen; `in_progress`; checklist centang + kustom `Pasang pipa`; catatan; 2 foto terunggah (`wo-photo-item`=2); `proof_submitted` + tanpa tombol owner; screenshot `V5-teknisi-foto-progress-hp.png`, `V5b-teknisi-proof-terkirim-hp.png` |
| V6 | Owner review & selesai | Owner refresh detail → `Tandai Selesai` | status `Selesai`, blok Selesai & Serah Terima menampilkan nama penerima + timestamp; panel keuangan owner; jurnal Tj2/Tj3 terbentuk | **[x] PASS** — status `completed`, `Ibu Ratna` + timestamp tampil, panel keuangan `Rp500.000`, WA selesai `Rp400.000`; cek server-side jurnal `Tj1,Tj2,Tj3` seimbang (`kejadian=Tj1,Tj2,Tj3; seimbang=true`); screenshot `V6-selesai-owner-hp.png` |
| V7 | Pelunasan + biaya | Owner `Catat Pembayaran` 400000 → `Lunas`; `Catat Biaya` 50000 `6-6040` KAS `Transport` | status tetap Lunas; baris biaya tampil | **[x] PASS** — badge `paid`; baris `Transport` tampil; status tetap `paid`; screenshot `V7-lunas-biaya-hp.png` |
| V8 | Pelacakan publik | Buka `/t/wrk_…` tanpa sesi (localStorage dibersihkan) | progres 4 tahap, checklist, foto signed ≥1, PIC + telepon termasking `0812-****-7890`, penerima + timestamp, `Pembayaran lunas.`; TIDAK ada HPP/material/lokasi/HP penuh/tombol internal | **[x] PASS** — `data-status=completed`, stepper + checklist, 2 foto `object/sign/` termuat (`naturalWidth>0`), `0812-****-7890`, `Ibu Ratna`, `lunas`, jadwal + `Budi Device`; nol HPP/material/alamat/HP penuh; screenshot `V8-publik-tracking-hp.png` |
| V9 | Rotasi token | Cek Worker API + RPC `rotate_work_share_token` | tautan lama 404, tautan baru 200; API 200 `no-store`, foto signed tanpa `storage_path` | **[x] PASS** — API 200 `no-store`, `photos=2` signed tanpa `storage_path`, token invalid 404; rotasi format `wrk_` 32-hex lama 404/baru 200 (tombol rotasi tidak dirender di UI detail — sesuai scope T6.3; diverifikasi via RPC + API) |
| V10 | Kebersihan | Console/network saat alur V1–V8 | 0 console error, 0 page error, 0 bad response pada alur utama | **[x] PASS** — `console=0 page=0 bad=0` |

Catatan founder (opsional):

- ______________________________________________
- ______________________________________________

**Total: 36/36 assertion device PASS** (`device/hasil-device-verifikasi.json`).
Setelah founder meninjau + **ACC PRODUCTION WORK ORDER**: dispatch `production.yml` (approval
environment production), verifikasi migrasi 0034–0037 production, health + smoke produksi read-only,
**tag `work-order-production-v1` SEBELUM commit docs penutup produksi (#75)**, lalu Go-Publish tetap
gate Track D terpisah.
