# W4-M8-SMART-TRANSACTION.md — Rencana Kerja M8 Smart Transaction Page (P0)

> W4-M8-SMART-TRANSACTION.md · dibuat oleh /ecc-plan pada 28 Nov 2026 · status: **DISETUJUI**
> (ACC founder #1 GATE PLAN 28 Nov 2026 — termasuk Task 5b onboarding opsional;
> Task 10 Pengaturan menunggu giliran)

## Tujuan sesi

Membangun M8 P0 ujung-ke-ujung: setiap order punya halaman transaksi publik ber-token
(`/t/:token`, tanpa login) yang dibagikan via WhatsApp — buyer melihat detail pesanan +
instruksi bayar + status yang selalu diperbarui di LINK YANG SAMA; seller share/salin/
rotasi link dari `/orders/:id`. **Kondisi staging setelah sesi selesai:** migrasi
`0017_m8_public_order.sql` ter-apply (tabel `store_profiles` + `bank_accounts` + RPC
`get_public_order`/`rotate_share_token`); Worker route `GET /api/public/order/:token`
aktif (rate-limited, 404 token salah/dirotasi); halaman buyer `/t/:token` tayang dengan
timeline status + panel DP + salin rekening; `/t/*` dikecualikan dari cache service
worker; wizard onboarding punya langkah opsional "Identitas toko & rekening"
(isi atau lewati); tombol share/preview/rotasi ada di detail order seller; smoke HP ≥4 tahap status
di link sama + rotasi 404 + masking PII terbukti; evidence di `docs/evidence/m8/`.

## Konteks yang dibaca

[x] AGENTS.md  [x] docs/MODULES/M8-SMART-TRANSACTION-PAGE.md  [x] skills/m8-transaction/SKILL.md
[x] skills/ecc-core/SKILL.md (alur ECC)  [x] rules/00 (§5 test-first, §7 uang, §9 git, §13 halaman publik)
[x] rules/02 §privasi (masking PII)  [x] rules/03 git/deploy  [x] docs/DATA-MODEL.md (§M8, trigger nomor/token)
[x] docs/API-CONTRACTS.md §A/§E  [x] docs/UI-UX.md §8 (timeline 9 langkah, 3 kondisi, masking)  [x] docs/ROADMAP.md W4
[x] plans/TEMPLATE-PLAN.md  [x] sop/HARD-RULES.md  [x] sop/SWARM-DISCIPLINE.md
[x] LESSONS-LEARNED #1–#73 (kunci: #8/#9 scope M8, #40 SW cache lama, #41 nama state,
#47 BIGINT-string/metode_bayar array, #55 pesan error humanis, #66/#70/#72 pola RED→migrasi→kanonik)
[x] docs/ACCOUNTING-RULES.md — TIDAK diperlukan perubahan jurnal: M8 P0 TANPA jurnal
(`mark_ready`/`set_shipping` sudah status-only; tidak ada uang baru) — hanya dipastikan
golden test "tanpa jurnal" tetap hijau.

**Fakta verifikasi kode 28 Nov (mengurangi scope migrasi vs SKILL.md lama):**
- `orders.nomor` (ORD-YYYYMMDD-###, unik per usaha) + `share_token` (hex 32, unik, check
  format) + trigger BEFORE INSERT `set_order_nomor_token` (`gen_random_bytes(16)`) **sudah
  ada** di `0003_m3_smart_paste.sql:64–76,130–157`.
- `mark_ready` (0005:256, teruji pgTAP 0005/0009/0011), `set_shipping` (0005),
  `ship_order` kurir/resi (0005/0011/0012), `receive_order` (0009) **sudah ada**.
- `store_profiles`, `bank_accounts`, `payment_reports` dan RPC `get_public_order`,
  `rotate_share_token` **belum ada** → migrasi 0017 (P0) & 0018 (P1, task terpisah).
- Route Worker `/t/:token` dan UI pembeli belum ada sama sekali.

## Task berurutan (urutan beku — 1 task 1 commit `M8: <task>`)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 0 | Commit dokumen: plan + SPEC.md + REVIEW.md (batch docs) | docs | `plans/W4-M8-SMART-TRANSACTION.md`, `SPEC.md`, `REVIEW.md` | [ ] |
| 1 | Golden test pgTAP **MERAH**: `0017_m8_public_order_test.sql` (matrix di bawah) + RED proof `function public.get_public_order does not exist` | test | `packages/supabase/tests/0017_m8_public_order_test.sql` | [x] RED 28/28: `42P01 relation store_profiles/bank_accounts does not exist` + `function public.get_public_order(text) does not exist`; 0001–0016 tetap ok |
| 2 | Migrasi **HIJAU**: `store_profiles` (business_id unique, nama_toko, logo_path, kontak, alamat_singkat, slug?, katalog_aktif), `bank_accounts` (bank, nomor_rekening, atas_nama, aktif) + RLS deny-by-default + policy owner; RPC `get_public_order(p_token)` SECURITY DEFINER (kolom aman + masking), `rotate_share_token(p_order_id)` guard owner; REVOKE/GRANT sesuai pola 0005/0016; `supabase gen types` → commit `packages/supabase/types/db.ts` bersama migrasi | migrasi | `packages/supabase/migrations/0017_m8_public_order.sql`, `packages/supabase/types/db.ts` | [x] kanonik `Files=17, Tests=533` (499+34); iterasi: grant authenticated `get_public_order`, `search_path extensions` rotate, key `sisa`, fixture confirm/COD-full; anon SELECT orders = 42501 REVOKE (bukan 0-baris RLS) |
| 3 | Golden test Vitest **MERAH** → implement modul mapping status buyer: 9 langkah `UI-UX §8.3`, masking telepon (`0813-****-5678`), panel DP (total/DP/sisa via money.ts, chip jatuh tempo), label per status internal + payments | kode | `packages/shared/src/buyer-status.test.ts`, `packages/shared/src/buyer-status.ts` | [x] RED `Failed to load url ./buyer-status.js` → HIJAU 24/24 (mapping chip/timeline/panel DP/WIB + mask); diekspor via `index.ts` |
| 4 | RED probe route test → endpoint Worker `GET /api/public/order/:token` (Hono, dependency-injected seperti route lain): panggil RPC `get_public_order`, kosong → 404; rate limit; token tidak di-log penuh; respons hanya kolom publik | kode | `apps/worker/tests/public-order-route.test.ts`, `apps/worker/src/routes/public-order.ts`, `apps/worker/src/index.ts` | [x] RED `Failed to load url .../public-order.js` → HIJAU 6/6; rate limit fallback in-memory 30/menit per IP+token (binding Ratelimit = hardening, di-backlog); `Cache-Control: no-store`; `fetchPublicOrder` via klien anon |
| 5 | UI buyer `/t/:token`: route publik TANPA `RequireAuth` di `main.tsx`; fetch `VITE_WORKER_URL`/api/public/order/:token; header identitas toko (fallback `nama` usaha), timeline, panel DP + sisa + jatuh tempo, tombol "Salin nomor rekening" (dari `bank_accounts` aktif via RPC), badge "aman · tanpa login", footer "Halaman transaksi diterbitkan melalui Gerailo."; exclude `/t/*` dari precache + runtime caching workbox | UI | `apps/web/src/routes/transaction.tsx`, `apps/web/src/main.tsx`, `apps/web/vite.config.ts` | [x] guard SW RED probe (`navigateFallbackDenylist` belum ada) → HIJAU 2/2 (`navigateFallback: index.html` + `denylist /^\/t\//`, tanpa runtimeCaching); `use-public-order.ts` (404 → null, retry false); chip/timeline/panel dari `buyer-status`; uang via money.ts tanpa `Number()` |
| 5b | UI onboarding wizard langkah **opsional** "Identitas toko & rekening" (nama_toko, kontak, alamat_singkat, bank + nomor_rekening + atas_nama; tombol "Lewati dulu" — sesuai UI-UX §2): INSERT/UPDATE langsung via supabase-js dengan RLS owner (pola §C produk, TANPA RPC baru); schema zod + test | UI | `apps/web/src/routes/onboarding.tsx`, `packages/shared/src/store-profile.ts` (+test) | [x] RED `Failed to load url ./store-profile.js` → HIJAU 5/5 (all-or-nothing rekening, nomor rekening angka-only, nama_toko wajib); wizard step 2.5 "Langkah opsional" tanpa mengubah framing 3-langkah; `store_profiles.upsert` + `bank_accounts.insert` |
| 6 | UI seller `/orders/:id`: "Lihat halaman pembeli" (preview link `/t/:token`), "Share WhatsApp" (wa.me + template per status: dibuat/dikonfirmasi/dikirim), "Salin link", "Rotasi/cabut link" (`rotate_share_token` + konfirmasi) | UI | `apps/web/src/routes/orders-detail.tsx` | [x] `share_token` masuk read model `use-orders` (select+type+assemble); kartu "Halaman pembeli" dengan preview/salin/share WA (api.whatsapp.com/send?text, template per status)/rotasi dua-langkah + invalidate `orders` |
| 7 | `pnpm lint` + `typecheck` + `test` + `build` hijau; push → CI 4/4 → deploy staging otomatis; catat bundle hash + CI run | ops | — | [x] CI **`46166054240` 4/4** (quality, db-tests pgTAP 533, db-migrate-staging `0017` ter-apply, deploy-staging); bundle staging **`/assets/index-BC6WM-lC.js`** (deploy job, per #56); health OK; aset live mengandung 5 string M8 (footer/Lihat halaman pembeli/Rotasi/Menunggu pelunasan/Identitas toko); Vitest kanonik **202** |
| 8 | Smoke HP `e8c955c3` via CDP 9223 (check `Android-Package` dulu, #46): share link → buka di browser/Incognito → status berubah di LINK YANG SAMA ≥4 tahap (DIKONFIRMASI→DP_DITERIMA→SIAP_DIKIRIM→DIKIRIM→SELESAI); rotasi → link lama 404; masking telepon; salin rekening; `/t/*` tanpa cache SW; screenshot + `retest-results.json` → `docs/evidence/m8/` | ops | `docs/evidence/m8/` | [x] **PASSED 19 dtk** (`tests/m8-smoke.spec.ts`): 5 tahap status di link sama + resi + panel sisa + salin rekening + masking `0813-****-5678` + rotasi 404; evidence 5 screenshot + retest-results.json; smoke menangkap bug nyata BIGINT-jsonb-number (fix `9a00825`) |
| 9 | Review MERGE (rules 00–03; hasil di REVIEW.md) → status AGENTS M8 + LESSONS #74 → laporan | docs | `AGENTS.md`, `LESSONS-LEARNED.md`, `REVIEW.md` | [ ] |
| 10 | **Task sesi berikutnya (default) / opsional bila waktu sisa:** halaman Pengaturan identitas toko & rekening (route `/settings`, edit `store_profiles` + `bank_accounts`, UPDATE langsung RLS owner; bukan profil usaha M1) | UI | `apps/web/src/routes/settings.tsx`, `apps/web/src/main.tsx` | [ ] |

> **Addendum P1 (ACC founder 29 Nov 2026, sesi lanjutan):** P1 masuk sesi ini
> sebagai Task 2a–2h di bawah — PREP modul tetap valid (satu modul per sesi),
> gate dilakukan di level addendum (P1 = jalur tulis publik pertama, rules/00 §13).

## Task P1 (addendum, urutan beku — 1 task 1 commit `M8: <task>`)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 2a | Golden test pgTAP **MERAH** `0018_m8_payment_reports_test.sql` (matrix P1 di bawah) | test | `packages/supabase/tests/0018_m8_payment_reports_test.sql` | [x] RED 26/26: `function public.add_payment_report does not exist`; 0001–0017 tetap ok |
| 2b | Migrasi **HIJAU** `0018_m8_payment_reports.sql`: tabel `payment_reports` (status DILAPORKAN/KONFIRMASI/DITOLAK, check jumlah>0, catatan ≤500) + RLS (SELECT owner saja, INSERT/UPDATE TANPA grant — tulis hanya via RPC) + RPC `add_payment_report(p_token,…)` SECURITY DEFINER → DILAPORKAN + `resolve_payment_report(p_report_id, p_status)` guard owner + sekali-putus; `gen types` | migrasi | `packages/supabase/migrations/0018_m8_payment_reports.sql`, `packages/supabase/types/db.ts` | [x] kanonik **`Files=18, Tests=557`** (533+24); iterasi: signature reorder (default trailing), urutan assert laporan_pending setelah semua diputus, plan 24; `get_public_order` + `laporan_pending` |
| 2c | `buyer-status`: langkah 3 "Menunggu konfirmasi" aktif saat ada laporan DILAPORKAN (param `adaLaporan`), hilang saat DITOLAK/KONFIRMASI — **MERAH** (assert baru) → HIJAU | kode | `packages/shared/src/buyer-status.test.ts`, `packages/shared/src/buyer-status.ts` | [x] RED 1 gagal → HIJAU 27/27 (`38579a8`) |
| 2d | Worker `POST /api/public/order/:token/payment-report` (rate limit ketat 5/menit, zod jumlah>0 + catatan wajib ≤500, 404 token salah, respons DILAPORKAN) — RED probe → HIJAU | kode | `apps/worker/tests/public-order-route.test.ts`, `apps/worker/src/routes/public-order.ts`, `apps/worker/src/index.ts`, `apps/worker/src/lib/supabase.ts` | [x] RED 3 gagal → HIJAU 11/11 (`984f46d`); wiring `index.ts` tertangkap smoke (404 polos → RV-004, fix `32a912c`) |
| 2e | UI: form "Laporkan pembayaran" di `/t/:token` (kondisi menunggu/DP, tanpa upload — P2) + kartu "Laporan bayar" + aksi Konfirmasi/Ditolak di `/orders/:id` (uang tetap HANYA via `record_payment`) | UI | `apps/web/src/routes/transaction.tsx`, `apps/web/src/routes/orders-detail.tsx`, `apps/web/src/hooks/use-public-order.ts` | [x] `laporan_pending` → kartu "Menunggu konfirmasi" + langkah 3; read model `order.laporan`; seller resolve KONFIRMASI/DITOLAK (`5d127e1`) |
| 2f | lint+typecheck+test+build hijau → CI 4/4 → deploy staging | ops | — | [x] Vitest **210**, lint/typecheck/build hijau; CI `46228585825` + `46229897210` 4/4; bundle staging `index-BeXK4l8B.js`; migrasi `0018` ter-apply staging |
| 2g | Smoke HP `e8c955c3`: lapor bayar → "Menunggu konfirmasi" → seller konfirmasi → chip "Pembayaran dikonfirmasi"; test negatif: laporan tidak pernah mengubah uang/status | ops | `docs/evidence/m8/` | [x] **PASSED 14,4 dtk** 8 CEK (2 test negatif REST: payments 0/jurnal 0/status DRAFT saat lapor & saat resolve; uang HANYA `record_payment` → payments 1); evidence 3 screenshot + `p1-retest-results.json` |
| 2h | Review MERGE → REVIEW.md → AGENTS/LESSONS #76 | docs | — | [x] RV-004 (wiring POST) ditambah; status AGENTS M8 P1 staging; LESSONS #76 |

### Golden test matrix P1 (ditetapkan di addendum, sebelum coding)

| # | Test | Fixture (sumber docs) | Assert | RED proof | File |
|---|---|---|---|---|---|
| 10 | `add_payment_report` by token | (API-CONTRACTS §A/§E + rules 00 §13) order A DIKONFIRMASI sisa 65000 + lapor 100000 "sudah transfer" | row payment_reports DILAPORKAN by token; **payments count tetap; journal count tetap; orders.status tetap**; `get_public_order` sisa TIDAK berubah | RED: `function public.add_payment_report does not exist` | `0018_m8_payment_reports_test.sql` |
| 11 | Token salah | token acak 32-hex | throws `22023 ORDER_TIDAK_DITEMUKAN` | RED sama | sama |
| 12 | jumlah ≤ 0 / catatan > 500 | 0, −1, repeat('x',501) | `22023 JUMLAH_TIDAK_VALID` / `22023 CATATAN_TERLALU_PANJANG` | RED sama | sama |
| 13 | `resolve_payment_report` guard | laporan A; usaha B mencoba | `22023 LAPORAN_TIDAK_DITEMUKAN`; status invalid → `22023 STATUS_TIDAK_VALID`; dobel-putus → `22023 LAPORAN_SUDAH_DIPUTUS`; DITOLAK ok (owner A) | RED sama | sama |
| 14 | RLS publik | anon: SELECT payment_reports → 0 baris (policy none); INSERT langsung → 42501 (tanpa grant); usaha B SELECT → 0 | sesuai | RED: `relation payment_reports does not exist` | sama |
| 15 | Route Worker | mock RPC | POST valid → 200 DILAPORKAN; token salah → 404; jumlah ≤ 0 / catatan kosong → 400; rate limit → 429; log tanpa token penuh | RED: handler belum ada | `public-order-route.test.ts` |
| 16 | buyer-status langkah 3 | DILAPORKAN → "Menunggu konfirmasi"; DITOLAK/KONFIRMASI → hilang | timeline param `adaLaporan` | RED: assert baru gagal sebelum param ada | `buyer-status.test.ts` |

Edge dibekukan: laporan berlebihan (200000 vs sisa 65000) = TETAP DILAPORKAN (laporan bukan uang — seller memutuskan); uang tetap HANYA `record_payment`; tanpa upload file (P2).

## Golden test matrix (WAJIB — ditetapkan di fase PLAN, bukan saat coding)

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| 1 | `get_public_order` kolom aman | (docs DATA-MODEL §M8 + rules 00 §13) usaha A + `store_profiles` A terisi + order A + customer telepon `08131234567` + item "Sosis" 2×75000 + DP 100000 dicatat `record_payment` | row kembali: `nomor`, status, nama_toko A, item nama/qty/harga (TANPA HPP), telepon ter-mask `0813-****-5678`, TANPA alamat penuh, TANPA `share_token`/kolom internal, sisa = total−DP | Jalankan `supabase test db` sebelum migrasi 0017 → error `function public.get_public_order does not exist` (plan RED 0/N) | `packages/supabase/tests/0017_m8_public_order_test.sql` |
| 2 | Token salah → kosong | token acak 32-hex tidak terdaftar (dari docs: token salah = kosong → Worker 404) | hasil NULL/kosong | RED sama (#1); setelah migrasi assertion hijau | sama |
| 3 | Lintas usaha tidak bocor | usaha B + order B sendiri; query pakai token order A | hasil hanya data usaha A; TANPA nama/order/kolom usaha B | RED #1; assertion tambahan: hasil tidak memuat business_id B | sama |
| 4 | `rotate_share_token` + 404 | order A token t (owner A); user kedua usaha B | token baru ≠ t & format hex 32; `get_public_order(t)` lama → kosong; rotasi oleh non-owner → error guard owner | RED #1 (fungsi belum ada) | sama |
| 5 | Sisa DP & due_date | order DP_DITERIMA DP 100000 total 165000 + `due_date` 3 hari | sisa 65000 tampil; `due_date` ikut; TANPA payment → sisa = total penuh, tidak ada label terkonfirmasi | RED #1 | sama |
| 6 | Negatif RLS publik | role `anon`: SELECT `orders`/`store_profiles`/`bank_accounts` by token langsung; user usaha B: UPDATE `store_profiles` usaha A | ditolak RLS (0 baris); INSERT/UPDATE tabel baru oleh anon/usaha lain ditolak; owner A boleh INSERT/UPDATE sendiri (jalan untuk Task 5b/10) | RED: jalankan sebelum policy/tabel 0017 → `relation does not exist` = bukti belum ada guard; setelah migrasi harus tetap ditolak | sama |
| 7 | Vitest mapping buyer 9-langkah | (UI-UX §8.3) DRAFT/DIKONFIRMASI tanpa payment → langkah 1–2 "Menunggu pembayaran"; ada laporan → "Menunggu konfirmasi" (P1 nanti); DP_DITERIMA/lunas → "Pembayaran dikonfirmasi" + sisa; DIKONFIRMASI+DP sudah bayar → "Sedang diproses"; SIAP_DIKIRIM → "Siap dikirim"; DIKIRIM+kurir/resi → "Dalam pengiriman"; SELESAI → "Terkirim · Pesanan selesai"; BATAL → "Pesanan dibatalkan" | mapping eksplisit deterministik; masking helper telepon (inkl. edge telepon pendek → full mask); total/sisa/sisa-string via `money.ts` (BIGINT string, tanpa `Number()`) | File test dibuat sebelum modul → Vitest gagal `Cannot find module buyer-status` | `packages/shared/src/buyer-status.test.ts` |
| 8 | Worker route RED probe | token valid → mock RPC `get_public_order`; token salah → kosong | sebelum implement: route tidak terdaftar → request gagal (RED); sesudah: 200 hanya kolom publik; kosong → 404; rate limit → 429; log tidak memuat token penuh | `apps/worker/tests/public-order-route.test.ts` gagal "route /api/public/order tidak terdaftar" | `apps/worker/tests/public-order-route.test.ts` |
| 9 | `mark_ready`/`set_shipping` tanpa jurnal (regresi) | order DIKONFIRMASI → mark_ready; hitung journal_entries sebelum/sesudah | jumlah journal_entries TIDAK berubah; SELESAI→DIKIRIM tetap ditolak | Sudah teruji pgTAP 0011:167–174; re-assert di 0017 test (gagal bila regresi) | `packages/supabase/tests/0017_m8_public_order_test.sql` |

> Fixture diturunkan dari `docs/` (DATA-MODEL/UI-UX/API-CONTRACTS/rules), bukan dari
> implementasi. Setiap guard baru wajib RED proof (`sop/HARD-RULES.md` §3).

## Lane & kepemilikan berkas (wajib bila sesi memakai swarm)

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Suci DB (migrasi/RPC/RLS/types) | penulis tunggal (executor utama) | `packages/supabase/migrations/*`, `packages/supabase/tests/*`, `packages/supabase/types/*` | **SERIAL** (satu penulis) | pgTAP MERAH → migrasi → HIJAU |
| Suci shared (buyer-status, money-adjacent) | penulis tunggal yang sama | `packages/shared/src/buyer-status*` | SERIAL setelah lane DB | Vitest MERAH → HIJAU |
| Worker (endpoint publik + rate limit) | penulis tunggal yang sama | `apps/worker/src/routes/public-order.ts`, `apps/worker/src/index.ts`, `apps/worker/tests/public-order-route.test.ts` | SERIAL | RED probe → HIJAU |
| Aman paralel: teks/label UI | agent bantu (bila swarm) | `apps/web/src/**` label/teks saja | paralel vs riset/dokumentasi | tanpa logika uang/jurnal/RLS; tanpa `Number()` |
| Aman paralel: dokumentasi | PM (saya) | `docs/`, `plans/`, `SPEC.md`, `REVIEW.md`, `LESSONS-LEARNED.md` | paralel | tidak menyentuh kode/DB |
| Smoke/evidence | executor | `docs/evidence/m8/`, `test-results/` | serial setelah CI hijau | CI 4/4 dulu |

> Migrasi/RPC/RLS/logika uang = satu penulis, serial (`sop/SWARM-DISCIPLINE.md`).

## Test pendukung

- Negatif RLS: `anon` & user usaha B TIDAK bisa SELECT `orders`/`store_profiles`/
  `bank_accounts` usaha A (query langsung ditolak RLS); INSERT/UPDATE tabel baru dari
  klien ditolak (GRANT hanya RPC).
- Edge: token salah → 404; token dirotasi → 404; telepon pendek/aneh → full mask;
  `store_profiles` belum diisi → fallback `businesses.nama` (bukan 500); order BATAL →
  halaman tetap tampil status "dibatalkan"; rate limit burst → 429; sisa > 0 di
  SELESAI tidak mungkin (guard `receive_order` M4) — re-assert regresi.
- Out of scope (di-guard oleh task P1): `add_payment_report` TIDAK menulis
  payments/jurnal/orders.status — ditulis saat migrasi 0018.

## Definition of Done

- [ ] Test hijau: pgTAP target `Files=17, Tests=523` (499 + ~24; angka kanonik dicatat
      saat penutupan, selaras pola #57/#72); Vitest target ≥175; lint/typecheck/build 0 error
- [ ] Golden test terbukti MERAH dulu (output RED `function does not exist` / `Cannot
      find module` dicatat di evidence) + RED probe per guard
- [ ] Verify manual 5 menit di HP `e8c955c3` (CDP 9223): share → status ≥4 tahap di link
      sama → rotasi 404 → masking → salin rekening
- [ ] Onboarding langkah opsional identitas toko: bisa diisi (halaman buyer menampilkan
      nama_toko + rekening) dan bisa dilewati (fallback nama usaha, tanpa error)
- [ ] Review MERGE (rules 00–03 + `sop/HARD-RULES.md`); temuan di `REVIEW.md`
- [ ] Evidence `docs/evidence/m8/` + provenance (CI run 4/4, bundle hash, Worker Version
      ID, migrasi 0017 ter-apply staging)
- [ ] Status AGENTS.md (M8 `[x]` P0) + LESSONS-LEARNED #74 diperbarui; laporan ditutup

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Rate limit di Workers free tier (binding Ratelimit belum ada di `wrangler.toml`) | Tambah binding Ratelimit via wrangler config; bila tidak tersedia → limiter in-memory per isolate + catat caveat eksplisit di evidence & backlog (jangan deploy tanpa guard apa pun — rules 00 §13) |
| Service worker menyajikan bundle lama saat smoke (#40/#47) | Cek hash bundle di HTML + asset sebelum menilai; unregister SW / clear site data; `/t/*` di-exclude dari precache & runtime cache sejak awal |
| `get_public_order` SECURITY DEFINER bocor kolom/PII | Daftar kolom eksplisit (bukan `select *`); golden #1 assert per kolom + masking; review baris-per-baris |
| Token bocor ke log | Log hanya 4 karakter pertama + panjang; test assert log mask |
| `store_profiles`/`bank_accounts` kosong (onboarding belum isi identitas) | Fallback nama usaha + sembunyikan blok rekening dengan instruksi "hubungi penjual" — bukan error; pengisian identitas = backlog wizard/Pengaturan |
| Drift types `db.ts` vs migrasi | `supabase gen types` di-commit bersama migrasi; CI cek drift |
| Melewati batas scope: P1 payment_reports ikut masuk | Scope freeze: P1 = task terpisah setelah ACC; temuan lain → BACKLOG plan |
| Migrasi menabrak penomoran (0017 dipakai orang lain) | Verifikasi `ls packages/supabase/migrations` sebelum commit; saat ini maksimum = 0016 |

**Rollback:** Worker staging/produksi kembali ke versi sebelumnya via
`wrangler versions rollback` (target produksi saat ini: `80fc7512-9cc2-41d6-bd50-9daec8385b8b`
M6). `0017` additive-only (CREATE TABLE/FUNCTION + grants, tanpa perubahan tabel/enum
lama) → DB forward-only, tidak perlu down-migration.

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- —

## BACKLOG (temuan sesi ini yang di luar scope)

- P1 M8: `payment_reports` + `add_payment_report` + `resolve_payment_report` (migrasi
  `0018`) + POST `/api/public/order/:token/payment-report` + form lapor bayar buyer +
  "Konfirmasi laporan bayar" seller — task SPEC.md §3 Task 2.
- PDF/kuitansi print CSS; resi = link tracking kurir (`packages/shared/src/kurir.ts`).
- Template "Bagikan update" WA per status (bayar dikonfirmasi / dikirim + resi).
- Halaman Pengaturan edit identitas toko & rekening = Task 10 di tabel atas
  (default sesi berikutnya; berbeda dari backlog M1 "edit profil usaha").
- M9 Fase 1 katalog publik (ADR-12) bila sisa waktu W4.
- Notifikasi WhatsApp otomatis saat status berubah (bulan ke-3, Cloud API).
