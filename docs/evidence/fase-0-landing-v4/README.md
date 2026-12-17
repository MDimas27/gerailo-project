# Evidence - Fase 0 Landing v4 (`/mulai`) - 17 Des 2026

Modul 4 (UI-FIRST BETA): poles `/mulai` sesuai SSoT visual
`design/stitch/landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm/code.html`
(ekspor 15 Des 2026; project aktif `9722280792257201400`) + kontrak copy ACC
(plan `plans/W4-FASE0-LANDING-V4.md`). **UI statis saja** — nol DB/RPC/jurnal/RLS/
`money.ts`/Worker/enum; `/daftar` tetap redirect ke `/auth/register`.

## Struktur

- `red-run/` — T1: `hasil-red.json` (41 assertion = 9 PASS-baseline / 32 FAIL vs `/mulai`
  minimal bundle `index-D0FRvC0C.js`), log, screenshot BEFORE desktop+HP.
- `green-run/` — T3: `hasil-green.json` (**41/41 lulus, 0 FAIL** vs bundle
  `index-IfMZQ1T_.js`; 16.0s; console/page/API 0), log, screenshot GREEN desktop+HP.
- `screenshots/` — BEFORE (dari red-run) + AFTER (dari green-run) desktop 1366×900 + HP 390×844.
- `staging/hasil-staging.json` — provenance CI/bundle/CSS/Worker/rollback + rincian regresi.
- `staging/regresi/` — 4 suite hijau + log (`g8f2-sweep-tahap-c`, `m1-auth-smoke`,
  `probe-guard-publik-m1x`, `smoke-tahap-c-ringan`).
- `retest-results.json` — CEK1-CEK10 format kanonik.
- `review.json` — hasil `/ecc-review` verdict **MERGE** (CEK1-CEK10 + temuan non-blokir).
- `aset-brand/` — **addendum T4b (catatan founder 17 Des)**: logo prepared
  `icon-192.png` di header/footer `/mulai`, favicon 64/32/192 + cache-bust, overlay splash
  `/branding/splash.png` saat PWA standalone. `red-run/` (39/41; GS-L1a logo & GS-L14a
  splash FAIL), `green-run/` (**41/41** vs `index-C0Oasgmv.js`), `device/`
  (`hasil-device-aset.json` 6/6 PASS HP + 2 screenshot logo/splash), `README.md`.
  Bukti/provenance lengkap ada di `aset-brand/README.md`.
- `device/` — verify device agent-assist 17 Des pada HP `e8c955c3` via raw CDP 9223
  (tab Chrome incognito, `/mulai` statis tanpa sesi, SW/cache bersih, reload ×2):
  `hasil-device.json` (V0+V1–V10 **11/11 PASS**), `README.md`, 8 screenshot `CEK-HP*.png`
  pada bundle live `index-CcGlTUST.js`. **Agent-assisted, bukan verifikasi personal founder.**
- `verify-manual-founder.md` — checklist HP incognito + reload ×2 terisi hasil device 17 Des
  (V1–V10 OK; MENUNGGU SIGN-OFF + ACC production T5 founder; wajib sebelum production gate T5).

## Provenance staging (kode yang diverifikasi)

- CI `49975493745` @ `87c8eff` **4/4** (quality, db-tests, db-migrate-staging, deploy-staging).
- Bundle `index-IfMZQ1T_.js`, CSS `index-DFnnFN9W.css`.
- Worker staging `46124fd6-915c-47c2-ad07-ed02d4f77977`; rollback
  `a1e8efc9-7d32-4ae3-9d26-bfabf15501fa` (deploy T1 CI `49965612057`).
- Angka kanonik dari log CI: pgTAP `Files=32, Tests=942`; Vitest `548 passed (76 file)`.

## Catatan jujur

1. **Kontrak copy OPSI B**: harga/Pro/kuota/trial/Work Mode/Garansi ditampilkan dengan
   label jujur **"Segera hadir"** tanpa angka spesifik; testimoni bernama layar lama
   (Bu Rena/Hendra/Nadia) dipotong → **Contoh Alur** anonim; "Pembayaran langsung ke
   rekeningmu" menggantikan "0% potongan komisi"; "Tanpa kartu kredit" dihapus; CTA
   "Mulai Gratis" (frasa ACC M1 15 Des). Semua ikon **Lucide `data-icon`** (30 di desktop),
   nol Material Symbols/ligatur.
2. **GS-L7c** di T1 memeriksa `foto progres` pagewide → false-negative karena Pilar 3/
   Sebelum-Sesudah menampilkan frasa itu ber-badge "Segera hadir"; diperbaiki **spec-only**
   di T3 (scope section trust). Red-run T1 asli tidak diubah (evidence #3).
3. **Refactor konten** ke `lib/landing-konten.ts` + update `landing-konten.test.ts`
   dilakukan setelah GREEN staging T2. Build lokal T3 (`index-9lfJ7QLu.js`) lolos 41/41
   dan Vitest 548/76. Commit T3 memicu CI staging baru (source refactor, output identik);
   run/bundle/Worker aktual dicatat di laporan akhir.
4. Suite basi `tests/launch-gate-smoke.spec.ts` (cari "Mulai 14 hari") dan
   `tests/g8f2-sweep.spec.ts` (sentuh `/mulai` lama) dinyatakan **basi** sesuai PLAN Q5-5,
   bukan gate sesi ini → backlog refresh spec-only lane aman.
5. Nol tag/deploy produksi; production gate T5 terpisah setelah verify manual founder HP +
   ACC eksplisit; Go-Publish tetap gate Track D. F-DEV1 (`reports-daily` console 400)
   tetap backlog terpisah, tidak disentuh.
