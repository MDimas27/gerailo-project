# Track B-3 Partial — OPSI Custom (24 Des 2026)

**Status:** SELESAI STAGING (REVIEW `MERGE`). **TANPA production deploy / tag** (soak >=2 hari; internal beta via CI staging).

## Kontrak
- Migrasi additive forward-only `packages/supabase/migrations/0039_opsi_custom.sql` + `packages/supabase/types/db.ts` (commit sama `55d4e58`):
  - `app_settings.ai_quota_daily` (`bigint NOT NULL DEFAULT 0 CHECK (>= 0)`) — STARTER = 0, Pro > 0 via admin.
  - `app_settings.feature_flags` jsonb hanya `work_mode_enabled` & `advanced_reports` (boolean).
  - `subscriptions.metadata` jsonb terisi saat `admin_aktifkan_langganan` (6-arg; overload 4-arg di-drop).
- **NOL** Billing Gateway / Midtrans / Xendit / Worker route baru / RPC baru / enum-status baru.
- **Deviasi ACC "DB+OTP saja (Recommended)"**: OP-7/8/9 TIDAK diimplementasi — tanpa UI "Kuota AI: 0/hari" / toggle flags di `/settings`, tanpa gating Mode Switcher `/orders`. Menjaga ruling UI-STITCH-4 (kuota AI dibuang dari UI) + Work Order Fase 7 live.

## Angka kanonik (dari log CI `51483068911` @ `6903846`)
- Vitest **610 passed (83 file)** — golden OPSI `OP-1..6 + NE-3/4` RED 8/8 failed (@ `aa2ab23`) → GREEN 8/8.
- pgTAP **Files=37, Tests=1217** (tetap) · lint 0 error (9 warning pre-existing) · typecheck/build/check:mojibake hijau.
- Smoke `tests/opsi-custom-smoke.spec.ts` **3/3 PASS** (DB/REST JSONB default + admin RPC 6-arg & guard non-admin + flag false tanpa gating UI).
- Regresi `probe-guard-publik-m1x` **10/10** · `smoke-tahap-c-ringan` **18/18**.
- Bundle staging `index-CFfQ0gfN.js` · Worker `d4985cab-07da-4b05-a030-9ec6d3b52783` · migrasi `0039` ter-apply staging.

## Berkas bukti
- `red-run/vitest-red.log` (`B3P_REF=aa2ab23`, UTF-8 bersih) · `green-run/vitest-green.log`.
- `staging/hasil-smoke.json` · `staging/hp-orders-switcher.png` · `staging/desktop-orders-switcher.png` · `staging/hasil-staging.json`.
- `staging/regresi-ringan/` · `../otp-custom/staging/regresi-guard/` · `retest-results.json` · `review.json` · `verify-manual-founder.md`.

**Provenance final (T8b):** CI `51483068911` @ `6903846` = 4/4 (pra-T8b `51480072236` @ `2749e70` 4/4, Worker `b942c430-288c-4e06-9461-e46ca786e13c`); bundle staging `index-CFfQ0gfN.js` (quality job tanpa env `index-B0U9hEe5.js`); Worker `d4985cab-07da-4b05-a030-9ec6d3b52783`; Vitest 610 (83 file); pgTAP Files=37, Tests=1217. Verifikasi HP viewport 7/7 (`device/hasil-device-verifikasi.json`); HP fisik CDP 9223 N/A, founder manual tetap gate.
