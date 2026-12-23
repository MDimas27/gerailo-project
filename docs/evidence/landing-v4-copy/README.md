# Evidence Landing v4 Copy — Sinkron "Segera hadir" Work Mode (20 Des 2026)

> **Status: SELESAI STAGING — REVIEW MERGE 20 Des 2026 · PRODUKSI INTERNAL BETA 23 Des 2026**
> (tag **`landing-v4-copy-production-v1`** → `4fd0499`; Worker production
> `b3cb4620-336d-4aa6-900c-3fc06a448a09`, bundle production `index-DOy5rJQc.js`,
> smoke produksi read-only 42/42 PASS — lihat `produksi/README.md`).
> Production gate **T4 selesai 23 Des**; Go-Publish Track D tetap gate terpisah.
> Plan: `plans/W4-LANDING-V4-COPY.md` · ACC PLAN founder 20 Des 2026.
> Dasar: `docs/SSOT/Blueprint_v2.9_Amendment_WorkOrder.md` keputusan #10 ("Segera hadir" Work Mode dipertahankan sampai deploy produksi Work Order; perubahan copy menyusul dengan ACC tersendiri) — Work Order sudah **PRODUKSI INTERNAL BETA 19 Des 2026** (`work-order-production-v1` → `87219c8`).

## Ringkasan perubahan

`apps/web/src/lib/landing-konten.ts` saja (data-driven; `apps/web/src/routes/mulai.tsx` **tidak berubah**):
- `PILAR_SOLUSI.kartu[2]` (Pilar 3 Work Mode): `workMode: false` (hapus 2 badge "Segera hadir"); isi menyebut **"pekerjaan jasa & proyek"** dan fitur live (checklist, catatan progres, foto progres, bukti serah terima).
- `SEBELUM_SESUDAH.baris[1]` & `[2]` (Kredibilitas & Operasional): `badgeSesudah: false` (copy tetap).
- `HARGA.pro.fitur[2]`: "Foto progres pengerjaan, bukti serah terima & multi-status" (tanpa sufiks "— Segera hadir").
- **TETAP**: badge/judul harga Starter & Pro "Segera hadir" tanpa angka; `TRUST` tidak berubah (guard GS-L7c); frasa "Mode Jasa" tetap dilarang (pakai "jasa & proyek"); `LABEL_SEGERA` tetap ada untuk area harga/paket.

## Commit (serial, 1 task 1 commit)

| Task | Commit | Isi | CI |
|---|---|---|---|
| T0 | `88f5f66` | `plans/W4-LANDING-V4-COPY.md` (ACC PLAN) | — |
| T1 | `69d0f28` | `tests/landing-v4.spec.ts` update GS-L5c/GS-L8e/GS-L10b + screenshot CEK; red-run logs | `50580469638` 4/4 |
| T2 | `92b3525` | `landing-konten.ts` copy Work Mode live + `landing-konten.test.ts` L4 + plan T2 | `50581138438` 4/4 |
| T3 | commit penutup ini | GREEN final + evidence + docs sync + review MERGE | dicatat laporan akhir |

Catatan: L4 (`landing-konten.test.ts`) di-commit di T2 bersama implementasi agar CI tiap commit hijau (RED L4 dibuktikan lebih dulu & log `red-run/vitest-red.log` diarsipkan di T1). `mulai.tsx` tidak diubah.

## Golden test (RED-first)

- **RED** vs staging live `index-Z1Tx-mqm.js` (`red-run/hasil-red.json`, 42 assertion): **3 FAIL** —
  `GS-L5c Pilar 3 Work Mode live tanpa Segera hadir` (`badge=2 segera=true jasaProyek=false live=false`);
  `GS-L8e fitur Pro Work Mode live` (item masih `"… — Segera hadir"`);
  `GS-L10b badge Segera hadir hanya area harga` (`count=6 harga=2 pilar=2 sesudah=2`; harap 2/2/0/0). `GS-L7c` PASS (guard trust tetap).
  Vitest RED: L4 FAIL (1 failed | 3 passed) — `red-run/vitest-red.log`.
- **GREEN** vs staging `index-CFfQ0gfN.js` (`green-run/hasil-green.json`): **42/42 lulus, 0 FAIL** —
  `GS-L5c` badge=0, jasa & proyek + fitur live; `GS-L8e` fitur Pro tanpa "Segera hadir";
  `GS-L10b` count=2 (hanya harga Starter+Pro), pilar=0, sesudah=0; GS-L0–GS-L15 regresi hijau.
  Vitest `green-run/vitest-green.log`: **598 passed (81 file)** (L1–L3 regresi + L4 baru).
- Screenshots `screenshots/` (HP 390×844 + desktop 1366×900):
  `CEK1-pilar-workmode-live-{hp,desktop}.png`, `CEK2-harga-pro-segera-hadir-{hp,desktop}.png`,
  `CEK3-sesudah-tanpa-segera-hadir-{hp,desktop}.png` (+ `AFTER-mulai-{hp,desktop}.png`).

## Provenance staging

- Staging bundle **`index-CFfQ0gfN.js`** (T2 CI `50581138438` @ `92b3525` 4/4);
  Worker staging **`78971cbf-f7cb-43a2-9d86-d3ef0f20957c`**;
  rollback **`1a79af59-cce6-4043-8e62-0dac5993e788`** (T1 CI `50580469638` @ `69d0f28`, bundle `index-Z1Tx-mqm.js`).
- Staging pra-copy: bundle `index-Z1Tx-mqm.js`.
- Regresi: `scripts/probe-guard-publik-m1x.mjs` **10/10**, `scripts/smoke-tahap-c-ringan.mjs` **18/18**
  (`staging/regresi-guard/`, `staging/regresi-ringan-c/`).
- Angka kanonik tetap: pgTAP **Files=36, Tests=1194** (nol DB) · Vitest **598 passed (81 file)** · gates lint 0 error (9 warning pre-existing), typecheck, build, `check:mojibake` hijau.

## Doc sync (T3)

- `docs/MODULES/FASE0-LANDING-V4.md`: catatan copy 20 Des 2026 (Work Mode live; "Segera hadir" hanya untuk harga/paket/Pro; referensi evidence).
- `docs/STITCH-DESIGN.md`: baris landing v4 solusi diperbarui (implementasi production 17 Des + copy Work Mode live staging 20 Des).
- `docs/ROADMAP.md`: catatan backlog Landing v4 diselaraskan (implementasi v4 + harga tetap review legal/billing).
- `AGENTS.md` status + `LESSONS-LEARNED.md` **#151**; plan `plans/W4-LANDING-V4-COPY.md` T3 `[x]` + deviasi + review MERGE.

## Review

`review.json` — **MERGE CEK1–CEK10** (10/10 lulus).

## Verifikasi Device HP (agent-assisted, 23 Des 2026)

- HP `e8c955c3` · Chrome/159.0.8154.112 (`com.android.chrome`) · tab incognito id `287` · raw CDP 9223
  (tanpa `adb shell input`/uiautomator) · anon tanpa sesi · SW/cache dibersihkan + reload ·
  staging bundle `index-CFfQ0gfN.js`.
- Script: `scripts/device-verify-landing-copy.mjs`; hasil **17/17 PASS** →
  `device/hasil-device-verifikasi.json` + screenshot `device/V1-mulai-full-hp.png`,
  `device/CEK1-pilar-workmode-live-hp.png`, `device/CEK2-harga-pro-segera-hadir-hp.png`,
  `device/CEK2-harga-section-hp.png`, `device/CEK3-sesudah-tanpa-segera-hadir-hp.png`.
- Cakupan: V0 bundle/path anon; V1 copy Work Mode live + guard klaim terlarang; V1c badge
  "Segera hadir" hanya 2 di area harga; V2 Pilar 3 tanpa badge + fitur live; V3 baris Sesudah
  tanpa badge; V4 fitur Pro tanpa sufiks; V4b badge/CTA Pro tetap; V4c judul harga tanpa angka;
  V5 trust tanpa "foto progres"; V5b CTA/legal/anchor; V6 Lucide 28 / Material 0; V7 static
  (0 REST/RPC) + tanpa overflow HP (406×807 dpr 3); V8 zero console/page/bad response.
- Checklist `verify-manual-founder.md` terisi; **bukan verifikasi personal founder** — ACC
  production T4 tetap keputusan founder.

## Catatan / di luar scope

- **T4 production deploy/tag** (`landing-v4-copy-production-v1`) **belum dilakukan** — gate terpisah menunggu verify founder HP + ACC produksi (pola #75: tag sebelum docs penutup produksi).
- Harga/paket/Pro/kuota/trial tetap "Segera hadir" tanpa angka (review legal/billing = backlog).
- Menambah Work Mode ke daftar fitur kartu Starter / menyebut "foto progres" di trust = backlog (tidak diminta ACC PREP).
- Go-Publish (Track D) tetap gate terpisah.
