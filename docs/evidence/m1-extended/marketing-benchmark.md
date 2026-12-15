# Evidence E12 — ACC Copy Marketing (edit) + Benchmark "30 Detik" + CEK Enforcement Trial

- **Tanggal**: 15 Des 2026 · **Cycle**: M1 Extended penutupan (E12)
- **Lingkungan**: staging `https://gerailo-staging.mdimas-jobs.workers.dev` (bundle saat benchmark: `index-DPBp0YpP.js`)
- **Skrip benchmark**: `scripts/benchmark-onboarding-30s.mjs` · **Raw**: `docs/evidence/m1-extended/marketing-benchmark.json`

## 1. Copy edits ACC founder (15 Des 2026)

| Berkas:baris | Sebelum | Sesudah |
|---|---|---|
| `apps/web/src/routes/auth.tsx:295` | `Gratis 100%` | **`Mulai Gratis`** |
| `apps/web/src/routes/auth.tsx:303` | `Buat Toko Gratis (30 Detik)` | **`Buat Toko dalam 30 Detik`** |
| `apps/web/src/routes/onboarding-cepat.tsx:169` | `Gratis selamanya untuk mulai • Tanpa kartu kredit` | **`Mulai gratis • Tanpa kartu kredit`** |

Tidak diubah (ACC founder apa adanya):
- `auth.tsx:317` `Tanpa kartu kredit • 0% komisi transaksi`
- `auth.tsx:176` `Buka Toko Pertama • Setup 30 Detik`
- `onboarding-cepat.tsx:184` `Setup Cepat • Cuma 30 Detik`

Test yang terdampak ikut disinkronkan: `tests/m1-auth-smoke.spec.ts:127` (`/Buat Toko dalam 30 Detik/`) dan `:157` (`/Mulai Gratis/`).

## 2. CEK "SATELIT"

- Perintah: `grep -ri "satelit" apps/web/src design/stitch` → **0 hasil** (kedua lokasi).
- Kesimpulan: **"Satelit" bukan string copy aplikasi/desain** — istilah tersebut berasal dari label laporan sebelumnya ("Satelit desain terkait: ..."), bukan teks produk. Tidak ada istilah yatim di `auth.tsx`; tidak ada rename. String `Buka Toko Pertama • Setup 30 Detik` tetap sesuai ACC.

## 3. Evidence A — Benchmark "30 Detik" (LOLOS)

Prosedur: 3 run akun baru (email `benchmark-30s-<stamp>-<n>@test.local` via Supabase Admin API + sesi password grant — menggantikan langkah OTP email agar yang terukur = alur buat toko) → buka `/onboarding-cepat` (mulai stopwatch, termasuk load halaman) → isi Nama Usaha + Nomor WhatsApp (`081234567890`) → klik **Buat Toko & Mulai Sekarang** → stopwatch berhenti saat Beranda tampil (`/` + `[data-m1='empty-hero']` visible). Checkbox contoh order tidak dicentang (tanpa order/jurnal). Cleanup: 3 akun uji dihapus via Admin API (business cascade) — **bisnis staging 9 → 9** (bersih).

| Run | Durasi (ms) | Durasi (detik) | Badge Beranda | Bundle |
|---|---|---|---|---|
| 1 | 2566 | 2.57 | 0/3 Langkah | `index-DPBp0YpP.js` |
| 2 | 1760 | 1.76 | 0/3 Langkah | `index-DPBp0YpP.js` |
| 3 | 1741 | 1.74 | 0/3 Langkah | `index-DPBp0YpP.js` |
| **Median** | **1760** | **1.76** | — | — |

**Hasil**: median **1.76 detik ≤ 30 detik → klaim "30 Detik" LOLOS**. Catatan batas ukur: tidak termasuk waktu tunggu email OTP; copy edits tidak mengubah logika/alur yang diukur.

## 4. Evidence B — CEK Enforcement Day-15 (TIDAK LIVE — record-keeping, bukan blocker tag)

Grep kode untuk enforcement trial (`now() > trial_start + 14 hari` / paywall / limit):

| Lokasi | Temuan |
|---|---|
| `packages/supabase/migrations/0023_trial_start.sql:41-46` | `trial_start()` hanya **membuat baris** `subscriptions` TRIAL 14 hari (`now() + make_interval(days => 14)`); tidak ada penolakan akses saat `berakhir` lewat |
| `packages/supabase/migrations/0022_billing_langganan.sql` | RPC admin (`admin_aktifkan_langganan`, `admin_daftar_pelanggan`) + RLS select; tidak ada guard/paywall berbasis `berakhir` |
| `apps/worker/src/**`.ts — grep `subscriptions|berakhir` | **0 hasil** (tidak ada limit/paywall di Worker) |
| `packages/supabase/migrations/0003_m3_smart_paste.sql:373-452` (`claim_ai_quota`) | kuota memakai `app_settings.kuota_ai_*` (bukan `subscriptions`/trial) |
| `apps/web/src/lib/langganan.ts:1-2` + `langganan.test.ts:68-71` | modul label **SOFT** — "TIDAK boleh punya fungsi pemblokir fitur" (guard test: tidak ada ekspor `blokir`/`block`); dipakai hanya `KartuLangganan` di Pengaturan untuk menampilkan sisa hari |

**Hasil: TIDAK LIVE.** Konsekuensi sesuai instruksi: **klaim durasi trial ("Gratis 14 Hari") terkunci sampai enforcement live**; klaim **"Mulai Gratis" tetap sah**. Tidak ada teks "Gratis 14 Hari" di copy aplikasi saat ini.

## 5. Hasil cek lokal & CI

- `pnpm lint` / `pnpm test` / `pnpm build` / `pnpm check:mojibake` — hasil dicatat di laporan akhir; angka kanonik hanya dari log CI.
- Status smoke & provenance (commit, tag, CI run, bundle, Worker Version ID) dicatat pada bagian penutup setelah tag `m1-extended-production-v1` dibuat (commit docs-only setelah tag, #75).
