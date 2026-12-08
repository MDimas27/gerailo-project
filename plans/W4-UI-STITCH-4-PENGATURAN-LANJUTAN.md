# W4-UI-STITCH-4-PENGATURAN-LANJUTAN — Poles layar Pengaturan Usaha (delta desain aktif)

> dibuat 7 Des 2026 · status: **SELESAI — PRODUKSI 8 Des (tag
> `ui-stitch-4-production-v1` → `5d42ec1`, review MERGE)** · SSoT visual =
> project aktif `9722280792257201400` (terverifikasi via `get_project` di PREP,
> updateTime `2026-12-07T02:28:47Z` = identik re-baseline → **delta desain baru =
> nol**; layar `pengaturan_usaha` hash `d5a1848a` unchanged) · SSoT fungsional =
> blueprint v2.2 · **murni presentasi, nol DB/RPC/RLS/enum, nol dependensi** ·
> freeze fitur berlaku (poles/bugfix saja) · merge target **sebelum 14 Des**
> (soak ≥2 hari sebelum launch 19 Des).

## 1. Tujuan sesi

Layar `/settings` (Pengaturan) disusun ulang mengikuti `design/stitch/pengaturan_usaha/code.html`
untuk elemen yang **punya data existing**: (a) kartu **Nomor WhatsApp Usaha
(wa.me)** dari `store_profiles.kontak` (sudah dibaca `useProfilToko`, sudah
editable di form Identitas toko — kartu = tampilan + salin, tanpa form baru),
(b) restyle kartu profil di atas (logo 64px bila `logo_path` ada, fallback
inisial; label jenis usaha; chip status katalog yang sudah ada tetap), dan
dikelilingi regresi aman. Staging setelah sesi: `/settings` menampilkan kartu WA
usaha + kartu profil bergaya Stitch; **semua label yang diuji smoke tidak
berubah** ("Identitas toko", "Rekening pembayaran", "QRIS toko", "Langganan");
pgTAP **678** + Vitest **372 tetap**; produksi dipromosikan dari tag yang lolos CI
+ smoke.

**Putusan kuota (dari ACC PREP)**: elemen "Kuota Smart Paste AI: N/limit"
**DIBUANG** — limit hanya konstanta di SQL `claim_ai_quota`
(`0003:~418`: `STARTER → 300`, `FREE → 0`), **tidak terekspos via API/state**
dan angka desain "38/100" karangan. Butuh RPC/endpoint baca = elemen ber-backend
→ backlog paska-launch (pola stop condition G8).

**TOLAK/backlog C (desain ada, tidak diimplementasi — punya sumber putusan)**:
badge "verified" + chip "Toko Resmi Aktif" (klaim tanpa dasar; status katalog
sudah tampil sebagai chip existing "Katalog publik aktif/nonaktif"), seksi
**Mode Operasional Usaha** (Produk/Jasa/Keduanya — Work Mode blueprint §5.2),
**Pustaka Template** (template per-status sudah ada `wa-update.ts`; pustaka
kustom = backlog C), **Jam Operasional Balas Cepat + auto-reply** (FITUR-BARU,
tanpa sumber data), toggle "Smart Paste Ekstraksi AI" + "Tingkat Ketepatan
Parser" (tanpa kolom preferensi; parser policy = rules/02, bukan toggle UI).

## 2. Konteks yang dibaca

[x] AGENTS.md (Rule Refresh + status UI-STITCH-3)  [x] sop/HARD-RULES.md
[x] LESSONS #50–#106  [x] docs/STITCH-DESIGN.md (peta layar + divergensi)
[x] docs/evidence/ui-stitch-rebaseline/delta-map.json (pengaturan unchanged)
[x] design/stitch/pengaturan_usaha/code.html (penuh)  [x] plans/TEMPLATE-PLAN.md
[x] sop/SWARM-DISCIPLINE.md  [x] rules/00 + rules/03  [x] docs/ROADMAP.md (backlog)
[x] skills/ecc-core/SKILL.md  [x] docs/MODULES/M1-ONBOARDING.md (settings =
"belakangan di Pengaturan"; sisa M1 sudah ditutup slice A)
[ ] DATA-MODEL/API-CONTRACTS/ACCOUNTING — n/a (nol DB/RPC/endpoint/keuangan)
[x] Bukti keterbacaan data: `use-store-profile.ts:44` select memuat
`kontak,logo_path,nama_toko,slug,katalog_aktif`; `claim_ai_quota` limit =
konstanta SQL (0003); `jenisLabel` = map lokal di `home.tsx:20` (pola
duplikasi map presentasi sudah ada di `stock-history-drawer.tsx:14`).

## 3. Task berurutan (urutan beku)

> **Catatan pengikat GATE PLAN (C1–C4, 8 Des)**:
> - **C1** — Task 1 wajib: (i) arsip hash aset lokal vs delta-map
>   (`d5a1848a`, unchanged); (ii) catat anomali project `updateTime` 02:28:47Z →
>   **06:58:21Z** dan re-paritas byte. **Sudah dijawab di sesi ini (bukti keras)**:
>   `download_file(name)` project `9722280792257201400` untuk layar Pengaturan
>   (`node_6931a775782c462fb48775f32703dcea`) = **byte-identik** dengan
>   `design/stitch/pengaturan_usaha/code.html` (len `329878` = `329878`, FNV-1a
>   `cbaeaf8` = `cbaeaf8`, normalisasi EOL) → **edit 06:58Z TIDAK menyentuh layar
>   Pengaturan → lanjut aset lokal; anomali dicatat jujur di evidence + LESSONS
>   #107**. Koreksi klaim "MCP tidak bisa": `get_screen` memang hanya
>   mimeType+name, tetapi **`download_file` berfungsi** = jalur re-paritas sah.
> - **C2** — evidence kanonik dibuat **sejak Task 1** (BEFORE capture + baris
>   audit masuk `retest-results.json`); Task 6 hanya menutup/menambahkan hasil.
> - **C3** — label commit = **`ui-stitch-4: T<n> <task>`** (bukan `M1..M8` agar
>   tidak rancu dengan nomor modul M1–M9); yang mengikat = satu task satu commit
>   (#106). Dikonfirmasi di Task 1.
> - **C4** — gate pra-pilot ≤17 Des **tidak boleh tertunda**: item founder-manual
>   (verify manual HP UI-STITCH-3, iOS homescreen, CEK10) tetap jalur terpisah;
>   cycle poles ini bukan alasan menunda pra-pilot.

| # | Task | Jenis | File utama | Commit | Selesai |
|---|---|---|---|---|---|
| 1 | **Audit delta read-only** (`code.html` vs `settings.tsx` + hooks): tabel klasifikasi per elemen ke §8; arsip hash `d5a1848a` + bukti re-paritas C1 ke evidence; verifikasi fixture `kontak`/`logo_path` bisnis TEST (staging state.json UI-STITCH-2; isi `kontak` via JWT owner bila kosong — dilarang service_role ke `store_profiles`, #103); **BEFORE capture** desktop+HP (`scripts/capture-stitch3-screens.mjs` + flag `--hanya=pengaturan`) **+ `retest-results.json` kanonik sejak task ini (C2)** | riset/evidence | `plans/...` §8, `docs/evidence/ui-stitch-4/`, `scripts/capture-stitch3-screens.mjs` | `ui-stitch-4: T1` | [x] |
| 2 | **Spec smoke baru MERAH dulu** `tests/pengaturan-smoke.spec.ts` (CEK1–CEK5, pola env m8-t10) — dijalankan vs staging SEBELUM poles: CEK2 kartu WA **MERAH** (elemen belum ada); absensi CEK4 PASS trivial | test | `tests/pengaturan-smoke.spec.ts`, evidence RED run | `ui-stitch-4: T2` | [x] |
| 3 | **Poles implement**: kartu WA usaha (label "Nomor WhatsApp Usaha", tautan `wa.me` + salin, empty-state "Belum diisi" + caption "Digunakan untuk tombol pesan katalog & kirim link pelacakan pelanggan."); restyle kartu profil (logo/inisial 64, label jenis via map lokal — tanpa helper/shared baru); **tanpa mengubah label seksi yang diuji smoke**; tanpa kuota; `pnpm lint` + typecheck + `test` (**372 tetap**) + `build` + `check:mojibake` | kode | `apps/web/src/routes/settings.tsx` (+ elemen inline, tanpa file lib baru) | `ui-stitch-4: T3` | [ ] |
| 4 | CI staging hijau (push → CI 4/4) → catat bundle | ops | — | (T3) | [ ] |
| 5 | **Smoke staging**: `pengaturan-smoke` HIJAU + regresi `m8-t10` + katalog 22 CEK (sekuenrial `--workers=1`, #103/#105) | test | `tests/*` | - | [x] |
| 6 | Evidence **menutup** kanonik (append hasil smoke + AFTER): `retest-results.json`, BEFORE/AFTER PNG desktop+HP, `verify-manual-founder.md` | docs | `docs/evidence/ui-stitch-4/` | `ui-stitch-4: T6` | [x] |
| 7 | **ACC promosi produksi** (lapor ringkas dulu) → `production.yml` + approval founder → smoke produksi (pengaturan + m8-t10 + katalog ringkas) → **tag `ui-stitch-4-production-v1` SEBELUM docs (#75)** | ops | — | `ui-stitch-4: T7` | [x] |
| 8 | Laporan penutup: `/ecc-review` + `/ecc-laporan` — AGENTS status, LESSONS **#107**, ROADMAP backlog, plan SELESAI, tree bersih HEAD=origin/main | docs | AGENTS, LESSONS, ROADMAP, plans | `ui-stitch-4: T8` | [x] |

## 4. Golden test matrix (ditetapkan di fase PLAN)

> Putusan ACC PREP: **Vitest 372 tetap — tanpa unit baru**; bila poles
> memunculkan helper logic baru → berhenti, tanya founder. Guard absensi = smoke
> guard regresi per putusan Q3; RED probe desain = arsip kutipan `code.html`.

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| 1 | **CEK2 kartu WA usaha** | bisnis TEST-UI staging (`store_profiles.kontak` — skema `0017_m8_public_order.sql:9-20`; state.json UI-STITCH-2) | kartu tampil; `href` = `https://wa.me/62…` dari `kontak` (format digit); tombol salin ada | **MERAH nyata**: spec dijalankan SEBELUM Task 3 → kartu tidak ada → fail (bukti RED run di evidence) | `tests/pengaturan-smoke.spec.ts` |
| 2 | **CEK2b kontak kosong (edge)** | PATCH `kontak=null` via JWT owner + restore di `afterAll` (pola #89 item 6) | empty-state "Belum diisi" + TANPA link wa.me karangan (parser tidak mengarang, rules/00 §4) | negatif: restore gagal = fail | sama |
| 3 | **CEK4 absensi elemen terlarang** | desain `pengaturan_usaha/code.html` (kutipan baris "Mode Operasional", "Pustaka Template", "Jam Operasional", "Toko Resmi Aktif", badge verified) | `/settings` TIDAK memuat kelima pola | **RED probe desain** = arsip kutipan ke `docs/evidence/ui-stitch-4/red-desain-probe.txt` (pola Q3, UI-STITCH-2/3) | sama |
| 4 | **CEK1/CEK3 drift label + render HP** | label Slice A/B (m8-t10 `Identitas toko`/`Rekening pembayaran`; chip "Katalog publik aktif/nonaktif" kartu UI-STITCH-3) | label tetap ada; viewport 390px kartu tetap tampil | n/a — regresi/guard drift | `tests/pengaturan-smoke.spec.ts` |
| 5 | **Regresi m8-t10** | fixture "Warung Smoke M8" (spec existing; sumber = M8 Task 10) | alur rename toko + rekening nonaktif/aktif tetap hijau (label TIDAK berubah) | n/a — regresi | `tests/m8-t10-smoke.spec.ts` |
| 6 | **Regresi katalog 22 CEK** | TEST-UI + slice B fixture | katalog + og + negatif tetap hijau (settings menyentuh `kontak` → katalog WA CTA bergantung) | n/a — regresi | `tests/katalog-smoke.spec.ts` |
| 7 | **Kanonik CI** | — | pgTAP `Files=23, Tests=678` + Vitest `372 passed` dibaca dari log CI; `check:mojibake` hijau | guard permanen CI (RED historis #86) | CI quality/db-tests |

**Test pendukung**: nol DB → tidak ada test negatif RLS baru (nol perubahan
policy); boundary dijaga: (a) `kontak` = nomor WA usaha yang memang publik di
katalog — TIDAK menampilkan data lain; (b) empty-state tanpa fabrikasi; (c) suite
yang menulis fixture (CEK2b) wajib sekuenrial `--workers=1` (#103/#105) dengan
restore `afterAll`.

## 5. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Suci — test/evidence/docs | model utama | `tests/pengaturan-smoke.spec.ts`, `scripts/capture-stitch3-screens.mjs` (flag TEST-only), `docs/evidence/ui-stitch-4/`, `plans/…`, AGENTS/LESSONS/ROADMAP | serial | CI hijau |
| Aman — UI poles | model utama | `apps/web/src/routes/settings.tsx` (+ elemen inline di file itu; TANPA file lib/komponen baru) | serial per task (1 penulis) | Task 1 audit dulu; RED CEK2 dulu; CI |
| **Nol lane** | — | migrasi/RPC/jurnal/RLS/money.ts/parser/`vite.config.ts`/`auth.tsx`/`main.tsx`/worker/index.html | — | dilarang — nol DB cycle |

## 6. Definition of Done

- [ ] Test hijau: **pgTAP `Files=23, Tests=678` tetap** + **Vitest 372 tetap** (dari log CI, bukan memori — #101)
- [ ] Golden CEK2 terbukti **MERAH dulu** (spec dijalankan sebelum poles, bukti di evidence)
- [ ] Smoke: `pengaturan-smoke` + `m8-t10` + katalog 22 CEK hijau staging; produksi pasca-tag
- [ ] Verify manual 5 menit di HP founder (checklist ≤24 jam, kartu WA + profil + label)
- [ ] Review `/ecc-review` MERGE (rules 00–03 + HARD-RULES dicek; locked-area grep)
- [ ] Evidence `docs/evidence/ui-stitch-4/` + provenance (CI run, hash bundle, Worker Version ID, tag, rollback)
- [ ] Status AGENTS.md + LESSONS #107 + ROADMAP backlog diperbarui; tag SEBELUM docs (#75)
- [ ] Merge sebelum 14 Des (soak ≥2 hari)

## 7. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Drift label yang diuji smoke saat menyusun ulang seksi (#103-④/#105-④, backlog cek berkala F2) | label "Identitas toko"/"Rekening pembayaran"/"QRIS toko"/"Langganan" tidak diubah; CEK1 drift guard + regresi m8-t10 wajib hijau |
| Kuota terpicu masuk implement (butuh RPC) | putusan ACC: DIBUANG; guard CEK4 memastikan tidak muncul; bila founder minta → cycle ber-DB terpisah |
| `store_profiles` di-REVOKE dari service_role (#103) | fixture hanya via JWT owner (apikey=anon); verifikasi di Task 1 |
| CEK2b menulis fixture → race dengan suite lain (#103/#105) | sekuenrial `--workers=1` + restore `afterAll` (pola #89) |
| WAF/QUIC produksi menghalangi smoke HP (#96/#97) | dua-mode desktop (`SMOKE_DESKTOP=1`) + cek manual founder incognito; bukti lintas jalur |
| SW menyajikan bundle lama saat retest (#96) | `SMOKE_EXPECT_BUNDLE` + bersihkan SW/cache sebelum run |
| Mojibake roundtrip PowerShell (#84/#87/#90/#106) | edit/write tool saja; cek BOM/mojibake pada baris `+` diff sebelum commit |
| Angka kanonik berubah tanpa catatan (#5) | target TIDAK berubah; bila berubah → wajib catat LESSONS + jelaskan |
| **Gate pra-pilot tertunda karena cycle ini (C4)** | item founder-manual (verify HP UI-STITCH-3, iOS homescreen, CEK10) tetap jalur terpisah ≤17 Des; cycle poles budget kecil (delta 2 elemen) dan tidak memblokir pra-pilot |

**Rollback**: revert commit UI; bila sudah produksi → `wrangler versions rollback`
ke **`9403355a-fd09-45de-9957-126e8fa4cc66`** (baseline UI-STITCH-3); nol DB
(migrasi tidak disentuh → rollback aman penuh).

**Timeline**: tanpa tanggal (Rule Refresh) — eksekusi penuh setelah ACC PLAN;
merge produksi sebelum 14 Des.

## 8. Deviasi dari plan (diisi saat berjalan, dengan alasan)

**T1 — audit delta (8 Des, read-only)**. Tabel klasifikasi per seksi
`design/stitch/pengaturan_usaha/code.html` vs impl `settings.tsx`:

| Seksi desain | Impl saat ini | Klasifikasi |
|---|---|---|
| Header (back, help icon, avatar) | `HeaderToko` (judul + kembali) | EXISTS ± (help icon tanpa tujuan → TOLAK) |
| Toast demo | toast form existing (`Profil tersimpan`, dll.) | n/a |
| Profil ringkas (foto 64 + badge verified + nama + jenis + chip "Toko Resmi Aktif" + tombol Ubah) | kartu profil kecil (inisial 48 + nama + status katalog) | **POLES** (logo/inisial 64, jenis, chip katalog existing); verified → **TOLAK**; tombol "Ubah" duplikasi form di bawah → TOLAK |
| Nomor WhatsApp Usaha (wa.me) + Ubah | tidak ada (field `kontak` hanya di form Identitas toko) | **POLES** (kontak existing, `useProfilToko`) |
| Katalog Digital Publik (slug/toggle/salin/QR/WA) | `KartuKatalogPublik` (slice B) | EXISTS |
| Paket STARTER + kuota "38/100" | `KartuLangganan` (billing) | EXISTS (kartu); kuota → **DIBUANG** (limit konstanta SQL `claim_ai_quota`, tak terekspos; angka desain karangan; backlog paska-launch) |
| Mode Operasional Usaha | — | TOLAK (Work Mode §5.2 = backlog C) |
| Otomasi WhatsApp (toggle AI, ketepatan parser, template/pustaka, jam operasional + auto-reply) | — | TOLAK (tanpa kolom preferensi; pustaka = backlog C; jam operasional = FITUR-BARU) |
| Rekening & DP (rekening utama, salin, aktif, toggle DP 50%) | `DaftarRekening` + `FormRekening` (aktif/toggle) | EXISTS; "Rekening Utama" & toggle DP → TOLAK (tanpa kolom; DP per-order) |
| QRIS Statis Toko | `KartuQris` (slice QRIS) | EXISTS |
| Pengiriman & Ekspedisi (alamat asal, 4 kurir toggle, kalkulator ongkir) | — | TOLAK (tanpa konfigurasi per-usaha; Fitur-BARU) |
| Otomasi Stok & Keuangan (potong stok toggle, batas restock, kas otomatis) | stok_min per produk; jurnal otomatis = engine | TOLAK (toggle tanpa kolom; parameter = skema baru) |
| Multi-user (Paket Business) | — | TOLAK/paska-launch (blueprint §12.2) |
| Keamanan & Cadangan (Ekspor CSV, CS WA, versi app, logout) | ekspor = halaman laporan; logout = `HeaderToko` | EXISTS (ekspor/logout); CS & versi karangan → TOLAK |

Ringkas: **2 POLES** (kartu WA, restyle profil) · **4 EXISTS** · **1 DIBUANG**
(kuota) · **8+ TOLAK/backlog**. Fixture staging terverifikasi: `store_profiles`
`{nama_toko "Warung Smoke M8", kontak "0812-9999-8888", logo_path null,
katalog_aktif true}` (JWT owner; tanpa mutasi). Paritas C1 diarsip dengan redaksi
presisi di `docs/evidence/ui-stitch-4/retest-results.json` (T1b/T1c).
- (runtime T2) Spec `pengaturan-smoke` dibuat & dijalankan MERAH dulu: CEK1 awalnya
  gagal karena `isVisible()` instant setelah SW-cleanup (query profil masih pending)
  → assertion kini menunggu render; CEK2b "tanpa tautan" di-scope ke kartu WA
  (halaman punya link share WA katalog). RED final: **CEK2/CEK2b/CEK5 gagal**;
  CEK1/CEK3/CEK4 lulus (bukti `docs/evidence/ui-stitch-4/red-run-t2.txt`).
- (runtime T5/T6) Smoke staging **HIJAU**: pengaturan-smoke **7/7** 16,3 dtk
  (CEK2b awalnya gagal karena assertion `exact:true` pada paragraf empty-state
  yang lebih panjang → diperbaiki ke regex; PATCH kontak null + restore terbukti
  bekerja), m8-t10 20,1 dtk, katalog 22 CEK 22,4 dtk (sekuenrial `--workers=1`).
  Bundle staging `index-5s0YLjTG.js` (CI `47880047898` 4/4 @ `cf9f74e`).
  Catatan operasional: CI pertama (`47878981915`) gagal **flake infra** (Docker
  registry rate-limit + port 54324 bentrok di db-tests) dan lint membaca spec
  pra-fix — rerun `--failed` setelah commit fix spec = hijau (pola LESSONS #79).
- (runtime) — (menyusul T7–T8)

## 9. Hasil produksi (Task 7, 8 Des)

- Tag `ui-stitch-4-production-v1` → `5d42ec1` (SEBELUM docs, #75).
- CI `47945254941` (quality + deploy-production + approval founder); bundle
  `index-DClLyHVq.js`; Worker `6e7246c5-da51-4ffc-a284-37106f7f2313`; rollback
  `9403355a-fd09-45de-9957-126e8fa4cc66`; migrasi "up to date" (nol DB).
- Smoke produksi (fixture `TEST-UI-mxcohejx`, nama/kontak via env): pengaturan
  **7/7 PASS 15,6 dtk** · m8-t10 PASS 22,2 dtk · katalog 22 CEK PASS 14,1 dtk.
- Spec dibuat dua-lingkungan (`SMOKE_NAMA_TOKO`/`SMOKE_KONTAK`) — nilai fixture
  staging berbeda dari produksi; assertion tidak lagi hardcode nilai staging.
- Open item: verify manual HP founder ≤24 jam (checklist `verify-manual-founder.md`).

**Produksi v2 — fix device (8 Des)**: founder menemukan `wa.me/0812…` salah
interpretasi (+81) → `tautanWaKatalog` normalisasi `0/8→62` (kontrak
internasional; katalog CTA ikut benar — helper shared); RED-first 3 guard
(Vitest **372→375**); tag `ui-stitch-4-production-v2` → `f9c426c`, CI
`47962288540`, bundle `index-CIUeD_kP.js`, Worker `30909055-…`, rollback
`6e7246c5-…`; smoke staging pengaturan 7/7 17,7 + katalog 21,4 + S1–S20 12,1;
produksi pengaturan 7/7 14,9 + katalog 15,1; LESSONS #108.

## 10. Review (/ecc-review, 8 Des 2026) — verdict: **MERGE**

Bukti: `docs/evidence/ui-stitch-4/review.json` (CEK1–CEK10, 10 pass, 4 temuan
non-blokir). Ruang lingkup = diff sesi `9f0d711..9808666` (6 commit, label
`ui-stitch-4: T<n>` per C3). Angka kanonik dari log CI `47947661034` (4/4):
pgTAP `Files=23, Tests=678` · Vitest **372 passed** · lint/typecheck/build hijau.

- **Locked-area nol** (grep `git diff --name-only`: tidak ada
  migrations/worker/money.ts/src/lib/vite.config/wrangler/.env/auth/main/index.html);
  kode = `settings.tsx` + spec baru + flag capture TEST-only. **Nol DB** → rollback
  penuh aman ke Worker `9403355a-…`.
- Money/jurnal/RLS: nol `Number()`/parse pada uang; nol SQL/RPC/status baru;
  secret-scan diff bersih; PII: hanya nomor uji.
- **RED terbukti**: `red-run-t2.txt` — CEK2/CEK2b/CEK5 gagal sebelum poles →
  hijau 7/7 setelah T3. Guard absensi CEK4 (5 pola terlarang) lulus pra & pasca.
- **Tag sebelum docs (#75)**: tag `ui-stitch-4-production-v1` → `5d42ec1`
  (SHA yang di-deploy) dibuat sebelum commit docs `9808666`.

Temuan (non-blokir): F1 flake infra Docker registry ×2 → rerun hijau (pola #79);
F2 assertion `exact:true` → regex (T5); F3 spec diparametrisasi dua-lingkungan
(T7); F4 lint let-initializer → helper (commit T2-fix).

## 11. BACKLOG (temuan sesi ini yang di luar scope)

- Badge "verified" + chip "Toko Resmi Aktif" (klaim tanpa dasar; status katalog sudah tampil sebagai chip existing)
- Elemen kuota Smart Paste AI (butuh RPC/endpoint baca limit; angka desain "38/100" = karangan; limit riil STARTER = 300 di SQL)
- Seksi Mode Operasional Usaha (Work Mode §5.2), Pustaka Template kustom, Jam Operasional + auto-reply, toggle preferensi AI
- (dari ROADMAP, tetap): keranjang v2.3, G8/G6, Work Mode ×4, Onboarding Cepat, Landing v4
