# F-DEV1 FIX — RED Baseline (T1)

Tanggal: 18 Des 2026 · Lingkungan: staging `https://gerailo-staging.mdimas-jobs.workers.dev`
Bundle staging live terverifikasi HTTP: **`index-C0Oasgmv.js`** (bukan hash produksi
`index-DgH3E2DH.js` — env build #56/#134).
Mode: `SMOKE_DESKTOP=1` (Chromium 390×844), sesi staging fresh via
`node scripts/smoke-sesi.mjs --env .env.staging` (file sesi di temp, tidak masuk repo).
Fixture: Siti sintetis (docs/ACCOUNTING-RULES.md: 3×Rp75.000=Rp225.000; total Rp240.000;
DP Rp100.000; piutang Rp140.000) via route intercept REST schema-akurat — mock
`order_items` meniru PostgREST: select invalid `nama_produk`/`subtotal` → HTTP 400 42703;
valid → 200 baris schema 0003 tanpa field invalid; storage mock PNG 1×1 sintetis.
Nol tulis DB; nol perubahan aplikasi.

## Hasil RED (nyata vs bundle pra-fix `index-C0Oasgmv.js`)

| Test | Hasil | Detail aktual |
|---|---|---|
| GS-F0 bundle pra-fix | PASS | `aktual=/assets/index-C0Oasgmv.js harap=/assets/index-C0Oasgmv.js` |
| GS-F1 console/HTTP 400 = 0 | **FAIL** | `consoleErrors=3` — 3× `Failed to load resource: the server responded with a status of 400 (Bad Request)` dari query `order_items` lama |
| GS-F2 produk piutang tampil | **FAIL** | strip = `"Order #ORD-20261218-001 Terima barang + bayar"` (fallback; bukan `"Sambal Uji"`) |
| GS-F3 subtotal Rp225.000 | **FAIL** | total = `"Rp140.000"` (fallback piutang) vs harap `"Rp225.000"` (75000×3 via money.ts) |
| GS-F4 foto produk + null graceful | **FAIL** | `img count=0` (harap 1 dari `foto_paths[0]` join `products`) |

## Bukti

- `hasil-red.json` — format status/`shotDir`/`hasil` (5 baris; GS-F0 PASS, GS-F1–F4 FAIL).
- `f-dev1-t1.log` — output Playwright lengkap + exit code 1 (`f-dev1-t1.exit.txt`).
- `BEFORE-piutang-ump.png` — screenshot tab Piutang & UMP baseline.
- Mock kontrak schema: hanya kolom nyata `order_id, product_id, qty, harga_satuan` +
  `products(nama,foto_paths)` + `orders!inner(business_id)`; tidak menyalin kolom invalid
  dari fixture lama (menghindari penutupan bug F-DEV1).

## Catatan

- RED terbukti SEBELUM T2 (belum ada edit `reports-daily.tsx`).
- `expect(gagal).toHaveLength(0)` membuat test exit 1 (sesuai baseline RED);
  `afterAll` tetap menulis JSON utuh.
