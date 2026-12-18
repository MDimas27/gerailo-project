# RED README — ui-quickwins-smoke (T1)

- Bundle: `index-BE65o9jS.js`; mode `SMOKE_DESKTOP=1`, `--workers=1`.
- Exit 1. CEK0 bundle PASS, CEK1 beranda PASS, CEK2 orders PASS, CEK3 products PASS.
  Gagal di **baris 130**: exact `"Profil toko"` timeout 20 dtk — settings kini
  `"Profil usaha"` + `"Identitas toko"`.
- Bukti: `ui-quickwins-red.log`, `.exit.txt`, `retest-results.json` (4 PASS),
  screenshot `CEK1-beranda.png`, `CEK3-products.png`.
- Catatan: `CEK2-orders.png` fullPage 390×79.715 px (5,1 MB) tidak diarsipkan agar repo
  tidak membengkak; hasil CEK2 tercatat di `retest-results.json` + log.
- T4 update heading settings; HeaderToko 4 layar + guard mojibake dipertahankan.
