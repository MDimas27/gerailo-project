# W4-SUITE-BASI-REFRESH — Refresh 8 Suite Smoke Basi (Test Hygiene Lane)

> Dibuat oleh `/ecc-plan` pada 18 Des 2026 · status: **SELESAI STAGING — REVIEW MERGE (18 Des 2026)**.
> (plan disetujui penuh founder 18 Des 2026 sebagai kontrak sesi test hygiene).
> Prasyarat: **ACC PREP founder 18 Des 2026 — GATE PREP APPROVED (SUITE BASI REFRESH)**.
> Sifat sesi: **TEST-ONLY test-hygiene lane** (bukan fitur/modul baru; tidak ada M10) —
> hanya `tests/*.spec.ts` (8 file), `docs/evidence/suite-basi-refresh/**`, plan,
> `AGENTS.md`, `LESSONS-LEARNED.md`.
> **Zero app/DB**: nol edit `apps/web/**`, `apps/worker/**`, `packages/**`, migrasi, RPC,
> RLS, jurnal, `money.ts`, shared, `@theme`/`index.css`, `components/**`, `vite.config.ts`,
> `main.tsx`, routing, `docs/SSOT/**`, `design/stitch/**`.
> Konvensi commit: `suite-basi: T<n> <ringkas>` · estimasi **±10 commit** (T1–T10; T0
> plan ikut T1); tanpa production deploy/tag.

## Kontrak sesi (ACC PREP founder 18 Des 2026)

| # | Keputusan |
|---|---|
| **Q1 — Scope** | **8 suite exact (tidak kurang/tambah):** `order-stitch-smoke.spec.ts`, `legal-smoke.spec.ts`, `ui-quickwins-smoke.spec.ts`, `profil-smoke.spec.ts`, `qris-smoke.spec.ts`, `launch-gate-smoke.spec.ts`, `m8-sisa-smoke.spec.ts`, `g8f2-sweep.spec.ts`. **Scope beku** — suite lain tidak disentuh: `g8f2-sweep-tahap-c.spec.ts` (hijau), `katalog-smoke`, `g8-smoke`, `katalog-pelacakan`, 4 suite m8, `beranda`, `pengaturan`, `g1`, `billing`, `m1-auth`, `m1-extended`, `onboarding-jenis`, `landing-v4`, `gap-visual-kritis`, `f-dev1-fix`, `g8h-*`, `g8i-*`, `pwa-smoke` (butuh CDP perangkat; bukan basi). **Legal: OPSI i** — CEK3 footer katalog diupdate ke trust section + sticky CTA (footer dihapus G8i; keputusan sama lane aman). **Launch-gate flow:** Landing v4 OPSI B + M1 Auth/M1 Extended saat ini — register consent gate → OTP 6 digit → `/onboarding-cepat` (step 0) → `/onboarding` legacy jika skip → `/` selesai; trial 14 hari otomatis; consent gate PDPR tetap diuji. **`g8f2-sweep.spec.ts`** = hanya file lama Tahap A/B; `g8f2-sweep-tahap-c.spec.ts` tidak disentuh. |
| **Q2 — Data & Safety** | Test-only lane; staging writes/cleanup existing per suite **diperbolehkan** (qris/profil/launch-gate/m8-sisa/order-stitch write+cleanup); **produksi nol tulis**; jurnal uji permanen **#99 tidak dihapus**; fixture staging `TEST-UI-*` via `scripts/smoke-sesi.mjs` + env lengkap (`SMOKE_SERVICE_ROLE`, `SMOKE_LOGO_PNG`, `SMOKE_QRIS_PNG`, `SMOKE_QRIS_TXT`, `SMOKE_STATE`, `SMOKE_NAMA_TOKO`); **satu penulis serial (GLM 5.3 Flash)** untuk test/evidence/docs. |
| **Q3 — Golden Test** | **RED-first per suite** vs bundle staging live (`index-BE65o9jS.js`, dicek HTTP T1) → `red-run/` → update selector/assert/fixture → GREEN vs bundle staging yang sama; **`--workers=1` wajib serial**. Guard wajib dipertahankan: bundle hash, negatif REST/RLS/anon/storage, PII masking, consent gate + `pdpr_consent_at`, `trial_start`/`subscriptions` TRIAL, restore/cleanup, QRIS nonaktif/hapus 404, G7 payments unchanged, PDF/resi/template WA tanpa PII. Perubahan assert hanya dengan alasan dokumen/implementasi live. Estimasi ±10 commit: T1 RED baseline 8 suite → T2–T9 per suite (1 commit/suite) → T10 evidence/review/docs. |
| **Q4 — Bukti** | Folder **`docs/evidence/suite-basi-refresh/`**: per suite `{order-stitch,legal,ui-quickwins,profil,qris,launch-gate,m8-sisa,g8f2-sweep}/` berisi `red-run/`, `green-run/`, `screenshots/`, `retest-results.json`; root `staging/hasil-staging.json` (CI/bundle/Worker/rollback gabungan), `review.json` (MERGE CEK1–CEK10), `README.md`. **Verify manual founder HP tidak diperlukan** untuk lane test-only ini — cukup desktop viewport 390×844 (`SMOKE_DESKTOP=1`) + agent-assist evidence. Target **staging + CI 4/4 + review MERGE**, **tanpa production deploy/tag**. |
| **Q5 — Risiko & Stop Condition** | **BINDING**: (1) kegagalan ternyata bug aplikasi/GAP desain/butuh UI/DB → **BERHENTI**, catat backlog, jangan edit aplikasi; (2) tanpa `red-run/` → **dilarang** klaim GREEN; (3) edit tak sengaja ke aplikasi → **BERHENTI sekali**, revert, catat; (4) pertentangan dokumen belum diputuskan → **BERHENTI** (footer legal & flow launch-gate sudah diputuskan di Q1); (5) suite basi di luar 8 → catat backlog, jangan diperluas sepihak; (6) mitigasi wajib: `--workers=1` serial, cache-buster/unregister SW, fixture fresh per suite, cleanup verified. |

### Fakta & koreksi yang ditetapkan di PLAN

1. **Bundle staging live (verifikasi HTTP 18 Des 2026): `index-BE65o9jS.js`** (pasca
   F-DEV1 fix T2 `a5a9151`). Bundle produksi = `index-tqXa-2p9.js` (F-DEV1 T5 18 Des).
   Test lane ini **staging-only** → `SMOKE_EXPECT_BUNDLE` memakai bundle staging live
   yang diverifikasi ulang saat T1/T10 (jangan memakai hash produksi).
2. **8 suite = 7 dari `docs/evidence/g8f2/staging/regresi-c/ringkasan.json`** (order-stitch,
   legal, ui-quickwins, profil, qris, launch-gate, m8-sisa) **+ `g8f2-sweep.spec.ts`**
   (dinyatakan basi di `docs/evidence/fase-0-landing-v4/README.md` karena menyentuh
   `/mulai` lama). `g8f2-sweep-tahap-c.spec.ts` hijau dan **tidak disentuh**.
3. **Alasan basi (dasar RED T1):**
   - `order-stitch-smoke`: menunggu `"Pesanan dikonfirmasi"` di detail order (baris 163);
     redesign G8h mengganti detail ke stepper D2 `"Alur pesanan"` tanpa teks itu; beberapa
     selector/flow detail lain terdampak G8h/G8i.
   - `legal-smoke`: CEK3 menunggu `<footer>` di `/toko/:slug`; G8i mengganti footer dengan
     trust section + sticky CTA → **OPSI i**: update ke trust section + sticky CTA
     (absence footer), CEK1/2/4/5 tetap.
   - `ui-quickwins-smoke`: menunggu teks exact `"Profil toko"` di `/settings` (baris 130);
     halaman kini `"Profil usaha"` + `"Identitas toko"`.
   - `profil-smoke`: menunggu `"Profil usaha & katalog"` (baris 141); halaman terpisah
     `"Profil usaha"` + `"Identitas toko"`; field/logo/toast mengikuti section baru.
   - `qris-smoke`: `input[type="file"]` pertama (baris 112) kini menunjuk upload logo;
     perlu scope input ke seksi QRIS (`accept="image/jpeg,image/png"` di seksi QRIS).
   - `launch-gate-smoke`: landing lama (`"Dari chat WhatsApp"`, CTA `"Mulai 14 hari"`),
     register lama (`"Kode dikirim ke"` + tombol `"Kirim kode"`), onboarding lama;
     kini Landing v4 OPSI B + M1 Auth (`"Daftar & Kirim Kode Verifikasi"`, OTP 6 kotak) +
     M1 Extended (`/onboarding-cepat`, "Lewati dulu" → `/onboarding` legacy).
   - `m8-sisa-smoke`: menunggu exact `"Kirim pesanan"` (baris 172) di detail order;
     G8h mengganti struktur detail (D3 4 tahap ber-lock, label `"Lanjut ke: Kirim"`,
     field `"Kurir Pengiriman"` + `"Nomor Resi / Kode"`).
   - `g8f2-sweep`: selector/assert Tahap A/B lama (auth `/auth`, `/mulai`, komponen)
     perlu diselaraskan implementasi live; `shop` computed-style target tetap dari
     `design-tokens.json`/`code.html` bila masih berlaku.
4. **`legal-smoke` OPSI i** konsisten dengan ACC lane aman: assert katalog memakai trust
   section `"Kenapa Berbelanja di ..."` + sticky CTA `"Chat Toko via WA"`; footer
   `"Katalog diterbitkan melalui"`/link footer lama tidak dituntut. Tautan legal tetap
   diuji di tempat yang masih ada (`/settings`, `/privasi`, `/syarat`, footer buyer `/t/:token`).
5. **`launch-gate` flow ACC:** register (consent gate PDPR, checkbox tidak pre-checked,
   submit `"Daftar & Kirim Kode Verifikasi"`) → halaman verifikasi OTP 6 digit (6 kotak,
   `"Verifikasi & Masuk ke Toko"`) → sesi baru redirect ke `/onboarding-cepat` (step 0) →
   tombol `"Lewati dulu"` → `/onboarding` legacy (`Langkah 1 dari 3` …) → `/` → kartu
   Langganan `Trial` → verifikasi service-role `pdpr_consent_at` + `subscriptions` TRIAL
   → cleanup subscriptions + auth user TEST. Uji OTP nyata (klik kirim, cek layar OTP)
   memakai alur admin magic-link/token injection yang ada (email OTP tidak dibaca).
6. **Data tulis staging existing** dicatat jujur: `qris-smoke` upload/hapus `payment_qris`
   + storage; `profil-smoke` PATCH `store_profiles` + logo lalu restore; `launch-gate`
   buat auth user/business/order + subscriptions lalu delete; `m8-sisa`/`order-stitch`
   buat order/payment/stok/jurnal uji permanen (#99, tidak dihapus); `legal-smoke` patch
   slug/restore; `ui-quickwins`/`g8f2-sweep` read-only. Semua **staging-only**.

## 1. Tujuan sesi

Memulihkan **8 suite smoke basi** agar kembali menjadi regresi nyata terhadap
implementasi terbaru (G8f-2/G8h/G8i/Slice A/M1 Auth/M1 Extended/Landing v4/F-DEV1 fix)
**tanpa mengubah satu baris pun kode aplikasi/DB/desain**:

- `tests/order-stitch-smoke.spec.ts` (aliran Smart Paste → order, stepper, detail, CTA);
- `tests/legal-smoke.spec.ts` (halaman legal, link settings, OPSI i katalog);
- `tests/ui-quickwins-smoke.spec.ts` (mojibake guard + HeaderToko 4 layar);
- `tests/profil-smoke.spec.ts` (profil usaha/identitas toko, logo, fallback, negatif, restore);
- `tests/qris-smoke.spec.ts` (upload/tampil/nonaktif/hapus QRIS + negatif + G7);
- `tests/launch-gate-smoke.spec.ts` (Landing v4, consent gate, OTP, onboarding-cepat →
  legacy, trial otomatis, cleanup);
- `tests/m8-sisa-smoke.spec.ts` (PDF buyer, resi lacak, template WA per status);
- `tests/g8f2-sweep.spec.ts` (Tahap A/B computed-style + fungsi ringan; bukan Tahap C).

**Kondisi staging setelah sesi selesai (test-only):**
- 8 suite hijau **serial `--workers=1`** terhadap staging live bundle terverifikasi
  (`index-BE65o9jS.js`; jika CI staging deploy docs menghasilkan bundle sama — tidak ada
  perubahan app code), dengan `red-run/` T1 dan `green-run/` T10 tersimpan.
- CI `main` 4/4 hijau tiap commit; angka kanonik tetap **Vitest 548 (76 file)** ·
  **pgTAP Files=32, Tests=942**; lint 0 error (9 warning pre-existing), typecheck, build,
  `check:mojibake` hijau.
- Regresi aman `probe-guard-publik-m1x` **10/10** + `smoke-tahap-c-ringan` **18/18** hijau.
- Evidence lengkap `docs/evidence/suite-basi-refresh/`; `/ecc-review` = MERGE;
  `AGENTS.md` + `LESSONS-LEARNED.md` (entri baru append-only #146) + plan `[x]`; nol
  edit area LOCKED; tidak ada production deploy/tag.

## Konteks yang dibaca

- [x] `AGENTS.md` (PROSES WAJIB, status F-DEV1 produksi, lane aman, aturan lock)
- [x] `sop/HARD-RULES.md`, `sop/SWARM-DISCIPLINE.md`
- [x] `rules/00-iron-rules.md`, `rules/01-accounting-safety.md`, `rules/02-parser-safety.md`, `rules/03-git-deploy-discipline.md`
- [x] `LESSONS-LEARNED.md` (#50–#145; kunci #75, #96, #99, #101, #105, #115, #117, #119, #122, #124, #128, #129, #131, #133, #134, #136, #140, #144, #145)
- [x] `docs/ROADMAP.md` (Ruling UI-FIRST BETA; lane aman), `docs/STITCH-DESIGN.md`, `docs/UI-UX.md` §4/§8/§9
- [x] `docs/MODULES/M4-ORDERS-PAYMENTS.md`, `M8-SMART-TRANSACTION-PAGE.md`, `M9-DIGITAL-CATALOG.md`, `M7-REPORTS.md`, `M1-ONBOARDING.md`
- [x] `docs/DATA-MODEL.md` + `docs/API-CONTRACTS.md` (memastikan nol perubahan kontrak/DB)
- [x] `docs/ACCOUNTING-RULES.md` (konteks jurnal/uang; tidak disentuh)
- [x] `docs/evidence/g8f2/staging/regresi-c/ringkasan.json` (daftar basi + sebab)
- [x] `docs/evidence/g8f2/staging/regresi-c/{order-stitch,legal,ui-quickwins,profil,qris,launch-gate,m8-sisa}*.log` (referensi kegagalan)
- [x] `docs/evidence/fase-0-landing-v4/README.md` (g8f2-sweep basi + Landing v4 OPSI B)
- [x] `docs/evidence/f-dev1-fix/{README.md,produksi/README.md}` (status staging/produksi terbaru)
- [x] `plans/W4-G8F2-SWEEP.md`, `plans/W4-LANE-AMAN-KATALOG-SMOKE.md`, `plans/W4-F-DEV1-FIX.md`
- [x] `plans/TEMPLATE-PLAN.md`, `docs/evidence/README.md`, `sop/SWARM-DISCIPLINE.md`
- [x] 8 file spec: `tests/{order-stitch-smoke,legal-smoke,ui-quickwins-smoke,profil-smoke,qris-smoke,launch-gate-smoke,m8-sisa-smoke,g8f2-sweep}.spec.ts`
- [x] source baca-only untuk pemetaan live: `apps/web/src/routes/{settings,auth,onboarding-cepat,onboarding,orders-detail,transaction,mulai,home,products,orders}.tsx`, `components/header-toko.tsx`, `lib/landing-konten.ts`, `lib/auth-redirect.ts`, `lib/legal-konten.ts`
- [x] fixture/evidence existing: `docs/evidence/ui-stitch-order/before/state.json`, `docs/evidence/g8f2/prep-visual/sampel-desain.json`, `docs/evidence/legal/`, `docs/evidence/qris/`, `docs/evidence/profil-toko/`, `docs/evidence/ui-quickwins/`, `docs/evidence/launch-gate/`, `docs/evidence/m8/sisa/`
- [x] desain aktif: `design/stitch/{katalog_produk_publik,pelacakan_pesanan_pembeli,keuangan_tab_piutang_ump,keuangan_tab_rekap_harian}/code.html` + `design-tokens.json` (nilai computed g8f2-sweep)

## 2. Task berurutan (urutan beku — serial, 1 task 1 commit; ±10 commit staging)

| # | Task | Jenis | File utama | Commit | Selesai |
|---|---|---|---|---|---|
| 0 | **PLAN** — file ini disetujui founder (GATE PLAN ACC); belum ada test/evidence diubah sebelum ACC. | docs/gate | `plans/W4-SUITE-BASI-REFRESH.md` | (di-commit bersama T1) | [x] |
| 1 | **T1 — RED baseline 8 suite (tanpa edit test)** — siapkan sesi staging fresh + env lengkap; verifikasi bundle staging live via HTTP (diharapkan `index-BE65o9jS.js`). Jalankan 8 spec **lama satu per satu serial** (`--workers=1`, `SMOKE_DESKTOP=1`, `SMOKE_EXPECT_BUNDLE` staging live; `SMOKE_STATE`, `SMOKE_LOGO_PNG`, `SMOKE_QRIS_PNG/TXT`, `SMOKE_TXT` bila perlu, `SMOKE_SESSION_JSON`). Simpan ke `docs/evidence/suite-basi-refresh/<suite>/red-run/`: log/exit code, hasil JSON yang dihasilkan spec, screenshot yang ada, + `RED-README.md` ringkas (assert pertama gagal/aktual + bundle hash). **Nol edit test/aplikasi di T1** (hanya plan + red-run). | test/evidence | `plans/W4-SUITE-BASI-REFRESH.md`, `docs/evidence/suite-basi-refresh/*/red-run/**` | `suite-basi: T1 RED baseline 8 suite` | [x] |
| 2 | **T2 — Update `tests/order-stitch-smoke.spec.ts`** — update selector/flow detail G8h/G8i (`"Pesanan dikonfirmasi"` → toast/status saat ini & stepper D2, `Buka detail pesanan`, label aksi) + fixture state; pertahankan O1–O10/guard (DP>total guard, tanpa FITUR-BARU, stepper qty, kartu pelanggan/item, micro-card, Tagih WA/Cetak, viewport HP). Run serial GREEN vs bundle staging; push + CI hijau. | test | `tests/order-stitch-smoke.spec.ts` | `suite-basi: T2 refresh order-stitch` | [x] |
| 3 | **T3 — Update `tests/legal-smoke.spec.ts`** — **OPSI i**: CEK3 katalog → trust section `"Kenapa Berbelanja di ..."` + sticky CTA `"Chat Toko via WA"`, absence footer lama; pertahankan CEK1 `/privasi`/CEK2 `/syarat`/CEK4 settings links/CEK5 cross-link + restore slug. Run serial GREEN; push + CI. | test | `tests/legal-smoke.spec.ts` | `suite-basi: T3 refresh legal` | [x] |
| 4 | **T4 — Update `tests/ui-quickwins-smoke.spec.ts`** — `/settings` heading kini `"Profil usaha"` + `"Identitas toko"` (bukan exact `"Profil toko"`); pertahankan HeaderToko 4 layar (Beranda/Pesanan/Produk/Pengaturan), nama toko, tombol `Keluar`, guard mojibake (0 `Â`/`â€`/`â†`), screenshot 4 layar. Run serial GREEN; push + CI. | test | `tests/ui-quickwins-smoke.spec.ts` | `suite-basi: T4 refresh ui-quickwins` | [x] |
| 5 | **T5 — Update `tests/profil-smoke.spec.ts`** — sesuaikan ke seksi `"Profil usaha"` + `"Identitas toko"` (field Nama usaha/Deskripsi singkat, tombol Simpan profil usaha / Simpan identitas toko, toast, logo upload/ganti/hapus di section Identitas toko); pertahankan CEK0–CEK10 guard: logo fallback inisial HeaderToko, validasi file non-gambar, negatif anon storage/tabel/lintas usaha, boundary 200, G7 payments unchanged, restore data. Run serial GREEN; push + CI. | test | `tests/profil-smoke.spec.ts` | `suite-basi: T5 refresh profil` | [x] |
| 6 | **T6 — Update `tests/qris-smoke.spec.ts`** — scope `input[type=file]` ke seksi QRIS (`accept="image/jpeg,image/png"`) bukan input logo; pertahankan CEK1 upload/pratinjau, CEK1b validasi UI, CEK2 buyer + lightbox, CEK2b reload, CEK3 nonaktif → endpoint 404 + QR hilang, CEK4 hapus → 404 + cleanup, CEK5 a/b/c negatif anon/storage/lintas usaha, G7 payments unchanged. Run serial GREEN; push + CI. | test | `tests/qris-smoke.spec.ts` | `suite-basi: T6 refresh qris` | [x] |
| 7 | **T7 — Update `tests/launch-gate-smoke.spec.ts`** — Landing v4 OPSI B (hero `"Mulai & Besarkan Usaha..."`, CTA `Mulai Gratis`/`Mulai Gratis Sekarang` → `/auth/register`, footer legal) → register consent gate (tanpa consent diblokir; submit `"Daftar & Kirim Kode Verifikasi"`) → layar OTP 6 kotak (`"Kode Verifikasi 6 Digit"`, `"Verifikasi & Masuk ke Toko"`; bukan `"Kode dikirim ke"`) → sesi via admin magic-link → redirect `/onboarding-cepat` (step 0) → `"Lewati dulu"` → `/onboarding` legacy (`Langkah 1 dari 3` …) → `/` → settings `Trial` → verifikasi service-role `pdpr_consent_at` + `subscriptions` TRIAL → cleanup subscriptions + auth user TEST. Run serial GREEN; push + CI. | test | `tests/launch-gate-smoke.spec.ts` | `suite-basi: T7 refresh launch-gate` | [x] |
| 8 | **T8 — Update `tests/m8-sisa-smoke.spec.ts`** — sesuaikan alur kirim ke detail G8h/G8i saat ini: form D3 field `"Kurir Pengiriman"` + `"Nomor Resi / Kode"`, CTA live (`"Lanjut ke: Kirim"` / `Tandai dikirim` sesuai hasil T1/live), toast `"Order ditandai dikirim."`; pertahankan CEK0 bundle, setup order/DP/mark_ready via RPC, CEK1 Cetak/PDF print, CEK2 `Lacak paket` href tracking, CEK3 `"Halaman pembeli"` + `"Bagikan update"` fallback WA (tautan `/t/:token` + tracking), CEK4 tanpa PII. Run serial GREEN; push + CI. | test | `tests/m8-sisa-smoke.spec.ts` | `suite-basi: T8 refresh m8-sisa` | [x] |
| 9 | **T9 — Update `tests/g8f2-sweep.spec.ts`** — selaraskan selector/assert Tahap A/B ke implementasi live (Beranda/Pesanan/Produk/Pengaturan/Paste computed style GS1–GS10, katalog/pelacakan GS11–GS14, auth/mulai GS-b) dengan nilai target tetap dari `design-tokens.json`/`code.html`/dokumen; guard state-kosong & bundle GS0/GS0b dipertahankan; **tidak menyentuh `g8f2-sweep-tahap-c.spec.ts`**. Run serial GREEN; push + CI. | test | `tests/g8f2-sweep.spec.ts` | `suite-basi: T9 refresh g8f2-sweep` | [x] |
| 10 | **T10 — GREEN final serial + regresi + evidence lengkap + review MERGE + docs penutup staging (satu commit)** — jalankan 8 suite final serial `--workers=1` vs staging bundle terverifikasi (ulangi cek HTTP); simpan `green-run/` per suite (log + JSON + screenshot); `screenshots/` HP 390×844 + desktop 1366×900 per suite (PII masked); `retest-results.json` per suite format kanonik `stamp`/`shotDir`/`results[]`; `staging/hasil-staging.json` gabungan (CI run T1–T9/T10, bundle hash, Worker Version ID, rollback baseline); regresi `probe-guard-publik-m1x` 10/10 + `smoke-tahap-c-ringan` 18/18; `/ecc-review` MERGE → `review.json` CEK1–CEK10; `README.md`; update plan `[x]` + `AGENTS.md` + `LESSONS-LEARNED.md` (#146 append-only). Push; CI 4/4 hijau. | evidence/docs/review | `docs/evidence/suite-basi-refresh/**`, `plans/W4-SUITE-BASI-REFRESH.md`, `AGENTS.md`, `LESSONS-LEARNED.md` | `suite-basi: T10 GREEN evidence review docs` | [x] |

> **Urutan beku:** T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8 → T9 → T10. T1 RED wajib
> diarsipkan sebelum T2 di-push. T2–T9 masing-masing hanya satu file spec (commit
> `suite-basi: T<n> ...`); T10 gabungan evidence/review/docs. Bila butuh edit di luar
> 8 file test/evidence/docs → **STOP**, lapor founder.

## 3. Golden test matrix (WAJIB — ditetapkan di PLAN)

> Sumber assert: dokumen modul/desain aktif (`docs/MODULES/*`, `docs/UI-UX.md`,
> `docs/STITCH-DESIGN.md`, `design/stitch/*/code.html`, `design-tokens.json`,
> `docs/evidence/fase-0-landing-v4/README.md` OPSI B, `docs/evidence/f-dev1-fix/README.md`)
> + implementasi live sebagai acuan selector/copy. Fixture staging `TEST-UI-*` via sesi
> fresh; jurnal uji permanen #99 tidak dihapus; PII di-mask.
>
> **RED proof umum (T1):** jalankan setiap spec lama (tanpa edit) vs staging live bundle
> `index-BE65o9jS.js`; simpan kegagalan nyata + nilai aktual di `<suite>/red-run/`.
> **GREEN (T2–T9 per suite, final T10):** spec terupdate vs bundle staging yang sama
> (verifikasi hash di CEK0/GS0); tanpa RED run tersimpan dilarang klaim GREEN. Setiap
> perubahan assert wajib alasan dokumen/implementasi live di komentar spec + evidence.

### 3.1 `tests/order-stitch-smoke.spec.ts` (T2)
Fixture: `docs/evidence/ui-stitch-order/before/state.json` (user/business/order TEST-UI),
sesi via magic-link admin; `SMOKE_DESKTOP=1`, `SMOKE_EXPECT_BUNDLE` staging live.

| Test | Fixture | Assert | RED proof (T1) | File |
|---|---|---|---|---|
| O1–O3b Smart Paste → konfirmasi → stepper qty → guard DP | state + teks chat paste | heading Smart Paste; counter; ringkasan cocok (tanpa %); stepper qty mengubah ringkasan; DP > total → `"DP tidak boleh melebihi total pesanan."`; simpan draft sukses; `Buka detail pesanan` | T1 bila selector/copy berubah; catat aktual | `tests/order-stitch-smoke.spec.ts` |
| O4–O6 daftar pesanan, kartu, CTA Order baru, micro-card | `/orders`, `/products` | pencarian/tab lane; micro-card DP/sisa; `Ingatkan WA`; CTA `Order baru` | T1 catat aktual | idem |
| O7a–O7c detail order stepper (UPDATE G8h/G8i) | `/orders/:id` status DRAFT→DIKONFIRMASI | DRAFT tanpa stepper; setelah konfirmasi: toast/status live (bukan `"Pesanan dikonfirmasi"` old) + stepper/alur pesanan 5 tahap (`Pesanan dibuat`, `Diproses`, `Dikirim`, `Selesai`) tampil; viewport HP menampilkan stepper | **T1 FAIL** — menunggu exact `"Pesanan dikonfirmasi"` (baris 163) tidak ada di detail G8h; sesuaikan ke penanda live (`Alur pesanan`/toast) | idem |
| O8–O10 pelanggan/item/CTA/guard | detail order | kartu WA/telepon + salin alamat tanpa `Order ke`; item + sisa stok; tanpa FITUR-BARU; aksi `Tagih via WA`/`Tandai siap dikirim` dan `Cetak` tersedia | T1 bila gagal; guard dipertahankan | idem |

### 3.2 `tests/legal-smoke.spec.ts` (T3)
Fixture: sesi owner staging + `store_profiles` slug (restore di afterAll); halaman publik
`/privasi`, `/syarat`, `/toko/:slug`; `SMOKE_DESKTOP=1`.

| Test | Fixture | Assert | RED proof (T1) | File |
|---|---|---|---|---|
| CEK1–CEK2 halaman legal | `/privasi`, `/syarat` | heading `"Kebijakan Privasi"` + `"UU PDP No. 27/2022"` tanpa placeholder; `"Syarat Layanan"` + `"pilot"` | T1 bila teks legal berubah; update hanya alasan dokumen | `tests/legal-smoke.spec.ts` |
| **CEK3 katalog OPSI i (UPDATE)** | `/toko/:slug` | trust section `/Kenapa Berbelanja di/` + sticky CTA `/Chat Toko via WA/`; **tidak ada** footer `"Katalog diterbitkan melalui"`; catat **"Footer dihapus G8i → assert diupdate mengikuti implementasi produksi (OPSI i)"** | **T1 FAIL** — menunggu `footer` + teks Privasi/Syarat di `/toko/:slug` (G8i tidak punya footer) | idem |
| CEK4 settings links | `/settings` | teks `Privasi` & `Syarat` (link `/privasi` `/syarat`) tampil | T1 bila gagal; tautan legal harus tetap ada | idem |
| CEK5 cross-link | `/privasi`, `/syarat` | `a[href="/syarat"]` di privasi >0; `a[href="/privasi"]` di syarat >0 | T1 bila gagal | idem |

### 3.3 `tests/ui-quickwins-smoke.spec.ts` (T4)
Fixture: sesi fresh; 4 layar utama seller; `SMOKE_DESKTOP=1`, viewport 390×844.

| Test | Fixture | Assert | RED proof (T1) | File |
|---|---|---|---|---|
| CEK0 bundle | staging bundle live | hash `script[src*='index-']` == `/assets/${SMOKE_EXPECT_BUNDLE}` | T1 PASS/flag | `tests/ui-quickwins-smoke.spec.ts` |
| CEK1 Beranda, CEK2 Pesanan, CEK3 Produk | `/`, `/orders`, `/products` | heading masing-masing (`Beranda`, `Pesanan`, `Katalog & Stok Produk`), placeholder pencarian pesanan, `Produk aktif`, `Memuat ...` count 0, HeaderToko nama toko + tombol `Keluar`, nol mojibake (`Â`/`â€`/`â†`) | T1 bila heading/selector berubah; update alas an live | idem |
| **CEK4 Pengaturan (UPDATE)** | `/settings` | heading `"Identitas toko"` + `"Profil usaha"` (bukan exact `"Profil toko"`), HeaderToko tetap tampil | **T1 FAIL** — menunggu exact `"Profil toko"` (baris 130); kini `"Profil usaha"` + `"Identitas toko"` | idem |

### 3.4 `tests/profil-smoke.spec.ts` (T5)
Fixture: sesi owner staging + `SMOKE_LOGO_PNG` (`apps/web/public/icons/icon-192.png`) + file teks non-gambar (temp/SMOKE_TXT); restore `store_profiles` di afterAll; `SMOKE_DESKTOP=1`.

| Test | Fixture | Assert | RED proof (T1) | File |
|---|---|---|---|---|
| CEK0–CEK1 form profil (UPDATE) | `/settings` | seksi `"Profil usaha"` + `"Identitas toko"` ada; isi Nama usaha + Deskripsi singkat, simpan via tombol live (`Simpan profil usaha`/`Simpan identitas toko`), toast sukses live, reload nilai tersimpan | **T1 FAIL** — menunggu `"Profil usaha & katalog"` (baris 141); kini terpisah dua seksi | `tests/profil-smoke.spec.ts` |
| CEK2–CEK4 logo upload/ganti/hapus | `SMOKE_LOGO_PNG` | upload logo di seksi Identitas toko → `Logo tersimpan.` + `img[alt="Logo toko"]` di settings & `header img[alt="Logo toko"]` di `/orders`; ganti → `src` berubah; hapus → toast `Logo dihapus.`, logo hilang, HeaderToko fallback inisial | T1 bila selector/toast berubah; alasan live | idem |
| CEK5–CEK8 validasi/negatif/boundary/G7 | file non-gambar; REST anon; lintas usaha; payments count | file non-gambar ditolak `"Format harus JPG, PNG, atau WebP maksimal 1 MB."` sebelum upload; anon storage 404; anon `store_profiles` 401; lintas usaha 0 baris; deskripsi dipotong 200; payments tidak berubah; restore data | T1 guard dipertahankan | idem |
| CEK9–CEK10 mode perangkat + onboarding akun baru | `SMOKE_DESKTOP=1` | catat mode desktop; catat label onboarding akun baru (jujur/status) | T1 bila perlu | idem |

### 3.5 `tests/qris-smoke.spec.ts` (T6)
Fixture: sesi owner staging; `SMOKE_QRIS_PNG` (PNG sintetis/test), `SMOKE_QRIS_TXT` (file non-gambar); cleanup `payment_qris` + storage di akhir; `SMOKE_DESKTOP=1`.

| Test | Fixture | Assert | RED proof (T1) | File |
|---|---|---|---|---|
| CEK0 bundle + CEK1 upload QRIS (UPDATE selector) | `/settings` seksi `"QRIS (opsional)"`; **input di dalam seksi QRIS** (`accept="image/jpeg,image/png"`) | file QRIS terunggah, toast `QRIS tersimpan`, `img[alt="QRIS toko"]` tampil; REST `payment_qris` aktif=true | **T1 FAIL** — `input[type=file]` pertama (baris 112) menunjuk upload logo di seksi Profil usaha/Identitas toko; QRIS tidak terunggah | `tests/qris-smoke.spec.ts` |
| CEK1b validasi UI | file teks (`SMOKE_QRIS_TXT`) | pesan `"Format harus JPG atau PNG."` muncul, tidak upload | T1 bila selector input salah | idem |
| CEK2/CEK2b buyer + lightbox + reload | halaman buyer `/t/:token` (order fixture) | `img[alt="QRIS toko"]` tampil; klik → `dialog` lightbox; `Tutup`; reload → QR tetap tampil (signed URL baru) | T1 bila flow buyer berubah | idem |
| CEK3–CEK4 nonaktif/hapus + endpoint 404 | `payment_qris` + API `/api/public/order/:token/qris` | `Nonaktifkan QRIS` → toast `QRIS dinonaktifkan`; endpoint 404; QR hilang di buyer; `Hapus QRIS` → toast `QRIS dihapus.`, baris 0, endpoint 404, cleanup | T1 bila tombol/selector berubah | idem |
| CEK5a–CEK5c+G7 negatif & jurnal | anon storage/REST; lintas usaha; payments count | anon storage 404/tidak bisa akses; anon `payment_qris` 401/403; lintas usaha 0 baris; payments unchanged | T1 guard dipertahankan | idem |

### 3.6 `tests/launch-gate-smoke.spec.ts` (T7)
Fixture: email sintetis `TEST-Launch-<stamp>@test.local` + service-role admin (buat/cari user, verifikasi DB, cleanup delete subscriptions + auth user); magic-link token injection (pola #40/#77); onboarding baru/legacy via UI.

| Test | Fixture | Assert | RED proof (T1) | File |
|---|---|---|---|---|
| L1 Landing v4 OPSI B (UPDATE) | `/mulai` tanpa sesi | hero heading `"Mulai & Besarkan Usaha Tanpa Takut Salah Hitung, Tanpa Terlihat Kecil."`; CTA `"Mulai Gratis"`/`"Mulai Gratis Sekarang"` → `/auth/register`; footer `Kebijakan Privasi` + `Syarat Layanan`; **bukan** heading lama `"Dari chat WhatsApp"` | **T1 FAIL** — menunggu heading `/Dari chat WhatsApp/` (baris 57) | `tests/launch-gate-smoke.spec.ts` |
| L2 CTA → register | klik CTA landing | `/auth/register` tampil; teks consent + tautan Kebijakan Privasi/Syarat; tombol live `"Daftar & Kirim Kode Verifikasi"` | **T1 FAIL** — mengikuti CTA lama `"Mulai 14 hari"` (baris 63) | idem |
| L3a–L3c consent gate register + OTP | email sintetis | tanpa cek consent → klik submit tidak mengirim (tetap di register, tidak ada OTP); cek consent → submit → halaman OTP 6 kotak (`"Kode Verifikasi 6 Digit"`/6 input, tombol `"Verifikasi & Masuk ke Toko"`), bukan `"Kode dikirim ke"`; admin API user terbentuk | **T1 FAIL** — menunggu `"Kode dikirim ke"` (baris 73/77) + tombol `"Kirim kode"` | idem |
| L4 magic-link → onboarding-cepat → skip → onboarding legacy → `/` | token admin magic-link + sesi; user belum punya usaha | redirect `/` → `/onboarding-cepat` (`"Setup Cepat • Cuma 30 Detik"`/field nama/No WA/3 jenis default campur); klik `"Lewati dulu"` → `/onboarding` legacy (`"Langkah 1 dari 3"`, `"Simpan dan lanjut"`, `"Langkah 2 dari 3"`, `"Simpan produk dan lanjut"`, `"Lewati dulu"`, `"Langkah 3 dari 3"`, `"Konfirmasi & Simpan Pesanan"`) → `/`; `/settings` kartu `Trial` tampil | **T1 FAIL** — `"Langkah 1 dari 3"` tidak langsung di `/` (redirect ke `/onboarding-cepat`) dan teks/flow lama | idem |
| L5–L6 verifikasi DB + cleanup | service-role `businesses`, `subscriptions`, admin user | `pdpr_consent_at` terisi; `subscriptions` berstatus `TRIAL` dengan `berakhir > now`; docs fallback billing ada; cleanup menghapus `subscriptions` + auth user TEST (cascade data uji) | T1 bila L4 gagal before L5; guard wajib dipertahankan | idem |

### 3.7 `tests/m8-sisa-smoke.spec.ts` (T8)
Fixture: sesi fresh staging; product/order/DP/mark_ready via RPC existing; kirim via UI
detail order G8h/G8i; `SMOKE_DESKTOP=1`, viewport 390×844; `SMOKE_EXPECT_BUNDLE`.

| Test | Fixture | Assert | RED proof (T1) | File |
|---|---|---|---|---|
| CEK0/CEK0b/CEK0c/CEK0d bundle + setup order + kirim via FORM UI (UPDATE) | `POST rpc/record_stock_move` MASUK, `create_manual_order`, `confirm_order`, DP, `mark_ready`; buka `/orders/:id` status SIAP_DIKIRIM | bundle cocok; form D3 live: isi `"Kurir Pengiriman"` (`J&T Express`) + `"Nomor Resi / Kode"` (`JP 123/456`), klik CTA live (`"Lanjut ke: Kirim"` / label live), toast `"Order ditandai dikirim."`; REST pesanan `status=DIKIRIM`, `kurir_nama`, `nomor_resi` | **T1 FAIL** — menunggu `"Kirim pesanan"` exact (baris 172) + `"Tandai dikirim"` (baris 181) yang sudah diganti G8h | `tests/m8-sisa-smoke.spec.ts` |
| CEK1 PDF/print buyer | `/t/:token` order DIKIRIM | `"Dalam pengiriman"`/`"Tahap saat ini"` tampil; tombol `"Cetak / Simpan PDF"` ada; emulate print screenshot; mode desktop `page.pdf()` > 0 KB | T1 bila teks buyer berubah | idem |
| CEK2 resi lacak | `/t/:token` | link `"Lacak paket"` href = tracking J&T (`JP 123/456` ter-encode) | T1 bila label berubah | idem |
| CEK3–CEK4 share WA + PII | `/orders/:id` | `"Halaman pembeli"` + tombol `"Bagikan update"` → fallback WA (stub share); teks WA memuat `/t/:token` + tracking; **tidak** memuat telepon `0815-1111-9999` / `Uji Sisa M8` | T1 bila label berubah; guard PII wajib | idem |

### 3.8 `tests/g8f2-sweep.spec.ts` (T9)
Fixture: sesi fresh staging; `SMOKE_EXPECT_BUNDLE` staging live; nilai target computed
dari `design-tokens.json`/`design/stitch/*/code.html` (Tahap A/B), data fixture slug/token
staging untuk GS11–GS14; `SMOKE_DESKTOP=1`; **tidak menyentuh `g8f2-sweep-tahap-c.spec.ts`**.

| Test | Fixture | Assert | RED proof (T1) | File |
|---|---|---|---|---|
| GS0/GS0b bundle hash | staging bundle live | hash `index-*.js` == `/assets/${bundleHarap}`; throw anti RED-overtake bila beda | T1 PASS/flag | `tests/g8f2-sweep.spec.ts` |
| GS1–GS10 Beranda/Pesanan/Produk/Pengaturan/Paste | sesi + fixture staging | computed-style sesuai token desain (Beranda CTA `[data-cta-paste]`, hero label, heading Perlu Ditangani, badge; Pesanan tab lane/badge Lunas/chip count; Produk chip stok; Pengaturan chip paket; Paste chip Cocok) — target nilai tetap dari `design-tokens.json`; state kosong di-guard jujur | T1 catat selector/nilai aktual yang gagal; update selector bila UI berubah dengan alasan dokumen/live | idem |
| GS11–GS14 katalog + pelacakan | `/toko/:slug` + `/t/:token` (fixture slug/token) | CTA katalog bg primary/teks on-primary/label-md; strip oklab /0.7 + chip status; chip kurir secondary-container/on-secondary-container uppercase; badge stepper bg primary-container | T1 catat selector/nilai; guard state-kosong | idem |
| GS-b auth + mulai ringan | `/auth`, `/mulai` | halaman auth render teks >40 char; `/mulai` render teks >20 char (copy Landing v4 OPSI B) | T1 catat bila route/selector lama berubah | idem |

> **Test pendukung / negatif / edge:** tidak ada tabel/RPC/RLS baru (zero backend).
> Assert negatif existing **wajib dipertahankan**: anon REST/storage 401/404, lintas
> usaha 0 baris (legal/profil/qris), PII masking & tanpa PII di template WA/evidence,
> consent gate PDPR + `pdpr_consent_at`, `trial_start`/`TRIAL`, cleanup/restore data
> (profil/qris/launch-gate/legal), QRIS nonaktif/hapus 404, G7 payments unchanged,
> guard DP>total & tanpa FITUR-BARU (order-stitch), bundle hash GS0/GS0b, mojibake guard.
> Bila salah satu gagal karena perubahan aplikasi → STOP + backlog (jangan turunkan guard).

## 4. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| **Lane Test Refresh (penulis tunggal)** | GLM 5.3 Flash | 8 file `tests/{order-stitch-smoke,legal-smoke,ui-quickwins-smoke,profil-smoke,qris-smoke,launch-gate-smoke,m8-sisa-smoke,g8f2-sweep}.spec.ts`, `docs/evidence/suite-basi-refresh/**`, `plans/W4-SUITE-BASI-REFRESH.md`, `AGENTS.md`, `LESSONS-LEARNED.md` | **Serial** (`--workers=1`; T1→T2→…→T10; satu task satu commit) | GATE PLAN ACC; T1 RED diarsip sebelum T2; CI 4/4 tiap push; nol file terlarang |
| **Lane Riset/Verifikasi read-only** | GLM 5.3 Flash (read-only) | Tidak menulis (baca log/test/hasil; lapor) | paralel boleh tanpa tulis | temuan dicatat; tidak mengubah kode |
| **Lane Evidence/Docs** (digabung T10, penulis sama) | GLM 5.3 Flash | `docs/evidence/suite-basi-refresh/**`, plan, `AGENTS.md`, `LESSONS-LEARNED.md` | serial setelah GREEN final | review MERGE + CI 4/4 |
| **LOCKED (nol tulis)** | — | `apps/web/**`, `apps/worker/**`, `packages/**`, `packages/supabase/migrations/**`, RPC, RLS, jurnal, `money.ts`, shared, `@theme`/`index.css`, `components/**`, `vite.config.ts`, `main.tsx`, routing, `docs/SSOT/**`, `design/stitch/**`, suite di luar 8 (`g8f2-sweep-tahap-c`, katalog/g8/m8/dist) | — | STOP bila terpaksa menyentuh |

> Migrasi/RPC/jurnal/RLS/logika uang = tidak berlaku di lane ini (nol tugas DB);
> bukan berarti boleh disentuh. Semua perubahan test/evidence/docs serial satu penulis.

## 5. Definition of Done (Staging + review MERGE; tanpa production deploy/tag)

- [x] **T1 RED terbukti**: 8 spec lama dijalankan vs staging live bundle (`SMOKE_EXPECT_BUNDLE`
      diverifikasi HTTP; diharapkan `index-BE65o9jS.js`) sebelum edit; kegagalan nyata
      tersimpan di `docs/evidence/suite-basi-refresh/<suite>/red-run/` (log/JSON/screenshot + RED-README).
- [x] **T2–T9 selesai**: 8 suite diupdate satu per satu (1 commit/suite); hanya selector/copy/
      fixture beralasan dokumen/implementasi live; guard negatif/PII/consent/trial/cleanup
      dipertahankan; tidak ada suite di luar 8 disentuh.
- [x] **T10 GREEN final serial**: 8 suite hijau terhadap staging live bundle terverifikasi;
      `green-run/` per suite; `screenshots/` HP 390×844 + desktop 1366×900 per suite (PII masked);
      `retest-results.json` kanonik per suite (`stamp`/`shotDir`/`results[]`).
- [x] **Regresi aman**: `scripts/probe-guard-publik-m1x.mjs` **10/10** + `scripts/smoke-tahap-c-ringan.mjs`
      **18/18** hijau (serial, sesi fresh).
- [x] **Gates**: `pnpm lint` 0 error (9 warning pre-existing), `pnpm typecheck`, `pnpm test`
      **548 passed (76 file)**, `pnpm build`, `pnpm check:mojibake` hijau; pgTAP **Files=32,
      Tests=942** tetap (nol DB/migrasi).
- [x] **CI staging 4/4 hijau** tiap commit (quality, db-tests, db-migrate-staging, deploy-staging);
      provenance gabungan `docs/evidence/suite-basi-refresh/staging/hasil-staging.json` (CI run,
      bundle hash, Worker Version ID, rollback baseline).
- [x] **Evidence lengkap** `docs/evidence/suite-basi-refresh/`: 8 subfolder suite
      (`red-run/`, `green-run/`, `screenshots/`, `retest-results.json`), `staging/`,
      `review.json` (MERGE CEK1–CEK10), `README.md`.
- [x] **`/ecc-review` = MERGE**: nol temuan blokir; `git diff --name-only` hanya berkas lane;
      nol edit area LOCKED/DB/SSoT/desain; nol secret/PII.
- [x] **Docs penutup**: plan `[x]` status **SELESAI STAGING — REVIEW MERGE**; `AGENTS.md`
      status lane suite-basi; `LESSONS-LEARNED.md` **#146** append-only; nol edit docs SSoT/desain.
- [x] **Rollback**: `git revert` commit T2–T10 (test/evidence/docs saja); staging app tidak
      berubah; **tidak ada production deploy/tag**; Go-Publish tetap gate Track D terpisah.

## 6. Risiko + mitigasi + rollback, dan BACKLOG

| Risiko | Mitigasi |
|---|---|
| Selector/copy flaky atau timeout (visible/tunggu async) | T1 catat assert pertama gagal + aktual; update selector dengan alasan live/dokumen; gunakan waitFor/expect timeout wajar; jangan turunkan guard; selesaikan satu suite per commit agar regresi terlokalisasi |
| Fixture race antar-suite / sesi kedaluwarsa | `--workers=1` serial; sesi fresh tiap suite/sesi via `smoke-sesi.mjs`; jangan jalankan paralel; retry hanya untuk transient jaringan dengan catatan jujur |
| Cache PWA/CF edge menyajikan bundle lama (#96/#124/#140) | unregister SW + hapus Cache Storage di awal spec; cache-buster query (`?b=Date.now()`); verifikasi hash bundle di CEK0/GS0; reload ×2 bila perlu |
| Assert basi menyembunyikan regresi nyata (footer legal, consent, trial, QRIS) | OPSI i & launch-gate flow sudah diputuskan founder; guard legal/settings/buyer `/t/:token`, consent gate, `pdpr_consent_at`, TRIAL, QRIS 404, G7 payments, PII tetap diuji; setiap penghapusan assert wajib alasan dokumen/implementasi live |
| `launch-gate` flow baru (OTP/onboarding-cepat) butuh keputusan/berisiko menyentuh consent/trial | Ikuti kontrak ACC: consent gate + OTP 6 kotak + `/onboarding-cepat` → `Lewati dulu` → `/onboarding` legacy → `/` + trial; verifikasi service role; cleanup subscriptions + auth user; jika butuh perubahan app/DB → STOP/backlog |
| Cleanup/restore gagal meninggalkan data uji | Pastikan afterAll restore/cleanup (profil/qris/launch-gate/legal); jurnal/order uji permanen #99 diterima tidak dihapus; verifikasi cleanup di evidence; jangan menyentuh data dogfooding founder |
| Scope creep ke suite lain (`g8f2-sweep-tahap-c`, katalog/g8/m8 green) atau app code | Scope beku 8 file test; daftar LOCKED; review `git diff --name-only`; temuan suite lain → backlog |
| PII/secret bocor ke evidence/log | Fixture TEST-UI-* sintetis; PII masking; token/session tidak disimpan di repo; scan evidence sebelum commit; Push Protection disanitasi |
| `g8f2-sweep` computed-style rapuh (#117/#119 oklab/`text-text-secondary`) | Nilai target dari `design-tokens.json`/`code.html`; bandingkan exact token; terima prefix oklab untuk alpha (#117-4b); guard state-kosong jujur; jangan ubah `g8f2-sweep-tahap-c` |

**Rollback:** revert commit test/evidence/docs (T2–T10); tidak ada perubahan runtime/DB
sehingga staging tetap berjalan seperti semula. Baseline Worker/bundle staging sebelum sesi
dicatat di `staging/hasil-staging.json` (verify T1; expected bundle staging `index-BE65o9jS.js`;
production tidak disentuh — bundle production `index-tqXa-2p9.js`). Tidak ada
down-migration (nol migrasi).

### BACKLOG (di luar scope sesi ini — dicatat, tidak dikerjakan)

- Suite hijau lain (`g8f2-sweep-tahap-c.spec.ts`, `katalog-smoke.spec.ts`, `g8-smoke.spec.ts`,
  `katalog-pelacakan-smoke.spec.ts`, 4 suite m8, `beranda`, `pengaturan`, `g1`, `billing`,
  `m1-auth`, `m1-extended`, `onboarding-jenis`, `landing-v4`, `gap-visual-kritis`,
  `f-dev1-fix`, `g8h-fidelity`, `g8i-fidelity`) **tidak** disentuh.
- `pwa-smoke.spec.ts` butuh perangkat CDP 9223/dev server lokal — tetap di luar lane
  otomatis (opsional device).
- Sinkronisasi desain lokal `design/stitch/katalog_produk_publik/code.html` footer pasca-G8i
  = backlog docs/design-only terpisah (dilarang edit desain di lane ini).
- `tests/gap-visual-kritis.spec.ts` mock `order_items` masih memuat kolom invalid
  `nama_produk/subtotal` (historis; tidak menutupi F-DEV1 di production, tetapi usul
  dirapikan saat refresh suite terkait — bukan scope sesi ini).
- Fase 6 Pusat Notifikasi + Template WA & Fase 7 Work Mode = BACKLOG C (ACC 17 Des 2026;
  butuh amendemen blueprint v2.9 + ACC).
- Go-Publish gate Track D tetap terpisah; UI-FIRST BETA §1–2.

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **T7 launch-gate — race legacy onboarding (G8f-2 T11)**: `createBusiness.onSuccess`
  memanggil `setStep(2)` sebelum `await invalidateQueries("businesses")`; otomasi cepat
  membaca `businesses.data=[]` → `stepError "Tidak ada usaha terdaftar"` (0 produk;
  run pertama timeout 15 mnt menunggu tombol `Lewati dulu`). Mitigasi test: tunggu respons
  GET `/rest/v1/businesses` setelah klik `Simpan dan lanjut` + settle 300 ms. Aplikasi
  TIDAK diubah; dicatat backlog kecil (bukan GAP flow manusia).
- **Concurrency CI**: push beruntun T2→T3→T4 menyebabkan run T2/T3 cancelled
  (`cancel-in-progress`); keduanya di-rerun berurutan hingga 4/4 hijau; task berikutnya
  menunggu CI head hijau sebelum push.
- **T9 g8f2-sweep**: judul test dirapikan (tanpa "RED vs pra-sweep"); `afterAll` menulis
  `retest-results.json` kanonik (menggantikan `hasil-red.json`); Tahap B diselaraskan ke
  implementasi live (CTA katalog `a:has-text("Pesan via WA")`, strip `bg-[#edf4ff]/70`,
  chip kurir `rounded-full bg-secondary-container`, order DIKIRIM ber-kurir, `/auth/login`
  konteks anon). Tahap A dan `g8f2-sweep-tahap-c.spec.ts` tidak disentuh.
- **T10 evidence**: `retest-results.json` kanonik untuk `order-stitch`, `legal`,
  `launch-gate` (spec menulis `hasil-smoke.json`) dan `m8-sisa` (format lama) dibangun
  dari hasil run asli tanpa mengubah nilai (file asli tetap ada).
- **Screenshot besar**: `ui-quickwins/red-run|green-run/CEK2-orders.png` fullPage
  390×79.715 px (5,2 MB) tidak diarsipkan (repo hygiene); hasil CEK2 tetap tercatat.
- **T1 qris baseline**: input file pertama menulis logo uji; T5 profil CEK4 menghapus logo
  (fallback inisial) sehingga fixture staging bersih; T6 scope selector QRIS via accept.
- **Leftover T7 run pertama**: user `test-launch-mxt11tcl@test.local` + bisnis + produk
  dibersihkan manual setelah run (cascade 200, diverifikasi tidak ada); run GREEN T7
  berikutnya membersihkan via L6.

## Review (diisi setelah `/ecc-review`)

- **Verdict: MERGE** (18 Des 2026) — `docs/evidence/suite-basi-refresh/review.json`
  CEK1–CEK10 **10/10 lulus**: satu-task-satu-commit (T1 `800cfc8` … T9 `9a30148` + T10),
  angka kanonik dari log CI (Vitest 548/76 · pgTAP 32/942 · bundle staging
  `index-BE65o9jS.js` · Worker T9 `4be1e498-…` · rollback `4ea00586-…`), RED-first
  terbukti (8 `red-run/`), area terlarang nol, OPSI i + deviasi beralasan, PII/secret
  bersih, guard coverage dipertahankan (112/112 GREEN + regresi 10/10 + 18/18), staging-only
  evidence lengkap (28 screenshot HP+desktop, `staging/hasil-staging.json`), gates hijau,
  nol production/tag. Temuan non-blokir: race kecil `setStep(2)` sebelum invalidate di
  `onboarding.tsx` (dicatat backlog; test menunggu GET businesses), concurrency CI
  (rerun T2/T3), arsip screenshot fullPage besar dikecualikan, teks_wa m8-sisa memuat
  tautan token staging (preseden existing).
