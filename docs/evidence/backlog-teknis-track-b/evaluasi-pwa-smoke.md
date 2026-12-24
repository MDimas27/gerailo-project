# Evaluasi Item 4 — Ketersediaan CDP untuk `tests/pwa-smoke.spec.ts`

Tanggal: 24 Des 2026 · Status: **EVALUATED — TIDAK DIJALANKAN / TIDAK LULUS** (ACC GATE PREP Q1/Q3/Q5 + GATE PLAN T4)
Berkas dievaluasi: `tests/pwa-smoke.spec.ts:3-15`; konvensi `AGENTS.md`; log lama `docs/evidence/g8f2/staging/regresi-c-awal-sesi-kedaluwarsa/pwa-smoke.log`.
**Nol perubahan kode di cycle ini** (`git diff tests/pwa-smoke.spec.ts` kosong).

## 1. Hasil probe langsung (`probe-cdp.txt`)

| Probe | Hasil |
|---|---|
| `adb devices` | `List of devices attached` — **0 perangkat** |
| `curl -s --max-time 3 http://127.0.0.1:9223/json/version` | **exit 7** (`ECONNREFUSED`, output kosong) → tidak ada `Android-Package` |
| `curl -s --max-time 3 http://127.0.0.1:9222/json/version` | **exit 7** (`ECONNREFUSED`, output kosong) → 9222 = Chrome headless Windows, **bukan** HP |

Bukti historis konsisten: `docs/evidence/g8f2/staging/regresi-c-awal-sesi-kedaluwarsa/pwa-smoke.log` mencatat `browserType.connectOverCDP: connect ECONNREFUSED 127.0.0.1:9223` pada `tests/pwa-smoke.spec.ts:12`.

## 2. Analisis

`tests/pwa-smoke.spec.ts` memakai `chromium.connectOverCDP(cdpURL)` with `CDP_URL ?? "http://127.0.0.1:9223"` dan `PWA_BASE_URL ?? "http://localhost:5173"` (dev server). Tanpa HP Android terhubung + port 9223 aktif, seluruh 4 test gagal di `beforeAll` sebelum assert apa pun. Ini **bukan regresi kode** (`LESSONS-LEARNED.md` #133-5/#128: suite butuh CDP/ADB, dikecualikan dari regresi ringan).

Sesuai ACC Q5: **`pwa-smoke` TIDAK BOLEH diklaim lulus** dalam cycle ini.

## 3. Keputusan & syarat penjalankan (backlog)

**TETAP EVALUASI TERTULIS — tidak di-fix, tidak dijalankan.** Untuk menjalankan kelak:
1. Hubungkan HP `e8c955c3` via USB, pastikan `adb devices` menampilkan perangkat.
2. `adb reverse tcp:5173 tcp:5173` + jalankan dev server `pnpm --filter @gerailo/web dev` (atau set `PWA_BASE_URL` sesuai target).
3. `adb forward tcp:9223 localabstract:chrome_devtools_remote`; buka Chrome di HP dengan remote debugging aktif.
4. Verifikasi `curl -s http://127.0.0.1:9223/json/version` **mengandung `Android-Package`** (bukan Chrome Windows di 9222).
5. Jalankan `pnpm exec playwright test tests/pwa-smoke.spec.ts --workers=1`; dilarang `adb shell input`/`uiautomator` untuk interaksi UI (konvensi `AGENTS.md`).

`git diff tests/pwa-smoke.spec.ts` = kosong; tidak ada deployment atau perubahan bundle/Worker.
