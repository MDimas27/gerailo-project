# Evidence M1 Extended — Onboarding Cepat 30 Detik + Empty State Progressive + Contoh Order + OTP Polish (15 Des 2026)

| Berkas | Isi |
|---|---|
| `red-run/` | Arsip bukti MERAH: `e1-local-probe.txt` (pgTAP 0030/0031 sebelum migrasi), `e5-vitest-red.txt` (schema/helper belum ada), `e6/e7/e8/e9-playwright-red.txt` (smoke vs bundle pra-task: rute/atribut/kartu belum ada) + `red-run-e{7,8,9}/hasil*.json`. |
| `green-run/hasil.json` + `hasil-assertions.ndjson` | **KANONIK FINAL** — `tests/m1-extended-smoke.spec.ts` (GS-E1..GS-E15 + GS-M1-12, 16 test) vs staging bundle **`index-DPBp0YpP.js`** (CI `49454519342` @ `8a49fd2`): **88/88 assertion PASS**, `--workers=1`, 50.9 dtk. |
| `green-run-regresi/hasil.json` | Regresi M1 base `tests/m1-auth-smoke.spec.ts`: **73/73 assertion PASS** (11 test, 25.3 dtk) vs bundle sama. |
| `green-run-script/retest-results.json` + `hasil-assertions.ndjson` | Smoke mandiri `scripts/smoke-auth-extended.mjs`: **30/30 assertion PASS** — anon (login/register/OTP kartu Promosi/Spam) → inject sesi → redirect `/onboarding-cepat` → form → empty-state progressive → Muat Contoh Order → `hapus_sample_order`. |
| `regresi-guard/` + `regresi-catatan.md` | Probe guard halaman publik read-only (CEK6): **10/10 PASS** — anon `products`/`journal_bukti` 401; `/toko/:slug` tanpa keranjang/angka stok/rating/Estimasi/HPP/Bukti; `/t/:token` masking + tanpa Bukti. Catatan: `tests/katalog-smoke.spec.ts` & `tests/g8-smoke.spec.ts` basi sejak redesign G8h (bukti + backlog di `regresi-catatan.md`). |
| `after/{onboarding-cepat,otp,empty-state,sample-order}-{hp,desktop}.png` | Screenshot 4 layar M1 Extended (390×844 & 1280×800) dari staging, data staging tidak ditulis (REST/RPC di-intercept). |
| `device-*.png` + `device-results.json` | **E12 device evidence HP `e8c955c3`** (Android Chrome 158, raw CDP 9223) — **9/9 assertion PASS**: OTP 6 kotak + kartu Promosi/Spam, onboarding-cepat 1 layar + checkbox default false, empty-state progressive 0/3, 1/3 (checklist step1 selesai + step2 aktif), Muat Contoh Order → `create_sample_order` → Hapus Contoh Order → `hapus_sample_order`; 8 screenshot viewport device (406×807). Founder konfirmasi verify manual staging OK (15 Des). **Catatan jujur**: saat capture HP tidak dapat menjangkau host staging (`ERR_CONNECTION_TIMED_OUT`; ping/DNS OK), sehingga screenshot diambil dari **preview build lokal main env `.env.staging`** (`index-BcnWysZO.js`) via `adb reverse tcp:4173` + Fetch intercept REST/auth read-only (SW bypass; nol tulis staging; mock state identik smoke). |
| `retest-results.json` + `review.json` | Retest kanonik sesi (E11) + review CEK1–CEK15 verdict **MERGE** (temuan non-blokir, produksi E12 pending). |
| `../m1-extended/marketing-benchmark.md` (+ `regresi-*`, `s1-s20`) | **E12 penutupan (15 Des)**: copy marketing ACC dengan edit (`Mulai Gratis`, `Buat Toko dalam 30 Detik`, `Mulai gratis • Tanpa kartu kredit`); benchmark 3 run "30 Detik" median **1.76 dtk LOLOS**; CEK enforcement trial day-15 **TIDAK LIVE**; smoke pasca-deploy M1 base 73/73, extended 88/88, probe guard 10/10; S1–S20 gagal S3 (basi pra-existing G8h); provenance commit `0c3911d` + tag `m1-extended-production-v1`. |
| `../m1-extended/produksi-deploy.md` + `../m1-extended/produksi/` | **Production deploy 16 Des 2026** — run `49704751029`, migrasi 0030+0031 ter-apply, bundle production `index-CUgQdm5P.js`, Worker `e9b9ac9b-…`, rollback `93e4bac6-…`, smoke production 88/88 + 73/73 + 10/10. |
| `green-run-e{6,7,8,9}/` + `-regresi/` | Evidence green per task selama sesi (E6 36/36 → E7 39/39 → E8 67/67 → E9 88/88). |

- Perintah:
  - `playwright test tests/m1-extended-smoke.spec.ts --workers=1 --timeout=60000` (env `SMOKE_SUPABASE_URL`, `SMOKE_SESSION_JSON`, `SMOKE_EVIDENCE`, `PWA_BASE_URL`, `SMOKE_EXPECT_BUNDLE`; sesi via `node scripts/smoke-sesi.mjs --env .env.staging --out <file>`).
  - Regresi: `playwright test tests/m1-auth-smoke.spec.ts --workers=1`.
  - Mandiri: `node scripts/smoke-auth-extended.mjs --env .env.staging --session <file> --out docs/evidence/m1/extended/green-run-script --bundle <bundle.js>`.
  - Screenshot: `node scripts/capture-m1-extended-after.mjs --env .env.staging --session <file>`.
- **Tidak ada PII**: email uji `smoke-m1@test.local`; sesi/token tidak disimpan di evidence.
- Semua RPC (create_business, trial_start, set_onboarding_step, create_sample_order, hapus_sample_order) diuji dengan **route intercept** di Playwright/script (tidak menulis data staging); kebenaran RPC/RLS diuji pgTAP (CI `db-tests`) — kanonik **pgTAP Files=31, Tests=929**; Vitest **546**.
- OTP nyata (email 6 digit) + alur buat toko end-to-end = founder-manual device (E12 — founder konfirmasi verify OK 15 Des; screenshot `device-*.png` 9/9 PASS).
- Review + `review.json` + retest-results kanonik final sesi = E11.
