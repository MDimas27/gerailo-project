# RED README — order-stitch-smoke (T1)

- Bundle: `index-BE65o9jS.js`; mode `SMOKE_DESKTOP=1`, `--workers=1`.
- Exit 1. Gagal di **baris 163**: `getByText("Pesanan dikonfirmasi")` timeout 45 dtk
  (detail order G8h memakai stepper D2 `"Alur pesanan"`; teks lama tidak ada).
- 7 check PASS sebelum gagal: O1, O2a, O2b, O3, O3b (guard DP>total), O2c simpan draft,
  O7a DRAFT tanpa stepper.
- Bukti: `order-stitch-red.log`, `order-stitch-red.exit.txt`, `hasil-smoke.json`,
  screenshot `after/paste-desktop.png` + `after/paste-konfirmasi-desktop.png`.
- T2 akan update selector/flow detail G8h/G8i; guard O1–O10 dipertahankan.
