# Track B-3 Partial — OTP Custom (24 Des 2026)

**Status:** SELESAI STAGING (REVIEW `MERGE`). **TANPA production deploy / tag** (soak >=2 hari; internal beta via CI staging).

## Kontrak
- SSoT lokal: `packages/supabase/config.toml` (`[auth.email.template.magic_link]`, subject `"Kode Verifikasi Gerailo"`, `otp_length = 6`, `otp_expiry = 600`) + `packages/supabase/templates/magic_link.html` = `<h2>{{ .Token }}</h2>` (tanpa `{{ .ConfirmationURL }}`).
- Aksi dashboard cloud: `docs/ENV-SETUP.md` §4.1 — **belum diterapkan agent ke staging/production Supabase**, menunggu founder via dashboard Auth → Templates → Email OTP / Magic Link → Save. Produksi tetap default Magic Link sampai ACC produksi terpisah.
- NOL migrasi SQL, NOL kode aplikasi, NOL Worker route/RPC, NOL Billing Gateway.

## Angka kanonik (dari log CI `51483068911` @ `6903846`)
- Vitest **610 passed (83 file)** — golden OTP `OT-1..4` RED 3 failed | 1 passed (@ `aa2ab23`) → GREEN 4/4.
- pgTAP **Files=37, Tests=1217** (tetap) · lint 0 error (9 warning pre-existing) · typecheck/build/check:mojibake hijau.
- Smoke `tests/otp-custom-smoke.spec.ts` **4/4 PASS** (email subjek + 6 digit tanpa link, sesi valid, redirect `/onboarding-cepat`, kode salah ditolak).
- Regresi `probe-guard-publik-m1x` **10/10** · `smoke-tahap-c-ringan` **18/18**.
- Bundle staging `index-CFfQ0gfN.js` · Worker `d4985cab-07da-4b05-a030-9ec6d3b52783`.

## Berkas bukti
- `red-run/vitest-red.log` (UTF-8 bersih, `B3P_REF=aa2ab23`) · `green-run/vitest-green.log` · `red-run/vitest-{red,green}.log` gabungan.
- `staging/hasil-smoke.json` · `staging/hp-otp-verify.png` · `staging/desktop-otp-verify.png` · `staging/hasil-staging.json`.
- `staging/regresi-guard/` · `../opsi-custom/staging/regresi-ringan/` · `retest-results.json` · `review.json` · `verify-manual-founder.md`.

## Catatan jujur
Probe email OTP dijalankan pada **Supabase lokal** (Mailpit) yang memakai `config.toml` + `magic_link.html`; ini membuktikan template & alur UI 6 digit, **bukan** klaim bahwa template dashboard staging cloud sudah berubah. Terapkan manual sesuai ENV-SETUP §4.1 sebelum verifikasi founder di HP staging.

**Provenance final (T8b):** CI `51483068911` @ `6903846` = 4/4 (pra-T8b `51480072236` @ `2749e70` 4/4, Worker `b942c430-288c-4e06-9461-e46ca786e13c`); bundle staging `index-CFfQ0gfN.js` (quality job tanpa env `index-B0U9hEe5.js`); Worker `d4985cab-07da-4b05-a030-9ec6d3b52783`; Vitest 610 (83 file); pgTAP Files=37, Tests=1217. Verifikasi HP viewport 7/7 (`device/hasil-device-verifikasi.json`); HP fisik CDP 9223 N/A, founder manual tetap gate.
