# W4-G1-APPSHELL — Navigasi global (bottom-nav 5 tujuan + sidebar desktop)

> dibuat oleh /ecc-plan pada 2 Des 2026 · status: **SELESAI — produksi 2 Des 2026 (tag `g1-production-v1` → `1e20294`)**
> Gap G1 = satu dari **dua** gap `wajib-sebelum-pilot` di `docs/UI-UX.md` §11.1 (G2 Beranda sengaja
> dipisah ke slice berikutnya; audit #85).
> ACC PREP founder 1 Des 2026: koreksi binding D1–D8 (semua diadopsi di bawah, tanpa diubah).
> Slice tunggal UI-only: **tanpa G2, tanpa billing/hardening, tanpa M9, tanpa DB/RPC/jurnal/Worker logic**.

## Tujuan sesi

Navigasi global terealisasi: halaman-halaman seller level-atas mendapat **bottom-nav mobile 5 tujuan**
(Beranda · Pesanan · Paste tengah menonjol · Produk · Keuangan) dan **sidebar desktop 7 entri** sesuai
UI-UX §3 verbatim; akses Pengaturan tersedia di mobile lewat ikon gear pada `HeaderToko` (D4);
`F2` tertutup (duplikasi nav di `/settings`); F3 = pola guard `â€™` ditambahkan dengan RED proof fixture.
Kondisi staging setelah sesi: app tetap berfungsi penuh (semua 29 route tetap hidup — smoke sweep),
nav tampil hanya di 8 halaman shell dan **benar-benar absen** di `/t/*`, `/auth/*`, `/onboarding`,
`/privasi`, `/syarat`, 404, dan sub-halaman (form/detail); laporan tetap bisa dicetak tanpa nav;
bundle baru di staging + produksi setelah ACC promosi; **angka pgTAP tetap 584 (nol DB)**;
Vitest 252 → 252+n; tag `g1-production-v1`; tenggat tuntas ≤10 Des.

## Keputusan founder ACC PREP (BINDING — disalin eksplisit, jangan diubah di EXECUTE)

- **D1** Layout-route tunggal + `app-shell/bottom-nav/sidebar` + `nav-items.ts`; nol diff per-halaman
  kecuali `settings.tsx`. `Beranda` **exact-match `"/"`**; tujuan lain prefix (`startsWith(path+"/")`).
  Shell menyediakan padding-bottom konten di mobile; nav `no-print`; `safe-area-inset-bottom`.
- **D2** Keuangan → `/reports/daily` **tanpa route baru**; label tetap "Keuangan". Verifikasi PLAN:
  jalur ke 3 laporan lain — **temuan: TIDAK ada** (`reports-daily.tsx` tanpa `Link`; `laporan-shell.tsx`
  hanya "← Beranda"). Sesuai instruksi founder: **jangan bikin route, catat gap, lanjut** (deep link
  tetap hidup; 4 link laporan ada di Beranda). Submenu sidebar "Laporan" (desain, di bawah) memberi
  jalur antar-laporan di **desktop**; di **mobile** tetap gap → BACKLOG.
- **D3** Sidebar **7 entri dari §3 verbatim**: `Beranda, Pesanan, Produk & Stok, Pelanggan, Keuangan,
  Laporan, Pengaturan`. Verifikasi PLAN: §3 terbaca **tegas** — entri ke-7 = **"Laporan"** (terpisah
  dari "Keuangan"), BUKAN Smart Paste/Stok → **tidak perlu stop**. Bottom-nav mobile tetap 5 tujuan.
- **D4** Ikon **gear → `/settings` ditambahkan ke `header-toko.tsx`** (1 file komponen, dalam scope
  ACC ini). Halaman shell tanpa HeaderToko (`/paste`, `/customers`, `/stock`, `/reports/daily`)
  menerima jalur tak langsung dulu (Beranda → Pengaturan) → catat G3-sisa. **Dilarang** item nav
  ke-6 di mobile.
- **D5** Pengecualian nav: daftar PLAN + 3 tambahan founder: **`/privasi`, `/syarat`, wildcard `*`**
  — semuanya tanpa nav. Dibekukan sebagai fixture `pakaiShell()` dan dites negatif.
- **D6** F2: hapus tombol bawah `settings.tsx:64-69` ("Kembali ke beranda"), sisakan tautan header.
  Tautan "← Beranda" manual di 7 file lain **tidak** dibersihkan sesi ini (G3-sisa).
- **D7** F3: pola `â€™` masuk `scripts/check-mojibake.mjs` — **RED proof wajib artefak guard pada
  fixture** berisi `â€™` + satu run guard di tree bersih = 0 false positive sebelum commit. Edit tool
  saja (LESSONS #84/#87; probe grep manual non-ASCII tak andal).
- **D8** Routing model sesuai `sop/MODEL-ROUTING.md` **tanpa deviasi**: GLM = PREP/PLAN/golden test/
  RED probe/review; DeepSeek 4.1 Flash = implementasi pasca-test beku + docs/smoke/evidence.
  Implementasi kena stop condition 2× → minta deviasi GLM-full **eksplisit di plan** dengan ACC.
- **Kalender**: mulai sekarang (lebih awal dari 4 Des dibolehkan; batas terlambat = 4 Des);
  tuntas ≤10 Des; 11–16 Des = **M9 Fase 1 + sisa M1** (dikunci SSoT §1/§20) — G1 molor → **pangkas
  scope G1** (mis. sidebar disederhanakan) dengan ACC, jangan geser kalender. Sinkronisasi baris W4
  `docs/ROADMAP.md` = dalam commit docs penutup (lewat review), bukan scope terpisah.
- **Provenance tambahan**: bukti "nol DB" = log `db-migrate-staging` *up to date* + pgTAP tetap 584
  di CI log, masuk evidence. Assert diff review: `vite.config.ts` (SW `navigateFallbackDenylist
  /t/*`) **tidak berubah**.
- **Risiko tambahan founder**: smoke menyapu **semua 8 halaman shell** + representatif non-shell
  (bukan hanya 5 tujuan); breakpoint `md` default Tailwind (CSS-first — verifikasi: `tailwind.config`
  tidak ada); **stop condition (v)**: bila layout-route memaksa menyentuh **>2 file halaman** →
  berhenti & lapor, revisi strategi di PLAN, jangan improvisasi di EXECUTE.
- **Tag produksi**: `g1-production-v1`, dibuat **sebelum** docs penutup (pola #75).

## Konteks yang dibaca

- [x] AGENTS.md (PROSES WAJIB + status QRIS produksi + kalender)
- [x] sop/HARD-RULES.md (6 butir — khusus #5 angka kanonik, #6 provenance)
- [x] LESSONS-LEARNED #50–#87 (khusus #40 SW cache, #74/#77 smoke dua-mode, #84/#87 encoding,
  #75 tag-before-docs, #85/#86 audit & quick wins, #87 rollback baseline `ddb8b54c-…`)
- [x] docs/UI-UX.md §1–§5 (§3 navigasi — sumber fixture; §11.1 G1) + §11.4
- [x] plans/W4-AUDIT-UIUX.md (bukti grep=0; daftar 29 route; 8 file "← Beranda" manual)
- [x] plans/W4-UI-QUICKWINS.md (HeaderToko G3, guard mojibake, F2/F3 asal)
- [x] plans/TEMPLATE-PLAN.md · sop/SWARM-DISCIPLINE.md · sop/MODEL-ROUTING.md
- [x] rules/00-iron-rules.md (#1 scope freeze, §13 halaman publik — nav TIDAK boleh bocor)
- [x] design/stitch/beranda_operasional/code.html:275 (nav Stitch: data-path beranda/pesanan/
  smart-paste/produk/keuangan; badge pesanan)
- [x] Kode: `main.tsx` (flat, tanpa layout) · `lib/auth.tsx` (`RequireAuth({children})` — tidak perlu
  diubah) · `components/header-toko.tsx` · `routes/settings.tsx:39-69` (F2) · `products.tsx:117`
  (tautan Produk→Stok ADA ✓) · `laporan-shell.tsx` + `reports-daily.tsx` (jalur antar-laporan TIDAK ada)
- [x] Toolchain: react-router `^8.5.2` (nested layout + `<Outlet/>` didukung) · Tailwind v4 CSS-first
  (breakpoint `md` default 768px) · unit test web colocated `apps/web/src/lib/*.test.ts` (pola
  `order-presentation.test.ts`; tanpa testing-library → UI diuji via smoke, unit = pure function)
- N/A: docs/DATA-MODEL.md · docs/API-CONTRACTS.md · docs/ACCOUNTING-RULES.md — **nol DB/RPC/endpoint/keuangan**.

## Keputusan desain dibekukan (usulan PLAN — final di GATE PLAN)

1. **Pemetaan tujuan nav (mobile 5):** Beranda=`/` (exact) · Pesanan=`/orders` (prefix) ·
   Paste=`/paste` (prefix; tombol tengah menonjol ala Stitch) · Produk=`/products` (prefix) ·
   Keuangan=`/reports/daily` (exact; D2).
2. **Sidebar desktop (7 entri §3 verbatim):** Beranda=`/` · Pesanan=`/orders` · **Produk & Stok**=
   `/products` (stok diakses dari sana — tautan `products.tsx:117` sudah ada) · Pelanggan=`/customers` ·
   Keuangan=`/reports/daily` · **Laporan = entri ber-submenu (collapse) berisi 4 deep-link**:
   Harian `/reports/daily`, Laba Rugi `/reports/pnl`, Arus Kas `/reports/cashflow`,
   Piutang & UMP `/reports/receivables` — sekaligus menutup jalur antar-laporan di desktop; Pengaturan=`/settings`.
   **Detail beku (ACC PLAN 2 Des — Opsi A):** default **collapsed**; klik label "Laporan" = **toggle
   `<button>` + `aria-expanded` + chevron**, bukan navigate; parent highlight saat path match
   `/reports/{pnl,cashflow,receivables}` (semantik #3) — di `/reports/daily` yang aktif tetap **Keuangan**,
   tanpa exception; 4 anak urutan & label **persis** 4 link laporan di Beranda.
3. **Semantik aktif (D1):** mobile — `"/"` exact→Beranda; `startsWith("/orders")`→Pesanan;
   `startsWith("/paste")`→Paste; `startsWith("/products")`→Produk; exact `/reports/daily`→Keuangan;
   path lain = tidak ada yang aktif (idle, bukan salah). Sidebar — daftar di atas + `/stock*`→
   Produk & Stok; `/customers*`→Pelanggan; `/reports/{pnl,cashflow,receivables}`→Laporan;
   `/settings`→Pengaturan.
4. **Fixture `pakaiShell(path)` (beku, dites negatif):**
   - **TAMPIL (8):** `/`, `/orders`, `/paste`, `/products`, `/customers`, `/stock`,
     `/reports/daily`, `/settings`.
   - **TANPA (17):** `/auth/*` (3), `/onboarding`, `/share`, `/admin/parser`, `/t/:token`,
     `/paste/confirm`, `/orders/new`, `/orders/:id`, `/products/new`, `/products/:id/edit`,
     `/stock/adjust`, `/customers/:id`, `/reports/pnl`, `/reports/cashflow`, `/reports/receivables`,
     `/privasi`, `/syarat`; plus wildcard `*` (404). `/tes-smart-paste` = redirect → tidak pernah
     render (dicatat n-a di fixture).
5. **Struktur router (`main.tsx` — 1 file):** tiga grup —
   (a) `{ element: <RequireAuth><AppShell/></RequireAuth>, children: [8 route shell, path relatif] }`
   (AppShell me-render `<Outlet/>`); (b) `{ element: <RequireAuth><Outlet/></RequireAuth>,
   children: [sub-halaman seller tanpa shell] }` — **`auth.tsx` TIDAK diubah** (RequireAuth
   `children` kompatibel); (c) publik flat: `/t/:token`, `/auth/*`, `/privasi`, `/syarat`, `*`.
   Rute tidak dihapus/berganti path — konversi flat→nested di dalam grup yang sama.
6. **Teknis nav (D1):** `bottom-0 fixed z-50` + `pb-[env(safe-area-inset-bottom)]`; konten shell
   `pb-24 md:pb-0`; nav & sidebar berclass `no-print` (CSS print M7 sudah ada di `index.css:37-38`);
   badge jumlah pesanan aktif ala Stitch = **opsional** — hanya bila data sudah ada di halaman
   (TanStack Query cache existing), **tanpa fetch baru** (N1); jika ambigu, skip + catat.
7. **Ikon:** Lucide saja (keputusan mengikat — tanpa Material Symbols).
8. **Badge jumlah pesanan di nav: SKIP slice ini** (ACC PLAN catatan 3a) — dipindah ke BACKLOG;
   N1/cache TanStack ambigu dan tidak ada test penjaganya. Nol dampak test.

### Catatan binding ACC PLAN (founder, 2 Des 2026 — disalin, jangan diubah)

- **3a** Badge pesanan: **SKIP** slice ini, pindah BACKLOG sekarang (jangan biarkan "opsional" hidup).
- **3b** Grup route mengikuti guard eksisting hari ini, bukan sebaliknya: yang hari ini `RequireAuth`
  masuk grup (b); yang publik masuk grup (c) — `/onboarding`, `/share`, `/admin/parser` ikut guard
  masing-masing saat ini. **Nol perubahan auth**; dibuktikan di CEK13.
- **3c** Bentuk test agar n ≤ 20 realistis: fixture array di-iterate **di dalam satu test case per
  blok** (bukan `test.each` per path); 4 blok ≈ 4–8 test.
- **3d** Doc hygiene (Task ⑪, non-blocking): (i) klaim "satu-satunya gap" vs G2 di BACKLOG — diseragamkan
  (G1 dari dua gap, G2 slice berikutnya); (ii) typo "publih" → "publik".

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Agent | Selesai |
|---|---|---|---|---|---|
| 1 | Verifikasi PLAN: §3 verbatim (Laporan=ke-7 ✓), Produk→Stok ✓, jalur antar-laporan TIDAK ada → catat gap+lanjut (D2), react-router/Tailwind/test-lokasi ✓, auth.tsx tidak perlu diubah ✓ | riset | — | GLM | [x] |
| 2 | **Golden test MERAH**: `nav-items.test.ts` — 4 blok (matrix di bawah): daftar 5 tujuan mobile, semantik aktif, fixture `pakaiShell` 26 path, sidebar 7 entri + submenu 4 laporan. Artefak MERAH disimpan | test | `apps/web/src/lib/nav-items.test.ts` | GLM | [ ] |
| 3 | F3: pola `â€™` masuk `check-mojibake.mjs` (edit tool) + **RED proof**: fixture file berisi `â€™` → guard MERAH; tree bersih → 0 false positive; commit chore | test+chore | `scripts/check-mojibake.mjs`, `docs/evidence/g1-appshell/red-guard-f3.txt` | GLM | [ ] |
| 4 | Implement `nav-items.ts` → HIJAU (4 blok hijau; artefak disimpan) | kode | `apps/web/src/lib/nav-items.ts` | DeepSeek | [ ] |
| 5 | Implement shell: `app-shell.tsx` (Outlet + padding-bottom + safe-area), `bottom-nav.tsx` (5 tujuan, Paste menonjol, aktif, no-print, hidden ≥md), `sidebar.tsx` (7 entri verbatim + submenu Laporan, hidden <md) | kode | `apps/web/src/components/app-shell.tsx`, `bottom-nav.tsx`, `sidebar.tsx` | DeepSeek | [ ] |
| 6 | D4 gear → `header-toko.tsx` (ikon Settings → `/settings`, aria "Pengaturan") + F2 hapus tombol bawah `settings.tsx:64-69` | kode | `components/header-toko.tsx`, `routes/settings.tsx` | DeepSeek | [ ] |
| 7 | Wiring `main.tsx`: 3 grup route (shell / auth-only / publik) sesuai keputusan desain #5 | kode | `apps/web/src/main.tsx` | DeepSeek | [ ] |
| 8 | Quality lokal: `pnpm lint` 0 error · typecheck · `pnpm test` (252+n) · build · `check:mojibake` → push → CI staging hijau (quality + db-tests no-op + db-migrate "up to date" + deploy) → catat bundle staging | ops | — | DeepSeek | [x] CI `46682261199` 4/4 @ `46a0d45`; bundle **`index-BQ4V9qpa.js`**; pgTAP **584**; migrate "up to date" |
| 9 | **Smoke dua-mode** `tests/g1-smoke.spec.ts` CEK0–CEK14 (staging; CDP HP + desktop fallback) — semua lulus; artefak + screenshot ke `docs/evidence/g1-appshell/` | ops | `tests/g1-smoke.spec.ts` | DeepSeek | [x] staging **desktop+viewport HP 18/18 PASSED (1,1 mnt)**; mode HP staging **gagal DNS infra** (#61/#77) → HP **produksi** di Task 10 (HP terbukti bisa akses produksi) |
| 10 | Review `/ecc-review` (assert diff: `vite.config.ts`/deps tak berubah; file halaman tersentuh = `settings.tsx` saja ≤2) → cek manual founder → **ACC promosi** → `production.yml` + smoke produksi CEK0–CEK14 → tag **`g1-production-v1`** (sebelum docs) → provenance (CI, commit, bundle, Worker Version ID, tag) | ops | — | GLM+founder | [x] ACC 2 Des → CI **`46776796647`** → bundle **`index-DzVf33ls.js`** / Worker **`4c7388a2-…`** → smoke produksi **desktop 18/18 PASSED 23,6 dtk** (mode HP = WAF `net::ERR_FAILED` #46; cek manual founder HP incognito OK) → tag → `1e20294` |
| 11 | Penutup docs: AGENTS (status G1) · LESSONS **#88** · **sinkron baris W4 `docs/ROADMAP.md`** · **SSoT changelog v2.2** · laporan `/ecc-laporan` | docs | AGENTS.md, LESSONS-LEARNED.md, docs/ROADMAP.md, docs/SSOT/Gerailo_Blueprint.md | GLM | [x] |

## Golden test matrix (WAJIB — dibekukan di fase PLAN)

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| G1 | Daftar nav mobile | UI-UX §3 (5 tujuan) + beranda_operasional `code.html:275` (urutan data-path) | `navMobile` = 5 entri **berurutan**: Beranda(/), Pesanan(/orders), Paste(/paste), Produk(/products), Keuangan(/reports/daily); label & ikon Lucide; Paste punya penanda "menonjol" | `pnpm test` MERAH: `Cannot find module './nav-items.js'` — artefak `red-vitest.txt` | `apps/web/src/lib/nav-items.ts` + `nav-items.test.ts` |
| G2 | Semantik aktif | D1 (ACC founder) | aktif(`"/"`)=Beranda **hanya exact** (aktif(`/orders/123`)≠Beranda); aktif(`/orders/123`)=Pesanan; aktif(`/products/abc`)=Produk; aktif(`/reports/daily`)=Keuangan; aktif(`/customers`)=idle; aktif(`"/orders/"` trailing)=Pesanan; aktif(path+query) stabil | MERAH bersama G1 (modul tidak ada) | idem |
| G3 | Fixture `pakaiShell` | Keputusan desain #4 (D5 + 3 tambahan founder) | true untuk 8 path shell; **false** untuk: `/t/xyz`, `/auth/login`, `/auth/register`, `/auth/callback`, `/onboarding`, `/share`, `/admin/parser`, `/paste/confirm`, `/orders/new`, `/orders/abc`, `/products/new`, `/products/abc/edit`, `/stock/adjust`, `/customers/abc`, `/reports/pnl`, `/reports/cashflow`, `/reports/receivables`, `/privasi`, `/syarat`, `/apapa-saja` (wildcard); `/tes-smart-paste` = redirect (n-a) | MERAH bersama G1 | idem |
| G4 | Sidebar desktop | UI-UX §3 **verbatim** (7 entri) + D2 + keputusan #2 | `navSidebar` = 7 entri teks persis §3 (Beranda, Pesanan, "Produk & Stok", Pelanggan, Keuangan, Laporan, Pengaturan); submenu "Laporan" = 4 deep-link laporan; aktif: `/stock`→Produk & Stok, `/customers/x`→Pelanggan, `/reports/pnl`→Laporan, `/settings`→Pengaturan | MERAH bersama G1 | idem |
| S1 | Smoke CEK0 | kontrak CI (#56) | bundle yang disajikan = bundle CI staging (assert string) | bundle lama dari SW → CEK0 fail (pembersihan SW dulu, #40) | `tests/g1-smoke.spec.ts` |
| S2 | CEK1 nav tampil | §3 + Stitch | di `/`: nav 5 tujuan terlihat; Paste menonjol (tombol besar tengah); role `navigation` | nav belum ada saat RED → fail | idem |
| S3 | CEK2 navigasi + aktif (founder tambahan #5) | D1 | klik tiap 5 tujuan (client-side, tanpa reload) → URL benar + state aktif berpindah; dari `/orders/123` kembali → Pesanan aktif | state aktif salah → fail | idem |
| S4 | CEK3 sidebar desktop | D3 | viewport ≥768px: sidebar 7 entri verbatim; submenu Laporan expand → 4 link berfungsi; <768px sidebar absent | D3 salah → fail | idem |
| S5 | CEK4 gear Pengaturan (founder tambahan #1 / D4) | D4 | di `/` klik gear → `/settings`; di mobile tidak ada item nav ke-6 | gear hilang → fail | idem |
| S6 | CEK5–CEK6 negatif publik/auth | rules 00 §13 + D5 | `/t/:token` **tanpa** nav/footer-shell; `/auth/login` & `/onboarding` tanpa nav | nav bocor ke publik = FAIL KERAS (stop & fix) | idem |
| S7 | CEK7 sub-halaman | Stitch (header kembali) | `/orders/new`: tanpa nav; header "kembali" utuh; render tidak rusak (representatif non-shell) | konversi nested mematahkan route → fail | idem |
| S8 | CEK8 print (founder tambahan #2) | print CSS M7 + D1 | `/reports/daily` + `emulateMedia({media:'print'})` → nav/sidebar absent; `window.print()` tetap aman | nav ikut tercetak → fail | idem |
| S9 | CEK9 CTA terbawah (founder tambahan #3) | D1 | di `/orders` (list panjang): tombol/CTA terbawah bisa diklik — tidak tertutup nav | tertutup → fail | idem |
| S10 | CEK10 safe-area (founder tambahan #4) | D1 | di HP asli: home-indicator tidak menimpa label nav (screenshot evidence) | — | idem |
| S11 | CEK11 F2 | D6 | `/settings`: hanya 1 tautan "← Beranda" (header); tombol bawah "Kembali ke beranda" **hilang**; QRIS & rekening tetap berfungsi | masih dobel → fail | idem |
| S12 | CEK12 negatif legal/404 (founder tambahan #6 / D5) | D5 | `/privasi`, `/syarat`, 404 → tanpa nav | nav bocor → fail | idem |
| S13 | CEK13 sweep 8 halaman shell (founder tambahan) | risiko flat→nested | 8 halaman shell semua render + tautan Produk→Stok berfungsi + `/reports/{pnl,cashflow,receivables}` render (tanpa nav) + Beranda→4 laporan hidup | route hilang saat konversi → fail | idem |
| S14 | CEK14 bundle + no-cache | #40 + kontrak | string kunci nav ada di bundle; data tidak berubah (payments count sama sebelum/after — G7 tradisi) | — | idem |

> RED dulu (HARD-RULES §3): G1–G4 MERAH sebelum `nav-items.ts` ada; S2/S3/S5/S8/S11 dijalankan
> sebelum shell terpasang bila memungkinkan (bukti "guard membayar dirinya sendiri" minimal pada
> unit; sisanya dibuktikan negatif pasca-implementasi — dicatat jujur di evidence).

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| T — golden test + RED | GLM-5.3-Flash | `apps/web/src/lib/nav-items.test.ts`, `scripts/check-mojibake.mjs` (+artefak evidence) | serial, SEBELUM implementasi | 4 blok MERAH + RED artefak |
| I — implementasi | DeepSeek 4.1 Flash (penulis tunggal) | `lib/nav-items.ts`, `components/app-shell.tsx`, `bottom-nav.tsx`, `sidebar.tsx`, `components/header-toko.tsx`, `routes/settings.tsx`, `main.tsx` | serial | test HIJAU; lint/typecheck/build hijau |
| O — smoke & evidence | DeepSeek 4.1 Flash | `tests/g1-smoke.spec.ts`, `docs/evidence/g1-appshell/*` | serial, setelah I | smoke dua-mode PASSED |
| R — review & penutup | GLM-5.3-Flash | plan (status), AGENTS.md, LESSONS-LEARNED.md, docs/ROADMAP.md | serial, setelah O | MERGE + provenance |

- **Migrasi/RPC/jurnal/RLS/logika uang: TIDAK ADA** (nol DB) — penulis tunggal otomatis terpenuhi.
- File halaman yang boleh disentuh: **hanya `settings.tsx`** (F2) — bila ternyata lebih → **stop (v)**.
- Dilarang menulis: `packages/`, `apps/worker/`, `docs/SSOT/`, `docs/STITCH-DESIGN.md`, divergensi Stitch.

## Test pendukung

- Negatif (pengganti RLS — tidak ada DB): nav absent di `/t/*`, `/auth/*`, `/privasi`, `/syarat`, 404 — unit G3 + smoke S6/S12 (rules 00 §13).
- Edge: trailing slash & query string tidak merusak aktif; deep-link langsung ke `/reports/pnl` render tanpa nav + header kembali; wildcard 404; `/tes-smart-paste` redirect; SW cache lama dibersihkan sebelum assert (#40).
- Assert diff (review): `vite.config.ts`, `apps/web/package.json`, `apps/worker/**`, `packages/**`, `docs/SSOT/**` TIDAK berubah; `git diff --name-only` halaman = `settings.tsx` saja.

## Definition of Done

- [x] Golden test G1–G4 terbukti **MERAH dulu** (artefak `red-vitest.txt`) → HIJAU; Vitest **252 → 260** (8 test; ≤20).
- [x] pgTAP **tetap `Files=19, Tests=584`** + log `db-migrate-staging` "up to date" (bukti nol DB) — masuk evidence.
- [x] F3: guard MERAH pada fixture `â€™` + 0 false positive di tree bersih (artefak) — pola permanen di CI.
- [x] `pnpm lint` 0 error · typecheck · build · `check:mojibake` hijau.
- [x] Smoke dua-mode **CEK0–CEK14 PASSED** di staging **dan** produksi — staging desktop **18/18 PASSED** (HP staging DNS infra); produksi **desktop 18/18 PASSED (23,6 dtk)**; mode HP produksi **WAF `net::ERR_FAILED` (#46)** — bukti HP = cek manual founder incognito (`produksi/hp/gagal-infra.txt`); SW/cache dibersihkan (#40).
- [x] Review `/ecc-review` **MERGE** (HARD-RULES 6 butir + rules 00 §13 + assert diff D-safety).
- [x] Cek manual founder → ACC promosi: `production.yml` **`46776796647`** + tag **`g1-production-v1` → `1e20294`** (sebelum docs, pola #75) + provenance (bundle staging `BQ4V9qpa` / produksi **`DzVf33ls`**, Worker **`4c7388a2-3557-48ac-8be3-abbf46212942`**).
- [x] Evidence `docs/evidence/g1-appshell/`: `red-vitest.txt`, `red-guard-f3.txt`, `vitest-hijau.txt`, `retest-results.json` (staging 18/18 + produksi 18/18), screenshot (mobile nav, sidebar desktop, gear, safe-area), `migrate-noop.txt`, `produksi/provenance.txt`.
- [x] Rollback tercatat: Worker ke **`ddb8b54c-6b5a-4bdb-96ae-ebfd9c173d9b`** (baseline baru #87); DB forward-only N/A.
- [x] AGENTS + LESSONS **#88** + **ROADMAP baris W4 disinkron** + **SSoT changelog v2.2** (docs penutup); tenggat ≤10 Des terpenuhi 2 Des; 11–16 Des milik slice A/B + hardening.

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Konversi flat→nested mematahkan route lama | S13 sweep 8 shell + representatif non-shell + deep-link; rute tidak dihapus/berganti path; stop (v) bila >2 file halaman |
| Nav menutupi CTA terbawah (regresi UX) | padding-bottom konten `pb-24 md:pb-0` + CEK9 eksplisit |
| Nav ikut tercetak di laporan (M7 print) | `no-print` pada nav & sidebar + CEK8 `emulateMedia` |
| Nav bocor ke halaman publik/auth (§13) | fixture G3 + smoke negatif S6/S12 = stop & fix |
| Beranda aktif di semua halaman (bug klasik exact-match) | G2 unit assert exact-match + CEK2 |
| Breakpoint `md` dipakai luas pertama kali | default Tailwind v4 (CSS-first, tanpa config); CEK3 dua viewport |
| SW/cache HP menyajikan bundle lama → assert palsu | bersihkan SW/cache + CEK0 bundle (#40/#74) |
| Selector smoke tabrakan ("Beranda" = halaman & nav) | `role="navigation"` + nama unik + `exact: true` (#83) |
| Korupsi encoding (#84/#87 kambuh) | edit tool saja; guard + pola baru; grep pasca-edit |
| Sesi molor memakan slot 11–16 Des (milik M9/M1) | tenggat ≤10 Des; molor → pangkas scope (sidebar disederhanakan) dengan ACC; jangan geser kalender |
| Implementasi kena stop 2× (D8) | minta deviasi GLM-full eksplisit di plan dengan ACC — dicatat, bukan diam-diam |

**Rollback:** `git revert` commit implementasi + redeploy staging; produksi tidak tersentuh sampai ACC;
rollback Worker = `wrangler versions rollback` ke `ddb8b54c-…`; DB tidak berubah (nol migrasi).

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **Routing D8 (tercatat):** golden test + RED probe ditulis oleh **DeepSeek** (harness sesi tunggal),
  bukan GLM seperti `sop/MODEL-ROUTING.md` — ACC PLAN tetap memutuskan test beku sebelum
  implementasi dan urutan itu dipatuhi (MERAH → HIJAU). Tidak ada perubahan test demi implementasi.
- **Label/urutan submenu "Laporan"** = persis link Beranda (`home.tsx:126-149`): Laba rugi · Arus kas ·
  Piutang & UMP · Rekap harian. Daftar kurung ACC ("Harian, Laba Rugi, …") dibaca sebagai konsep,
  bukan label literal (label "Harian" tidak ada di aplikasi).
- **F3 guard:** pola `â€™` secara teknis sudah tercakup `\u00E2\u20AC`; literal ditambahkan eksplisit
  sesuai ACC + RED proof fixture — **tidak ada perilaku baru** (didokumentasikan di komentar script).
- **CEK9:** `/orders` tidak memakai `<a>` di dalam `main` (kartu bukan tautan) → fallback ke
  `/settings` tombol "Tambah rekening"; detail CEK diperjelas agar evidence jujur.
- **CEK6b:** akun smoke sudah menyelesaikan onboarding → `/onboarding` redirect; tidak diuji ulang
  di akun itu (dicatat jujur, bukan diklaim lulus).
- **Mode HP staging gagal infra** (`ERR_NAME_NOT_RESOLVED`, pola #61/#77) → mode HP dijalankan di
  **produksi** pada Task 10; HP terbukti bisa menjangkau produksi.

## Review (ecc-review 2 Des 2026 — G1 AppShell, pre-promosi)

**Bukti:** commit `0fb8200` → `e2c03da` (9 commit atomik) · CI **`46682261199` 4/4** @ `46a0d45`
(quality, db-tests pgTAP **Files=19, Tests=584**, db-migrate **"Remote database is up to date."**,
deploy staging) · **Vitest 252 → 260** (8 test baru) · lint 0 error · typecheck · build ·
`check:mojibake` hijau (pola baru) · staging **`index-BQ4V9qpa.js`** · smoke **18/18 PASSED (1,1 mnt)**.

**Assert diff (ACC §2):** `vite.config.ts` **tidak berubah** · `apps/web/package.json` **tidak berubah**
· file halaman disentuh **hanya `settings.tsx`** (stop condition (v) tidak terpicu) · tidak ada diff
`packages/`, `apps/worker/`, `docs/SSOT/`, `docs/STITCH-DESIGN.md`.

**Audit HARD-RULES:** [x] tanpa `_post_payment`/jurnal (nol DB) · [x] tanpa enum/status baru ·
[x] RED proof nyata (vitest MERAH `Cannot find module`; guard MERAH 2 temuan fixture) ·
[x] HPP N/A · [x] angka kanonik dicatat (584/260) · [x] provenance (CI, bundle).

**Audit rules/00:** [x] scope freeze (G1 saja; G2/badge/M9 tidak dikerjakan) · [x] §13 — nav
**absen** di `/t/:token` (CEK5 FAIL KERAS terlewati) + auth/legal/404 · [x] tanpa secret di bundle ·
[x] uang `money.ts` tak disentuh.

**Temuan:**

| # | Temuan | Bukti | Status |
|---|---|---|---|
| F1 | `/orders` tidak punya `<a>` di `main` → CEK9 awalnya fallback; detail "0 tautan main" menyesatkan | run staging 1 | **FIXED** — spec melaporkan halaman fallback secara eksplisit |
| F2 | Akun smoke sudah onboarding → CEK6b redirect ke `/`, bukan diuji ulang | run staging | **DICATAT** (jujur; onboarding tanpa nav dibuktikan kode + unit `pakaiShell`, diuji penuh di akun baru bila tersedia) |
| F3 | Mode HP staging `ERR_NAME_NOT_RESOLVED` (infra, pola #61/#77) | `hp/gagal-dns.txt` | **DITUNDA KE PRODUKSI** — HP terbukti akses produksi; smoke produksi wajib dua-mode |
| F4 | Parent highlight "Laporan" tak terlihat karena `/reports/{pnl,cashflow,receivables}` = sub-halaman **tanpa shell** (fixture beku #4) — highlight hanya terbukti unit (G2b) | `aktifSidebar` + CEK3 | **DICATAT** — keputusan fixture dipertahankan (Stitch: sub-halaman ber-header kembali); opsi "shell untuk halaman laporan" masuk BACKLOG, bukan ACC baru |
| F5 | Label submenu memakai label Beranda, bukan daftar kurung ACC | `home.tsx:126-149` | **DICATAT** (deviasi di atas) — konfirmasi di review |
| F6 | Golden test ditulis DeepSeek, bukan GLM (routing D8) | commit `0fb8200` | **DICATAT** (deviasi di atas) |

**Verdict: MERGE (2 Des 2026)** — semua guard & assert lolos; F1 tertutup; F2–F6 dicatat transparan.
**Promosi produksi belum dilakukan**: menunggu **cek manual founder di staging** + ACC (`production.yml`
+ smoke produksi **dua-mode** termasuk HP + tag `g1-production-v1` sebelum docs penutup).

## BACKLOG (temuan sesi ini yang di luar scope)

- Jalur antar-laporan di **mobile** (D2 temuan: tidak ada; desktop ditutup oleh submenu Laporan).
- G3-sisa: HeaderToko (judul+gear) di halaman shell yang belum punya (`/paste`, `/customers`,
  `/stock`, `/reports/daily`) + pembersihan tautan "← Beranda" manual di 7 file lain.
- Badge jumlah pesanan di nav — **dipindah dari plan ke BACKLOG** (ACC PLAN catatan 3a; N1 ambigu).
- Badge/aktivitas Beranda = **G2** (slice berikutnya, wajib-sebelum-pilot).
- Opsi "shell untuk sub-halaman laporan" (agar parent highlight terlihat) — tinjau pasca-launch.
- CEK6b (onboarding tanpa nav) diuji ulang di akun baru saat tersedia.
