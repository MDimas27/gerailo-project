# Backlog Teknis Track B — 4 Item (2 Fix Test/Komentar + 2 Evaluasi Tertulis)

Tanggal: 24 Des 2026 · Status: **SELESAI STAGING — REVIEW MERGE; TANPA production deploy / tag aplikasi**
Plan: `plans/W4-BACKLOG-TEKNIKAL-TRACK-B.md` (ACC GATE PREP + GATE PLAN 24 Des 2026)
Penulis tunggal serial Lane Suci: DeepSeek 4.1 Flash · 1 task 1 commit (`3fba7cd` → T5).

## Provenance staging

| Kunci | Nilai |
|---|---|
| CI `main` | **`51553301179` @ `7c44bba` 4/4** (quality · db-tests · db-migrate-staging "Remote database is up to date." · deploy-staging) |
| Bundle staging | **`index-CFfQ0gfN.js`** (identik sebelum/sesudah sesi — nol perubahan source aplikasi/runtime) |
| Worker staging | **`a946032c-65b0-4daa-b983-8bcb068d06ba`** (source Worker tak berubah; wrangler membuat Version ID baru tiap deploy) |
| Angka kanonik | **Vitest 610 (83 file)** · pgTAP **Files=37, Tests=1217** (log CI `51553301179`) |
| Regresi | `probe-guard-publik-m1x` **10/10** · `smoke-tahap-c-ringan` **18/18** |
| Gates lokal | `pnpm lint` 0 error (9 warning pre-existing) · `pnpm typecheck` · `pnpm build` · `pnpm check:mojibake` · `git diff --check` |
| Produksi | **TIDAK ADA** — `production.yml` / deploy manual / tag aplikasi / migrasi = nol; Worker produksi tetap `3023ec78-…`, bundle `index-DOy5rJQc.js` |

## Ringkasan per item

| Item | Eksekusi | Bukti | Status |
|---|---|---|---|
| **1** | `tests/katalog-pelacakan-smoke.spec.ts:108-117`: `srHeaders()` → `userHeaders()` pada `bank_accounts` (`products` tetap `srHeaders()` per ACC Q1(b)) | RED proof ACC = `red-run/probe-bank-accounts.txt`: `srHeaders()` **403 `42501`** vs `userHeaders()` **200 `array(1)`**, anon **401 `42501`**; GREEN **22/22** (`green-run/retest-results.json`) | **SELESAI** |
| **2** | `apps/web/src/hooks/use-reports.ts:132-137`: komentar basi UTC → WIB (`0038_wib_revoke.sql`) | `item2-komentar.txt`: 0 hit "view rekap mengelompokkan tanggal UTC", diff 2 baris komentar | **SELESAI** |
| **3** | `apps/worker/src/index.ts:149,160,173,199` evaluasi `ratelimitInMemory()` | `evaluasi-rate-limit.md`: 4 limiter inline per request → ambang 429 tidak tercapai; `:182` module-scope = kontras; **TETAP BACKLOG**, butuh ACC baru + `production.yml` terpisah | **EVALUASI (TIDAK FIX)** |
| **4** | `tests/pwa-smoke.spec.ts` evaluasi CDP | `evaluasi-pwa-smoke.md` + `probe-cdp.txt`: `adb devices` 0 perangkat; `9223`/`9222` `ECONNREFUSED` (exit 7); **EVALUATED — TIDAK DIJALANKAN / TIDAK LULUS** | **EVALUASI (TIDAK LULUS)** |

## Deviasi jujur (ACC 24 Des)

BT-1 mensyaratkan smoke 22 CEK gagal saat `srHeaders()` dipakai. Kenyataannya **22/22 PASS** karena `if (Array.isArray(rek) && rek.length === 0)` di baris 111 menelan objek error `42501`, dan baris rekening BCA (uji) sudah ada di fixture. Sesuai STOP condition plan T1, agent berhenti & lapor; founder memberi **ACC "probe REST langsung (Recommended)"** sebagai RED proof sah. Keduanya diarsip jujur di `red-run/README.md`.

## Daftar berkas

- `review.json` — verdict **MERGE** (CEK1–CEK10)
- `red-run/` — `red.log`, `red.exit.txt`, `README.md`, `probe-bank-accounts.txt`, `ev/` (arsip 22 CEK kode lama)
- `green-run/` — `green.log`, `green.exit.txt`, `README.md`, `retest-results.json`, `smoke-results.json`, `probe-bank-accounts.txt`, `ev/` (CEK3/11/12)
- `item2-komentar.txt` — grep + diff comment-only
- `evaluasi-rate-limit.md`, `evaluasi-pwa-smoke.md`, `probe-cdp.txt`
- `regresi-guard/hasil.json` (10/10) · `regresi-ringan-c/hasil.json` (18/18) · `regresi.log`
- `ci-log-ringkas.txt`, `ci-7c44bba.txt` — provenance CI dari log nyata

Sanitasi: **0** kredensial service_role / JWT / email asli / token publik penuh / nomor rekening asli di seluruh evidence.
