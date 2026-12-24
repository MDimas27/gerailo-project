# Verify Manual Founder — OTP Custom (staging)

Prasyarat: founder sudah menerapkan template di dashboard Supabase staging sesuai `docs/ENV-SETUP.md` §4.1 (subject `"Kode Verifikasi Gerailo"`, isi `<h2>{{ .Token }}</h2>`, `otp_length=6`, `otp_expiry=600`).
Lakukan di HP `e8c955c3` (raw CDP 9223, tab incognito, SW/cache clear, reload x2):

- [ ] V0: bundle staging `index-CFfQ0gfN.js` ter-serve; console/page error 0.
- [ ] V1: `/auth/verify` menampilkan "Kode Verifikasi 6 Digit" + 6 kotak angka.
- [ ] V2: email masuk dengan subjek `"Kode Verifikasi Gerailo"` berisi 6 digit saja (tanpa tautan Magic Link).
- [ ] V3: memasukkan 6 digit benar -> sesi terbentuk -> redirect `/onboarding-cepat`.
- [ ] V4: memasukkan kode salah -> pesan "Kode tidak valid", tetap di `/auth/verify`.

Catatan: status T8 agent-assisted raw CDP dicatat di `device/hasil-device-verifikasi.json`; ACC produksi = keputusan founder terpisah (belum diminta di cycle ini).
