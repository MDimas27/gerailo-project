# RED run G8f-2 Tahap C (T13b, 16 Des 2026)

- **Bundle pra-Tahap C (GS-C0)**: `index-B8T-8Ngx.js` (staging live @ `e0876ee`;
  hash cocok `harap=/assets/index-B8T-8Ngx.js` — anti RED-overtake #115-1).
- **Bukti**: `hasil-red.json` — **27 assertion: 12 PASS-flag · 15 FAIL-flag**.
  Semua assert computed MERAH tepat pada 3 titik yang dijanjikan plan:
  - **GS-C8/C9** focus ring date input: `boxShadow` pra-sweep memuat
    `rgb(204, 251, 241)` (primary-soft) → harap `rgb(15, 118, 110)`
    (primary-container) + class masih `focus:ring-primary-soft`.
  - **GS-C10** wrapper katalog 404: `backgroundColor = rgb(247, 248, 250)`
    (`bg-background` bare) → harap transparan (`body` global
    `rgb(247, 248, 250)` sudah PASS-flag).
- **Class-guard MERAH (nilai warna identik sejak G8f-1 — #119, dinyatakan jujur)**:
  - GS-C1/C3/C5 empty: class `text-muted` (color computed `rgb(102, 112, 133)`
    PASS-flag — nilai sama, RED lewat class).
  - GS-C2/C6 error: class `text-danger` (computed `rgb(220, 38, 38)` PASS-flag).
  - GS-C4 cashflow tabel (fixture 1 row): `text-success` / `text-danger`
    (computed `rgb(21, 128, 61)` / `rgb(220, 38, 38)` PASS-flag).
  - GS-C7 UMP warning (fixture 1 row): `bg-warning/10 text-warning` (computed
    color `rgb(217, 119, 6)` + background `oklab(... / 0.1)` PASS-flag).
  - GS-C11 auth loading (delay REST `businesses`): class `text-muted`
    (computed `rgb(102, 112, 133)` PASS-flag).
- **Intercept REST** (deterministik, nol tulis DB): `v_pnl_bulan` → `[]` /
  abort; `v_arus_kas` → `[]` / 1 row fixture; `v_piutang_ump` → `[]` / abort /
  1 row fixture (UMP 10.000; `customer_telepon: null` — tanpa PII);
  `businesses` ditahan untuk state loading auth.
- **Screenshot** (aman, tanpa PII): `GS-C1-pnl-empty.png` ·
  `GS-C2-pnl-error.png` · `GS-C3-cashflow-empty.png` · `GS-C4-cashflow-tabel.png`
  · `GS-C5-receivables-empty.png` · `GS-C6-receivables-error.png` ·
  `GS-C7-ump-warning.png` · `GS-C8-date-input-focus.png` ·
  `GS-C9-date-input-focus.png` · `GS-C10-katalog-404.png` ·
  `GS-C11-auth-loading.png`.
- **Spec**: `tests/g8f2-sweep-tahap-c.spec.ts` (Playwright — bukan Vitest, N6).
- **Log**: `playwright-red.log` — `1 passed (1.4m)` (test lolos karena semua
  assert dicatat `lulus=false` tanpa throw; data-state jujur, tidak ada GS
  yang di-skip).
- **Eksekusi**: `SMOKE_EXPECT_BUNDLE=index-B8T-8Ngx.js` · `SMOKE_SESSION_JSON`
  sesi staging fresh (`scripts/smoke-sesi.mjs --env .env.staging`) ·
  `SMOKE_SUPABASE_URL` env staging · `pnpm exec playwright test
  tests/g8f2-sweep-tahap-c.spec.ts --workers=1 --reporter=line` · viewport
  390×844 · dijalankan **SEBELUM T13c (sweep) di-push**.
