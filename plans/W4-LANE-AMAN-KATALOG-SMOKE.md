# W4-LANE-AMAN-KATALOG-SMOKE — Refresh Smoke Katalog S1–S20 + katalog-smoke + g8-smoke (Lane Aman, test-only)

> Dibuat oleh `/ecc-plan` pada 17 Des 2026 · status: **DISETUJUI — SELESAI STAGING, REVIEW MERGE** (17 Des 2026; T1–T5 [x]; verify founder desktop opsional terisi agent-assist; tanpa production deploy/tag)
> (belum ada kode/test/evidence yang ditulis sebelum ACC).
> Prasyarat: **GATE PREP ACC founder 17 Des 2026 — OPSI A (ketiga file test)**.
> Sifat sesi: **TEST-ONLY** — hanya `tests/*.spec.ts`, `docs/evidence/lane-aman-katalog/**`,
> plan + docs penutup (`AGENTS.md`, `LESSONS-LEARNED.md`). Nol edit aplikasi/DB/SSoT.
> Konvensi commit: `lane-aman: T<n> <ringkas>` · **5 commit staging** (T1–T5); tanpa
> production deploy/tag.

## Keputusan founder Gate PREP yang mengikat (ACC 17 Des 2026)

| # | Keputusan |
|---|---|
| **Q1 — Scope** | **OPSI A: KETIGANYA** — `tests/katalog-smoke.spec.ts` (22 CEK), `tests/g8-smoke.spec.ts` (seluruh suite sampai hijau; CEK8/CEK26 termasuk), `tests/katalog-pelacakan-smoke.spec.ts` (S1–S20). Suite basi lain **di luar scope/backlog**: `order-stitch`, `legal`, `ui-quickwins`, `profil`, `qris`, `launch-gate`, `m8-sisa`, `g8f2-sweep.spec`. |
| **Q2 — Data & Safety** | **SETUJU KERAS.** Nol migrasi/RPC/RLS/jurnal/komponen aplikasi/`@theme`/`index.css`/shared/`vite.config.ts`/`main.tsx`. Hanya: `tests/*.spec.ts` + evidence + docs penutup. Fixture `TEST-UI-*` staging via JWT owner (pola `scripts/smoke-sesi.mjs` / `scripts/setup-g8i-fixture.mjs`); jurnal uji permanen **#99 TIDAK dihapus**; evidence PII/secret masked (token/telepon), log CI disanitasi (Push Protection). Smoke staging boleh dengan sesi fresh + `SMOKE_SERVICE_ROLE`/`SMOKE_LOGO_PNG`/`SMOKE_STATE`/`SMOKE_NAMA_TOKO`. |
| **Q3 — Golden Test** | **RED-FIRST TEST-ONLY LANE**: (1) jalankan spec lama vs bundle staging live → simpan kegagalan sebagai baseline RED (`red-run/`); (2) update fixture/assert/selector → GREEN vs bundle staging yang sama; (3) nol edit kode aplikasi. Matriks: `katalog-smoke` CEK0–CEK12 + guard negatif (RPC/anon/404/og/escape/restore) + selector baru (`h1 "Katalog Produk"`, `"Pesan via WA"`/`"Hubungi toko"`, `data-g8h="p3-badge"`, `data-g8h="p4-tagih"`, `data-wa="pengingat"`); `g8-smoke` CEK8 rebaseline mapping `tab-piutang-ump.tsx` (termasuk Tagih WA pada baris ber-piutang), CEK26 absensi halaman publik; `katalog-pelacakan` S1–S20 sesuai desain/guard (tanpa keranjang/angka stok/rating/Estimasi). **Footer Katalog (CEK3/S9) = OPSI (i): UPDATE ASSERT KE TRUST SECTION + STICKY CTA** — implementasi G8i (`katalog-toko.tsx`) sudah produksi (`g8i-production-v1` → `9ee5851`, 15 Des), footer dihapus sejak G8i; desain `katalog_produk_publik/code.html` baris 284–292 belum di-update pasca-G8i → implementasi menang. Catat di evidence: **"Footer dihapus G8i → assert diupdate mengikuti implementasi produksi"**. |
| **Q4 — Bukti** | Folder **`docs/evidence/lane-aman-katalog/`** struktur kanonik #101: `README.md`, `red-run/` (baseline RED: log + `retest-results.json` kegagalan spec lama), `green-run/` (GREEN: log + `retest-results.json` format kanonik `stamp`/`shotDir`/`results[]`), `screenshots/` (HP 390×844 + desktop 1366×900, PII masked), `staging/` (`hasil-staging.json`: CI run, bundle hash, Worker Version ID), `review.json` (`/ecc-review` MERGE), `verify-manual-founder.md` (checklist HP incognito + reload ×2; verifikasi desktop viewport). Target: **Staging + CI 4/4 + review MERGE** (tanpa production deploy/tag). Commit format `lane-aman: T<n> ...`. Device HP fisik tidak wajib — cukup Chromium desktop viewport 390×844 (`SMOKE_DESKTOP=1`); device HP opsional. |
| **Q5 — Risiko & Stop Condition** | **MENGIKAT**: (1) setiap kegagalan yang ternyata bug aplikasi/GAP desain/butuh perubahan UI/DB → **BERHENTI**, catat temuan + backlog (bukan edit kode di lane ini); (2) pertentangan dokumen belum diputuskan founder → **BERHENTI** (contoh footer sudah diputuskan OPSI i); (3) tanpa bukti RED baseline → **DILARANG** klaim GREEN; (4) edit tak sengaja ke kode aplikasi (`apps/web/**`, `packages/**`, migrasi, RPC, RLS, `money.ts`, shared, `@theme`, `vite.config.ts`, `main.tsx`, docs SSoT) → **BERHENTI SEKALI**, revert, catat; (5) refresh spec menambah/menghapus assert hanya bila disertai alasan dokumen (SSoT visual/fungsional/implementasi live). Fixture race: jalankan **`--workers=1`** berurutan. |

## 1. Tujuan sesi

Merefresh **tiga suite smoke Playwright** yang basi terhadap implementasi terkini
(G8h/G8i/G8f-2/Landing v4) agar kembali menjadi alat verifikasi nyata, **tanpa
mengubah satu baris pun kode aplikasi/DB**:

- `tests/katalog-smoke.spec.ts` — 22 CEK katalog publik M9 + seller + og + guard negatif;
- `tests/g8-smoke.spec.ts` — seluruh suite keuangan G8c–G8f-2 + CEK26 absensi halaman publik;
- `tests/katalog-pelacakan-smoke.spec.ts` — S1–S20 katalog + pelacakan buyer.

Baseline basi tercatat di `docs/evidence/g8f2/staging/regresi-c/ringkasan.json` (suite
pra-ada sejak G8h/G8i; saat ini diganti sementara oleh `probe-guard-publik-m1x` 10/10 +
`smoke-tahap-c-ringan` 18/18). Refresh ini mengembalikan ketiga suite sebagai regresi
hijau di staging, dengan bukti RED-first dan jejak keputusan per assert.

**Kondisi staging setelah sesi selesai (test-only):**
- Tiga suite hijau **dijalankan serial berurutan** (`--workers=1`) terhadap staging live
  bundle yang sama; tidak ada perubahan kode aplikasi sehingga staging bundle tidak
  berubah (bukti hash + CI run + Worker Version ID di `staging/hasil-staging.json`).
- CI `main` 4/4 hijau; angka kanonik tetap: **Vitest 548 (76 file)** · pgTAP **Files=32,
  Tests=942**; lint 0 error (9 warning pre-existing), typecheck/build/`check:mojibake` hijau.
- Evidence `docs/evidence/lane-aman-katalog/` lengkap; `/ecc-review` = MERGE;
  `verify-manual-founder.md` tersedia; `AGENTS.md` + `LESSONS-LEARNED.md` diperbarui.
- Tidak ada production deploy/tag; Go-Publish tetap gate Track D terpisah.

## Konteks yang dibaca

- [x] `AGENTS.md` (PROSES WAJIB, status terbaru, Ruling UI-FIRST BETA, Lane Aman)
- [x] `sop/HARD-RULES.md` (§1–§6), `sop/SWARM-DISCIPLINE.md`
- [x] `rules/00-iron-rules.md` (§1 scope freeze, §5 test-first, §12 hierarki dokumen, §13–§14 privasi)
- [x] `rules/03-git-deploy-discipline.md`
- [x] `LESSONS-LEARNED.md` (#50–#143; kunci: #75, #96, #99, #101, #105, #115, #119, #122, #124, #128, #131, #133, #134, #139, #143)
- [x] `docs/ROADMAP.md` (Ruling UI-FIRST BETA; Lane aman paralel = refresh smoke katalog S1–S20)
- [x] `docs/STITCH-DESIGN.md` (project aktif `9722280792257201400`; Lucide only; divergensi)
- [x] `docs/UI-UX.md` §4/§8/§9 (spesifikasi buyer/katalog/pelacakan; catatan footer §9.2)
- [x] `docs/MODULES/M9-DIGITAL-CATALOG.md`, `docs/MODULES/M8-SMART-TRANSACTION-PAGE.md`
- [x] `skills/m9-catalog/SKILL.md`, `skills/m8-transaction/SKILL.md`
- [x] `docs/DATA-MODEL.md` + `docs/API-CONTRACTS.md` (dibaca untuk memastikan **nol** perubahan kontrak/DB)
- [x] `plans/TEMPLATE-PLAN.md`, `docs/evidence/README.md`
- [x] `docs/evidence/g8f2/staging/regresi-c/ringkasan.json` (dasar basi + daftar suite)
- [x] `docs/evidence/g8i/{verify-device-buyer.md,laporan-penutup.md,buyer-device-results.json}` (bukti device buyer G8i)
- [x] `docs/evidence/g8f2/produksi/{retest-results-b.json,regresi-raw.txt}` (bukti produksi/staging G8f-2)
- [x] `docs/evidence/ui-stitch-katalog-pelacakan/{retest-results.json,smoke-results.json,before/state.json}` (fixture S1–S20)
- [x] `docs/evidence/katalog/retest-results.json` (baseline CEK katalog lama)
- [x] `tests/katalog-smoke.spec.ts`, `tests/g8-smoke.spec.ts`, `tests/katalog-pelacakan-smoke.spec.ts`
- [x] `design/stitch/katalog_produk_publik/code.html` + `design/stitch/pelacakan_pesanan_pembeli/code.html`
- [x] `apps/web/src/routes/{katalog-toko.tsx,transaction.tsx,tab-piutang-ump.tsx,tab-arus-kas.tsx,tab-rekap-harian.tsx,tab-laba-rugi.tsx,reports-daily.tsx,settings.tsx,product-form.tsx}` (baca-only untuk memetakan selector live; dilarang edit)

### Fakta & koreksi teknis yang dicatat di PLAN

1. **Bundle staging vs produksi:** pengecekan HTTP 17 Des 2026 menunjukkan staging live
   = **`index-C0Oasgmv.js`**; produksi = **`index-DgH3E2DH.js`** (beda hash karena env
   build — pola #56/#134). Lane ini **staging-only**, sehingga `SMOKE_EXPECT_BUNDLE`
   yang dipakai T1/T5 adalah bundle staging live yang diverifikasi ulang saat run
   (diharapkan `index-C0Oasgmv.js`). Jangan memakai hash produksi untuk staging.
2. **Path evidence G8i:** `docs/evidence/g8i/device/` tidak ada; bukti device buyer G8i
   ada di `docs/evidence/g8i/verify-device-buyer.md`, `buyer-device-results.json`,
   `after/`, `device-diagnosis/`.
3. **Footer katalog (keputusan OPSI i):** `docs/UI-UX.md` §9.2 dan
   `design/stitch/katalog_produk_publik/code.html:284-292` masih menyebut footer;
   implementasi live `apps/web/src/routes/katalog-toko.tsx` sudah tidak memilikinya
   sejak G8i (diganti trust section `"Kenapa Berbelanja di ...?"` + sticky CTA
   `"Chat Toko via WA"`). Sesuai ACC founder, assert CEK3/S9 diupdate ke trust section
   + sticky CTA dan ketidakselarasan desain dicatat sebagai backlog docs-only (bukan
   edit desain di lane ini).
4. **Mapping `tab-piutang-ump.tsx` live (G8h/G8i):** badge memakai
   `data-g8h="p3-badge"` + `badgeKondisiPiutang` (`src/lib/piutang-filter.ts`); tombol
   Tagih WA memakai `data-g8h="p4-tagih"`; pengingat memakai `data-wa="pengingat"`;
   tombol Catat Lunas hanya dirender bila `row.piutang > 0n`. Fixture g8-smoke: order
   LUNAS (dikirim, piutang 50.000, jatuh tempo hari ini) vs order UMP (DP 10.000,
   piutang 0, hanya uang muka).
5. **Baseline basi yang dibuktikan T1 (bukan asumsi):** katalog-smoke berhenti di CEK3
   (`h1` kini "Katalog Produk" + footer hilang); g8-smoke berhenti di CEK8
   (`[data-badge-status]` timeout); katalog-pelacakan berhenti di S8 (label CTA) / S9
   (footer). Semua dicatat dari run T1.

## 2. Task berurutan (urutan beku — serial, 1 task 1 commit, total 5 commit staging)

> T1 **wajib** dijalankan dan diarsipkan RED sebelum T2 di-push. T2–T4 masing-masing
> satu commit test; T5 satu commit penutup evidence/docs. Semua commit memakai prefix
> `lane-aman: T<n> ...`. Tidak ada task migrasi/implementasi/UI.

| # | Task | Jenis | File utama | Commit | Selesai |
|---|---|---|---|---|---|
| 0 | **PLAN** — file ini disetujui founder (GATE PLAN ACC); belum ada kode/test/evidence sebelum ACC. | docs/gate | `plans/W4-LANE-AMAN-KATALOG-SMOKE.md` | (di-commit bersama T1) | [x] disetujui + commit T1 (31e3315) |
| 1 | **T1 — RED baseline ketiga spec (test-only)** — siapkan sesi staging fresh + fixture (pola `scripts/smoke-sesi.mjs`; `SMOKE_DESKTOP=1`; `PWA_BASE_URL` staging; `SMOKE_EXPECT_BUNDLE` = bundle staging live hasil cek HTTP; env `SMOKE_SUPABASE_URL`/`SMOKE_ANON_KEY`/`SMOKE_SERVICE_ROLE`/`SMOKE_LOGO_PNG`/`SMOKE_STATE`/`SMOKE_NAMA_TOKO`). Jalankan spec **lama tanpa edit** satu per satu (`--workers=1`): `tests/katalog-smoke.spec.ts`, `tests/g8-smoke.spec.ts`, `tests/katalog-pelacakan-smoke.spec.ts`. Simpan ke `docs/evidence/lane-aman-katalog/red-run/`: log mentah per spec, output JSON reporter (bila tersedia), `retest-results.json`/`smoke-results.json` yang dihasilkan afterAll, `README.md` ringkas (assert pertama yang gagal + nilai aktual + bundle hash). **Nol edit test/aplikasi di T1** (selain file plan). | test/evidence | `docs/evidence/lane-aman-katalog/red-run/**`, `plans/W4-LANE-AMAN-KATALOG-SMOKE.md` | `lane-aman: T1 RED baseline 3 spec` | [x] 31e3315 (CI 50002381493 4/4; RED terbukti) |
| 2 | **T2 — Update `tests/katalog-smoke.spec.ts`** — pertahankan CEK0–CEK12 + guard negatif; update selector/assert sesuai matriks di bawah: h1 "Katalog Produk" + nama toko di header, trust section + sticky CTA (menggantikan footer), CTA `"Pesan via WA"` + teks WA (`Pesanan dari katalog`/`Produk`/`Qty`/`Sumber`), pertahankan CEK1/1b/2/3b/4/6/7/8/9/10/11/12. Jalankan spec hijau terhadap staging bundle yang sama; arsipkan hasil sementara di `green-run/` (final di T5). Push + CI hijau. | test | `tests/katalog-smoke.spec.ts` | `lane-aman: T2 update katalog-smoke selector/assert` | [x] 6f965cf (CI 50007533253 4/4; GREEN 22/22) |
| 3 | **T3 — Update `tests/g8-smoke.spec.ts`** — rebaseline CEK8 mengikuti `tab-piutang-ump.tsx` live (badge `data-g8h="p3-badge"` → label `"Jatuh Tempo Hari Ini"`; Tagih WA `a[data-g8h="p4-tagih"]`; pengingat `data-wa="pengingat"`; Catat Lunas 0 pada baris UMP / 1 pada baris piutang); rebaseline CEK26 absensi halaman publik; jalankan **seluruh suite** sampai hijau; setiap kegagalan tambahan ditriase (stale selector terdokumentasi vs bug aplikasi → STOP). Push + CI hijau. | test | `tests/g8-smoke.spec.ts` | `lane-aman: T3 update g8-smoke CEK8/CEK26 + suite` | [x] 5f0d3a9 (CI 50088888396 4/4; GREEN 42/42) |
| 4 | **T4 — Update `tests/katalog-pelacakan-smoke.spec.ts`** — S1–S20: update S8 label CTA `"Pesan via WA"` (teks WA tetap), S9 ganti footer → trust section `"Kenapa Berbelanja di ...?"` + sticky CTA `"Chat Toko via WA"`, pertahankan guard S5/S6/S7/S16 (tanpa angka stok/rating/keranjang/Estimasi), S10–S20; fixture `TEST-UI-*` (`before/state.json` + `enrichFixture`; sesi fresh). Jalankan hijau serial; push + CI hijau. | test | `tests/katalog-pelacakan-smoke.spec.ts` | `lane-aman: T4 update katalog-pelacakan S1-S20` | [x] f5adcf1 (CI 50093568672 4/4; GREEN 22/22) |
| 5 | **T5 — GREEN final + regresi + evidence + review MERGE + docs penutup staging (satu commit penutup)** — jalankan ketiga spec **final serial `--workers=1`** vs staging bundle live (`SMOKE_EXPECT_BUNDLE` terverifikasi); arsip `green-run/` (log + `retest-results.json` kanonik `stamp`/`shotDir`/`results[]`); jalankan regresi aman `scripts/probe-guard-publik-m1x.mjs` (10/10) + `scripts/smoke-tahap-c-ringan.mjs` (18/18) (regresi suite m8 lain opsional, serial); ambil screenshots HP 390×844 + desktop 1366×900 tanpa PII; tulis `staging/hasil-staging.json` (CI run, bundle hash, Worker Version ID, rollback baseline, tanggal); `/ecc-review` MERGE → `review.json`; `verify-manual-founder.md` checklist (desktop viewport; device HP opsional); update plan `[x]`, `AGENTS.md`, `LESSONS-LEARNED.md` append-only; nol edit aplikasi/DB/SSoT. Push; CI 4/4 hijau. | evidence/docs/review | `docs/evidence/lane-aman-katalog/**`, `plans/W4-LANE-AMAN-KATALOG-SMOKE.md`, `AGENTS.md`, `LESSONS-LEARNED.md` | `lane-aman: T5 GREEN evidence review docs` | [x] GREEN 86/86, review MERGE, evidence lengkap; CI T5 dicatat laporan akhir |

> **Urutan beku:** T1 → T2 → T3 → T4 → T5. T1 RED wajib diarsipkan **sebelum** T2
> di-push. Jika ada task yang membutuhkan edit di luar daftar file lane (kode aplikasi,
> DB, shared, docs SSoT) → **STOP**, lapor founder. Total commit staging = **5**
> (T1–T5); tidak ada production deploy/tag.

## 3. Golden test matrix (WAJIB — ditetapkan di PLAN; RED-first test-only)

> Sumber assert: (a) `docs/UI-UX.md` §8/§9 + `docs/MODULES/M8-SMART-TRANSACTION-PAGE.md`
> + `docs/MODULES/M9-DIGITAL-CATALOG.md` + `rules/00` §13–§14; (b) desain Stitch
> `design/stitch/katalog_produk_publik/code.html` + `pelacakan_pesanan_pembeli/code.html`
> (kecuali footer yang sudah diputuskan OPSI i → implementasi live); (c) implementasi
> live sebagai acuan selector/teks (G8h/G8i/G8f-2). Fixture semuanya `TEST-UI-*` staging,
> tanpa PII nyata; jurnal uji permanen #99 tidak dihapus.
>
> **RED proof umum (T1):** jalankan spec lama (sebelum diedit) terhadap staging live
> bundle; simpan kegagalan nyata di `red-run/`. **GREEN:** spec terupdate dijalankan
> terhadap bundle staging yang **sama** (dicek hash di CEK0/S1/S1b); tidak boleh klaim
> GREEN tanpa RED run tersimpan (Q5-3). Setiap perubahan assert wajib menyebut alasan
> dokumen/implementasi di komentar spec + `green-run/README.md`.

### 3.1 `tests/katalog-smoke.spec.ts` — katalog publik M9 + seller + og + guard negatif

Fixture: bisnis `TEST-UI-*` staging (profil/slug/produk/pembayaran diambil via REST
owner; `katalog_aktif=true`, produk `tampil_katalog=true`, `SMOKE_LOGO_PNG` untuk uji
foto; restore di `afterAll`; tidak menulis jurnal). Mode `SMOKE_DESKTOP=1` jika CDP
tidak ada (viewport 390×844).

| # | Test | Fixture | Assert (dipertahankan/diperbarui) | RED proof (cara membuktikan gagal) | File |
|---|---|---|---|---|---|
| K-00 | CEK0 bundle | bundle staging live `index-C0Oasgmv.js` (cek ulang saat run) | script `index-*` == `/assets/${bundleHarap}`; SW/cache dibersihkan | Baseline T1: CEK0 PASS; bila bundle beda → throw anti RED-overtake | `tests/katalog-smoke.spec.ts` |
| K-01 | CEK1 settings katalog | owner TEST-UI-* | teks `"Katalog publik"`, link `/toko/:slug`, tombol `/Aktifkan katalog\|Matikan katalog/`; screenshot `CEK1-settings-katalog.png` | T1 bila gagal karena Drift label; jangan hapus assert tanpa alasan | idem |
| K-01b | CEK1b sidebar Smart Paste | desktop 1280×800 | link `"Smart Paste"` sidebar → `/paste`, heading `"Smart Paste"`, tombol `"Baca pesanan"`, `"Coba AI"` count 0 | T1 bila gagal | idem |
| K-02 | CEK2 form produk katalog | produk fixture + `SMOKE_LOGO_PNG` | teks `"Katalog publik (M9)"`, tombol `/Tampilkan di katalog\|Tampil di katalog/`, unggah 2 foto, `img[alt="Foto produk"]` ≥2, `Simpan produk` → `/products`, REST `foto_paths>=2` & `tampil_katalog=true` | T1 bila gagal; selector live tetap | idem |
| K-03 | **CEK3 buyer tampil (UPDATE OPSI i)** | `/toko/:slug` dari fixture | (1) h1 = `"Katalog Produk"` (bukan nama toko); (2) nama toko tampil di header (`getByRole("heading",{name:nama_toko,level:2})` atau `getByText(nama_toko).first()`); (3) trust section `/Kenapa Berbelanja di/`; (4) sticky CTA link `/Chat Toko via WA/`; **hapus** assert h1 berisi nama toko + `/Katalog diterbitkan melalui/`; catat **"Footer dihapus G8i → assert diupdate mengikuti implementasi produksi"**. Screenshot `CEK3-katalog-buyer.png`. | T1: spec lama FAIL — `h1` menerima `"Katalog Produk"` ≠ `"Warung Smoke M8"`; footer tidak ada | idem |
| K-03b | CEK3b galeri foto buyer | produk 2 foto | `article` filter nama produk; tombol `/Lihat foto/` → dialog; `"Foto berikutnya"` → teks `/^2\/\d+$/`; tutup; screenshot `CEK3b-galeri-foto.png` | T1 bila gagal | idem |
| K-04 | CEK4 produk nonaktif | PATCH `products.aktif=false` lalu true | API `/api/public/catalog/:slug` 200, produk fixture tidak muncul, pulihkan | T1 bila gagal (guard privasi wajib dipertahankan) | idem |
| K-05 | **CEK5 wa.me + teks (UPDATE selector/assert)** | kartu produk fixture | link role name **`"Pesan via WA"`** (bukan `"Pesan via WhatsApp"`; varian Habis = span `"Hubungi toko"` tidak diuji sebagai link); `href` mulai `https://wa.me/`; decode `text` mengandung `Pesanan dari katalog`, `Produk: <nama>`, `Qty: 1`, `Sumber:` + `/toko/<slug>` (M9 doc); catat CEK5b event PostHog (no-op jujur bila key kosong) | T1: spec lama FAIL — locator `"Pesan via WhatsApp"` tidak ada di kartu | idem |
| K-06 | CEK6 negatif anon/RPC | anon key | anon `products` 401/403; anon `store_profiles` 401/403; RPC `get_public_catalog` anon 200 berisi `nama_toko`; payload tanpa `hpp_rata_rata`/`stok_min` | T1 bila gagal (guard privasi) | idem |
| K-07 | CEK7 404 parity | slug tidak ada | `/api/public/catalog/slug-tidak-ada` 404; `/toko/slug-tidak-ada` 404 shell tanpa `og:title` | T1 bila gagal | idem |
| K-08 | CEK8 og:image + escape hostil | PATCH `nama_toko` hostil `Toko "Uji" <script>alert(1)</script>` lalu restore | HTML `/toko/:slug` 200 memuat `og:title` + path slug; input hostil ter-escape (`&lt;script&gt;`, tanpa `<script>alert`); simpan `og-head-*.html`, `og-hostil.html` | T1 bila gagal (guard keamanan) | idem |
| K-09 | CEK9 katalog_aktif=false | PATCH `katalog_aktif=false` lalu true | API + shell `/toko/:slug` 404, shell tanpa `og:title`; pulihkan | T1 bila gagal | idem |
| K-10 | CEK10 share/QR seller | `/settings` | `img[alt="QR katalog publik"]`, link `/Unduh QR PNG/`, teks `/Tempel di kemasan, poster, status/`; screenshot `CEK10-qr-seller.png` | T1 bila gagal | idem |
| K-11 | CEK11 G7 payments + restore | REST payments count + owner restore | jumlah payments awal == akhir (nol tulis payment); `store_profiles` (nama_toko/slug/katalog_aktif/deskripsi_singkat) + produk (foto_paths/tampil_katalog/aktif/kategori/deskripsi/harga_promo) kembali ke nilai awal; object foto baru dihapus | T1 bila gagal (restore wajib) | idem |
| K-12 | CEK12 mode perangkat | `SMOKE_DESKTOP=1` / CDP | catat mode (desktop Chromium 390×844 atau HP CDP 9223) | T1 bila gagal | idem |

### 3.2 `tests/g8-smoke.spec.ts` — seluruh suite (keuangan G8c–G8f-2 + CEK26)

Fixture: bisnis uji staging (pemilik sesi fresh), order/produk uji dibuat via RPC
existing (`create_manual_order`, `confirm_order`, `mark_ready`, `ship_order`,
`record_payment`); jurnal uji **permanen #99** tidak dihapus; PII di-mask di log
(flag WA tanpa href/telepon). Mode `SMOKE_DESKTOP=1`; serial `--workers=1`.

| # | Test | Fixture | Assert (dipertahankan/diperbarui) | RED proof | File |
|---|---|---|---|---|---|
| G-00 | CEK0 bundle + CEK0b judul | staging bundle live | script hash sesuai `SMOKE_EXPECT_BUNDLE`; `[data-judul-keuangan]` memuat `"Laporan & Keuangan"` | T1: CEK0/0b PASS; catat bila berubah | `tests/g8-smoke.spec.ts` |
| G-01 | CEK1–CEK6 modal keluar + P&L/chips/riwayat lampau | order/payment fixture | dipertahankan: modal Catat Keluar (ringkas 1 ↔ 7 chip via `[data-ubah-kategori]`), absensi 7 pola, catat 25.000 T9 (debit 6-6010/kredit 1-1010, keterangan), negatif RPC (`JUMLAH_TIDAK_VALID`/`BEBAN_TIDAK_VALID`), reversi + double (`SUDAH_DIREVERSI`), tanggal lampau C3, viewport HP | T1 bila gagal; selector tidak boleh dihapus tanpa alasan dokumen | idem |
| G-07 | CEK7/CEK7b/CEK7c chips periode + P&L + riwayat | REST `journal_lines` scope `business_id`, `v_pnl_bulan` | dipertahankan: 4 chip (`BULAN_INI` default, `HARI_INI`, `7_HARI`, `PILIH_TANGGAL`); angka kartu = Σ journal_lines rentang WIB eksak + count; tab Laba Rugi = `v_pnl_bulan` + chip persen helper BigInt + label SAK EMKM; riwayat 5 item label jujur + waktu relatif + chip akun; filter 3 | T1 bila gagal; scope REST wajib | idem |
| G-08 | **CEK8 Piutang & UMP (REBASELINE G8h/G8i)** | order LUNAS: `create_manual_order` total 50k → confirm → mark_ready → ship (piutang 50k, due hari ini); order UMP: confirm + DP 10k (uang_muka 10k, piutang 0); DRAFT tersedia | kartu total piutang/UMP == REST `v_piutang_ump` (limit 1000, scope business); itemLunas & itemUmp terlihat; `[data-jatuh-tempo='HARI_INI']` pada itemLunas count 1; **badge** itemLunas `data-g8h="p3-badge"` == `"Jatuh Tempo Hari Ini"` (dari `badgeKondisiPiutang`: due hari ini → danger) — hapus regex badge lama; **Tagih WA** `a[data-g8h="p4-tagih"]` count 1 (itemLunas) dan 0 (itemUmp karena piutang 0); **Pengingat** `a[data-wa="pengingat"]` count 1 (itemLunas) dan 0 (itemUmp); tombol `Catat Lunas` count 1 (itemLunas), 0 (itemUmp); chip HARI_INI tidak mengubah angka piutang; ikon arah `[data-kartu='inflow']/[data-arah]` + `outflow` ≥1; PII di-mask (hanya flag `waValid`) | T1: spec lama FAIL — menunggu `[data-badge-status]` timeout 15 dtk (sekarang `data-g8h="p3-badge"`); setelah itu `a[data-wa='tagih']` juga tidak ada (sekarang `data-g8h="p4-tagih"`) | idem |
| G-09 | CEK9–CEK10 Catat Lunas + guard negatif | orderLunas, orderOver | dipertahankan: Catat Lunas → T4 (debit/kredit 50.000, piutang line 50.000, `v_piutang_ump.piutang=0`, total bayar 50.000, status DIKIRIM); guard overpay (`PEMBAYARAN_MELEBIHI_TOTAL`), kanal (`KANAL_PEMBAYARAN_TIDAK_VALID`), DRAFT ditolak (guard 0025) | T1 bila gagal | idem |
| G-11 | CEK11–CEK18 navigasi/pemilih/catat masuk T13/T14 + guard | pay order/produk | dipertahankan: tautan 4 laporan (`/reports/cashflow`,`/pnl`,`/receivables`), collapsible rekap + footer unduh, modal Catat Masuk (1↔4 chip, counter, 2 sumber, batal), T14 Penjualan Tunai 4-4010 / Lain-lain 4-4030, T13 Tambah Modal 3-3010 eksklusi pendapatan, pemilih pesanan `[data-pilih-order]` (DRAFT absen, COD tidak ditawarkan, T4), guard `catat_pemasukan` (4), label riwayat N2 | T1 bila gagal; absensi pola `POLA_TERLARANG` dipertahankan | idem |
| G-19 | CEK19–CEK26 hero saldo, bukti 0028, CEK26 absensi publik | bukti sintetis 1×1, file >1MB/.gif, order token/slug | dipertahankan: hero `[data-hero-saldo]` + 2 pill + caption, toggle mata, "Saldo: Rp" modal, Dampak Saldo Otomatis, seksi bukti keluar/masuk + preview + chip + lightbox/hapus, **CEK26**: file >1MB `"Maksimal 1 MB"`, `.gif` `"Format harus JPG, PNG, atau WEBP"`, `journal_bukti` tidak bertambah, anon `journal_bukti` ≥400, `/t/:token` + `/toko/:slug` tanpa teks `Bukti Struk\|Bukti Transfer\|Bukti terlampir` / `img[src*='bukti-transaksi']` | T1: CEK26 harus dire-run setelah CEK8 fix; catat bila G8i mengubah halaman publik (selectors di-rebaseline hanya dengan alasan) | idem |
| G-27 | CEK27–CEK37 computed style G8f-1/G8f-2 + 0029 tab | bundle staging, 4 tab Keuangan | dipertahankan: hero (bg primary-container, label on-primary-container, angka headline-lg 30/700), modal (kamera surface-container-low, label 13/600), dampak/Cta, bar tab 4 chip (bg surface-container-low, aktif bg-surface text-primary 600), default Arus Kas + switch 4 panel, P&L REST (`v_pnl_bulan` + `v_laba_produk_bulan`), Piutang & UMP (2 kartu + 4 filter), bottom-sheet riwayat, Rekap Harian WIB + metode + kirim WA + `Seimbang` ABSEN, CSV `/api/export/pnl`, urutan `[data-cta-bar]` setelah kartu | T1–T3: bila gagal karena drift kelas G8f-2/G8h/G8i yang terdokumentasi → update selector/expected dengan alasan; bila mengungkap bug aplikasi → STOP/backlog | idem |

### 3.3 `tests/katalog-pelacakan-smoke.spec.ts` — S1–S20

Fixture: `docs/evidence/ui-stitch-katalog-pelacakan/before/state.json` (`TEST-UI-*`,
businessId/orderId/slug/shareToken) + `enrichFixture()` (PATCH `store_profiles` via JWT
owner; PATCH produk `tampil_katalog/harga_promo`; rekening uji idempoten) — tanpa PII
nyata; sesi fresh via magic link; serial `--workers=1`; `SMOKE_DESKTOP=1` viewport HP
390×844.

| # | Test | Fixture | Assert (dipertahankan/diperbarui) | RED proof | File |
|---|---|---|---|---|---|
| S-01 | S1/S1b bundle | staging bundle live | `index-*.js` ditemukan; bila `bundleHarap` diset, harus sama | T1: S1/S1b PASS; catat nilai | `tests/katalog-pelacakan-smoke.spec.ts` |
| S-02 | S2 header toko | profil TEST-UI-* + kontak | teks `/TEST-UI-/` terlihat; link `wa.me` `"Chat Toko"` >0 | T1 bila gagal | idem |
| S-03 | S3 grid 2 kolom HP | viewport 390×844 | `article` pertama width <200px; screenshot `CEK3-katalog-hp.png` | T1 bila gagal | idem |
| S-04 | S4–S7 guard katalog | produk fixture promo/stok | S4 `Rp8.000` + `span.line-through` >0; S5 regex angka stok `\d+\s*(pcs\|unit\|buah)` tidak muncul; S6 regex rating/terjual tidak muncul; S7 tidak ada `Item dipilih` (keranjang) | T1 bila salah satu gagal (guard wajib) | idem |
| S-08 | **S8 teks WA single-item (UPDATE selector)** | link produk fixture | link `a[href*="wa.me"]` dengan teks **`"Pesan via WA"`** (bukan `"Pesan via WhatsApp"`); decode `text` mengandung `Pesanan dari katalog`, `Produk: Sambal Uji`, `Qty: 1`, `Sumber:`, `/toko/` | T1: spec lama FAIL — locator `"Pesan via WhatsApp"` count 0 | idem |
| S-09 | **S9 trust section + sticky CTA (UPDATE OPSI i)** | halaman `/toko/:slug` | **ganti** assert footer+legal dengan: trust section `/Kenapa Berbelanja di/` + sticky CTA link `/Chat Toko via WA/`; catat **"Footer dihapus G8i → assert diupdate mengikuti implementasi produksi"**; tidak menuntut footer/legal yang sudah tidak ada | T1: spec lama FAIL — `/Katalog diterbitkan melalui/` & `/Kebijakan Privasi/` tidak ada | idem |
| S-10 | S10 API katalog no-store + og | `/api/public/catalog/:slug`, `/toko/:slug` | `cache-control` memuat `no-store`; HTML memuat `property="og:title"` + `og:url` | T1 bila gagal | idem |
| S-11 | S11 stepper pelacakan | `/t/:token` dari state | `/Status terkini/i` + 5 label (`Pesanan dibuat`, `Menunggu pembayaran`, `Diproses`, `Dikirim`, `Selesai`); screenshot `CEK11-pelacakan-hp.png` | T1 bila gagal (token stale → catat, jangan ubah app) | idem |
| S-12 | S12–S14 rekening/DP/pengiriman | order DRAFT token | S12 tombol `/Salin nomor/i` ada + teks `777888999`, klik → `Tersalin`; screenshot `CEK12-salin-rekening.png`; S13 tanpa DP: `DP dibayar` tidak ada, `Instruksi pembayaran` ada; S14 `Pengiriman` tidak ada tanpa kurir/resi | T1 bila gagal | idem |
| S-15 | S15–S17 masking/guard/CTA WA | `/t/:token` | S15 teks tidak memuat `081200000001` / `Jl. Melati`; S16 tidak memuat `Estimasi\|Tiba di Alamat`; S17 link `wa.me` berteks `"Tanya / konfirmasi ke toko via WhatsApp"` >0 | T1 bila gagal | idem |
| S-18 | S18–S20 badge/footer/cetak/API | `/t/:token` | S18 `/Aman .* tanpa login/i` + `/Halaman transaksi diterbitkan melalui Gerailo/i`; S19 tombol `/Cetak \/ Simpan PDF/i` >0; S20 API order `cache-control` memuat `no-store` | T1 bila gagal | idem |

> **Test negatif RLS/edge:** tidak ada tabel/RPC/RLS baru di lane ini. Assert negatif
> yang sudah ada **wajib dipertahankan**: anon 401/403 (K-06), 404 parity (K-07/K-09),
> produk nonaktif tidak muncul (K-04), payload tanpa HPP/stok_min (K-06), tanpa bukti
> di halaman publik (G-26), guard overpay/kanal/DRAFT (G-10), guard `catat_pemasukan`
> (G-17), tanpa angka stok/rating/keranjang/Estimasi (S-04/S-15/S-16), masking PII
> (K-06/S-15), serta absensi `Seimbang` (G-35). Bila salah satu gagal karena perubahan
> aplikasi → STOP + backlog (bukan menurunkan guard).

## 4. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| **Lane Test Refresh (penulis tunggal)** | GLM 5.3 Flash (satu penulis; founder routing) | `tests/katalog-smoke.spec.ts`, `tests/g8-smoke.spec.ts`, `tests/katalog-pelacakan-smoke.spec.ts`, `docs/evidence/lane-aman-katalog/**`, `plans/W4-LANE-AMAN-KATALOG-SMOKE.md`, `AGENTS.md`, `LESSONS-LEARNED.md` | **Serial** (`--workers=1`; T1→T2→T3→T4→T5; satu task satu commit) | GATE PLAN ACC; T1 RED tersimpan sebelum T2 push; CI 4/4 tiap push; nol file terlarang |
| **Lane Riset/Verifikasi read-only** | GLM 5.3 Flash (read-only) | **Tidak menulis** (hanya membaca log/test/hasil; melapor ke founder/root) | paralel boleh selama tanpa tulis | Temuan dilaporkan; `/ecc-review` setelah GREEN |
| **Lane Docs penutup** (digabung T5, penulis tunggal sama) | GLM 5.3 Flash | `AGENTS.md`, `LESSONS-LEARNED.md`, `plans/W4-LANE-AMAN-KATALOG-SMOKE.md`, `docs/evidence/lane-aman-katalog/**` | serial setelah GREEN | review MERGE + CI 4/4 |
| **DILARANG (no lane)** | — | `apps/web/**`, `packages/**`, `packages/supabase/migrations/**`, `apps/worker/**`, `rules/**`, `docs/SSOT/**`, `docs/UI-UX.md`/SSoT docs, `design/stitch/**`, `@theme`/`index.css`, `components/**`, shared, `money.ts`, RPC/RLS/jurnal, `vite.config.ts`, `main.tsx`, routing | — | STOP bila entuh → revert + catat |

> Migrasi/RPC/jurnal/RLS/logika uang = tidak berlaku di lane ini (nol tugas DB);
> bukan berarti boleh disentuh. Semua perubahan test/evidence/docs serial satu penulis.

## 5. Definition of Done (Staging + review MERGE; tanpa production deploy/tag)

- [x] **T1 RED terbukti**: ketiga spec lama dijalankan terhadap staging live sebelum
      edit; kegagalan nyata + log/JSON tersimpan di `docs/evidence/lane-aman-katalog/red-run/`
      (katalog-smoke CEK3, g8-smoke CEK8, katalog-pelacakan S8/S9 + detail aktual).
- [x] **T2–T4 selesai**: update `katalog-smoke` (CEK0–CEK12), `g8-smoke` (seluruh suite
      termasuk CEK8/CEK26), `katalog-pelacakan` (S1–S20); setiap perubahan assert
      beralasan dokumen/implementasi (footer OPSI i dicatat).
- [x] **T5 GREEN final**: ketiga spec hijau terhadap staging live bundle terverifikasi
      (`SMOKE_EXPECT_BUNDLE` = `index-C0Oasgmv.js` atau bundle staging live terbaru yang
      dicek saat run), dijalankan serial `--workers=1`; bukti `green-run/` + log.
- [x] **Regresi aman**: `scripts/probe-guard-publik-m1x.mjs` 10/10 +
      `scripts/smoke-tahap-c-ringan.mjs` 18/18 hijau (serial); suite basi lain
      dinyatakan di luar scope/backlog.
- [x] **Gates**: `pnpm lint` 0 error (9 warning pre-existing), `pnpm typecheck`,
      `pnpm test` **548 (76 file)** hijau, `pnpm build`, `pnpm check:mojibake` hijau;
      pgTAP **Files=32, Tests=942** tetap (nol DB/migrasi; tidak menambah Vitest/pgTAP).
- [x] **CI staging 4/4 hijau** pada commit terakhir (quality, db-tests, db-migrate-staging,
      deploy-staging); provenance dictat di `staging/hasil-staging.json` (CI run, bundle
      staging hash, Worker Version ID, rollback baseline).
- [x] **Evidence lengkap** `docs/evidence/lane-aman-katalog/`:
      `README.md`, `red-run/`, `green-run/`, `screenshots/` (HP 390×844 + desktop
      1366×900, PII masked), `staging/hasil-staging.json`, `review.json` (MERGE),
      `verify-manual-founder.md` (checklist HP incognito + reload ×2; desktop viewport;
      device HP opsional). Format hasil kanonik #101 (`stamp`/`shotDir`/`results[]`).
- [x] **Review `/ecc-review` = MERGE**: nol temuan blokir; `git diff --name-only`
      hanya berkas lane (test/evidence/docs); nol edit kode aplikasi/DB/SSoT; nol secret/PII.
- [x] **Docs penutup**: plan `[x]`, status di `AGENTS.md` (Lane Aman selesai staging),
      `LESSONS-LEARNED.md` append-only entri baru (pelajaran refresh/resolusi), nol
      edit docs SSoT/desain.
- [x] **Rollback target**: `git revert` commit T2–T5 (test/evidence/docs saja); staging
      app tidak berubah. **Tidak ada production deploy/tag**; Go-Publish gate Track D
      terpisah.

## 6. Risiko + mitigasi + rollback, dan BACKLOG

| Risiko | Mitigasi |
|---|---|
| Refresh spec menyembunyikan regresi nyata (mis. assert diganti agar cocok dengan implementasi) | Setiap perubahan assert wajib alasan dokumen/ACC (footer OPSI i keputusan founder, dicatat di evidence); guard negatif/privasi dipertahankan; stop condition Q5-1: bug aplikasi → BERHENTI + backlog, bukan edit app |
| Bundle staging vs produksi tertukar (`index-DgH3E2DH.js` vs `index-C0Oasgmv.js`) | T1 cek HTTP staging live; pakai `SMOKE_EXPECT_BUNDLE` staging; catat hash aktual di `staging/hasil-staging.json`; produksi tidak disentuh |
| CF edge cache / PWA cache menyajikan HTML/bundle lama (#96/#124/#140) | Cache-buster query pola `gotoKeuangan`/katalog-pelakacakan; unregister SW + hapus cache di awal spec; `caches`/reload ×2 bila screenshot; bandingkan hash bundle di CEK0/S1 |
| Fixture staging race/data stale (session kedaluwarsa, token dirotasi, multi-business) | Sesi fresh via `scripts/smoke-sesi.mjs`; jalankan **`--workers=1`** berurutan; scope semua REST pembanding ke `business_id`; `state.json` katalog-pelacakan dicek live; jurnal uji permanen #99 tidak dihapus |
| Timeout locator lama (~6 menit) / `catat` non-throw di g8-smoke menutupi error | Jalankan per-spec dengan timeout wajar; baca log lengkap; sajikan error pertama + assert `expect(gagal).toHaveLength(0)`; tidak mengklaim GREEN parsial |
| PII/secret bocor ke evidence/log (Push Protection) | Mask token/telepon; hanya flag WA (`waValid`) bukan href; jangan simpan secret/env di evidence; sanitasi log CI; `no PII` di README |
| Waktu habis / suite lain ikut gagal dan menggoda untuk diperbaiki | Scope freeze: hanya 3 file test; suite basi lain (order-stitch, legal, ui-quickwins, profil, qris, launch-gate, m8-sisa, g8f2-sweep.spec) tetap backlog; stop + lapor bila di luar lane |
| Edit tak sengaja ke kode aplikasi (mis. memperbaiki footer/selector di app) | Stop condition Q5-4: berhenti sekali, revert, catat; review wajib `git diff --name-only` hanya file lane |

**Rollback:** revert commit test/evidence/docs (T2–T5); tidak ada perubahan runtime/DB
sehingga staging tetap berjalan seperti semula. Baseline Worker/bundle staging sebelum
sesi dicatat di `staging/hasil-staging.json` (`index-C0Oasgmv.js`; Worker staging
`8df90db2-bcbe-40bd-8997-70344083ee6c` dari T4b; verify ulang saat T5). Tidak ada
down-migration (nol migrasi).

### BACKLOG (di luar scope sesi ini — dicatat, tidak dikerjakan)

- Suite basi lain tetap backlog refresh terpisah (ACC Q1): `tests/order-stitch-smoke.spec.ts`,
  `tests/legal-smoke.spec.ts`, `tests/ui-quickwins-smoke.spec.ts`, `tests/profil-smoke.spec.ts`,
  `tests/qris-smoke.spec.ts`, `tests/launch-gate-smoke.spec.ts`, `tests/m8-sisa-smoke.spec.ts`,
  `tests/g8f2-sweep.spec.ts` (daftar dari `docs/evidence/g8f2/staging/regresi-c/ringkasan.json`;
  `legal-smoke` juga terdampak footer G8i).
- Sinkronisasi desain lokal `design/stitch/katalog_produk_publik/code.html` baris 284–292
  (footer masih ada; implementasi G8i sudah menghapus) — docs/design-only pasca lane,
  butuh keputusan/ACC terpisah (jangan edit desain di lane ini).
- `docs/evidence/g8i/device/` tidak ada (path disebut di brief); bukti aktual G8i ada di
  `docs/evidence/g8i/verify-device-buyer.md` + `buyer-device-results.json` + `after/`.
- Temuan F-DEV1 (`reports-daily.tsx:107-111` console 400) tetap backlog perbaikan
  RED-first cycle terpisah (di luar lane test-only).
- Fase 6 Pusat Notifikasi + Template WA = BACKLOG C (ACC 17 Des 2026; butuh amendemen
  blueprint v2.9 + ACC).
- `katalog-icons.test.ts` cakupan 1 file — perluas ke semua routes (utang M1 K8/G8i)
  tetap backlog.

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **T1 menemukan S3 gagal lebih awal dari perkiraan:** `tests/katalog-pelacakan-smoke.spec.ts` berhenti di S3 (lebar kartu `358px`, daftar 1 kolom vertikal) vs expected `<200px` grid 2 kolom lama. Dicek desain aktif 15 Des `design/stitch/katalog_produk_publik/code.html` (`.flex.flex-col.gap-space-md`) + implementasi live konsisten 1 kolom; ACC founder T1/T4 menyetujui update assert ke 1 kolom vertikal (`>=300px`) dan dicatat sebagai deviasi beralasan.
- **T4 guard S6 disesuaikan:** regex lama `4\.\d` false-positive terhadap banner G8i `"Order sebelum jam 14.00"`; guard "tanpa rating" dipertahankan dengan batas token `(?:^|\s)4[.,]\d(?:\s|$)`. **S11** `waitForTimeout(1200)` flaky → tunggu teks `Status terkini` visible; 5 label tahap tetap.
- **T3 transient:** percobaan pertama `beforeAll` timeout 30 dtk saat launch Chromium; rerun langsung 42/42 hijau (bukan perubahan kode).
- **T1 commit** menyertakan plan + red-run; T2–T4 hanya file test; T5 gabungan evidence + review + docs penutup (total 5 commit staging).

## Review (diisi setelah `/ecc-review`)

- **Verdict: MERGE (17 Des 2026; `docs/evidence/lane-aman-katalog/review.json` CEK1–CEK10; nol temuan blokir).** Scope test-only: hanya `tests/{katalog-smoke,g8-smoke,katalog-pelacakan-smoke}.spec.ts`, evidence, plan, AGENTS, LESSONS; nol edit aplikasi/DB/SSoT/desain; RED baseline T1 tersimpan; GREEN final 86/86 + regresi 10/10 & 18/18; CI T1–T4 4/4; staging-only tanpa production deploy/tag. Temuan non-blokir: S3 deviasi beralasan, S6/S11 penyesuaian beralasan, T3 transient timeout, koreksi hash staging vs produksi.
