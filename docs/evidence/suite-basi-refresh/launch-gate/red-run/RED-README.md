# RED README — launch-gate-smoke (T1)

- Bundle: `index-BE65o9jS.js`; mode `SMOKE_DESKTOP=1`, `--workers=1`.
- Exit 1. Gagal di **baris 57**: heading `/Dari chat WhatsApp/` timeout 45 dtk —
  Landing v4 OPSI B punya hero `"Mulai & Besarkan Usaha Tanpa Takut Salah Hitung,
  Tanpa Terlihat Kecil."` dan CTA `"Mulai Gratis"`/`"Mulai Gratis Sekarang"`.
- `hasil-smoke.json` hasil [] (belum sampai catat; tidak ada auth user dibuat).
- Bukti: `launch-gate-red.log`, `launch-gate-red.exit.txt`, `hasil-smoke.json`.
- T7 update Landing v4 + M1 Auth/M1 Extended flow (consent gate → OTP 6 kotak →
  `/onboarding-cepat` → `Lewati dulu` → `/onboarding` legacy → `/` → trial + cleanup).
