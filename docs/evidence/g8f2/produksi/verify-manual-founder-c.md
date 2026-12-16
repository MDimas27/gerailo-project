# Verify Manual Founder — G8f-2 Tahap C (Modul 1) · SEBELUM production gate T15

> **Status: MENUNGGU VERIFY FOUNDER.** Production deploy (`production.yml`) dan tag
> `g8f-2-production-v3` **DILARANG** sebelum founder menyelesaikan checklist ini dan
> memberikan **"ACC production T15"** (N10; pola #75).
>
> **Staging yang diverifikasi:** https://gerailo-staging.mdimas-jobs.workers.dev
> · bundle **`index-D_nHq2_U.js`** (CI `49737397233` @ `485d40c`) · CSS `index-luIZDu4S.css`.
> **Wajib: incognito + refresh ×2** (bypass SW/cache PWA — LESSONS #113/#124).
> Cek bundle: view-source → cari `index-D_nHq2_U.js`.

| # | Cek | Halaman | Harapan | OK |
|---|---|---|---|---|
| V-c1 | Focus ring modal Catat Keluar | `/reports/daily` → tab Arus Kas → tombol **Catat Keluar** → seksi "Tanggal & Waktu Transaksi" → **Ubah** → fokus input tanggal | Ring fokus **hijau tua** (`rgb(15,118,110)` / primary-container #0f766e), BUKAN mint muda (#ccfbf1) | [ ] |
| V-c2 | Focus ring input tanggal chip | `/reports/daily` → tab Arus Kas → chip **Pilih Tanggal** → fokus input tanggal | Ring fokus hijau tua (primary-container) — sama seperti V-c1 | [ ] |
| V-c3 | 4 tab Keuangan tetap berfungsi | `/reports/daily` | Klik **Arus Kas · Laba Rugi · Piutang & UMP · Rekap Harian** → chip aktif + panel berganti; angka lama tidak berubah | [ ] |
| V-c4 | Laporan lama tetap normal | `/reports/pnl`, `/reports/cashflow`, `/reports/receivables` | Halaman render normal; teks sekunder abu `#667085`; angka masuk hijau `#15803d` / keluar merah `#dc2626`; peringatan UMP kuning `#d97706` (bila UMP > 0); tanpa perubahan layout | [ ] |
| V-c5 | Auth | `/auth/login` (incognito tanpa sesi) + `/auth/register` | Halaman masuk/daftar normal; tidak ada teks/komponen hilang atau rusak | [ ] |
| V-c6 | Katalog publik /toko/:slug | `/toko/<slug-toko>` | Halaman katalog normal; latar halaman tetap `#F7F8FA` (wrapper transparan, body global); trust section "Kenapa Berbelanja di …?" + sticky "Chat Toko via WA" tampil; **tanpa** keranjang/angka stok/rating/Estimasi Tiba/HPP/Bukti | [ ] |
| V-c7 | Katalog 404 | `/toko/slug-tidak-ada-uji` | "Halaman tidak ditemukan"; latar halaman tetap normal (`#F7F8FA`) | [ ] |
| V-c8 | Sanity halaman seller | `/` Beranda · `/orders` Pesanan · `/products` Produk · `/paste` Smart Paste · `/settings` Pengaturan | Semua tampil normal seperti sebelumnya; tidak ada komponen tak ber-style / teks rusak | [ ] |
| V-c9 | Cache PWA | incognito + refresh ×2 | Bundle aktif = `index-D_nHq2_U.js`; tidak ada error console merah di halaman yang dicek | [ ] |
| V-c10 | Tidak ada perubahan perilaku | semua di atas | Tidak ada fitur/angka baru; kelas hanya diganti nama token (nilai warna sama) + ring & wrapper (2 perubahan visual yang disengaja) | [ ] |

**Bukti otomatis pendukung (staging, sudah lulus):**
- `tests/g8f2-sweep-tahap-c.spec.ts` 27/27 HIJAU (`docs/evidence/g8f2/staging/hasil-hijau-c.json`)
- 8/11 screenshot BEFORE/AFTER byte-identik; 3 beda tepat V-c1/V-c2/V-c7
  (`docs/evidence/g8f2/staging/after-c/` vs `red-run-c/`)
- cek-token: 22 → 0 token (`docs/evidence/g8f2/cek-token-c/`)
- probe guard publik 10/10 · smoke ringan 18/18 (4 tab · auth · katalog subset) · m1-auth 73/73
- review MERGE: `docs/evidence/g8f2/review-tahap-c.json` (CEK1–CEK10)

**Sign-off founder (setelah selesai):**
- [ ] Semua V-c1..V-c10 di atas OK (catat catatan/keluhan bila ada)
- [ ] **"ACC production T15"** diberikan eksplisit → agent dispatch `production.yml`
      (environment production, approval founder) → health + smoke produksi → tag
      `g8f-2-production-v3` **SEBELUM** commit docs penutup produksi (#75).

**Rollback target produksi:** Worker Version ID saat ini
`e9b9ac9b-9df8-477d-89ab-1fb3efb518a5` (bundle produksi `index-CUgQdm5P.js`, M1 Extended).
Tahap C = **nol migrasi DB** (rollback Worker via `wrangler versions rollback`).
