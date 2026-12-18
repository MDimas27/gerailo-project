# RED README — qris-smoke (T1)

- Bundle: `index-BE65o9jS.js`; mode `SMOKE_DESKTOP=1`, `--workers=1`.
- Exit 1. CEK0 bundle PASS. Gagal di **baris 113**: `getByText("QRIS tersimpan")` timeout
  60 dtk — `input[type=file]` pertama kini menunjuk upload logo di seksi Profil usaha/
  Identitas toko, QRIS tidak terunggah.
- Catatan: baseline berpotensi mengunggah file uji ke input logo (bukan QRIS) pada fixture
  staging; T6 akan scope selector ke seksi QRIS + verifikasi/restore fixture.
- Bukti: `qris-red.log`, `qris-red.exit.txt`, `retest-results.json` (CEK0 PASS).
