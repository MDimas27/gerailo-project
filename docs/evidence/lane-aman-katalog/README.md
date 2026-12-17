# Lane Aman — Refresh Smoke Katalog (S1–S20 + katalog-smoke + g8-smoke) — TEST-ONLY

Status: **SELESAI STAGING — REVIEW MERGE** (17 Des 2026; tanpa production deploy/tag;
Go-Publish tetap gate Track D). Sumber kontrak: `plans/W4-LANE-AMAN-KATALOG-SMOKE.md`
(ACC PREP + ACC PLAN founder 17 Des 2026; OPSI A ketiga file test).

## Ringkasan hasil

- **3 spec hijau serial** (`--workers=1`, `SMOKE_DESKTOP=1`, staging bundle live
  **`index-C0Oasgmv.js`** — bukan hash produksi `index-DgH3E2DH.js`):
  - `tests/katalog-smoke.spec.ts` — **22/22 PASS**
  - `tests/g8-smoke.spec.ts` — **42/42 PASS** (seluruh suite CEK0–CEK37 termasuk CEK8/CEK26)
  - `tests/katalog-pelacakan-smoke.spec.ts` — **22/22 PASS** (S1–S20)
  - **Total 86/86 PASS, 0 FAIL** → `green-run/retest-results.json`.
- **Regresi aman**: `scripts/probe-guard-publik-m1x.mjs` **10/10**, `scripts/smoke-tahap-c-ringan.mjs` **18/18** → `staging/regresi-*`.
- **Review `/ecc-review`**: verdict **MERGE** → `review.json` (CEK1–CEK10, nol temuan blokir).
- **Angka kanonik tetap**: Vitest **548 (76 file)** · pgTAP **Files=32, Tests=942**;
  lint 0 error (9 warning pre-existing), typecheck, build, check:mojibake hijau.

## Struktur evidence

- `red-run/` — baseline RED T1 spec lama vs staging `index-C0Oasgmv.js` (log + JSON
  kegagalan nyata: katalog-smoke CEK3, g8-smoke CEK8, katalog-pelacakan S3).
- `green-run/` — GREEN final T5: log per spec, `retest-results.json` kanonik
  (`stamp`/`shotDir`/`results[]`, 86 hasil) + JSON per spec.
- `screenshots/` — HP 390×844 + desktop 1366×900 untuk 3 spec (PII masked; fixture TEST-UI-*).
- `staging/hasil-staging.json` — provenance CI run, bundle hash, Worker Version ID,
  rollback baseline; `staging/regresi-guard/` + `staging/regresi-ringan/` + log.
- `review.json` — verdict MERGE CEK1–CEK10.
- `verify-manual-founder.md` — checklist desktop viewport (agent-assist PASS; founder manual opsional).
- `README.md` (ini).

## Perubahan & keputusan assert (dokumentasi)

- **OPSI i (ACC founder)**: footer katalog dihapus G8i → assert **CEK3/S9** diupdate ke
  trust section `"Kenapa Berbelanja di ..."` + sticky CTA `"Chat Toko via WA"`;
  footnote: *"Footer dihapus G8i → assert diupdate mengikuti implementasi produksi"*.
- **S3 deviasi beralasan (ACC T1/T4)**: daftar produk live + desain aktif 15 Des memakai
  layout **1 kolom vertikal** (kartu `358px`), bukan grid 2 kolom lama; assert update
  `lebar >= 300px`.
- **CEK5/S8**: label CTA `"Pesan via WA"`; teks WA tetap format `katalog-wa.ts`
  (`Pesanan dari katalog`, `Produk`, `Qty: 1`, `Sumber:`).
- **CEK8**: `badgeKondisiPiutang` `[data-g8h="p3-badge"]` → `"Jatuh Tempo Hari Ini"`;
  Tagih WA `[data-g8h="p4-tagih"]`, pengingat `[data-wa="pengingat"]`; Catat Lunas
  0 UMP / 1 piutang (kondisi `row.piutang > 0n`); PII di-mask.
- **S6**: guard rating dipertahankan; regex `4.x` dibatasi token boundary agar banner
  G8i `"Order sebelum jam 14.00"` tidak false-positive.
- **S11**: tunggu konten "Status terkini" async (mengganti `waitForTimeout` flaky);
  5 label tahap tetap.
- Guard negatif/privasi dipertahankan (anon 401, RPC publik tanpa HPP/stok_min, 404
  parity, og escape, nonaktif, QR, payments restore, guard 0025, CEK26, tanpa
  keranjang/angka stok/rating/Estimasi, masking PII, no-store).

## Commit & CI

- T1 `31e3315` — RED baseline 3 spec (+ plan + red-run) · CI `50002381493` 4/4.
- T2 `6f965cf` — update `katalog-smoke.spec.ts` · CI `50007533253` 4/4.
- T3 `5f0d3a9` — update `g8-smoke.spec.ts` CEK8/CEK26 + suite · CI `50088888396` 4/4.
- T4 `f5adcf1` — update `katalog-pelacakan-smoke.spec.ts` S1–S20 · CI `50093568672` 4/4.
- T5 (commit ini) — GREEN final + evidence + review MERGE + docs penutup staging;
  CI staging T5 dicatat di laporan akhir.
- Provenance staging sebelum T5: bundle **`index-C0Oasgmv.js`**, Worker Version ID
  **`090baf01-d914-4689-bbe3-a841db515616`**, rollback **`45ce6a96-8537-4acf-9234-07cf521c34e3`**.
- **Tidak ada production deploy/tag**; nol edit aplikasi/DB/SSoT/desain; suite basi
  lain tetap backlog refresh terpisah.

## Catatan jujur

- T1 menemukan S3 gagal lebih awal dari dugaan (desain 1 kolom); di-ACC di T4.
- T3 percobaan pertama beforeAll timeout 30 dtk (transient launch Chromium); rerun 42/42 hijau.
- Jurnal uji staging dari g8-smoke permanen (#99, tidak dihapus); fixture TEST-UI tanpa PII.
- Desain lokal `design/stitch/katalog_produk_publik/code.html` (footer) belum disinkronkan
  pasca-G8i → backlog docs-only terpisah (tidak diedit di lane ini).
