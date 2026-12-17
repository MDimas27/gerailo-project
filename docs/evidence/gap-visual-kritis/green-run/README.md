# Green Run - GAP Visual Kritis (T5)

- Spec: `tests/gap-visual-kritis.spec.ts` (GS-V0–GS-V33, 39 assertions).
- Run final: bundle staging `index-D0FRvC0C.js` @ commit `3005739` (CI `49939329430`),
  hasil `hasil-green.json`: **39/39 lulus, 0 FAIL** (1 passed, 8.0s).
- Log: `playwright-green.log`.

## Catatan jujur

1. Percobaan GREEN pertama dijalankan terhadap bundle `index-D6o3ANDG.js` (T4 `ff1ad38`)
   dan menghasilkan **38/39** — `GS-V10 piutang-callout` FAIL karena wrapper memakai
   komponen shared `Card` yang membawa kelas dasar `rounded-card border border-border p-4
   shadow-[...]`. Perbaikan presentasi dilakukan di route saja (`Card` -> `div` wrapper)
   pada commit `gap-visual: T4b` `3005739`; komponen shared `Card` TIDAK diubah.
   Setelah deploy CI `49939329430`, GREEN final 39/39.
2. Spec menamai screenshot `BEFORE-*.png` (nama tetap dari fase RED). Pada GREEN run,
   `BEFORE-orders-detail.png`, `BEFORE-tab-piutang-ump.png`, `BEFORE-tab-rekap-harian.png`
   di folder ini adalah capture **pasca-implementasi** (identik byte dengan
   `../screenshots/AFTER-*-hp.png`). Screenshot BEFORE pra-implementasi yang asli ada di
   `../red-run/` (dibuat sebelum T2 di-push, bundle `index-D_nHq2_U.js`).
