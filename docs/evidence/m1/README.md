# Evidence M1 — Auth & Onboarding Phase 1 (15 Des 2026)

| Berkas | Isi |
|---|---|
| `red-run/hasil.json` | Smoke GS-M1-01..12 vs bundle staging PRA-M1 (`index-DBCTLfqT.js`): **15 FAIL / 6 PASS** dari 21 assertion (elemen baru belum ada). |
| `green-run/hasil.json` | Smoke vs bundle staging POST-M1 (`index-R8-MHMBy.js`, CI `49419222990` @ `695ce50`): **72/72 assertion PASS**. |
| `after/{login,register,otp,empty}-{hp,desktop}.png` | Screenshot 4 layar M1 (390×844 & 1280×800) dari staging. |
| `review.json` | Review CEK1–CEK11, verdict **MERGE**; deviasi + temuan (termasuk teks marketing `FOUNDER-REVIEW`). |

- Basis visual (prep-visual): `design/stitch/{halaman_masuk_login,halaman_daftar_akun_register,verifikasi_kode_otp_email,empty_state_toko_baru}/code.html` — tidak ada PNG di ekspor lokal, jadi acuan = code.html + token `apps/web/src/index.css @theme`.
- Perintah smoke: `playwright test tests/m1-auth-smoke.spec.ts --workers=1` (env `SMOKE_SESSION_JSON`, `SMOKE_EXPECT_BUNDLE`, `PWA_BASE_URL`); script ringkas: `node scripts/smoke-auth.mjs --env .env.staging --session <file>`.
- **Tidak ada PII**: email uji `smoke-m1@test.local`; token/sesi tidak disimpan di evidence.
- **OTP nyata (email 6 digit) belum diuji otomatis** — staging produksi masih magic-link default; halaman OTP diuji dengan pending email di `sessionStorage`; verifikasi OTP nyata = founder-manual device (sebelum produksi).
- **M1 Extended** (Onboarding Cepat + Empty State Progressive + Contoh Order + OTP Polish, 15 Des) punya evidence sendiri: lihat `docs/evidence/m1/extended/README.md` + `review.json` (verdict MERGE, staging).
