# W4-F-DEV1-FIX — Perbaikan Query `produkPiutang` di `reports-daily.tsx` (Bug Fix Console 400)

> Dibuat oleh `/ecc-plan` pada 18 Des 2026 · status: **DISETUJUI — PRODUKSI INTERNAL BETA** (18 Des 2026; T0–T5 [x]; tag `f-dev1-fix-production-v1` → `2a4c245`; Go-Publish gate Track D terpisah)
> (belum ada kode/test/evidence ditulis sebelum ACC GATE PLAN).
> Prasyarat: **ACC PREP founder 18 Des 2026 — GATE PREP APPROVED (F-DEV1 FIX)**.
> Sifat sesi: **bug fix UI read-only query** — hanya `apps/web/src/routes/reports-daily.tsx`
> (query `produkPiutang`, baris 102–127) + test + evidence + docs penutup staging.
> **Zero backend**: nol migrasi/RPC/jurnal/RLS/Worker/`money.ts`/enum/`@theme`/`index.css`/
> `components/**`/shared/`vite.config.ts`/`main.tsx`/routing/docs SSoT/`design/stitch/**`.
> Konvensi commit: `f-dev1: T<n> <ringkas>` · staging = T1–T4 (T0 plan ikut T1);
> **T5 production gate terpisah** (menunggu verify manual founder HP + ACC eksplisit).

## Kontrak sesi (ACC PREP + brief plan founder 18 Des 2026)

| Item | Keputusan |
|---|---|
| Target | Perbaiki `apps/web/src/routes/reports-daily.tsx` baris 102–127 (query `produkPiutang`): ganti kolom tidak ada `nama_produk,subtotal` di `order_items` dengan `product_id,qty,harga_satuan` + join `products(nama,foto_paths)` + hitung subtotal = `qty × harga_satuan` via `money.ts` (`moneyMultiply`). |
| Root cause | Commit `1b65485` (11 Des 2026, G8h T3) memilih `order_items.nama_produk` + `subtotal` yang **tidak ada** di schema `order_items` (0003: `id, order_id, business_id, product_id, variant_id, qty, harga_satuan, created_at`) → PostgREST 42703 / HTTP 400 (3× console di device verify 17 Des; bukti `docs/evidence/gap-visual-kritis/device/temuan-F-DEV1-console-400.md`). |
| Scope | Hanya `apps/web/src/routes/reports-daily.tsx` (query read-only `produkPiutang`) + `tests/f-dev1-fix.spec.ts` + `docs/evidence/f-dev1-fix/**` + plan + `AGENTS.md` + `LESSONS-LEARNED.md`. |
| Zero backend | Nol migrasi, `supabase gen types`, RPC, jurnal, RLS, Worker, enum, `money.ts`, shared, `@theme`/`index.css`, `components/**`, routing, `vite.config.ts`, `main.tsx`, docs SSoT, `design/stitch/**`. |
| Commit | `f-dev1: T1 RED GS-F1–F5` · `f-dev1: T2 fix produkPiutang query` · `f-dev1: T3 GREEN evidence staging` · `f-dev1: T4 review docs` · T5 terpisah `f-dev1: T5 production`. |
| Evidence | `docs/evidence/f-dev1-fix/{README.md,red-run/,green-run/,staging/hasil-staging.json,screenshots/,retest-results.json,review.json,verify-manual-founder.md}`. |
| Stop condition | Bila perbaikan menuntut migrasi/RPC/jurnal/RLS/file di luar scope/komponen shared/`money.ts` → **BERHENTI**, lapor founder (jangan implementasi). |

### Koreksi fakta & catatan teknis yang ditetapkan di PLAN

1. **Bundle pra-fix (GS-F0) = bundle STAGING live, bukan hash produksi.** Draft ringkas
   menyebut `index-DgH3E2DH.js`; itu bundle **produksi** (17 Des), sedangkan staging live
   per 18 Des 2026 = **`index-C0Oasgmv.js`** (verifikasi HTTP; beda env build #56/#134).
   Test dijalankan terhadap staging, sehingga `SMOKE_EXPECT_BUNDLE` RED T1 = bundle staging
   live yang diverifikasi ulang saat run (diharapkan `index-C0Oasgmv.js`); hash produksi
   tidak dipakai untuk staging. T3 GREEN memakai bundle staging baru hasil CI T2.
2. **Fixture Siti = route-intercept read-only (deterministik), bukan data DB nyata.**
   `docs/ACCOUNTING-RULES.md` mendefinisikan fixture Siti: order `3 × Rp75.000 = Rp225.000`,
   ongkir Rp15.000, total Rp240.000, DP Rp100.000, piutang Rp140.000. Pengecekan staging
   `TEST-UI-*` 18 Des tidak memiliki order 3×75.000 terpersist, sehingga `tests/f-dev1-fix.spec.ts`
   memakai **route intercept REST** (`page.route("**/rest/v1/**")`, pola `tests/gap-visual-kritis.spec.ts`)
   dengan fixture sintetis turunan fixture Siti + `docs/MODULES/M7-REPORTS.md` + schema
   `0003_m3_smart_paste.sql`. **Mock `order_items` wajib meniru kontrak PostgREST**: bila
   `select` meminta kolom tak ada (`nama_produk`/`subtotal`) → balas **HTTP 400**
   `{"code":"42703","message":"column order_items.nama_produk does not exist"}`; bila
   `select` valid → balas baris schema-akurat `{order_id, product_id, qty, harga_satuan, products:{nama,foto_paths}}`
   **tanpa** field `nama_produk`/`subtotal` (jangan menyalin fixture lama yang memuat kolom
   invalid — itu menutupi F-DEV1). Tidak ada tulis DB.
3. **Mitigasi risiko mock-vs-PostgREST nyata:** pada T3, selain GREEN spec mock, jalankan
   **verifikasi read-only real staging** dengan sesi fresh: buka `/reports/daily` → tab
   Piutang & UMP, tangkap console/response — wajib **0 HTTP 400** ke `/rest/v1/order_items`
   dan kartu piutang ber-produk tidak fallback `Order #` (fixture staging real
   `ORD-20261217-004` memiliki produk `Sambal Uji`, qty 1 × 50.000; nilai real dicatat di
   evidence sebagai bukti tambahan, bukan pengganti fixture Siti deterministik).
4. **Staging baseline saat PLAN:** bundle `index-C0Oasgmv.js`; Worker staging terakhir
   (CI T5 Lane Aman `50097414430` @ `87300b8`) `50556b7e-4bf9-40e5-a9eb-380d0caa95d2`;
   rollback baseline akan diverifikasi & dicatat T1/T3 di `staging/hasil-staging.json`.
   Angka kanonik tetap: Vitest **548 (76 file)** · pgTAP **Files=32, Tests=942**.

## 1. Tujuan sesi

Menghilangkan **3× HTTP 400 console error** pada tab **Piutang & UMP** `/reports/daily`
akibat query `produkPiutang` memilih kolom yang tidak ada (`order_items.nama_produk`,
`order_items.subtotal`), sekaligus memulihkan info **nama produk, foto produk, dan total
produk (subtotal = qty × harga_satuan via `money.ts`)** pada kartu item piutang — **tanpa
menyentuh backend/jurnal/RLS/shared/desain**. Perbaikan hanya pada query read-only di
`apps/web/src/routes/reports-daily.tsx` baris 102–127.

**Kondisi staging setelah sesi selesai (staging-only; T5 production terpisah):**
- `tests/f-dev1-fix.spec.ts` **GS-F0–GS-F4 GREEN** vs bundle staging pasca-fix; RED T1
  tersimpan di `red-run/` (GS-F1 console 400 + GS-F2/GS-F3/GS-F4 gagal vs bundle pra-fix).
- Verifikasi read-only real staging T3: **0 HTTP 400** `order_items` di tab Piutang & UMP;
  produk/foto/total tampil untuk order piutang nyata (hasil dicatat di evidence).
- Regresi aman: `scripts/probe-guard-publik-m1x.mjs` **10/10** + `scripts/smoke-tahap-c-ringan.mjs`
  **18/18** hijau; `pnpm lint` 0 error (9 warning pre-existing), `pnpm typecheck`,
  `pnpm test` **548 (76 file)**, `pnpm build`, `pnpm check:mojibake` hijau; CI staging 4/4.
- Evidence `docs/evidence/f-dev1-fix/` lengkap; `/ecc-review` = MERGE; `verify-manual-founder.md`
  checklist HP incognito + reload ×2 tersedia (verify founder sebelum production gate T5).
- **Tidak ada production deploy/tag** pada sesi staging; T5 menunggu ACC eksplisit founder.

## Konteks yang dibaca

- [x] `AGENTS.md` (PROSES WAJIB, status terbaru, F-DEV1 backlog, Ruling UI-FIRST BETA, Lane Aman #144)
- [x] `sop/HARD-RULES.md` (§1–§6), `sop/SWARM-DISCIPLINE.md`
- [x] `rules/00-iron-rules.md` (scope freeze §1, uang §7, git §9, konflik §12), `rules/01-accounting-safety.md` (view/laporan), `rules/03-git-deploy-discipline.md`
- [x] `LESSONS-LEARNED.md` (#50–#144; kunci: #56/#134 hash env build, #75 tag sebelum docs, #99 fixture permanen, #101 evidence kanonik, #115/#136 RED-first, #117/#119 token, #137 F-DEV1 ditemukan, #138/#142/#143/#144 staging/provenance)
- [x] `docs/ROADMAP.md` + `docs/STITCH-DESIGN.md` + `docs/UI-UX.md` §4/§9
- [x] `docs/MODULES/M7-REPORTS.md` + `skills/m7-reports/SKILL.md`
- [x] `docs/ACCOUNTING-RULES.md` (fixture Siti 3×75.000=225.000; total 240.000; DP 100.000; piutang 140.000)
- [x] `docs/DATA-MODEL.md` + `docs/API-CONTRACTS.md` (dibaca untuk memastikan **nol** perubahan kontrak/DB)
- [x] `docs/evidence/gap-visual-kritis/device/temuan-F-DEV1-console-400.md` (root cause + bukti REST 400 42703)
- [x] `docs/evidence/gap-visual-kritis/device/{README.md,hasil-device.json}` + `docs/evidence/lane-aman-katalog/review.json` (konteks F-DEV1 ditemukan + lane aman selesai)
- [x] `packages/supabase/migrations/0003_m3_smart_paste.sql` (schema `order_items` — tidak ada `nama_produk`/`subtotal`), `0002_products_stock.sql` (`products.foto_paths`/`nama`, RLS)
- [x] `packages/shared/src/money.ts` (`moneyMultiply`, `parseRupiah`, `formatRupiah`) + `packages/shared/src/index.ts`
- [x] `apps/web/src/routes/reports-daily.tsx` (baris 98–130 query `produkPiutang` + wiring `produkByOrder`), `apps/web/src/routes/tab-piutang-ump.tsx` (konsumen `info.nama/foto/total`, `data-g8h="p3-strip"`, `data-g8h="p4-total"`), `apps/web/src/hooks/use-reports.ts` (`usePiutangUmp`)
- [x] `tests/gap-visual-kritis.spec.ts` (pola route intercept REST + fixture Siti; catatan: fixture lama memuat `nama_produk`/`subtotal` — jangan ditiru di spec F-DEV1)
- [x] `plans/TEMPLATE-PLAN.md`, `docs/evidence/README.md`
- [x] `design/stitch/keuangan_tab_piutang_ump/code.html` (baca-only; desain tidak diubah)

## 2. Task berurutan (urutan beku — serial, 1 task 1 commit; staging = T1–T4, T5 terpisah)

> Tidak ada task migrasi SQL/`supabase gen types` — zero backend. T1 **wajib** selesai dan
> diarsipkan RED sebelum T2 di-push. T2 hanya `apps/web/src/routes/reports-daily.tsx`
> (query fix). T3 bukti GREEN + regresi + evidence staging. T4 review + docs penutup staging.
> **T5 production gate terpisah**: verify manual founder HP (incognito + reload ×2) → ACC
> eksplisit → `production.yml` → tag `f-dev1-fix-production-v1` SEBELUM docs produksi (#75);
> Go-Publish tetap gate Track D.

| # | Task | Jenis | File utama | Commit | Selesai |
|---|---|---|---|---|---|
| 0 | **PLAN** — file ini disetujui founder (GATE PLAN ACC); belum ada test/kode/evidence sebelum ACC. | docs/gate | `plans/W4-F-DEV1-FIX.md` | (di-commit bersama T1) | [x] 36fc4a1 |
| 1 | **T1 — RED Test `tests/f-dev1-fix.spec.ts` GS-F0–GS-F4 (+ arsip RED)** — tulis spec Playwright: route intercept REST fixture Siti (schema-akurat; `order_items` invalid select → 400 42703, valid select → 200 baris `{order_id, product_id, qty, harga_satuan, products:{nama,foto_paths}}`), fixture `v_piutang_ump`/`businesses`/`orders`/akun laporan, image storage mock 1×1 PNG; sesi staging fresh (`SMOKE_SESSION_JSON`); `SMOKE_DESKTOP=1`. Jalankan **SEBELUM T2 di-push** vs bundle staging pra-fix live (cek HTTP; diharapkan `index-C0Oasgmv.js`; `GS-F0` throw bila hash beda — anti RED-overtake). Arsip `docs/evidence/f-dev1-fix/red-run/`: hasil JSON lengkap (assert dikumpulkan tanpa throw kecuali GS-F0), log, screenshot BEFORE tab Piutang & UMP; catat jumlah console/HTTP 400 aktual (diharapkan 3×), fallback `Order #…`, total salah (Rp140.000 vs Rp225.000), tidak ada img foto. **Nol edit aplikasi di T1** (hanya spec + plan + red-run). | test/evidence | `tests/f-dev1-fix.spec.ts`, `docs/evidence/f-dev1-fix/red-run/**`, `plans/W4-F-DEV1-FIX.md` | `f-dev1: T1 RED GS-F1–F5` | [x] 36fc4a1 (CI 50202282785 4/4; RED terbukti) |
| 2 | **T2 — Implement Fix query `produkPiutang`** — hanya `apps/web/src/routes/reports-daily.tsx` baris 102–127: import `moneyMultiply` dari `@gerailo/shared`; ubah `.select(...)` menjadi kolom nyata `order_id,product_id,qty,harga_satuan,products(nama,foto_paths),orders!inner(business_id)`; tipe baris schema-akurat (`qty: number; harga_satuan: string|number; products: { nama: string|null; foto_paths: string[]|null }|null`); `nama = (row.products?.nama ?? "").trim() || "Produk"`; `fotoPath = row.products?.foto_paths?.[0] ?? null`; `sub = moneyMultiply(row.harga_satuan ?? "0", row.qty)` (BIGINT, tanpa `Number()` pada uang); pertahankan agregasi multi-item (`+N lainnya`) + fallback `"Produk"`/foto null; **jangan ubah** UI/state/query lain/TanStack/RLS/komponen. Push + CI hijau (catat bundle staging baru untuk T3). | implement (UI query) | `apps/web/src/routes/reports-daily.tsx` | `f-dev1: T2 fix produkPiutang query` | [x] a5a9151 (CI 50204303659 4/4; bundle index-BE65o9jS.js) |
| 3 | **T3 — GREEN + Evidence Staging** — tunggu CI T2 hijau; verifikasi bundle staging baru via HTTP; jalankan `tests/f-dev1-fix.spec.ts` **GREEN** vs bundle baru → `green-run/` (hasil JSON + log + screenshot AFTER); jalankan **verifikasi read-only real staging** (sesi fresh, `/reports/daily` tab Piutang & UMP: 0 HTTP 400 order_items, kartu produk tidak fallback `Order #`, nilai real dicatat); regresi `scripts/probe-guard-publik-m1x.mjs` 10/10 + `scripts/smoke-tahap-c-ringan.mjs` 18/18 serial; screenshots HP 390×844 + desktop 1366×900 tab Piutang & UMP (PII masked); tulis `staging/hasil-staging.json` (CI run T2, bundle hash, Worker Version ID, rollback baseline, T1/T3 run, bundle pra-fix/pasca-fix); `retest-results.json` kanonik `stamp`/`shotDir`/`results[]`; `verify-manual-founder.md` checklist HP incognito + reload ×2 (terisi status). Nol edit aplikasi selain T2. | evidence/regresi | `docs/evidence/f-dev1-fix/**` | `f-dev1: T3 GREEN evidence staging` | [x] 86e8d8b (CI 50255381472 4/4; GREEN 5/5; regresi 10/10+18/18) |
| 4 | **T4 — Review + Docs Penutup Staging** — `/ecc-review` → `review.json` verdict MERGE (CEK1–CEK10; forbidden areas clean; nol secret/PII; diff hanya `reports-daily.tsx` query + test/evidence/docs); update plan `[x]` + status **SELESAI STAGING — REVIEW MERGE**; `AGENTS.md` status F-DEV1 fix staging; `LESSONS-LEARNED.md` **#145** append-only; nol docs SSoT/desain. Push; CI 4/4 hijau. Setelah sesi: menunggu verify manual founder HP + ACC production T5. | docs/review | `docs/evidence/f-dev1-fix/**`, `plans/W4-F-DEV1-FIX.md`, `AGENTS.md`, `LESSONS-LEARNED.md` | `f-dev1: T4 review docs` | [x] review MERGE + docs; CI T4 dicatat laporan akhir |
| 5 | **T5 — Production Gate Terpisah (di luar T1–T4; DILARANG sebelum ACC founder)** — verify manual founder HP (incognito + reload ×2, checklist `verify-manual-founder.md`) → ACC eksplisit founder → `production.yml` (approval environment production) → health + smoke produksi `/reports/daily` tab Piutang & UMP (baca `order_items` nyata: 0 console 400; produk/foto/total tampil) → **tag `f-dev1-fix-production-v1` SEBELUM docs penutup produksi (#75)** → evidence `produksi/` (bundle production, Worker Version ID, rollback target, CI run). Go-Publish tetap gate Track D terpisah. | ops (terpisah) | tag + `docs/evidence/f-dev1-fix/produksi/` | `f-dev1: T5 production` (ops/tag) | [x] 18 Des: ACC production T5; run 50262336847 @ 2a4c245; bundle `index-tqXa-2p9.js`; Worker `366334ee-536b-4e4f-b110-9cdebb9462f0`; rollback `bb991aad-0760-4c42-addd-26967f9005a5`; nol migrasi; health 200 2 domain; smoke produksi 18/18 info produk, 0 console 400; tag `f-dev1-fix-production-v1` SEBELUM docs produksi (#75) |

> **Urutan beku:** T1 → T2 → T3 → T4 → (verify founder + ACC) → T5. T1 RED wajib diarsipkan
> **sebelum** T2 di-push. T2 hanya query `produkPiutang` di `reports-daily.tsx`; bila butuh
> perubahan lain (shared/component/hook/DB/RPC) → **STOP**, lapor founder.
> **Total commit staging = 4** (T1–T4); T5 production gate terpisah.

## 3. Golden test matrix (WAJIB — ditetapkan di PLAN; `tests/f-dev1-fix.spec.ts`)

> Sumber assert: `docs/ACCOUNTING-RULES.md` (fixture Siti 3×Rp75.000=Rp225.000; ongkir
> Rp15.000; total Rp240.000; DP Rp100.000; piutang Rp140.000), `docs/MODULES/M7-REPORTS.md`
> (laporan dari view; BIGINT via `money.ts`), `docs/evidence/gap-visual-kritis/device/temuan-F-DEV1-console-400.md`
> (gejala 3× HTTP 400 `column order_items.nama_produk does not exist`), `rules/00` §7
> (uang BIGINT; parse/format hanya `money.ts`), schema `0003_m3_smart_paste.sql`.
>
> **Fixture Siti sintetis (route intercept, tanpa tulis DB):**
> `BIZ = 11111111-1111-1111-1111-111111111111`;
> `ORDER_A = 22222222-2222-2222-2222-222222222222` (nomor `ORD-20261218-001`, status
> `DIKIRIM`); `PRODUCT_A = 66666666-6666-6666-6666-666666666666` (nama `"Sambal Uji"`,
> `foto_paths = ["siti/sambal-1.jpg"]`); `order_items` satu baris
> `{ order_id: ORDER_A, product_id: PRODUCT_A, qty: 3, harga_satuan: "75000" }`;
> `products` embed `{ nama: "Sambal Uji", foto_paths: ["siti/sambal-1.jpg"] }`;
> `v_piutang_ump` satu baris `{ business_id: BIZ, order_id: ORDER_A, nomor: "ORD-20261218-001",
> status: "DIKIRIM", customer_nama: "Maya Uji", customer_telepon: "081200000001",
> total: "240000", piutang: "140000", uang_muka: "0" }`; data laporan lain (businesses,
> orders due_date/metode_bayar, accounts, journal_lines/journal_entries, v_pnl_bulan,
> v_saldo_akun, v_arus_kas, v_rekap_harian, journal_bukti, payment_reports) dibuat
> minimal read-only seperti pola `tests/gap-visual-kritis.spec.ts` mode reports.
> **Kontrak mock `order_items`:** periksa parameter `select`; jika memuat `nama_produk`
> atau `subtotal` (tidak ada di schema) → balas **HTTP 400** `{"code":"42703","message":"column
> order_items.nama_produk does not exist"}` + CORS; jika `select` valid (kolom nyata +
> `products(...)`) → balas **HTTP 200** baris fixture schema-akurat. **Response tidak
> memuat key `nama_produk`/`subtotal`.** Request storage (`**/storage/v1/object/public/**`)
> dibalas 200 `image/png` PNG 1×1 sintetis (bukan foto asli).
> Sesi staging fresh (`SMOKE_SESSION_JSON`) diinjeksi untuk lolos auth/`usePrimaryBusiness`;
> `SMOKE_DESKTOP=1`, viewport HP 390×844. Semua assert dikumpulkan (`catat`) agar JSON
> red-run utuh; **GS-F0 throw** bila bundle tidak cocok (anti RED-overtake #115/#136).

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| GS-F0 | CEK0 bundle hash (anti RED-overtake) | `SMOKE_EXPECT_BUNDLE` = bundle staging live pra-fix T1 (verifikasi HTTP; diharapkan **`index-C0Oasgmv.js`** — bukan hash produksi `index-DgH3E2DH.js`); T3 = bundle staging pasca-fix | `script[src*='index-']` == `/assets/${bundleHarap}`; bila beda → throw (RED-overtake) | T1: hash harus cocok sebelum RED; salah hash → test gagal/throw dan run diulang | `tests/f-dev1-fix.spec.ts` |
| GS-F1 | Console errors + HTTP 400 tab Piutang & UMP | Fixture Siti + route intercept `order_items` 400 untuk select invalid; buka `/reports/daily?b=…`, klik `[data-tab-chip="piutang-ump"]`, tunggu `[data-kartu-piutang]`/`[data-piutang-item]` tampil + query settle | `consoleErrors.length === 0` (khusus error 400/`Failed to load resource`) **dan** `orderItems400.length === 0`; nol response 400 ke `/rest/v1/order_items` | T1 baseline: query lama memuat `nama_produk,subtotal` → mock balas 400 42703 → console error **3×** (actual dicatat) + response 400 ≥1; GS-F1 FAIL | idem |
| GS-F2 | Produk piutang data (nama produk) | Fixture Siti (`ORDER_A` produk `"Sambal Uji"`); DOM `[data-piutang-item]` → `[data-g8h="p3-strip"]` | teks strip memuat `"Sambal Uji"`; **tidak** fallback `Order #ORD-…`; strip memuat `data-g8h="p3-strip"` | T1 baseline: query 400 → `produkByOrder` kosong → strip fallback `"Order #ORD-20261218-001"`; GS-F2 FAIL | idem |
| GS-F3 | Subtotal calculation (BIGINT via `money.ts`) | Fixture Siti: `qty=3`, `harga_satuan="75000"` → `moneyMultiply("75000", 3)` = `225000n` → `formatRupiah` = `"Rp225.000"` | `[data-piutang-item] [data-g8h="p4-total"]` berteks **`Rp225.000`**; nilai eksak `moneyMultiply` (bukan `Number()`/NaN/undefined); total produk ≠ piutang 140.000 | T1 baseline: `produkByOrder` kosong → fallback total = `row.piutang + uang_muka` = `"Rp140.000"` (bukan `"Rp225.000"`); GS-F3 FAIL | idem |
| GS-F4 | Foto produk via join `products(foto_paths)` (+ null graceful) | Fixture Siti `foto_paths=["siti/sambal-1.jpg"]`; storage mock 200 PNG 1×1; varian negatif: order/produk kedua `foto_paths: []` (atau `products: null`) | (a) `[data-g8h="p3-strip"] img` ada (count 1), `src` memuat path foto, `naturalWidth > 0`; (b) produk tanpa foto → fallback ikon (tanpa `<img>` broken / tanpa console error); total tetap benar | T1 baseline: `info.foto` null → tidak ada `<img>` di strip (fallback ikon Package); GS-F4 FAIL | idem |
| GS-F5 | Regresi guard publik (script existing) | Data staging read-only + sesi fresh; script `scripts/probe-guard-publik-m1x.mjs` (tidak diubah) + `scripts/smoke-tahap-c-ringan.mjs` | `probe-guard-publik-m1x` **10/10 PASS**; `smoke-tahap-c-ringan` **18/18 PASS**; nol regresi area publik/keuangan | Baseline T1/T3: hijau (tidak ada perubahan publik/keuangan; regresi dijalankan serial) | `scripts/probe-guard-publik-m1x.mjs`, `scripts/smoke-tahap-c-ringan.mjs` |

> **Test pendukung / edge / negatif:**
> - **Kontrak schema (negatif mock):** `order_items` invalid select → 400 `42703` (baseline);
>   valid select → 200 tanpa key invalid. Ini memastikan fix tidak sekadar menambah kolom
>   tebakan lain.
> - **Nullable handling:** embed `products`/`foto_paths` null/kosong tidak crash; nama
>   fallback `"Produk"`, foto fallback null (GS-F4b).
> - **Scope/RLS:** tidak ada tabel/RPC/RLS baru; query tetap `.in("order_id", ids)` +
>   `.eq("orders.business_id", business?.id)` (scope `business_id` dipertahankan; tidak ada
>   query lintas usaha). Tidak ada test RLS baru karena zero backend; regresi guard publik
>   (GS-F5) dan suite smoke existing tetap dijalankan.
> - **Verifikasi real staging T3 (read-only):** `/reports/daily` tab Piutang & UMP dengan
>   sesi fresh terhadap bundle staging pasca-fix — 0 HTTP 400 `order_items`, kartu piutang
>   nyata (`ORD-20261217-004`, produk `Sambal Uji`, qty 1×50.000) menampilkan nama produk
>   (bukan fallback `Order #`); nilai aktual dicatat di evidence (bukan fixture Siti).

## 4. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| **Lane Test/RED** | GLM 5.3 Flash | `tests/f-dev1-fix.spec.ts`, `docs/evidence/f-dev1-fix/red-run/**` (+ plan di T1) | **Serial** (T1 selesai + RED diarsip sebelum T2) | GATE PLAN ACC; GS-F0 bundle cocok; RED terbukti |
| **Lane Implement** | DeepSeek 4.1 Flash | **Hanya** `apps/web/src/routes/reports-daily.tsx` (query `produkPiutang` baris 102–127) | **Serial** pasca T1 RED | T1 RED archived; diff hanya query; typecheck/lint hijau |
| **Lane Evidence/Docs** | GLM 5.3 Flash | `docs/evidence/f-dev1-fix/**`, `plans/W4-F-DEV1-FIX.md`, `AGENTS.md`, `LESSONS-LEARNED.md` | **Serial** (T3 pasca CI T2; T4 pasca GREEN) | GREEN + regresi + review MERGE; CI 4/4 |
| **Lane Verifikasi read-only** (opsional) | GLM 5.3 Flash (read-only) | **Tidak menulis** (membaca log/test/hasil; lapor) | paralel boleh tanpa tulis | temuan dicatat; tidak mengubah kode |
| **LOCKED — nol tulis** | — | `@theme`, `index.css`, `components/**`, `packages/shared/**` (termasuk `money.ts`), `apps/worker/**`, `packages/supabase/migrations/**`, RPC, jurnal, RLS, enum, `vite.config.ts`, `main.tsx`, routing, `docs/SSOT/**`, `design/stitch/**`, `apps/web/src/routes/tab-piutang-ump.tsx`/`use-reports.ts`/file lain di luar baris query | — | STOP bila terpaksa menyentuh |

> Tidak ada migrasi/RPC/jurnal/RLS/logika uang baru = tidak ada lane berbahaya; tetap
> satu penulis serial per task. Root memverifikasi diff hanya file lane.

## 5. Definition of Done (Staging)

- [x] **T1 RED terbukti**: `tests/f-dev1-fix.spec.ts` dijalankan vs bundle staging pra-fix
      live (`SMOKE_EXPECT_BUNDLE` staging; diharapkan `index-C0Oasgmv.js`) SEBELUM T2;
      `red-run/` menyimpan GS-F0 PASS + GS-F1–GS-F4 FAIL nyata (console 400, fallback
      `Order #`, total Rp140.000, tanpa img) + log/screenshot BEFORE.
- [x] **T2 implement** hanya query `produkPiutang` di `apps/web/src/routes/reports-daily.tsx`
      (select schema-akurat + join `products(nama,foto_paths)` + `moneyMultiply`; nol
      perubahan lain); CI T2 4/4 hijau; bundle staging baru dicatat.
- [x] **T3 GREEN**: `tests/f-dev1-fix.spec.ts` GS-F0–GS-F4 **GREEN** vs bundle staging
      pasca-fix; verifikasi read-only real staging: 0 HTTP 400 `order_items` + produk tampil;
      regresi `probe-guard-publik-m1x` **10/10** + `smoke-tahap-c-ringan` **18/18**; bukti
      `green-run/`, `retest-results.json` (kanonik `stamp`/`shotDir`/`results[]`), screenshots
      HP 390×844 + desktop 1366×900 tab Piutang & UMP (PII masked), `staging/hasil-staging.json`
      (CI run, bundle hash, Worker Version ID, rollback).
- [x] **Gates**: `pnpm lint` 0 error (9 warning pre-existing), `pnpm typecheck`, `pnpm test`
      **548 passed (76 file)**, `pnpm build`, `pnpm check:mojibake` hijau; pgTAP **Files=32,
      Tests=942** tetap (nol DB/migrasi); Vitest tidak berubah.
- [x] **CI staging 4/4 hijau** tiap commit (quality, db-tests, db-migrate-staging, deploy-staging);
      provenance dicatat di `staging/hasil-staging.json`.
- [x] **Evidence lengkap** `docs/evidence/f-dev1-fix/`: `README.md`, `red-run/`, `green-run/`,
      `staging/`, `screenshots/`, `retest-results.json`, `review.json` (MERGE), `verify-manual-founder.md`
      (checklist HP incognito + reload ×2; verify founder wajib sebelum production gate T5).
- [x] **`/ecc-review` = MERGE**: nol temuan blokir; `git diff --name-only` hanya
      `reports-daily.tsx` (query), `tests/f-dev1-fix.spec.ts`, evidence, plan, docs penutup;
      nol file LOCKED; nol secret/PII.
- [x] **Docs penutup staging**: plan `[x]`, `AGENTS.md` status F-DEV1 fix staging,
      `LESSONS-LEARNED.md` **#145** append-only; nol edit `docs/SSOT`/desain.
- [x] **T5 production terpisah**: verify manual founder HP (incognito + reload ×2) → ACC
      eksplisit → `production.yml` → smoke produksi 0 console 400 + produk/foto/total tampil
      → tag **`f-dev1-fix-production-v1` SEBELUM docs penutup produksi (#75)**; evidence
      `produksi/`; Go-Publish tetap gate Track D. **Tidak dieksekusi sebelum ACC T5.**

## 6. Risiko + mitigasi + rollback, dan BACKLOG

| Risiko | Mitigasi |
|---|---|
| Perhitungan BIGINT salah (`qty × harga_satuan`) | Wajib gunakan `moneyMultiply` dari `money.ts` (sudah teruji); `harga_satuan`/`qty` BIGINT/number; dilarang `Number()` pada uang; assert GS-F3 `225000n`/`Rp225.000`; edge qty 1 valid. |
| Join `products` gagal / `product_id` kosong / embed null | Schema `order_items.product_id` NOT NULL FK RESTRICT; kode tetap nullable-safe: `row.products?.nama ??"` → `"Produk"`, `foto_paths?.[0] ?? null`; GS-F4b null graceful; tidak crash bila produk/foto tidak ada. |
| Type check gagal | TypeScript strict; tipe baris eksplisit sesuai schema; `supabase` query select string valid; **tidak ada** `gen types` (schema tidak berubah). |
| Scope creep (tambah kolom/migrasi/RPC/pindah hook) | STOP CONDITION: hanya baris 102–127 query `produkPiutang` di `reports-daily.tsx`; butuh migrasi/RPC/jurnal/RLS/shared/component → BERHENTI, tanya founder; review `git diff --name-only` vs area LOCKED. |
| Mock route intercept tidak setia PostgREST (menutupi bug) | Mock `order_items` meniru kontrak: select invalid (`nama_produk`/`subtotal`) → 400 42703; response valid **tanpa** key invalid; ditambah verifikasi read-only real staging T3 (0 HTTP 400, produk tampil nyata); baseline RED dibuktikan dulu. |
| Cache PWA/CF edge menyajikan bundle lama (#96/#124/#140) | Cache-buster query `?b=Date.now()`; unregister SW/hapus cache di awal spec; verify hash bundle GS-F0 (`SMOKE_EXPECT_BUNDLE` terverifikasi HTTP); sesi staging fresh via `scripts/smoke-sesi.mjs`. |
| Fixture/route mock bocor PII atau secret | Fixture sintetis (`Maya Uji`, telepon uji, order sintetis); screenshot hanya fixture sintetis/test UI; log tanpa token/secret; scan evidence sebelum commit; Push Protection disanitasi. |
| T1 tidak sengaja dijalankan vs bundle pasca-fix (RED-overtake) | GS-F0 cek hash throw bila mismatch; T1 dijalankan & diarsipkan sebelum T2 di-push; bundle pra-fix staging live dicek HTTP saat T1. |

**Rollback:** aplikasi hanya 1 file (`reports-daily.tsx` query) — `git revert` commit T2
mengembalikan perilaku sebelumnya (bug 400 kembali, fitur lain tidak terpengaruh); evidence/
docs reversible via revert T3/T4. Tidak ada perubahan DB/migrasi → **tidak ada rollback
database**; Worker staging rollback baseline dicatat di `staging/hasil-staging.json`
(verify T1; expected bundle `index-C0Oasgmv.js`, Worker `50556b7e-4bf9-40e5-a9eb-380d0caa95d2`
dari CI `50097414430 @ 87300b8`, diverifikasi ulang saat T1/T3). Production deploy T5
memakai rollback target produce tercatat di evidence produksi.

### BACKLOG (di luar scope sesi ini — dicatat, tidak dikerjakan)

- Suite basi lain (`order-stitch-smoke`, `legal-smoke`, `ui-quickwins-smoke`, `profil-smoke`,
  `qris-smoke`, `launch-gate-smoke`, `m8-sisa-smoke`, `g8f2-sweep.spec`) tetap backlog
  refresh terpisah (ACC Q1 lane aman sebelumnya).
- Sinkronisasi desain lokal `design/stitch/katalog_produk_publik/code.html` (footer pasca-G8i)
  = backlog docs-only terpisah; dilarang edit desain di lane ini.
- Fixture `tests/gap-visual-kritis.spec.ts` mock `order_items` masih memuat kolom invalid
  `nama_produk`/`subtotal` (historis; menutupi F-DEV1 di suite itu) — usul rapikan saat
  refresh suite terkait (bukan scope sesi ini; jangan edit file itu di lane F-DEV1).
- Fase 6 Pusat Notifikasi + Template WA & Fase 7 Work Mode = BACKLOG C (ACC 17 Des 2026;
  butuh amendemen blueprint v2.9 + ACC).
- Lain-lain backlog existing: `katalog-icons.test.ts` cakupan 1 file; F-DEV1 related
  tidak ada lagi setelah fix; Go-Publish gate Track D terpisah.

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **Import & argumen `moneyMultiply`:** brief T2 mencontohkan `@/lib/money` (file tidak ada) dan urutan `(qty, harga_satuan)`; implementasi memakai `@gerailo/shared` (existing) dan `moneyMultiply(row.harga_satuan ?? "0", row.qty)` sesuai signature `money.ts` (amount, quantity) — sesuai plan; nol file shared/`money.ts` disentuh.
- **Real staging fixture tanpa foto:** produk pada order piutang staging `TEST-UI` memiliki `foto_paths` kosong → `imageCount=0` fallback ikon graceful; bukti foto tampil berasal dari fixture Siti GS-F4 (join `products(foto_paths)` + storage mock PNG naturalWidth=1).
- **T3 docs deploy:** Worker Version ID staging berubah `ddb9c3b1-3268-41ad-9fea-d752ab113f83` → `9d8b5c43-dd30-4723-a78b-0c5e6f171f81` pada deploy docs T3 dengan bundle sama `index-BE65o9jS.js` (perilaku wrangler; pola #133/#134).
- **Verify manual founder:** agent-assist incognito viewport 390×844 + reload ×2 (3 run identik) hijau; verify founder HP fisik + ACC production T5 tetap gate terpisah.

## Review (diisi setelah `/ecc-review`)

- **Verdict: MERGE (18 Des 2026; `docs/evidence/f-dev1-fix/review.json` CEK1–CEK10; nol temuan blokir).** Scope bug fix only `apps/web/src/routes/reports-daily.tsx` query `produkPiutang` (+5/-4) + test/evidence/docs; RED T1 (36fc4a1) vs `index-C0Oasgmv.js` → GREEN T3 (86e8d8b) 5/5 vs `index-BE65o9jS.js`; real staging read-only 0 console 400 + 77/77 info produk; regresi guard 10/10 + smoke ringan 18/18; CI T1–T3 4/4; angka kanonik Vitest 548/76 · pgTAP 32/942 tetap; nol edit area LOCKED; T5 production terpisah menunggu verify founder HP + ACC.
