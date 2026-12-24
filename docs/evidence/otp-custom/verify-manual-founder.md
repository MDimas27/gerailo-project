# Verify Manual Founder — OTP Custom (staging)

Prasyarat: founder sudah menerapkan template di dashboard Supabase staging sesuai `docs/ENV-SETUP.md` §4.1 (subject `"Kode Verifikasi Gerailo"`, isi `<h2>{{ .Token }}</h2>`, `otp_length=6`, `otp_expiry=600`).
Lakukan di HP `e8c955c3` (raw CDP 9223, tab incognito, SW/cache clear, reload x2):

- [ ] V0: bundle staging `index-CFfQ0gfN.js` ter-serve; console/page error 0.
- [ ] V1: `/auth/verify` menampilkan "Kode Verifikasi 6 Digit" + 6 kotak angka.
- [ ] V2: email masuk dengan subjek `"Kode Verifikasi Gerailo"` berisi 6 digit saja (tanpa tautan Magic Link).
- [ ] V3: memasukkan 6 digit benar -> sesi terbentuk -> redirect `/onboarding-cepat`.
- [ ] V4: memasukkan kode salah -> pesan "Kode tidak valid", tetap di `/auth/verify`.

**T8 24 Des 2026 (agent-assisted):** `scripts/device-verify-b3p.mjs` **7/7 PASS** — health 200, bundle `index-CFfQ0gfN.js`, Worker final `d4985cab-07da-4b05-a030-9ec6d3b52783` (pra-T8b `b942c430-288c-4e06-9461-e46ca786e13c`), `/auth/verify` 6 kotak setelah reload ×2, `/orders` Mode Switcher tampil, console/page error 0; screenshot `device/hp-otp-verify.png`. **Jujur:** HP fisik `adb devices` kosong / raw CDP 9223 unreachable → ini Playwright HP viewport 390×844 staging (incognito, SW/cache clear, reload ×2), **bukan verifikasi personal founder**. Founder wajib mengisi checklist V0–V4.

**ACC founder Opsi A 24 Des 2026:** staging **dan** produksi dilaporkan sudah custom 6 digit + link aktif (per founder) → tidak perlu ubah template dashboard Supabase (`docs/ENV-SETUP.md` §4.1); catatan jujur: SSoT lokal `magic_link.html` = `<h2>{{ .Token }}</h2>` token-only tanpa link, agent tidak memverifikasi isi dashboard cloud (probe email hanya di local Mailpit). V2 pada checklist founder berlaku sesuai isi dashboard aktual (6 digit, link opsional). Gate produksi: **ACC `"ACC PRODUCTION TRACK B-3 PARTIAL"` + `"OVERRIDE SOAK — DEPLOY TRACK B-3 PARTIAL PRODUKSI SEKARANG"` 24 Des** → `production.yml` run **`51538476709`** @ `6fb710c` 2/2, migrasi `0039` ter-apply, bundle produksi `index-DOy5rJQc.js`, Worker `3023ec78-ef64-48c2-98d0-42bd6fa63c1b`, tag **`track-b3-partial-production-v1`**, smoke produksi read-only **9/9 PASS** (`docs/evidence/track-b3p-produksi/`; CEK1 `/auth/verify` 6 kotak + label 6 digit, nol tulis DB/kirim email). Checklist V0–V4 di atas tetap gate verify manual founder; V2 berlaku sesuai isi dashboard aktual (6 digit, link opsional).
