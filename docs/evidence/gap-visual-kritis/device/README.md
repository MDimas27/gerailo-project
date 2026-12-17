# Device Verify (HP e8c955c3, incognito) - GAP Visual Kritis 3 route - 17 Des 2026

Bukti verifikasi checklist `verify-manual-founder.md` V1-V10 dijalankan **agent via raw CDP**
atas permintaan founder (HP USB debug aktif, Chrome incognito terbuka). Bukan verifikasi
personal founder - sign-off founder tetap diperlukan.

## Metode & provenance

- HP Android `e8c955c3`, Chrome 158, target CDP `http://127.0.0.1:9223` (`adb forward
  tcp:9223 localabstract:chrome_devtools_remote`; `/json/version` memuat
  `Android-Package: com.android.chrome`; **tanpa** `adb shell input`/`uiautomator`).
- Tab: **New Incognito tab** (`chrome-native://newtab/`). Sesi fixture staging
  `TEST-UI-mxckjjl0` (`test-ui-stitch2-mxckjjl0@test.local`) di-inject ke localStorage
  origin staging (owner JWT fixture; bukan akun founder).
- SW unregister + Cache Storage dibersihkan; navigasi cache-buster; lalu **reload x2**
  (`Page.reload ignoreCache`, masing-masing menunggu DOM siap).
- Lingkungan: `https://gerailo-staging.mdimas-jobs.workers.dev`; bundle terverifikasi
  `/assets/index-D0FRvC0C.js` (awal dan akhir).
- Order fixture: detail `b970b91f-b83e-4965-b44e-11c48e34062a` (`ORD-20261215-001`,
  DIKIRIM, sisa Rp50.000, pelanggan/synthetic "Maya Uji"); cancelable
  `abe35954-21b9-4049-a236-bdf78f3fcd31` (`ORD-20261216-008`, SIAP_DIKIRIM).
- Raw hasil: `hasil-device.json` (17 checks: 15 lulus / 2 flag - lihat koreksi di bawah).
- Screenshot: `CEK-D1-orders-detail*.png` (V1-V4), `CEK-D5-sticky-bar.png` +
  `CEK-D5b-modal-pelunasan.png` (V5), `CEK-D6-cancel-button.png` (V6),
  `CEK-D7-piutang-ump*.png` (V7-V8), `CEK-D9-rekap-harian*.png` (V9-V10).

## Koreksi jujur atas 2 flag raw run

1. **V7 FALSE-NEGATIVE evaluator (bukan cacat aplikasi).** Raw check V7 ditandai FAIL
   karena guard script sementara memakai substring `includes("bg-primary")` yang juga
   cocok dengan token `bg-primary-container` (kelas aktif chip memang `bg-primary-container`).
   Nilai terukur device di raw run sudah sesuai target: piutang Rp990.000 color
   `rgb(217, 119, 6)`, UMP Rp703.000 color `rgb(0, 92, 85)`, `borderLeftWidth=4px`,
   chip aktif bg `rgb(15, 118, 110)`, chip nonaktif bg `rgb(255, 255, 255)` color
   `rgb(62, 73, 71)`; kelas elemen sesuai commit `b1c4fc8` dan GS-V15-V19 GREEN 39/39.
   Raw JSON tidak diubah; koreksi dicatat di README ini + checklist.
2. **V10b console BELUM bersih - temuan PRA-ADA F-DEV1 (di luar scope Q1).** Tidak ada
   JS console error / exception; tetapi Chrome log mencatat **3x HTTP 400** dari REST
   `order_items?...select=order_id,nama_produk,subtotal,...` saat tab Piutang & UMP dibuka.
   Dibuktikan via REST staging: status 400 `code=42703` `column order_items.nama_produk
   does not exist` (kolom `order_items` nyata: id, order_id, business_id, product_id,
   variant_id, qty, harga_satuan, created_at; `subtotal` juga bukan kolom). Sumber query
   `apps/web/src/routes/reports-daily.tsx:107-111` (`produkPiutang`); git blame baris =
   commit `1b65485` (G8h T3, 11 Des 2026) - **PRA-ADA, bukan regresi sesi GAP Visual
   Kritis**; `reports-daily.tsx` di luar scope 3 route (Q1). Dampak UI: info produk item
   piutang fallback ke `Order #<nomor>` dan query diulang React Query. Detail:
   `temuan-F-DEV1-console-400.md`.
3. **Catatan percobaan ulang**: percobaan rerun device setelah run pertama gagal karena
   HP mendapat `net::ERR_FAILED` dari staging (halaman lain seperti example.com normal);
   run pertama sudah lengkap dan `hasil-device.json` raw run pertama tetap utuh. Tidak ada
   data hasil yang direkayasa.
4. Data di screenshot = fixture staging sintetis (`TEST-UI-mxckjjl0`, nama/telepon/alamat
   uji), tanpa PII nyata.
