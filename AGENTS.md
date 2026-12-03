# AGENTS.md — Brain File Proyek Gerailo

> File ini dibaca agent (jcode/Claude/Cursor/dll) di awal setiap sesi.
> Jaga tetap di bawah ~150 baris. Detail panjang ada di docs/, bukan di sini.

## PROSES WAJIB (ECC) — mengikat semua agent, tidak boleh dilewati

**Urutan beku: PREP → GATE → PLAN → GATE → EXECUTE → LAPORAN.**

1. **PREP** — baca file ini, `sop/HARD-RULES.md`, `LESSONS-LEARNED.md` (#50–akhir),
   plan aktif, docs modul + data model + accounting rules. Laporkan ringkasan
   pemahaman ≤10 baris + 5 pertanyaan gate. **Tidak menulis kode.**
2. **GATE PREP** — tunggu ACC founder. Tanpa ACC, dilarang lanjut.
3. **PLAN** — tulis/perbarui `plans/W<n>-<MODUL>.md`: golden test ditetapkan di
   fase ini (fixture, assert, cara bukti MERAH), lane + kepemilikan berkas.
4. **GATE PLAN** — tunggu ACC rencana. Rencana disetujui = kontrak sesi.
5. **EXECUTE** — golden test MERAH → implement → HIJAU → bukti RED probe untuk
   tiap guard. Satu task satu commit `M<n>: <task>`. Jurnal/RPC/RLS/money =
   penulis tunggal, serial (`sop/SWARM-DISCIPLINE.md`).
6. **LAPORAN** — `/ecc-laporan`: angka test, hash bundle, Worker Version ID, CI
   run, evidence `docs/evidence/<m>/`, update status AGENTS + LESSONS.

- Slash command: `/ecc-prep`, `/ecc-plan`, `/ecc-review`, `/ecc-laporan` (`.opencode/command/`).
- **Konvensi tanggal (ACC founder 3 Des 2026):** semua tanggal dalam rencana = batas
  maksimal (ceiling), bukan tanggal mulai — selesai lebih awal selalu diutamakan.
  Gerbang ECC (RED-first, smoke, evidence, tag-before-docs #75, ACC) tetap wajib;
  kecepatan datang dari tanpa idle, bukan dari melompati gerbang.
- Routing model per fase: PREP/PLAN/golden test + RED probe/review laporan = GLM 5.3 Flash; implementasi pasca-test beku/docs/smoke/evidence = DeepSeek 4.1 Flash (`sop/MODEL-ROUTING.md`); CI satu-satunya hakim implementasi.
- Larangan: deploy manual; enum/status baru tanpa ADR; guard tanpa RED probe; menyalin logika `_post_payment`; menyatakan selesai tanpa CI hijau.
- Deployment HANYA via CI dari `main`; produksi dari tag yang lolos CI + smoke HP.

**Kalimat pembuka sesi baru (salin apa adanya):** "Baca AGENTS.md, `sop/HARD-RULES.md`, `LESSONS-LEARNED.md` (#50–akhir), `plans/<plan-aktif>.md`, `docs/MODULES/<modul>.md`, `docs/DATA-MODEL.md`, `docs/ACCOUNTING-RULES.md`. Tulis ringkasan pemahaman ≤10 baris + 5 pertanyaan gate (PREP). Jangan tulis kode sebelum gate ACC. Jurnal tidak disentuh tanpa golden test hijau."

## Identitas proyek

Gerailo = PWA SaaS untuk UMKM Indonesia yang menjual via WhatsApp. Alur inti:
**chat WhatsApp → Smart Paste → order terkonfirmasi → jurnal double-entry → laporan**.
Tiga pilar satu sumber data: **Digital Catalog (M9) → Order & Transaction (M4/M8) →
Business Management (M2–M7)**.
Dibangun 1 founder + agent (vibe coding), target launch 19 Desember 2026.
SSoT tertinggi: `docs/SSOT/Gerailo_Blueprint.md` (v2.1 — sumber yang diedit; `.docx`/`.pdf` = artefak publikasi).

## Stack (TERKUNCI, ADR-10 — jangan diganti/tambah tanpa ADR baru)

React 19 + Vite + TypeScript strict + Tailwind + shadcn/ui · TanStack Query (server
state) · react-router + react-hook-form + zod · vite-plugin-pwa · Supabase Postgres
(RLS per `business_id`, Auth, Storage) via supabase-js di browser · **TANPA ORM** —
operasi atomik via RPC Postgres · Cloudflare Workers + Hono: SATU Worker untuk
`/api/*` + aset statis PWA · service_role & LLM_API_KEY hanya secret Worker ·
Sentry + PostHog · pembayaran buyer→seller MANUAL (no. rekening/QRIS seller + catat pembayaran); Midtrans/Xendit hanya untuk tagihan langganan seller→Gerailo di slice billing (bukan M4, platform tidak pernah memegang dana buyer).
Monorepo pnpm: `apps/web` · `apps/worker` · `packages/shared` · `packages/supabase`.

## Modul MVP (M1–M8 beku untuk launch; M9 = keputusan founder, ADR-12)

| # | Modul | Status |
|---|---|---|
| M1 | Registrasi usaha & onboarding 3 langkah | [~] parsial |
| M2 | Master produk & harga (+ varian teks, alias) | [x] |
| M3 | Smart Paste (parser pola + fallback AI + konfirmasi) | [x] |
| M4 | Order & pembayaran (status, DP, COD, pelunasan) | [x] |
| M5 | Stok sederhana (pergerakan + HPP rata-rata bergerak) | [x] |
| M6 | Pelanggan (data ringkas + histori otomatis) | [x] |
| M7 | Laporan & export (rekap harian, laba rugi, arus kas, piutang/UMP, CSV/PDF) | [x] |
| M8 | Smart Transaction Page (halaman transaksi pembeli ber-token, share WA, bukti bayar, status pengiriman) | [x] produksi 1 Des (tag `m8-production-v3`) |
| M9 | Digital Catalog & Product Showcase (katalog publik /toko/:slug, share WA + QR, pesan via WA→Smart Paste; **Fase 1 PRODUKSI 3 Des** — tag `katalog-production-v1`; Fase 2 = backlog pengembangan berikutnya, bukan syarat rilis: form pemesanan → order_leads) | [~] |

Perbarui status [x] setiap akhir sesi. Fitur di luar daftar ini = TOLAK, tawarkan
catat ke backlog di `LESSONS-LEARNED.md`. M9 Fase 1 hanya dikerjakan di W4 BILA sisa
waktu — jangan menggeser launch 19 Des.

## Aturan besi (detail: rules/)

1. Jurnal akuntansi **immutable**: tidak pernah UPDATE/DELETE `journal_entries` /
   `journal_lines`; batal/koreksi = entri reversi.
2. **Debit = Kredit dijaga GANDA**: assertion di RPC `post_journal` + constraint
   trigger DEFERRED di database. Menulis jurnal HANYA lewat RPC.
3. **Parser tidak pernah mengarang** harga/produk/pelanggan; total dihitung server;
   simpan hanya setelah konfirmasi pengguna; key AI hanya di Worker.
4. Area parser & mesin jurnal **hanya berubah dengan golden test hijau** (test-first).
5. Semua data usaha terisolasi RLS per `business_id`; tidak ada query lintas usaha.
6. Uang = **BIGINT rupiah integer**; supabase-js mengembalikan BIGINT sebagai STRING —
   konversi/format hanya via `packages/shared/src/money.ts` (dilarang `Number()` di komponen).
7. Kredensial hanya via secrets/env; `service_role` & `LLM_API_KEY` dilarang masuk
   bundle browser (CI grep).
8. Commit kecil per task; staging tiap hari; production hanya dari tag lolos uji.
9. Akhiri setiap sesi dengan `/ecc-laporan` (termasuk update `LESSONS-LEARNED.md`).
10. **Halaman publik pembeli (M8)**: akses hanya via token acak ≥128-bit; TANPA
    telepon/alamat penuh/HPP; label "terverifikasi" hanya setelah seller konfirmasi;
    rate limit; tanpa cache service worker; satu-satunya tulis publik = lapor
    pembayaran (P1, DILAPORKAN — tidak pernah mengubah transaksi) (rules/00 §13).
11. **Katalog publik (M9)**: hanya produk `aktif + tampil_katalog`; TANPA HPP atau
    angka stok (hanya status Tersedia/Menipis/Habis); pesanan dari katalog SELALU
    lewat tabel staging `order_leads` + konfirmasi seller — tidak pernah membuat
    order langsung (rules/00 §14).
12. **Pembayaran M4 manual**: buyer→seller via rekening/QRIS seller + `record_payment`.
    Midtrans per-seller DITUNDA; gateway hanya untuk tagihan langganan dengan merchant
    account Gerailo di slice billing. Platform TIDAK PERNAH memegang dana buyer.

## Peta konteks — baca sesuai kebutuhan (jangan baca semua sekaligus)

| Tugas | Baca dulu |
|---|---|
| Memulai sesi | AGENTS.md (file ini) + sop/HARD-RULES.md + docs/PRODUCT.md + LESSONS-LEARNED.md |
| Ritual ECC (PREP/PLAN/review/laporan) | .opencode/command/ecc-*.md + SOP-ECC.md + sop/SWARM-DISCIPLINE.md |
| Memahami stack & monorepo | docs/TECH-STACK.md |
| Rencanakan modul | docs/MODULES/<MODUL>.md + docs/ROADMAP.md |
| Bekerja dengan DB/RPC | docs/DATA-MODEL.md + docs/API-CONTRACTS.md |
| Sentuh jurnal/keuangan | docs/ACCOUNTING-RULES.md + rules/01-accounting-safety.md |
| Sentuh parser/AI | docs/MODULES/M3-SMART-PASTE.md + rules/02-parser-safety.md |
| Bangun halaman pembeli/share | docs/MODULES/M8-SMART-TRANSACTION-PAGE.md + docs/UI-UX.md §8 + rules/00 §13 |
| Bangun katalog publik/share | docs/MODULES/M9-DIGITAL-CATALOG.md + docs/UI-UX.md §9 + rules/00 §14 |
| Bangun/ubah UI frontend | docs/STITCH-DESIGN.md + design/stitch/<layar>/code.html + docs/UI-UX.md |
| Deploy/git/migrasi | rules/03-git-deploy-discipline.md |
| SOP alur build modul | skills/<modul>/SKILL.md + skills/ecc-core/SKILL.md |

## Konvensi kode

- TypeScript strict; tidak ada `any` di modul keuangan.
- Nama tabel/kolom snake_case; komponen React PascalCase; file kebab-case.
- Logika uang: `packages/shared/src/money.ts` satu-satunya tempat parse/format.
- Logika parser: `apps/worker/src/services/parser` — aturan pola di satu file konfigurasi.
- Operasi atomik DB = RPC baru di migrasi SQL (`packages/supabase/migrations`), bukan
  N query dari klien; setelah migrasi → jalankan `supabase gen types` + commit types.
- Semua fetch data via TanStack Query; validasi input zod dari `packages/shared`.
- Setiap endpoint Worker: verifikasi JWT Supabase + validasi zod; tidak percaya klien.
- Pengujian PWA/perangkat: WAJIB `adb reverse tcp:5173 tcp:5173` + Playwright/CDP
  (`chromium.connectOverCDP` lewat `adb forward tcp:9223 localabstract:chrome_devtools_remote`);
  cek `/json/version` mengandung `Android-Package` — port 9222 di mesin ini adalah Chrome
  headless Windows. Dilarang `adb shell input`/`uiautomator` untuk interaksi UI.

## Definisi selesai (semua modul)

(1) `pnpm build` hijau, (2) test hijau termasuk golden test area terkait, (3) RLS
teruji (tes akses lintas business_id gagal), (4) alur utama dites manual di HP via
staging, (5) status di file ini diperbarui, (6) LESSONS-LEARNED diperbarui,
(7) bukti + provenance deploy tercatat di `docs/evidence/<m>/`.

## Status proyek (perbarui tiap sesi)

- **Task ① legal PDP PRODUKSI 3 Des** (tag `legal-pdp-production-v1` → `e3f19cc`; CI produksi `47051810732`, approval founder): `/privasi` + `/syarat` konten penuh Bahasa Indonesia (dari placeholder), ACC founder + 4 penyempurnaan — (a) "Penyedia layanan AI pihak ketiga… proses teks pesanan terjadi di pihak ketiga"; (b) klausul peran: penjual bertanggung jawab atas data pribadi pelanggan yang diinput, Gerailo = platform; (c) "Hasil AI selalu dikonfirmasi manusia sebelum disimpan" + hak keberatan atas pemrosesan otomatis; (d) "Berlaku sejak 3 Desember 2026 · Terakhir diperbarui: 3 Desember 2026"; pihak ketiga jujur (Supabase, Cloudflare, WhatsApp/Meta, AI, PostHog/Sentry kondisional); hak UU PDP 27/2022; retensi (jurnal permanen, koreksi reversi); kontak perlindungan data **+62-812-9809-7861** ("respons ≤1×24 jam pada hari kerja") dengan guard unit menolak placeholder 8xx/<9 digit; syarat fase pilot TANPA SLA/garansi; link footer buyer `/toko/:slug` + Pengaturan + cross-link; **konten satu sumber** `apps/web/src/lib/legal-konten.ts` + `LegalPage route`. Vitest **322** (321+16 unit legal; guard nomor +1 pada basis); smoke staging **5/5 11,1 dtk** + katalog **22/22 25,9 dtk**; produksi **5/5 14,4 dtk** + **22/22 20,0 dtk**; bundle produksi **`index-2gcW3KrD.js`**, Worker **`0983d423-074c-4420-874d-6a6180967702`**, rollback `25e85f1d-…`; DB tanpa migrasi. **Backlog launch (≤19 Des, putusan founder)**: bentuk hukum penyelenggara (PT/CV/perseorangan + alamat) di kedua dokumen.
- Sprint aktif: W4 M8 **P0+P1+Pengaturan SELESAI PRODUKSI 29 Nov** (tag `m8-production-v2` → `aac71da`; `v1` → `7ab2bd0`); W2 M3 SELESAI 23 Nov; W3 M4 SELESAI 26 Nov; W3 M5 SELESAI PRODUKSI 27 Nov; W3 M7 SELESAI PRODUKSI 28 Nov (tag `m7-production-v1` → `f6e1be6`); M6 SELESAI PRODUKSI 28 Nov (tag `m6-production-v1` → `e967b8d`).
- SSoT: `docs/SSOT/Gerailo_Blueprint.md` **v2.1** terbit 30 Nov 2026 (pemantapan realita build M1–M8 + narasi bisnis §1–4; changelog v2.1; `.docx`/`.pdf` = artefak; evidence `docs/evidence/ssot-v2-1/`).
- **Micro-slice `pwa-update` PRODUKSI 3 Des** (tag `pwa-update-production-v1` → `6b7b997`; CI produksi `47022081120`, approval founder): registrasi SW manual **tanpa `virtual:pwa-register`** (mode autoUpdate plugin memasang auto-reload diam-diam — ditolak) + `registration.update()` tiap 45 menit & saat tab aktif + pemicu toast **`controllerchange`** guard "bukan instalasi pertama" + toast global **"Versi baru tersedia — Muat ulang"** (reload HANYA via tombol) + `vite:preloadError` → reload paksa **sekali** (guard `sessionStorage`); `vite.config.ts` utuh; skipWaiting+clientsClaim dipertahankan. Verifikasi toast end-to-end (SW v1 → sw.js berubah → toast → reload → bersih) + produksi (toast TIDAK muncul instalasi pertama, nol pageerror) + regresi katalog **22 CEK PASSED 18,5 dtk**; Vitest **301→306**; bundle produksi **`index-CCU7pcNq.js`**, Worker **`25e85f1d-9117-44da-8bd2-bd3a373f19f0`**, rollback `9b12c8f4-…`.
- **Slice B katalog M9 Fase 1 PRODUKSI 3 Des** (tag `katalog-production-v1` → `927bcf0`; CI produksi `47012153163`, approval founder): migrasi `0021_katalog_publik.sql` (RPC `get_public_catalog(p_slug)` SECURITY DEFINER pin `search_path`, respons `{toko, produk[]}` — varian = LABEL, chip stok TANPA angka, 404 parity NULL; grant anon+authenticated, REVOKE public/service_role; nol tabel/kolom baru) + Worker `GET /api/public/catalog/:slug` (rate 30/mnt ip+slug, no-store) + **og:image server-side `/toko/*`** (`run_worker_first` + **binding `ASSETS` eksplisit** — temuan smoke) escape keras (input hostil FAIL-KERAS) + buyer `/toko/:slug` (header toko, grid per kategori, chip, harga/promo, tombol WA ter-parse M3, **galeri foto 1–3**, footer) + events PostHog `katalog_view`/`wa_click` (fetch, tanpa dep; key belum diset = no-op jujur) + seller: Pengaturan dipisah (**Profil usaha** internal / **Identitas toko** publik / **Katalog publik** slug+toggle+salin+share+**QR otomatis** via `qrcode` dynamic-import) + **foto produk 1–3** di form produk & **thumbnail** di daftar produk + **Smart Paste** di sidebar desktop (permintaan founder 3 Des) + Smart Paste **satu tombol** (pola dulu, AI otomatis bila rumit — `perluBantuanAi` + 5 test). pgTAP **598→631**, Vitest **271→301**; smoke staging **PASSED 28,9 dtk (22 CEK)** + produksi **18,0 dtk (22 CEK)**; bundle produksi **`index-Db8KJNDW.js`**, Worker **`9b12c8f4-8a76-4498-b098-a26e71674736`** (source berubah — dicatat), rollback `ced509ab-…`; DB forward-only. **Temuan**: backfill 0020 tidak mengisi `slug` baris lama → seller wajib isi slug (UI ada); roundtrip PowerShell mojibake kambuh (pakai node/edit tool); `watch()` RHF → `Controller`. **Terbuka (gate pra-pilot ≤10 Des)**: mode HP fisik/WAF + CEK10 akun baru + PostHog key; mapping smoke di `docs/evidence/katalog/smoke-mapping.txt`; runbook pilot di `docs/RUNBOOK-PILOT.md`.
- **Slice A profil & identitas toko PRODUKSI 2 Des** (tag `profil-toko-production-v1` → `9b4c92e`): migrasi `0020_profil_usaha.sql` (kolom nullable `logo_path`+`deskripsi_singkat` + CHECK ≤200 + **backfill idempotent** `nama_toko=businesses.nama` + bucket publik `katalog-media` 1 MB jpeg/png/webp + policy owner-prefix + **REVOKE anon/service_role** — temuan: `0017` tidak menutup default privileges); UI satu form "Profil usaha & katalog" (nama/jenis/metode_bayar/deskripsi) + logo upload/ganti/hapus + HeaderToko logo/fallback inisial + `KartuUploadGambar` reusable (slice B). pgTAP **584→598**, Vitest **260→271**; CI staging `46790210759` + produksi `46801292304`; bundle produksi **`index-QPfVbnTv.js`** (staging `index-T2c8UuUX.js`), Worker `ced509ab-a1e2-4ae1-bdb3-c5b6a7918698` (**source unchanged**; wrangler tetap membuat versi baru — dicatat, bukan diklaim unchanged ID); smoke staging & produksi **13/13** (anon storage 400 / tabel 401 / lintas usaha 0 / boundary 200 / G7 16→16 / restore data). Rollback `ced509ab` (sebelumnya `4c7388a2`); DB forward-only. **Terbuka (gate pra-pilot ≤10 Des)**: mode HP fisik/WAF + CEK10 akun baru (dev-lokal Mailpit). Berikutnya: **PREP slice B** (katalog M9 Fase 1 + foto produk; strategi baca publik `store_profiles` = keputusan slice B).
- **G1 AppShell PRODUKSI 2 Des** (tag `g1-production-v1` → `1e20294`): AppShell + bottom-nav mobile 5 tujuan (Beranda/Pesanan/**Paste tengah**/Produk/Keuangan→`/reports/daily`) + sidebar desktop 7 entri §3 (Laporan = toggle submenu 4 laporan, Opsi A) + **gear Pengaturan** di `HeaderToko` + F2 (duplikasi nav settings dihapus); router `main.tsx` 3 grup (shell 8 halaman / auth-only sub-halaman / publik) — halaman tersentuh hanya `settings.tsx`, `auth.tsx` & `vite.config.ts` tak berubah. pgTAP **tetap 584** (nol DB, migrate "up to date"); Vitest **252→260** (RED dulu: `Cannot find module`); guard F3 pola `â€™` + RED fixture. Smoke: staging **18/18** (desktop+viewport HP; HP staging DNS gagal #61) + produksi **18/18 desktop 23,6 dtk** (mode HP produksi **WAF `net::ERR_FAILED` #46** — bukti HP = cek manual founder incognito). CI staging `46682261199` + produksi `46776796647`; bundle produksi **`index-DzVf33ls.js`**, Worker **`4c7388a2-3557-48ac-8be3-abbf46212942`**; rollback baseline baru `4c7388a2-…`. Review MERGE (F1–F6, termasuk F4 highlight parent "Laporan" = unit-only karena sub-laporan tanpa shell). **SSoT v2.2 + ROADMAP W4 disinkron**: foto produk (kolom `foto_paths` maks-3 **sudah ada** sejak 0002; bucket belum) & logo/deskripsi toko = **isi M9 Fase 1** (slice A profil & identitas → slice B katalog + `og:image` Worker; re-open gap audit G7; quotation **TOLAK** MVP; laporan formal pascalaunch). Berikutnya: **PREP slice A** (bukan menunggu 3 Des).
- **QRIS seller PRODUKSI 1 Des** (tag `qris-production-v1` → `7b1db29`): migrasi `0019_qris_seller.sql` (tabel `payment_qris` + RLS owner + RPC `get_public_qris` aktif-saja + bucket privat `qris-seller` 1 MB/JPG-PNG), Worker `GET /api/public/order/:token/qris` (404 paritas, signed URL 10 mnt, no-store, ratelimit 30/mnt), UI upload/ganti/nonaktif/hapus + QR + lightbox di halaman pembeli. pgTAP **557→584** (27 assertion RED dulu), Vitest **247→252** (5 RED dulu); CI `46634516655` + `46639234264` staging, produksi `46665419893` → bundle **`index-BXaRVYY3.js`**, Worker **`ddb8b54c-6b5a-4bdb-96ae-ebfd9c173d9b`**; smoke staging & produksi **13/13** (probe anon 400/401, lintas usaha 0, G7 payments tak berubah); cleanup: order uji BATAL, QRIS 0 baris. **Prasyarat deploy: Worker wajib punya secret `SUPABASE_SERVICE_ROLE_KEY`** (dipasang staging+production 1 Des). Rollback `2cc54ca6-…`. Berikutnya: **G1 AppShell 4–10 Des** (tidak bergeser).
- **UI quick wins PRODUKSI 1 Des** (tag `ui-quickwins-production-v1` → `ebf3bb7`): bundle `index-B91hF5PU.js`, Worker `2cc54ca6-3e3a-4803-b231-6720c7bc4bd0`, CI `46590230210` (quality+deploy), tanpa migrasi; guard `check:mojibake` (pola+BOM, `apps/web/src`) permanen di CI; G4 5 baris/3 file; G3 `HeaderToko` di `/`,`/orders`,`/products`,`/settings`; G5 onboarding (progress 2/3→penuh, Lucide, tanpa gambar Google); smoke staging 3× (bundle staging **`index-BL_hm6Io.js`**) + produksi (14,3 dtk); evidence `docs/evidence/ui-quickwins/`. **Berikutnya (ACC 1 Des):** QRIS seller opsional 2–4 Des; logo/avatar toko opsional menyusul; G1 AppShell 4–10 Des.
- **Audit UI/UX global 1 Des (docs-only, tanpa kode)**: 29/29 entri route berstatus (`plans/W4-AUDIT-UIUX.md`), gap G1–G10 + estimasi di `docs/UI-UX.md` §11 — wajib-sebelum-pilot hanya **G1 navigasi global** (AppShell/bottom-nav/sidebar; grep = 0) **+ G2 Beranda**; `catat_uang_keluar` & katalog M9 belum-dibuat; legal `/privasi`/`/syarat` masih placeholder (DoD #8, jalur legal). Angka kanonik tidak berubah (pgTAP 557 / Vitest 247).
- UX 1 Des: daftar pesanan — pencarian (nomor/nama/telepon), tab Semua/status + jumlah, warna badge per status, bar progres 5 tahap per kartu; hapus pesanan TIDAK diizinkan (catatan transaksi) — arsip = backlog; Vitest **247**; bundle staging `index-DQ4QnsDW.js`.
- Modul selesai: M2 (produk, varian, alias, stok, kuota paket, RPC create_product/record_stock_move); M3 (Smart Paste parser pola + fallback AI berkuota + konfirmasi order + admin parser + PWA share target); M4 (manual order, status machine, DP/pelunasan/COD, jurnal T1–T7/T9–T12, stok KELUAR+retur, gagal_kirim, UI 4 lane); M5 (stok + HPP rata-rata bergerak, blokir stok minus, UI `/stock` + `/stock/adjust` + drawer riwayat).
- M8 `[x]` **PRODUKSI v3 1 Des** (tag `m8-production-v3` → `77204b1`): CI `46551476286` 4/4 (quality+deploy), Worker Version `33c5bc96-9fa6-488b-892b-dc24ed03b8a3`, bundle `index-liqlkr5K.js` (hash produksi; staging `index-DQ4QnsDW.js`), tanpa migrasi baru (DB "up to date", terakhir `0018`); smoke produksi 4 suite **PASSED** (m8 16,4 + p1 14,4 + t10 15,9 + sisa 14,8 dtk) + assert string kunci bundle (`Saya sudah transfer`, `Bagikan update`, `Kirim pesanan`, `Cari nomor pesanan, nama, atau telepon`); pgTAP **557** / Vitest **247**; evidence `docs/evidence/m8/production/v3/`; tag dibuat sebelum docs penutup (pola #75). `/ecc-review` **MERGE** (F1 encoding self-inflicted → restore + re-bukti `m8-t10` PASSED 16,0 dtk); CI penutup `46557089177` @ `15fff55`.
- M8 `[~]` **P0+P1+Pengaturan PRODUKSI 29 Nov** (tag `m8-production-v2` → `aac71da`): migrasi `0017_m8_public_order.sql` (`store_profiles`/`bank_accounts` + RLS owner; RPC `get_public_order` SECURITY DEFINER masking + `rotate_share_token` guard owner; `orders.nomor`/`share_token` sudah ada sejak 0003) + `0017` pgTAP RED 28→HIJAU → kanonik **`Files=17, Tests=533`**; `buyer-status.ts` 9-langkah + masking + panel DP (RED→HIJAU 24), Worker `GET /api/public/order/:token` rate-limit + no-store (RED probe→HIJAU 6), halaman buyer `/t/:token` + guard SW `navigateFallbackDenylist /t/*` + onboarding langkah opsional identitas toko (RED→HIJAU 5) + seller share/preview/rotasi di `/orders/:id`; Vitest **202**; smoke HP `e8c955c3` staging **PASSED 19 dtk** — 5 tahap status di link sama (menunggu→DP→lunas→siap→dikirim+resi→selesai), salin rekening, masking `0813-****-5678`, rotasi→404; bug BIGINT-jsonb-number tertangkap smoke → `parseRupiah` (REVIEW RV-001). CI staging `46166054240` + `46169845078` + `46170582925` 4/4; bundle staging `index-BZCE2EPd.js`. **Produksi 29 Nov:** deploy `production.yml` run `46213965210` (quality + deploy-production sukses), migrasi `0017` ter-apply, Worker `gerailo-production` Version `f537c26c-f598-48e0-9a87-5db99eef62f1`, bundle `index-DnDryxyt.js`, health OK; smoke HP produksi **PASSED 2× (14,7 dtk + 13,2 dtk)** alur sama penuh di produksi (order uji `ORD-20261129-001`/`002`, identitas toko = nama usaha, rekening uji BCA 777888999); tag `m8-production-v1` → `7ab2bd0`; evidence `docs/evidence/m8/` + `docs/evidence/m8/production/`. Rollback target Worker M6 `80fc7512-9cc2-41d6-bd50-9daec8385b8b`; `0017` additive-only. **P1 staging 29 Nov:** migrasi `0018_m8_payment_reports.sql` (tabel `payment_reports` DILAPORKAN/KONFIRMASI/DITOLAK + RLS SELECT-owner-saja + RPC `add_payment_report` by token & `resolve_payment_report` guard owner sekali-putus + `get_public_order.laporan_pending`) — pgTAP RED 26→HIJAU → kanonik **`Files=18, Tests=557`**; `buyer-status` langkah 3 "Menunggu konfirmasi" (RED→HIJAU 27); Worker `POST /api/public/order/:token/payment-report` rate-limit ketat 5/menit (RED probe→HIJAU 11); UI form lapor buyer + kartu laporan seller (uang tetap HANYA `record_payment`); Vitest **210**; smoke HP P1 **PASSED 14,4 dtk** 8 CEK dengan 2 test negatif REST (lapor & resolve TIDAK menulis payments/jurnal/status); CI `46228585825` + `46229897210` 4/4, bundle `index-BeXK4l8B.js`, migrasi `0018` ter-apply staging; wiring POST tertangkap smoke → RV-004 (fix `32a912c`). **Deploy produksi P1+Pengaturan 29 Nov:** `production.yml` run `46234269383` (quality + deploy sukses), migrasi `0018` ter-apply produksi, Worker Version `397c1279-77b2-464b-b874-c7e45f227f47`, bundle `index-CWiyMheW.js`, health OK; smoke **desktop** produksi (WAF/CF menahan IP HP sementara — pola #46/#61 tetap dicatat) **P0 PASSED 18,4 dtk + P1 PASSED 15,3 dtk + T10 PASSED 17,0 dtk** (5 CEK: nama toko berubah → buyer page ikut → rekening nonaktif → fallback "Hubungi toko" → aktifkan kembali; order uji di-cancel); tag `m8-production-v2` → `aac71da`; evidence `docs/evidence/m8/production/` (t10-retest-results.json). **P1 sisa (PDF print, resi link-tracking, template update WA) SELESAI STAGING 30 Nov** — kuitansi PDF buyer + print CSS, `kurir.ts` (8 kurir, JNE tanpa deep-link GET → teks biasa), `wa-update.ts` (7 status + pending + fallback); smoke dua-mode PASSED 17,8 dtk, Vitest 213→228, pgTAP tetap 557, bundle `index-37yR0Fr3.js` → `index-C8IGge1v.js`, evidence `docs/evidence/m8/sisa/`; **P1 sisa + review UI: cek manual founder 1 Des OK (print native, share sheet, satu-ketukan) — staging siap produksi, menunggu ACC promosi**; review UI 30 Nov–1 Des: konfirmasi satu-ketukan + template detail, share sheet seller, stepper 5 tahap buyer, form kurir selalu tampil (tombol kirim ganda dihapus), UX daftar pesanan (cari/filter/warna/progres); evidence penutup `docs/evidence/m8/closing/`; review di `REVIEW.md`.
- M6 `[x]` produksi 28 Nov: UI `/customers` + `/customers/:id` (profil, histori, 3 statistik), autocomplete `/orders/new` + badge arsip; RPC `upsert_customer`/`update_customer`/`set_customer_aktif`/`hapus_customer` + kolom `aktif` (arsip; FK RESTRICT tetap menolak hapus ber-order; view M7 tidak difilter). pgTAP RED 0/24 → **`Files=16, Tests=499`**; Vitest **165**; CI staging `46130448964` 4/4, bundle `index-BNDjihVf.js`; smoke HP staging `e8c955c3` 8/8 CEK1–CEK8; produksi: CI `46132777400` 4/4, Worker `80fc7512-9cc2-41d6-bd50-9daec8385b8b`, bundle `index-CYTvk6cO.js`, migrasi `0016` ter-apply, smoke HP produksi 8/8 (stats 375.000/1, piutang+UMP 0; pelanggan uji dibersihkan 204); tag `m6-production-v1` → `e967b8d`; evidence `docs/evidence/m6/` + `docs/evidence/m6/production/` (PII masked).
- M7 `[x]` produksi 28 Nov: views `v_pnl_bulan`/`v_arus_kas`/`v_piutang_ump` (security_invoker; piutang **1-1030** vs UMP **2-2010** terpisah), dashboard 4 angka + 4 route `/reports/*`, export CSV Worker (whitelist zod, BOM RFC-4180, angka mentah, ISO) + CSV `persediaan`, print CSS. pgTAP kanonik **`Files=15, Tests=475`**; Vitest **158** (golden boundary bulan P&L MERAH 3/5 → HIJAU); timing 90,4 ms @ ~80k lines. CI produksi `46111829074` 4/4, migrasi `0015` ter-apply, Worker Version `3b4e9c52-6013-4ef5-bd36-e41c79cbbabb`, bundle `index-q9tXteDE.js`; tag `m7-production-v1` → `f6e1be6`. Smoke HP `e8c955c3` 10/10 (dashboard = REST JWT; rekap per-akun; Σ CSV = kartu persediaan; PII di-mask); evidence `docs/evidence/m7/` + `docs/evidence/m7/production/`.
- M5 `[x]` produksi 27 Nov: `record_stock_move` lean + blokir `PENYESUAIAN` minus (`STOK_TIDAK_CUKUP`, 22023); UI `/stock` + `/stock/adjust` + drawer riwayat reusable; T8 manual prefill dari MASUK terakhir. pgTAP kanonik `Files=14, Tests=458` (RED 4 gagal sebelum migrasi `0014`), Vitest 128, lint/typecheck/build hijau. CI staging `45931832498` 4/4 (`index-UaU8g1fa.js`); CI produksi `45966741343` 4/4, Worker Version `023a5055-2957-4e24-b104-f5fcbcb7813c`, bundle `index-DpG1p5iU.js`, health OK, migrasi `0014` ter-apply. Smoke HP `e8c955c3` staging 8/8 + produksi 8/8 (CEK5 order penuh via UI); evidence `docs/evidence/m5/` + `docs/evidence/m5/production/`.
- M3 `[x]` — iOS fisik BELUM diuji (perangkat tidak tersedia); jalur clipboard terverifikasi di Android/desktop. Uji iOS 5 menit saat perangkat tersedia: Safari → Add to Home Screen → PWA standalone → salin teks WA → /share → tempel → konfirmasi → order DRAFT. pgTAP 98, Vitest 93, lint/typecheck/build hijau; RLS/RPC diuji. Golden #12: AI menyelesaikan typo katalog & membatasi akurasi ke `SEDANG`. Admin parser 200: 6 kartu metrik + baris AI `nvidia/nemotron-3-ultra-550b-a55b`. Konfirmasi order `9b9a5140-eb0e-4e13-a5ca-d65d260fb3c9` dan share target `f65b34da-0d89-4125-ad03-122134c8bdfc` + clipboard `9a0d6661-1b1e-4a63-bde5-7239a58500a5`: DRAFT, ongkir 15000, DP 50000, total 165000, 2× Sosis @75000 dari katalog.
- UX M4 25 Nov: `apps/web/src/lib/order-presentation.ts` + golden test, daftar kerja 4 lane, detail order Next Best Action; UI-only tanpa RPC/schema/RLS/business logic. `pnpm lint` 0 error (1 warning lama), `pnpm typecheck`, `pnpm test` 105, `pnpm build`, `git diff --check` hijau. Bundle staging awal `index-DoWfl7yR.js` + `index-mN0Q7tUp.css` (CI `45570443621` hijau 4/4); bundle fix `index-DTeG_QNY.js` + `index-mN0Q7tUp.css` (CI `45598889915` hijau 4/4); aset dicek mengandung "Langkah berikutnya", "Periksa & konfirmasi", "Masih ada sisa", "Simpan pesanan", "Pesanan Baru", "Tandai diterima/selesai", "Catat COD diterima".
- Smoke HP 25 Nov: Playwright/CDP Android `e8c955c3` via port 9223; bundle `index-DoWfl7yR.js` terverifikasi di staging. CEK0–CEK4/CEK7/CEK8 PASS pada `ORD-20261123-001` (DRAFT→DIKONFIRMASI→DP_DITERIMA→lunas→SIAP_DIKIRIM→DIKIRIM→SELESAI). CEK9 dilewati (tidak ada order BATAL; dilarang mengubah). CEK5/CEK6 awalnya FAIL karena `metode_bayar` Supabase berbentuk array `["COD"]` tetapi dibandingkan sebagai string; diperbaiki via `adalahCod()` + golden test, lalu PASS di dev server Android pada `ORD-20261125-007` dan di staging pada `ORD-20261125-008` (COD `DIKIRIM` → "Catat COD diterima" → auto-SELESAI/Lunas). Deploy staging fix sukses; produksi di-promote 25 Nov.
- M1 parsial: auth OTP, usaha, 19 COA, settings. **Sisa M1 (backlog)**: edit profil usaha, edit pengaturan. Kolom `pdpr_consent_at` sudah masuk migrasi 0003.
- Deploy staging terakhir: 25 Nov 2026 — https://gerailo-staging.mdimas-jobs.workers.dev (CI run `45598889915` hijau 4/4; db-migrate + deploy staging sukses); bundle `/assets/index-DTeG_QNY.js` + `/assets/index-mN0Q7tUp.css`. Aset sudah dicek mengandung "Langkah berikutnya", "Periksa & konfirmasi", "Masih ada sisa", "Simpan pesanan", "Pesanan Baru", "Tandai diterima/selesai", "Catat COD diterima". Route Worker `/api/payments/midtrans/token` masih ada di staging (401 tanpa JWT) tetapi tidak dipakai M4; Midtrans per-seller ditunda. Device USB `e8c955c3` dulu membuka detail `ORD-20261124-001`: "Bayar online" + "Lihat bukti" → signed URL Supabase Storage. Service worker pada perangkat lama masih bisa menyajikan bundle lama; sebelum re-test: unregister SW / hapus Cache Storage. Laporan M3: `plans/W2-M3-SMART-PASTE.md` + `docs/MODULES/M3-SMART-PASTE.md`. Deploy staging terakhir 26 Nov 2026: CI `45788400727` 4/4, bundle `/assets/index-Zbfd4X71.js` + `/assets/index-mN0Q7tUp.css`.
- Deploy staging M6 28 Nov 2026: CI `46130448964` 4/4 (quality, db-tests, db-migrate-staging, deploy-staging); bundle `/assets/index-BNDjihVf.js`; pgTAP `Files=16, Tests=499`; migrasi `0016` ter-apply staging.
- Deploy staging M7 28 Nov 2026: CI `46109283876` 4/4 (quality, db-tests, db-migrate-staging, deploy-staging); bundle `/assets/index-CnT9Rifp.js`; pgTAP `Files=15, Tests=475`; views `0015` ter-apply staging.
- Deploy produksi M6 28 Nov 2026: CI `46132777400` 4/4 (workflow `production.yml`, environment `production`, approval reviewer founder); migrasi `0016_m6_customers.sql` ter-apply; Worker `gerailo-production` version `80fc7512-9cc2-41d6-bd50-9daec8385b8b`, bundle `/assets/index-CYTvk6cO.js`, health OK; tag `m6-production-v1` → `e967b8d`; smoke HP produksi 8/8 (stats 375.000/1, piutang+UMP 0, data uji dihapus 204); evidence `docs/evidence/m6/production/`. Rollback target M7 Worker `3b4e9c52-6013-4ef5-bd36-e41c79cbbabb`; `0016` additive-only.
- Deploy produksi M7 28 Nov 2026: prasyarat commit `f6e1be6` + CI `46111609810` 4/4; deploy `production.yml` run `46111829074` 4/4 (approval reviewer founder), migrasi `0015` ter-apply, Worker `gerailo-production` version `3b4e9c52-6013-4ef5-bd36-e41c79cbbabb`, bundle `/assets/index-q9tXteDE.js`, health OK; tag `m7-production-v1` → `f6e1be6`. Smoke HP `e8c955c3` 10/10 (rekap per-akun: kas 615.000, pendapatan 615.000, HPP 205.000, beban 0, piutang/UMP 0; Σ CSV persediaan = 993.000); evidence `docs/evidence/m7/production/`. Rollback target Worker `023a5055-2957-4e24-b104-f5fcbcb7813c` (M5); `0015` additive-only.
- Deploy staging M5 27 Nov 2026: CI `45931832498` 4/4 (quality, db-tests, db-migrate-staging, deploy-staging); bundle `/assets/index-UaU8g1fa.js`; pgTAP `Files=14, Tests=458`.
- Deploy produksi M5 27 Nov 2026: CI `45966741343` 4/4 (workflow `production.yml`, environment `production`); migrasi `0014_m5_stock.sql` ter-apply; Worker `gerailo-production` version `023a5055-2957-4e24-b104-f5fcbcb7813c`, bundle `/assets/index-DpG1p5iU.js`, health OK; tag `m5-production-v1` (commit `ffbc7c7`). Smoke HP `e8c955c3` CEK1–CEK5b 8/8 (CEK5 order penuh via UI), evidence `docs/evidence/m5/production/`. Rollback target Worker `2dcaea96-f34b-4d88-aee7-d94fd3390e8e` (M4); `0014` additive-only.
- Deploy produksi 25 Nov 2026: https://gerailo-production.mdimas-jobs.workers.dev — Worker `gerailo-production` dibuat, migrasi 0001–0009 ter-apply, auth site_url/redirect production + OTP 6 di-push, bundle `/assets/index-BRLaIdz4.js` + `/assets/index-mN0Q7tUp.css`, health `{"status":"ok","service":"gerailo-worker"}`, version `57a2c302-032a-4a37-bddf-44d9544b84cf`. Isi bundle dicek mengandung "Langkah berikutnya", "Periksa & konfirmasi", "Masih ada sisa", "Tandai siap dikirim", "Tandai diterima/selesai", "Catat COD diterima". Midtrans per-seller tidak aktif; tidak ada `service_role` di Worker produksi.
- Deploy produksi terakhir 26 Nov 2026: https://gerailo-production.mdimas-jobs.workers.dev — bundle `/assets/index-DgwjxP9i.js` + `/assets/index-mN0Q7tUp.css`, version `2dcaea96-f34b-4d88-aee7-d94fd3390e8e`, health OK, migrasi `0010`–`0013` ter-apply. Bundle dicek mengandung `PELUNASAN`, `STOK_TIDAK_CUKUP`, `Jurnal otomatis aktif`, `Catat COD diterima`; TANPA "Bayar online"/"Buat QRIS/VA". Login produksi via magic link Supabase default (template OTP 6 produksi belum custom); `/auth/callback` sukses.
- Tag produksi `m4-production-v1` (commit `ecf798a`) → Worker Version ID `2dcaea96-f34b-4d88-aee7-d94fd3390e8e` → bundle `index-DgwjxP9i.js`; rollback Worker via `wrangler versions rollback`, database forward-only (tanpa down-migration).
- Deploy M3 staging: secrets Worker `LLM_API_KEY`, `ADMIN_EMAILS`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` terdaftar; usaha staging sudah `STARTER`. Android: WebAPK staging `org.chromium.webapk.a31e5d83e0e7d8c17_v2` ter-install via Chrome 157 ⋮ → "Install and create shortcut" → Install; target CDP `standalone: true`. SEND intent ke `ShareActivity` membuka `/share?text=...`, review → koreksi produk → DRAFT. iOS: tidak ada perangkat fisik; jalur salin-tempel diverifikasi lewat clipboard API + `/share` → AI → konfirmasi → DRAFT.
- Halangan: KYC seller tidak lagi relevan; KYC Gerailo baru diperlukan saat slice billing langganan. Verifikasi Safari/iOS fisik tetap dicatat sebagai catatan founder.
- Sesi lama dibekukan setelah clean tree + `HEAD=origin/main` dikonfirmasi; M5 dilarang keras dimulai di sesi lama (ADR-13).
