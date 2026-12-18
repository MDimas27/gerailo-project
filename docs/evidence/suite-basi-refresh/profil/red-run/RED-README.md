# RED README — profil-smoke (T1)

- Bundle: `index-BE65o9jS.js`; mode `SMOKE_DESKTOP=1`, `--workers=1`.
- Exit 1. CEK0 bundle PASS. Gagal di **baris 141**: `getByText("Profil usaha & katalog")`
  timeout 30 dtk — halaman settings kini terpisah `"Profil usaha"` + `"Identitas toko"`.
- Bukti: `profil-red.log`, `profil-red.exit.txt`, `retest-results.json` (CEK0 PASS).
- T5 akan sesuaikan section/field/tombol/toast live; guard logo/fallback/validasi/negatif/
  boundary/G7/restore dipertahankan.
