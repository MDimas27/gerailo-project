# Evidence - GAP Visual Kritis (3 route) - 17 Des 2026

Prioritas 1 audit Fase 3 (`plans/W4-GAP-VISUAL-KRITIS.md`). UI/presentasi saja - 3 route:
`orders-detail.tsx` (14 GAP), `tab-piutang-ump.tsx` (10 GAP), `tab-rekap-harian.tsx` (9 GAP).

## Struktur

- `red-run/` - bukti RED T1: `hasil-red.json` (39 assertion: 4 PASS / 35 FAIL vs bundle
  pra-implementasi `index-D_nHq2_U.js`), log, screenshot BEFORE HP 3 route.
- `green-run/` - bukti GREEN T5: `hasil-green.json` (**39/39 lulus, 0 FAIL** vs bundle
  `index-D0FRvC0C.js`), log, README catatan jujur.
- `staging/hasil-staging.json` - provenance staging (CI, bundle, CSS, Worker Version ID,
  rollback) + rincian regresi.
- `staging/regresi/` - hasil regresi area terkait (g8f2 sweep-c, probe guard, smoke ringan,
  10 suite hijau pasca #133 + log).
- `screenshots/` - screenshot AFTER desktop+HP 3 route (fixture sintetis, tanpa PII nyata).
- `retest-results.json` - CEK1-CEK10 format kanonik.
- `review.json` - hasil `/ecc-review` verdict **MERGE** (CEK1-CEK10, temuan non-blokir).
- `verify-manual-founder.md` - checklist HP incognito + refresh A-2 (MENUNGGU VERIFY FOUNDER;
  wajib sebelum production gate T7).

## Provenance staging

- CI `49939329430` @ `3005739` 4/4 (quality, db-tests, db-migrate-staging, deploy-staging).
- Bundle `index-D0FRvC0C.js`, CSS `index-qmJz9jJZ.css`.
- Worker staging `846eba26-56be-4e1e-bdef-44d094cd8f02`; rollback
  `390e4c55-d949-4a02-b043-2317f71b432a` (run T4 `49936371042`).
- Angka kanonik dari log CI: pgTAP `Files=32, Tests=942`; Vitest `548 passed (76 file)`.

## Catatan jujur

1. Commit T4b `3005739` adalah commit tambahan di luar target <=5 commit staging (total 6
   termasuk T5-T6) karena GREEN run pertama 38/39 - GS-V10 FAIL akibat kelas dasar komponen
   shared `Card`. Perbaikan hanya di route (`Card` -> `div` wrapper); shared TIDAK diubah.
2. Run regresi pertama gagal 4 suite karena env belum lengkap (SMOKE_ANON_KEY, SMOKE_DESKTOP,
   SMOKE_NAMA_TOKO); rerun env lengkap = 10 suite hijau. Log final hijau tersimpan.
3. Screenshot BEFORE hanya HP (viewport spec 390x844; bundle pra-implementasi sudah
   ter-deploy ulang). File `green-run/BEFORE-*.png` adalah capture pasca-implementasi (nama
   tetap dari spec). Screenshot BEFORE asli ada di `red-run/`. AFTER desktop+HP di `screenshots/`.
4. Dua hex background design-eksak (#FEE2E2 danger, #FEF3C7 warning) dipertahankan di
   `tab-piutang-ump.tsx` sesuai `code.html`; tidak ada token baru/@theme diubah.
