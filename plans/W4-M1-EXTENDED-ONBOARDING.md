# W4-M1-EXTENDED-ONBOARDING — Onboarding Cepat + Empty State Progressive + Contoh Order + OTP Polish

> Dibuat oleh /ecc-plan 15 Des 2026 · status: **DISETUJUI — E1–E11 SELESAI (REVIEW MERGE), E12 MENUNGGU GATE PRODUKSI**
> Prasyarat: GATE PREP ACC D1–D3 (Onboarding Cepat dibangun, migrasi+RPC boleh, persistensi DB).
> SSoT visual: **folder lokal `design/stitch/` (15 Des)**; SSoT fungsional: `docs/SSOT/Gerailo_Blueprint.md` **v2.4** (repo), `docs/MODULES/M1-ONBOARDING.md`.

---

## 0. PERTENTANGAN DRAFT TARGET vs REPO (WAJIB DIBACA SEBELUM ACC)

Draft yang dikirim memuat beberapa asumsi yang **tidak cocok** dengan dokumen/skema/lokal design 15 Des. Plan ini memakai **usulan resolusi** di kolom kanan; ACC GATE PLAN = menyetujui resolusi ini. Bila founder menolak salah satu, plan direvisi & ACC ulang.

| # | Klaim draft | Fakta repo | Usulan resolusi (dipakai plan ini) |
|---|---|---|---|
| **C1** | "Onboarding Cepat 30 Detik = **3 langkah wizard** (Nama/Jenis → Metode Bayar → Identitas Toko)" | `design/stitch/onboarding_cepat_30_detik/code.html` (15 Des) = **SATU LAYAR** "Setup Cepat 30 Detik": Nama Usaha/Toko + preview link toko, Nomor WhatsApp Bisnis (+62), "3. Apa yang Anda jalankan?" (Jual Produk / Jasa & Proyek / Keduanya), checkbox "Isi contoh order & produk awal", CTA "Buat Toko & Mulai Sekarang", tombol "Lewati dulu", footer "Gratis selamanya untuk mulai • Tanpa kartu kredit". **Tidak ada wizard 3 langkah di folder lokal** (node ID MCP live tidak diakses — ruling "folder lokal = SSoT visual"). | **Ikuti desain lokal 1 layar** (`/onboarding-cepat`). Wizard 3 langkah dibatalkan **kecuali** founder menyetor aset local 3-langkah lebih dulu (→ PLAN direvisi). |
| **C2** | Mode "Jual Produk / Jasa & Proyek / Keduanya" | `STITCH-DESIGN.md`: Work Mode §5.2 = **BACKLOG C**; blueprint repo = **v2.4** (bukan v2.6). `businesses.jenis` enum teks: makanan/fashion/kerajinan/lainnya (tanpa ADR baru). | **Potong "Jasa & Proyek" & "Keduanya"** (stop condition FITUR-BARU). Tampilkan hanya kartu **"Jual Produk"** (terpilih default); `jenis` disimpan `'lainnya'` (dapat diubah di Pengaturan → Profil usaha). |
| **C3** | Step 2 Metode Bayar **checkbox multi** (COD/Transfer/QRIS) | `docs/DATA-MODEL.md:12,166`: `businesses.metode_bayar` = **text tunggal** CHECK enum; multi hanya di `orders.metode_bayar` (0004). Desain lokal juga tidak menanyakan metode bayar. | **Potong step metode bayar multi.** `create_business` memakai default `p_metode_bayar='TRANSFER'`; ubah di Pengaturan. |
| **C4** | RPC `create_sample_order` draft: `INSERT orders (nama_pelanggan, total, sudah_dibayar, onboarding_selesai…)`, `INSERT products (harga_beli, varian)`, `DELETE FROM orders WHERE nomor LIKE 'TEST-%'`, `record_stock_move(p_business_id, …)`, `post_journal(p_business_id, 'PENJUALAN_TUNAI', …)` | **Tidak cocok skema & melanggar rails**: kolom fiktif (orders tak punya nama_pelanggan/total/sudah_dibayar/onboarding_selesai — customer di tabel `customers`, total dihitung; products tak punya `harga_beli/varian`; order_items tak punya nama_produk/subtotal/foto_paths/varian); `orders.metode_bayar` = text[]; `record_stock_move(p_product_id,p_type,p_qty,p_unit_price,p_reason,p_order_id)`; `post_journal` 7-arg & **dilarang INSERT jurnal di luar RPC** (HARD #1); **DELETE orders tertutup** karena jurnal immutable + FK RESTRICT (LESSONS #99-6; UX 1 Des: hapus pesanan tidak diizinkan); desain menulis "(bisa dihapus)". | **RPC `create_sample_order()` TANPA parameter** (business dari `auth.uid()` — IDOR by construction, pola `trial_start` #98): pakai **RPC existing** `create_product` + `create_manual_order` → membuat **order `DRAFT`** nomor `SAMPLE-001`, **tanpa jurnal/stok/payment** (tidak mengotori laporan/ledger). **Idempoten**: bila order sample sudah ada → kembalikan id-nya (tanpa DELETE). Tambah `hapus_sample_order()` yang **hanya** menghapus order sample berstatus `DRAFT` & tanpa payment/jurnal/stock movement (memenuhi "bisa dihapus" tanpa melanggar jurnal immutable). **Alternatif** (order SELESAI berjurnal via `confirm_order→mark_ready→ship_order→record_cod_payment`): butuh ACC eksplisit — tidak bisa dihapus & memengaruhi omzet/HPP/stok. |
| **C5** | E8: post-verify redirect ke "step yang sesuai (1/2/3)" | M1 base (baru selesai) memakai `/onboarding` lama (wizard profil→produk→identitas→demo) & `tujuanSetelahMasuk` → `/onboarding`. | Tambah rute **`/onboarding-cepat`**; **post-verify & `tujuanSetelahMasuk`** mengarah ke `/onboarding-cepat` bila belum `onboarding_selesai`. `/onboarding` lama **tetap** (tidak dihapus, untuk "Lewati dulu" / fallback); unit test G3 + smoke GS-M1-12 diperbarui. |
| **C6** | `onboarding_step` (0–3) untuk wizard 3 langkah + "set step 1/2/3" di `lib/auth-redirect.ts` | Desain 1 layar tidak punya 3 step; ACC D3 = DB persistence. | Tetap buat kolom `businesses.onboarding_step smallint not null default 0 check (0..3)` + RPC `set_onboarding_step(p_business_id uuid, p_step smallint)` (SECURITY DEFINER, guard owner, REVOKE public/anon/service_role, grant authenticated). Untuk 1 layar: nilai `0` (belum) → `3` (selesai) via RPC; nilai 1–2 disiapkan untuk wizard lama/backlog. |
| **C7** | "Lewati dulu" (desain) tidak dijelaskan | Tombol ada di header desain onboarding cepat. User tanpa bisnis yang "lewati" akan loop di Beranda (`!business → /onboarding`). | **"Lewati dulu" → arahkan ke `/onboarding` (wizard lama)** — tidak membuat data karangan. (Bila founder mau lain → putuskan di gate.) |
| **C8** | E9: Empty state progressive persist `localStorage` + `businesses.onboarding_step` | ACC D3: DB = single source of truth; `onboarding_step` milik wizard. Desain `empty_state_toko_baru` hanya menampilkan step 1 highlight statis (angka 1 `bg-primary-container text-on-primary`, item 1 `border-primary/20`, item 2/3 muted) — tidak ada ceklis hijau/progresif. | **Progress dihitung dari DB** (tanpa localStorage): langkah 1 selesai = ada ≥1 produk aktif; langkah 2 selesai = ada ≥1 order (non-sample); langkah 3 selesai = `store_profiles` punya slug & `katalog_aktif=true`. Ceklis hijau `CheckCircle2` `text-status-success`. Urutan & teks tetap desain (tanpa "Layanan"). |
| **C9** | DoD: "pgTAP 29/879 **tetap** (migrasi + RPC test baru)" | Kontradiksi: migrasi + file test baru **menaikkan** angka kanonik (HARD #5). Blueprint disebut v2.6 (repo **v2.4**). `packages/supabase/src/rpc.ts` **tidak ada**; path types = `packages/supabase/types/db.ts` (CI cek drift `gen types --local`). Golden matrix draft punya nomor ganda (G14/G15). | Target pgTAP baru **Files=31** (29+2 file test), jumlah Tests exact dicatat dari CI hijau terakhir & LESSONS (#126). Klien tetap `supabase.rpc(...)` (tanpa file baru); tipe dari `types/db.ts` (commit bersama migrasi, rules/03 §6). Penomoran golden dirapikan (lihat §3). |
| **C10** | Tag `m1-extended-production-v1` di DoD | M1 base belum produksi (menunggu **ACC teks marketing** + verify manual founder, LESSONS #125). Produksi hanya dari tag lolos CI + smoke + approval (rules/03). | Tag **hanya setelah** ACC teks marketing + verify founder + smoke staging/HP lulus; soak ≥2 hari sebelum checkpoint 19 Des (deploy paling lambat 16–17 Des — risiko waktu dicatat). |

---

## Tujuan sesi

Melengkapi layar M1 yang belum dibangun sesuai **desain lokal 15 Des**: (a) `/onboarding-cepat` 1 layar Setup Cepat 30 Detik (nama usaha + nomor WA + mode Jual Produk + checkbox contoh order + Buat Toko & Mulai Sekarang / Lewati dulu) yang membuat usaha via `create_business` (atomik COA+settings), menyimpan `store_profiles`, dan menandai `onboarding_selesai`; (b) **Empty State Progressive** di Beranda (checklist 3 langkah dengan highlight & ceklis hijau dihitung dari DB) + tombol **"Muat Contoh Order untuk Belajar"** via RPC `create_sample_order`; (c) **OTP Polish** kartu Promosi/Spam sesuai desain; plus migrasi `businesses.onboarding_step` & RPC `set_onboarding_step` / `create_sample_order` / `hapus_sample_order`.

**Kondisi staging setelah selesai**: OTP → (bila belum selesai) `/onboarding-cepat` → usaha tersimpan (COA seed via RPC) → bila checkbox dicentang, order contoh `DRAFT` bernomor `SAMPLE-001` muncul; Beranda menampilkan checklist progresif + tombol contoh order; OTP menampilkan kartu Promosi/Spam eksak desain.

## Konteks yang dibaca

- [x] AGENTS.md · [x] docs/MODULES/M1-ONBOARDING.md · [x] skills/m1-onboarding/SKILL.md
- [x] rules/00-iron-rules.md · [x] rules/01-accounting-safety.md · [x] rules/03-git-deploy-discipline.md
- [x] docs/DATA-MODEL.md · [x] docs/API-CONTRACTS.md · [x] docs/ACCOUNTING-RULES.md
- [x] docs/ROADMAP.md · [x] plans/TEMPLATE-PLAN.md · [x] sop/SWARM-DISCIPLINE.md · [x] LESSONS-LEARNED (#50–#125)
- [x] design/stitch/{onboarding_cepat_30_detik,empty_state_toko_baru,verifikasi_kode_otp_email}/code.html
- [x] packages/supabase/migrations/0001,0003,0004,0006,0014,0017,0026,0029 · tests/0029 · types/db.ts · .github/workflows/ci.yml

## Task berurutan (urutan beku — serial, 1 commit/task)

> Setiap task DB: **test MERAH (pgTAP) → migrasi → HIJAU**; `supabase gen types typescript --local --workdir packages > packages/supabase/types/db.ts` di commit yang **sama** dengan migrasi; sinkron `DATA-MODEL.md` + `API-CONTRACTS.md` di commit yang sama (LESSONS #98).

| # | Task | Jenis | File utama | Commit | Selesai |
|---|---|---|---|---|---|
| 1 | **E1 — 0030 `onboarding_step` + RPC `set_onboarding_step`** — kolom `businesses.onboarding_step smallint not null default 0 check between 0 and 3`; RPC `set_onboarding_step(p_business_id uuid, p_step smallint)` SECURITY DEFINER pin `search_path`, guard owner (`auth.uid()`), validasi step; REVOKE public/anon/service_role, GRANT execute authenticated; regenerate `types/db.ts`; update DATA-MODEL + API-CONTRACTS. | migrasi | `migrations/0030_onboarding_step.sql`, `types/db.ts`, docs | `M1x: E1 migrasi 0030 onboarding_step + RPC` | [x] |
| 2 | **E2 — pgTAP 0030** (ditulis MERAH dulu sebelum migrasi E1): kolom ada/default 0/check menolak 4 & −1; `set_onboarding_step` owner OK; non-owner/IDOR ditolak; step −1/4 ditolak; grant anon/service_role tidak bisa execute. | test DB | `packages/supabase/tests/0030_onboarding_step_test.sql` | `M1x: E2 pgTAP 0030` | [x] |
| 3 | **E3 — 0031 RPC sample order** — `create_sample_order()` TANPA parameter (business dari `auth.uid()` urut `created_at` pertama = usaha utama; tolak bila tak punya usaha): idempoten → cek order `nomor='SAMPLE-001'`; else `create_product` (nama `Contoh Produk`, harga 50000, stok_awal 0? lihat catatan) → `create_manual_order` (customer `Pelanggan Contoh` telp `6280000000001`, item `[{product_id, qty:1, harga_satuan:50000}]`, ongkir 0, dp 0, metode `['COD']`) → PATCH nomor? (nomor `ORD-…` dibuat `create_manual_order`; ganti nomor ke `SAMPLE-001` via UPDATE di dalam fungsi — aman, DRAFT tanpa jurnal). Kembalikan `uuid` order. `hapus_sample_order()`: hapus HANYA order sample `DRAFT` milik pemanggil & **tidak** dirujuk `payments`/`journal_entries`/`stock_movements` (guard eksplisit; `order_items` cascade). REVOKE public/anon/service_role; GRANT authenticated; regenerate `types/db.ts`; update API-CONTRACTS + DATA-MODEL. | migrasi | `migrations/0031_create_sample_order.sql`, `types/db.ts`, docs | `M1x: E3 migrasi 0031 create_sample_order + hapus_sample_order` | [x] |
| 4 | **E4 — pgTAP 0031** (MERAH dulu): `create_sample_order` membuat 1 order `DRAFT` `SAMPLE-001` + 1 item + customer + produk sample; **0 baris** `journal_entries`/`journal_lines`/`payments`/`stock_movements`; panggil 2× idempoten (order sama, tidak dobel); pemanggil tanpa usaha ditolak; tak bisa insert ke usaha orang lain (IDOR); `hapus_sample_order` menghapus sample DRAFT + items; menolak non-sample; menolak bila sudah ada payment/jurnal (simulasi lewat status/payment); grant anon/service_role dicabut. | test DB | `packages/supabase/tests/0031_create_sample_order_test.sql` | `M1x: E4 pgTAP 0031` | [x] |
| 5 | **E5 — Schema/helper shared onboarding cepat** — `onboardingCepatSchema` (nama usaha 1–120, nomor WA wajib format Indonesia → normalisasi 62, mode `'produk'` enum tunggal, isiContoh boolean), `slugDariNama()` (lowercase, non-alfanumerik→'-', maks 48, fallback `toko-<acak>`; sesuai CHECK 0017 `^[a-z0-9][a-z0-9-]{1,48}$`), `langkahChecklistProgresif({adaProduk, adaOrder, katalogAktif})` pure fn. File test G8/G9 ditulis MERAH dulu. | logika UI | `packages/shared/src/schemas/onboarding-cepat.ts` (+test), export `schemas/index.ts`, `apps/web/src/lib/onboarding-progress.ts` (+test) | `M1x: E5 schema + helper onboarding cepat & progres checklist` | [x] |
| 6 | **E6 — Halaman `/onboarding-cepat` (desain lokal)** — `AuthLayout`-style header (Lewati dulu), badge "Setup Cepat • Cuma 30 Detik", h1 "Siapkan Toko WhatsApp Anda", card Nama Usaha + preview `Link toko: gerailo.com/toko/<slug>` + check_circle, input Nomor WhatsApp Bisnis (+62, prefix), card "Apa yang Anda jalankan?" **hanya kartu "Jual Produk"** (Q2), checkbox "Isi contoh order & produk awal" (tidak pre-checked; teks desain), CTA "Buat Toko & Mulai Sekarang" (h-12), footer "Gratis selamanya untuk mulai • Tanpa kartu kredit" (`// FOUNDER-REVIEW`). Submit: validasi schema → `create_business(nama,'lainnya','TRANSFER')` → `store_profiles` upsert (nama_toko=nama, kontak=nomor WA, slug) → `pdpr_consent_at` best-effort → `trial_start()` → `set_onboarding_step(id,3)` + `onboarding_selesai=true` → bila checkbox: `create_sample_order()` → `navigate("/")`. "Lewati dulu" → `/onboarding`. Route baru di `main.tsx`. | UI + wiring | `apps/web/src/routes/auth-onboarding-cepat.tsx` (baru), `main.tsx` | `M1x: E6 layar onboarding cepat 30 detik` | [x] |
| 7 | **E7 — Wiring redirect OTP/guard ke `/onboarding-cepat`** — `lib/auth-redirect.ts` `tujuanSetelahMasuk` mengembalikan `/onboarding-cepat` untuk belum punya usaha / belum selesai; `auth-verify.tsx` setelah verify: bila belum selesai → `/onboarding-cepat` (cek businesses via query/refetch), else `/`; `auth.tsx` redirect sesi memakai helper (update unit G3 + smoke GS-M1-12). | logika UI | `apps/web/src/lib/auth-redirect.ts` (+test), `routes/auth-verify.tsx`, `routes/auth.tsx` | `M1x: E7 redirect post-OTP ke onboarding cepat` | [x] |
| 8 | **E8 — Empty State Progressive + tombol "Muat Contoh Order"** — pecah checklist ke `components/auth/empty-state-checklist.tsx`; progress dari DB (C8); step aktif highlight (lingkaran nomor `bg-primary-container text-on-primary`, item `border-primary/20`), step selesai ceklis `CheckCircle2 text-status-success`, step berikut muted; tombol `sample-order-button.tsx` (`bg-secondary-container text-primary`, ikon `Sparkles data-icon="auto_awesome"`, teks "Muat Contoh Order untuk Belajar") → `supabase.rpc("create_sample_order")` → invalidate `orders` → tampilkan toast/pesan sukses (state React, bukan `textContent=`) → refetch menampilkan order sample; tombol hapus contoh (opsional, `hapus_sample_order`) hanya saat order sample ada. `home.tsx` pakai komponen. | UI + wiring | `components/auth/empty-state-checklist.tsx`, `components/auth/sample-order-button.tsx`, `routes/home.tsx` | `M1x: E8 empty state progressive + muat contoh order` | [x] |
| 9 | **E9 — OTP Polish kartu Promosi/Spam** — ganti teks info OTP dengan kartu eksak desain: `p-3 rounded-xl bg-background border border-border flex items-start gap-2 text-[11px] text-text-secondary leading-relaxed`, ikon `Info` Lucide `data-icon="info"` `text-primary`, teks "Jika belum terlihat di kotak masuk utama, cek folder <strong>Promosi</strong> atau <strong>Spam</strong> Anda."; pisahkan baris resend (border-t). | UI | `routes/auth-verify.tsx` | `M1x: E9 OTP polish kartu promosi spam` | [x] |
| 10 | **E10 — Smoke extended Playwright + script + RED** — `tests/m1-extended-smoke.spec.ts` (GS-E1…EF, computed + alur RPC contoh order pada bisnis TEST- + cleanup `hapus_sample_order`), dijalankan **MERAH vs bundle pra-sesi** (`index-R8-MHMBy.js`) sebelum push UI; `scripts/smoke-auth-extended.mjs`; update `tests/m1-auth-smoke.spec.ts` bila rute redirect berubah. | test/smoke | `tests/m1-extended-smoke.spec.ts`, `scripts/smoke-auth-extended.mjs`, `tests/m1-auth-smoke.spec.ts` | `M1x: E10 smoke extended (RED→GREEN)` | [x] |
| 11 | **E11 — Review + Docs + Evidence** — `/ecc-review` CEK1–CEK15; `docs/evidence/m1/extended/` (red-run, after PNG HP+desktop, retest-results.json kanonik, review.json); update AGENTS + LESSONS (#126) + plan `[x]`/deviasi; **pgTAP kanonik baru dicatat dari log CI** (Files=31, Tests exact); DATA-MODEL/API-CONTRACTS sinkron. | review/docs | evidence, docs, plans | `M1x: E11 review docs evidence` | [x] |
| 12 | **E12 — Device test + tag produksi (gate terpisah)** — founder-manual HP (`e8c955c3`): OTP nyata → Onboarding Cepat → Empty State progressive → Contoh Order; setelah **ACC teks marketing M1 base** + verify: tag `m1-extended-production-v1` → `production.yml` (approval founder) → catat bundle/Worker/rollback; soak ≥2 hari. | ops/device | `docs/evidence/m1/extended/device-*.png`, tag | `M1x: E12 device test + tag produksi` | [ ] |

> Urutan beku; satu task satu commit. Migrasi = penulis tunggal serial (agent ini). **Nol migrasi lain** di luar 0030/0031 (stop condition).

## Golden test matrix (WAJIB — ditetapkan di fase ini)

Regresi M1 base: **G1–G7 tetap dipertahankan** (auth-schema, OTP helper, auth-redirect, ikon-guard detektor+scan, absensi Google) — `tujuanSetelahMasuk` diupdate ke `/onboarding-cepat` (G3).

| # | Test | Fixture (sumber docs/desain) | Assert | RED proof | File |
|---|---|---|---|---|---|
| G8 | Schema onboarding cepat | `design/stitch/onboarding_cepat_30_detik/code.html`; CHECK slug 0017:20-21; `M1-ONBOARDING.md` | nama kosong/`>120` ditolak; nomor WA `0812-…`/`+62 812…`/`812…` dinormalisasi `628…`; nomor pendek ditolak; mode hanya `'produk'`; `isiContoh` boolean; `slugDariNama("Dapur Bu Rena!")` → `dapur-bu-rena` sesuai regex; nama simbol-only → fallback `toko-…` | modul `onboarding-cepat` belum ada ⇒ `Cannot find module` / assertion gagal | `packages/shared/src/schemas/onboarding-cepat.test.ts` |
| G9 | Progres checklist empty state | `M1-ONBOARDING.md`, `docs/DATA-MODEL.md` (produk/orders/store_profiles), C8 | `{adaProduk:false,adaOrder:false,katalogAktif:false}` → step aktif 1; `{adaProduk:true}` → step 1 selesai + aktif 2; `{adaProduk:true,adaOrder:true}` → aktif 3; semua true → semua selesai (aktif null) | helper `onboarding-progress` belum ada | `apps/web/src/lib/onboarding-progress.test.ts` |
| G10 | Redirect tujuan setelah masuk (update) | M1-ONBOARDING.md:14; C5 | `tujuanSetelahMasuk({false,false})==='/onboarding-cepat'`; `{true,false}==='/onboarding-cepat'`; `{true,true}==='/'` | ubah helper → test lama (`/onboarding`) MERAH dulu | `apps/web/src/lib/auth-redirect.test.ts` |
| T1 | pgTAP 0030 kolom | DATA-MODEL + ACC D3 | `information_schema.columns` ada `onboarding_step`, type smallint, not null, default 0; CHECK menolak 4 & −1 (`23514`); baris existing = 0 | file test ditulis sebelum migrasi → `function/column does not exist` / test gagal | `packages/supabase/tests/0030_onboarding_step_test.sql` |
| T2 | pgTAP 0030 RPC/RLS | pola `trial_start` #98, grant #74/#89 | `set_onboarding_step` owner → value berubah; non-owner (JWT user lain) ditolak; step 4 ditolak; anon & service_role tidak punya grant execute | test ditulis sebelum RPC ada → `42883` | `packages/supabase/tests/0030_onboarding_step_test.sql` |
| T3 | pgTAP 0031 sample order | C4; pola order M4 (#111) | `create_sample_order()` → 1 order `DRAFT` nomor `SAMPLE-001` + 1 `order_items` qty 1 harga 50000 + customer + produk sample; **count `journal_entries`=0, `journal_lines`=0, `payments`=0, `stock_movements`=0**; panggil 2× → jumlah order sample tetap 1 (idempoten); pemanggil tanpa usaha → error | test ditulis sebelum RPC ada → `42883` | `packages/supabase/tests/0031_create_sample_order_test.sql` |
| T4 | pgTAP 0031 IDOR & hapus | C4; HARD #1 jurnal immutable | user B tidak bisa membuat/menghapus sample di usaha user A; `hapus_sample_order` menghapus order sample DRAFT + items (count 0); menolak hapus order non-sample; menolak bila ada `payments`/`journal_entries`/`stock_movements` terkait; anon/service_role tidak bisa execute | test ditulis sebelum RPC | `packages/supabase/tests/0031_create_sample_order_test.sql` |
| GS-E1 | Onboarding cepat — layout & field | `onboarding_cepat_30_detik/code.html` | badge "Setup Cepat • Cuma 30 Detik"; h1 "Siapkan Toko WhatsApp Anda"; input Nama Usaha `h-12 rounded-xl`; teks `Link toko:` + `gerailo.com/toko/`; input WA prefix `+62`; kartu "Jual Produk"; checkbox contoh order `checked=false`; CTA "Buat Toko & Mulai Sekarang" `h-12`; tombol "Lewati dulu" | smoke dijalankan vs bundle pra-sesi `index-R8-MHMBy.js` → rute `/onboarding-cepat` belum ada (404) ⇒ FAIL | `tests/m1-extended-smoke.spec.ts` |
| GS-E2 | Absensi Work Mode di onboarding | C2; blueprint §5.2 backlog | 0 teks "Jasa & Proyek", 0 teks "Kedua", 0 teks "Layanan"; hanya 1 kartu mode ("Jual Produk") | guard dijalankan setelah GS-E1 | `tests/m1-extended-smoke.spec.ts` |
| GS-E3 | Empty state progressive (highlight) | `empty_state_toko_baru/code.html` + C8 | step 1: lingkaran nomor `backgroundColor rgb(15, 118, 110)` (`bg-primary-container`) + color `rgb(255,255,255)`; item 1 border `rgba` primary; step 2/3 lingkaran muted (`border`); step selesai menampilkan `[data-icon='check_circle']` `color rgb(21, 128, 61)` (disimulasikan via intercept REST: produk/orders non-empty) | bundle pra-sesi tidak punya `[data-m1='empty-checklist']` versi progressive (atribut baru) | `tests/m1-extended-smoke.spec.ts` |
| GS-E4 | Tombol Muat Contoh Order | `empty_state_toko_baru/code.html` | teks "Muat Contoh Order untuk Belajar"; bg `rgb(189, 236, 226)` (#bdece2 secondary-container), color `rgb(0, 92, 85)`; ikon Lucide `[data-icon='auto_awesome']`; klik (bisnis TEST-, sesi smoke) → panggilan RPC sukses → pesan sukses tampil → order `SAMPLE-001` muncul di daftar → cleanup `hapus_sample_order` | tombol belum ada di bundle pra-sesi | `tests/m1-extended-smoke.spec.ts` |
| GS-E5 | OTP Promosi/Spam card | `verifikasi_kode_otp_email/code.html` | kartu `borderRadius 12px` (rounded-xl), `backgroundColor rgb(247, 248, 250)` (bg-background), border `rgb(230, 233, 237)`, ikon `[data-icon='info']` color primary, teks mengandung **Promosi** & **Spam** (bold), font-size 11px | bundle pra-sesi menampilkan teks info lama tanpa kartu | `tests/m1-extended-smoke.spec.ts` |
| GS-E6 | Alur buat toko + sample + redirect | desain + C4/C5 | (anon butuh sesi smoke) `/onboarding-cepat` submit nama "TEST-…" → RPC sukses → `/`; tidak disarankan pada bisnis existing (guard: bila sudah punya bisnis, buka `/onboarding-cepat` → redirect `/`) | rute belum ada | `tests/m1-extended-smoke.spec.ts` |
| GS-E7 | Regresi M1 base | `tests/m1-auth-smoke.spec.ts` | 72/72 assertion tetap PASS (dengan penyesuaian rute redirect G3/GS-M1-12 bila perlu) | — | `tests/m1-auth-smoke.spec.ts` |
| G-reg | Regresi ikon & consent | G2/G5/G6/G7 | ikon-guard global & absensi Google tetap 0 pelanggaran; consent gate CEK11 tetap | — | existing |

## Test pendukung (negatif & edge)

- **RLS/IDOR (pgTAP)**: user B memanggil `set_onboarding_step`, `create_sample_order`, `hapus_sample_order` → ditolak / tidak menyentuh usaha A; anon & service_role tidak punya grant execute (REVOKE).
- **Jurnal/akuntansi**: `create_sample_order` menghasilkan **0** `journal_entries/journal_lines/payments/stock_movements` (order DRAFT) — membuktikan tidak ada posting liar (HARD #1); `hapus_sample_order` menolak bila ada payment/jurnal terkait.
- **Edge**: nama usaha kosong/simbol; nomor WA `08xx`, `+62`, `8xx`, terlalu pendek; slug bentrok (tambah suffix `-<acak>`); double-click submit (tombol disabled saat busy); buka `/onboarding-cepat` saat sudah punya bisnis → redirect `/`; "Lewati dulu" → `/onboarding`; `create_sample_order` 2×.
- **Regresi**: `components/ui/input.tsx` (11 pemakai) tidak diubah ulang selain bila perlu (hindari perubahan baru); smoke M1 base 72/72.

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| **Lane Suci — DB/Migrasi/RPC** (penulis tunggal) | agent ini | `packages/supabase/migrations/0030*.sql`, `0031*.sql`, `packages/supabase/tests/003*.sql`, `packages/supabase/types/db.ts` | **SERIAL wajib** (satu penulis, migrasi→types→pgTAP) | ACC per migrasi (plan ini) + CI |
| **Lane Suci — Kode UI/Auth** | agent ini | `packages/shared/src/schemas/onboarding-cepat.ts` (+test), `apps/web/src/lib/{onboarding-progress,auth-redirect}.ts` (+test), `apps/web/src/routes/{auth-verify,auth,auth-onboarding-cepat,home}.tsx`, `apps/web/src/components/auth/{empty-state-checklist,sample-order-button}.tsx`, `main.tsx` | **SERIAL** setelah DB hijau (bergantung RPC E1/E3) | golden MERAH → HIJAU |
| **Lane Aman — Test/Smoke** | agent ini (sub-langkah) | `tests/m1-extended-smoke.spec.ts`, `tests/m1-auth-smoke.spec.ts`, `scripts/smoke-auth-extended.mjs` | Boleh ditulis lebih dulu (test-first), dirujuk RED sebelum push UI | RED proof tercatat |
| **Lane Aman — Dokumentasi** | agent ini | `docs/evidence/m1/extended/**`, `plans/W4-M1-EXTENDED-ONBOARDING.md`, `docs/DATA-MODEL.md`, `docs/API-CONTRACTS.md` (commit sama migrasi), `docs/STITCH-DESIGN.md`, `AGENTS.md`, `LESSONS-LEARNED.md` | Paralel aman (tidak menulis kode/DB); docs data-model di commit migrasi | review |
| Jurnal/posting uang/RLS existing | — | **TIDAK disentuh** (`_post_payment`, `post_journal`, `money.ts`, `record_payment` tidak diubah) | — | — |

> Tidak ada shared-write antar-lane. Commit format `M1x: E<n> <task>`; satu part satu commit. Tag produksi (E12) = gate ops terpisah setelah ACC.

## Definition of Done

- [x] **Build/typecheck/lint/mojibake** hijau (`pnpm lint` 0 error, `pnpm typecheck`, `pnpm build`, `pnpm check:mojibake`).
- [x] **Vitest ≥ 530** — aktual **546 passed (76 file)** dari log CI `49457381898`.
- [x] **pgTAP kanonik BARU** dari log CI hijau terakhir: **Files=31, Tests=929** (879 + 20 + 30) — dicatat di LESSONS #126/#127 & AGENTS (HARD §5); `supabase gen types` drift CI hijau.
- [x] **Golden MERAH dulu**: pgTAP 0030/0031 gagal sebelum migrasi (`42883`/kolom belum ada); unit G8/G9/G10 gagal sebelum modul; smoke extended vs bundle pra-task gagal (per task e6/e7/e8/e9); log disimpan `docs/evidence/m1/extended/red-run/`.
- [x] **Smoke staging**: `tests/m1-extended-smoke.spec.ts` PASS (**88/88**, 16 test, `--workers=1`) + regresi `tests/m1-auth-smoke.spec.ts` **73/73** PASS; `scripts/smoke-auth-extended.mjs` **30/30** PASS.
- [x] **Data bersih**: smoke/script/probe tidak menulis data staging (route intercept/REST read-only; bisnis uji tidak diubah — pola #99-6).
- [ ] **Verify manual founder ≤24 jam**: HP incognito + reload ×2 — OTP nyata → `/onboarding-cepat` → buat toko → Beranda progressive → Muat Contoh Order → order `SAMPLE-001` muncul → (hapus contoh); bukti screenshot HP. **Menunggu E12** (device `e8c955c3`; reload CDP dulu #124).
- [x] **Review MERGE**: `/ecc-review` CEK1–CEK15 — verdict **MERGE** (`docs/evidence/m1/extended/review.json`, CEK6 memakai probe guard publik 10/10 + catatan basi katalog-smoke/g8-smoke pra-G8h).
- [ ] **Evidence** `docs/evidence/m1/extended/`: `red-run/`, `after/` (HP+desktop per layar), `retest-results.json` (format kanonik), `review.json` — **[x] bagian staging**; device founder pending E12.
- [ ] **Provenance**: CI run, commit, bundle staging, Worker Version ID, rollback; **tag `m1-extended-production-v1` SEBELUM docs (#75)** hanya setelah ACC teks marketing + verify + approval founder; soak ≥2 hari → checkpoint 19 Des. **Menunggu E12**.
- [x] **Dokumen**: DATA-MODEL + API-CONTRACTS (commit sama migrasi), STITCH-DESIGN (status onboarding cepat/empty state/OTP + mapping ikon), M1-ONBOARDING, AGENTS + LESSONS #126/#127.

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| **Kontradiksi desain (wizard 3 langkah vs 1 layar) / Work Mode** | Resolusi C1/C2/C3 di ACC GATE PLAN; golden test fixture dari `onboarding_cepat_30_detik/code.html` lokal; guard absensi Work Mode GS-E2 |
| **Sample order mengotori laporan/ledger atau melanggar jurnal immutable** | Usulan C4: order `DRAFT` tanpa jurnal/stok/payment via RPC existing (`create_product` + `create_manual_order`); `hapus_sample_order` hanya DRAFT sample tanpa jejak akuntansi; test pgTAP T3/T4 membuktikan 0 jurnal/stock & guard hapus |
| **DELETE orders terblokir FK/jurnal (bila founder pilih SELESAI)** | Stop: jangan pakai alternatif SELESAI tanpa ACC eksplisit; catat di gate |
| **RPC IDOR / grant bocor** | RPC tanpa parameter `p_business_id` (business dari `auth.uid()`), atau guard owner eksplisit untuk `set_onboarding_step(p_business_id)`; REVOKE public/anon/service_role + GRANT authenticated; pgTAP T2/T4 negatif lintas user |
| **Angka pgTAP basi / kontradiksi DoD** | Catat angka baru dari log CI di LESSONS #126 & AGENTS (HARD #5); JANGAN klaim "29/879 tetap" setelah 0030/0031 |
| **Loop redirect pengguna lama** | `tujuanSetelahMasuk` + `onboarding_selesai`; "Lewati dulu" → `/onboarding` lama (C7); bisnis dengan onboarding_selesai=true → `/`; guard `/onboarding-cepat` bila sudah punya bisnis → `/` |
| **Regresi M1 base (72 assertion smoke) & 11 pemakai Input** | Update hanya test yang terdampak rute redirect (G3/GS-M1-12) dengan alasan; `input.tsx` tidak diubah di cycle ini |
| **Device cache PWA (#124)** | Device test wajib reload via raw CDP dulu + incognito/refresh ×2 |
| **Waktu soak vs checkpoint 19 Des** | Deploy produksi paling lambat 16–17 Des; bila ACC teks marketing/verify tertunda → extended tetap staging, soak diputuskan founder |
| **Teks marketing belum di-ACC** | Tetap `// FOUNDER-REVIEW`; tidak masuk produksi sebelum ACC tertulis (LESSONS #125) |

## Rollback

- DB: forward-only. Bila 0030/0031 bermasalah di staging: **disable UI** (feature tidak dipakai) + migrasi koreksi forward-only (DROP RPC / DEFAULT kolom). Jangan down-migration (rules/03).
- UI: `git revert` per commit; staging redeploy CI otomatis. Worker tidak disentuh.
- Produksi: rollback Worker via `wrangler versions rollback` (catat Version ID sebelum/sesudah); kolom `onboarding_step` nullable-safe (default 0) & RPC additive sehingga tidak merusak klien lama.

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **Regroup E1/E2 sesuai ACC founder 15 Des**: E1 = migrasi `0030` + `0031` (+types+docs) dalam satu commit; E2 = pgTAP `0030` + `0031`. Baris E3/E4 di tabel atas dianggap tercakup (superseded).
- **Nilai `onboarding_step` = 0..2** (ACC founder: 0=belum, 1=cepat selesai, 2=legacy selesai), bukan 0..3. RPC `set_onboarding_step(p_business_id uuid, p_step integer)` — parameter **integer** (bukan smallint) karena literal integer dari SQL/PostgREST tidak resolve ke parameter smallint; kolom tetap smallint.
- **E1–E2 selesai staging**: CI `49432710671` @ `118e351` 4/4 (quality, db-tests, db-migrate-staging, deploy-staging); **kanonik pgTAP baru `Files=31, Tests=929`** (879 + 20 + 30); staging Worker `789e077f-40d0-4d9d-9d3b-bb41ee55a299`, bundle tetap `index-R8-MHMBy.js`; `types/db.ts` drift check hijau.
- **Validasi lokal**: Docker tidak tersedia → perilaku SQL diverifikasi via transaksi ROLLBACK `psql` ke staging (`VALIDASI-LOKAL-OK`), staging tidak berubah; RED probe lokal tersimpan `docs/evidence/m1/extended/red-run/e1-local-probe.txt`.
- **E5–E9**: schema/helper `onboarding-cepat` + `onboarding-progress` + `onboarding-redirect` (Vitest 546); `/onboarding-cepat` 1 layar (GS-E1..E7); E7 juga menyentuh `routes/onboarding.tsx` (legacy selesai → `set_onboarding_step(2)`) + `hooks/use-businesses.ts` (select `onboarding_step`); E8 teks step 1 "Tambah Produk Pertama" tanpa "Layanan" + unit test komponen tidak dibuat (Vitest node tanpa DOM — diuji Playwright GS-E10); E9 kartu info di atas baris resend (instruksi) vs desain, `align-items` Chrome `flow-start` diterima alias.
- **E10–E11**: smoke extended final 88/88 (16 test) + regresi M1 base 73/73 + `scripts/smoke-auth-extended.mjs` 30/30 + 8 PNG `after/`; E10 menambah `scripts/capture-m1-extended-after.mjs`; E11 menambah `scripts/probe-guard-publik-m1x.mjs` (probe read-only 10/10). **Temuan pra-existing**: `tests/katalog-smoke.spec.ts` (h1 "Katalog Produk" + footer trust + CTA "Pesan via WA" sejak G8h `2c3e3ce` 12 Des) & `tests/g8-smoke.spec.ts` (`data-badge-status` → `data-g8h="p3-badge"` sejak `52dea97` 11 Des) basi — bukan regresi M1 Extended (nol berkas terkait disentuh); tidak di-refresh di sesi ini (lane docs-only E11) → backlog test-refresh.

## Review (E11 — 15 Des 2026)

- **Verdict: `MERGE`** — `/ecc-review` CEK1–CEK15 lulus (`docs/evidence/m1/extended/review.json`); temuan F1–F15 non-blokir + F12 (teks marketing `FOUNDER-REVIEW`, blocker produksi — bukan staging).
- Bukti: CI `49457381898` @ `7596094` 4/4; staging bundle `index-DPBp0YpP.js`, Worker `969e39ef-ae02-481f-80f8-f455dde3b962`; pgTAP **31/929**, Vitest **546**; smoke extended **88/88**, regresi M1 base **73/73**, script mandiri **30/30**, probe guard publik **10/10**.
- **E12 belum dibuka**: menunggu ACC founder atas teks marketing (`// FOUNDER-REVIEW`) + verify manual founder device HP `e8c955c3` (reload CDP dulu #124) → tag `m1-extended-production-v1` SEBELUM commit docs penutup (#75) → `production.yml` (approval founder) → soak ≥2 hari sebelum checkpoint 19 Des.

## BACKLOG (temuan sesi ini di luar scope)

- **Work Mode / Jasa & Proyek / Keduanya** (§5.2 blueprint) — butuh amendemen blueprint + cycle terpisah.
- **Wizard 3 langkah (Nama/Jenis → Metode Bayar multi → Identitas)** — tidak ada aset lokal; bila founder setor desain → cycle terpisah (butuh keputusan kolom multi metode bayar/ADR).
- **Order contoh berstatus SELESAI berjurnal (T1–T4)** — butuh keputusan bisnis/akuntansi (memengaruhi laporan omzet/HPP/stok; tidak dapat dihapus).
- **Retire wizard `/onboarding` lama** — setelah onboarding cepat stabil; saat ini dipertahankan sebagai fallback "Lewati dulu".
- **Edit mode operasional (Produk/Jasa) di Pengaturan** — Work Mode backlog.
- **Progres checklist lintas perangkat tanpa query ulang** — derivasi DB sudah cross-device; caching lokal opsional nanti.
- **Notifikasi** (`pusat_notifikasi`) — backlog C.
- **Mapping rekening/`font-currency-body` tabular-nums** — backlog dari G8i/M1 base.
- **Refresh suite regresi `tests/katalog-smoke.spec.ts` (22 CEK) & `tests/g8-smoke.spec.ts` (CEK26)** ke desain G8h/G8i — basi sejak 11–12 Des (h1/footer/CTA katalog, badge piutang `data-g8h="p3-badge"`); guard publik sementara diverifikasi probe read-only 10/10; cycle test-maintenance terpisah.
- **Test unit komponen `sample-order-button` / `empty-state-checklist`** — perlu DOM/testing-library di Vitest web (saat ini node env; diuji Playwright).

---

## Ringkasan Plan

| Item | Detail |
|---|---|
| **Task** | **12** (E1–E12; E1/E3 migrasi+types+docs, E2/E4 pgTAP, E5 schema/helper, E6 onboarding cepat, E7 redirect, E8 empty state progressive + contoh order, E9 OTP polish, E10 smoke, E11 review/docs, E12 device+tag) |
| **Golden test** | **+14 baru** (G8–G10 unit, T1–T4 pgTAP, GS-E1…E7 smoke) + **regresi G1–G7 & 72 assertion M1 base** |
| **Migrasi** | `0030_onboarding_step.sql` (kolom + RPC `set_onboarding_step`), `0031_create_sample_order.sql` (RPC `create_sample_order`, `hapus_sample_order`); **tidak ada** tabel/enum/status baru; nol sentuhan `_post_payment`/`post_journal`/`money.ts` |
| **Lane** | Lane Suci serial (DB→UI, 1 penulis) · Lane Aman (test-first, docs/evidence) |
| **Test target** | Vitest **≥ 530**; pgTAP **Files=31** (Tests exact dari log CI; bukan "29/879 tetap") |
| **Basis visual** | `design/stitch/onboarding_cepat_30_detik/code.html` (1 layar!), `empty_state_toko_baru/code.html`, `verifikasi_kode_otp_email/code.html` + `index.css @theme` |
| **Produksi** | Tag `m1-extended-production-v1` **setelah** ACC teks marketing + verify founder + approval; soak ≥2 hari → checkpoint 19 Des |
| **Keputusan yang ikut di-ACC** | **C1** (1 layar, bukan wizard 3 langkah) · **C2** (potong Jasa & Proyek/Keduanya) · **C3** (potong metode bayar multi) · **C4** (sample order `DRAFT` tanpa jurnal via RPC existing + `hapus_sample_order`) · **C5/C6** (rute `/onboarding-cepat` + `onboarding_step`/RPC) · **C7** ("Lewati dulu" → `/onboarding`) · **C8** (progress dari DB) · **C9** (pgTAP naik, types/db.ts, blueprint v2.4) · **C10** (gate tag) |

**GATE PLAN: MENUNGGU ACC**

Berhenti di sini. Tidak ada kode/migrasi/dokumen keputusan yang ditulis selain draft plan ini. Mohon ACC atas **C1–C10** (khususnya C1: ikuti desain lokal 1 layar vs setor aset wizard 3 langkah; dan C4: jenis order contoh `DRAFT` tanpa jurnal vs order `SELESAI` berjurnal) sebelum eksekusi E1.
