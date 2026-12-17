# Lane Aman — RED Baseline (T1) — Refresh Smoke Katalog

Tanggal: 17 Des 2026 · Sesi: staging (`https://gerailo-staging.mdimas-jobs.workers.dev`)
Bundle staging live terverifikasi HTTP saat T1: **`index-C0Oasgmv.js`** (bukan hash produksi
`index-DgH3E2DH.js`).
Fixture/sesi: `node scripts/smoke-sesi.mjs --env .env.staging --out <temp>/sesi-lane-aman-t1.json`
(bisnis uji order=249; email di-mask di output; file sesi tidak disimpan di repo).
Mode: `SMOKE_DESKTOP=1` (Chromium desktop viewport 390×844), `--workers=1` serial.
Semua spec dijalankan **tanpa edit** (baseline RED). Nol perubahan kode aplikasi/DB.
Log lengkap + exit code per spec ada di folder ini; PII/secret tidak dicetak.

## Hasil RED (nyata dari run T1)

| Spec | Exit | Hasil sebelum gagal | Kegagalan nyata (assert pertama) | File bukti |
|---|---|---|---|---|
| `tests/katalog-smoke.spec.ts` | 1 | CEK0 PASS (`index-C0Oasgmv.js`), CEK1 PASS, CEK1b PASS, CEK2 PASS (foto=2 tampil=true) | **CEK3**: `getByRole('heading', { level: 1 })` menerima `"Katalog Produk"` ≠ expected `"TEST-UI-mxckjjl0"` (timeout 30 dtk) — h1 katalog berubah di G8h/G8i; spec lama masih menuntut h1 = nama toko | `katalog-smoke.log`, `katalog-smoke.exit.txt`, `katalog-smoke/retest-results.json`, 2 screenshot |
| `tests/g8-smoke.spec.ts` | 1 | CEK0–CEK7d (bundle, judul, modal keluar, T9, negatif RPC, reversi, tanggal lampau, viewport HP, chips/P&L/riwayat) berjalan sebelum throw; hasil parsial tidak ter-flush karena `smoke-results.json` ditulis di akhir test | **CEK8**: `TimeoutError: locator.innerText: Timeout 15000ms exceeded` menunggu `[data-piutang-item] ... [data-badge-status]` — selector badge lama; live G8h memakai `data-g8h="p3-badge"` | `g8-smoke.log`, `g8-smoke.exit.txt`, `g8-smoke/g8c-modal-hp.png` |
| `tests/katalog-pelacakan-smoke.spec.ts` | 1 | S1 PASS (`index-C0Oasgmv.js`), S1b PASS (bundle = CI), S2 PASS (header toko + Chat Toko) | **S3**: `lebar kartu 358px` (expected <200px untuk grid 2 kolom HP) — **temuan di luar dugaan awal**: produk list live + desain aktif 15 Des (`design/stitch/katalog_produk_publik/code.html` `.flex flex-col gap-space-md`) sekarang **1 kolom vertikal**, bukan grid 2 kolom lama. Kandidat update assert S3 di T4 dengan alasan desain aktif + implementasi live (perlu dicatat di plan/deviasi); S8/S9 belum tercapai di T1 karena `catat` berhenti di S3 | `katalog-pelacakan.log`, `katalog-pelacakan.exit.txt`, `katalog-pelacakan/smoke-results.json` |

## Catatan jujur

- Sesuai desain spec lama (single-test, `catat`/expect abort di kegagalan pertama), T1
  hanya membuktikan kegagalan pertama tiap suite. Kegagalan berikutnya (mis. CEK5 label
  CTA, CEK8 selector tagih WA, S8/S9 CTA/footer) akan muncul berurutan dan ditangani di
  T2–T4 (setiap perubahan assert wajib alasan dokumen/implementasi live; footer = OPSI i
  ACC founder).
- **S3 `katalog-pelacakan`**: bukan bug aplikasi; desain lokal aktif (ekspor 15 Des)
  memang mengubah daftar produk menjadi 1 kolom penuh (`.flex flex-col`), sehingga
  assert "grid 2 kolom HP" warisan desain lama sudah basi. Usul: update S3 menjadi
  assert layout daftar 1 kolom/lebar kartu penuh (mis. `width >= 300px` dan/atau
  `article` bertumpuk vertikal) pada T4 + catat di deviasi plan; **belum dilakukan di T1**.
- `g8-smoke` membuat order/jurnal uji staging (pola jurnal uji permanen #99 — tidak
  dihapus); `katalog-smoke` restore profil/produk di `afterAll`.
- Tidak ada edit pada `apps/web/**`, `packages/**`, migrasi, RPC, RLS, `money.ts`,
  shared, `@theme`, `index.css`, `components/**`, Worker, `vite.config.ts`, `main.tsx`,
  `docs/SSOT`, `design/stitch/**`.
