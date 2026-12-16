# W4-0033 — Perbaiki Onboarding Cepat Match Stitch (3 Jenis Usaha)

> Dibuat oleh /ecc-plan 16 Des 2026 · status: **CLOSED STAGING — REVIEW MERGE + DEVICE TEST HP 16/16 PASS 16 Des 2026; produksi belum dideploy (menunggu perintah founder)**. ACC final founder 16 Des 2026: default `campur` / "Keduanya" mengikuti Stitch SSoT visual; whitelist 7 nilai `produk,jasa,campur,makanan,fashion,kerajinan,lainnya`.
> Prasyarat: GATE PREP sudah ACC. Mini-plan founder: T1 UI 3 radio · T2 migrasi/RPC ·
> T3 wire API · T4 smoke Playwright. Cakupan umum: 3 pilihan jenis usaha di
> `/onboarding-cepat` sesuai Stitch; Work Mode **fitur** tetap backlog blueprint §5.2.

## 1. Tujuan sesi

Setelah sesi ini selesai di staging: halaman `/onboarding-cepat` menampilkan **3 kartu
radio jenis usaha** persis desain `design/stitch/onboarding_cepat_30_detik/code.html`
("Jual Produk", "Jasa & Proyek", "Keduanya (Produk + Jasa)" + badge "Populer"; default
terpilih **"campur"** = "Keduanya" mengikuti Stitch SSoT visual), pilihan
tersimpan ke state dan dikirim sebagai `p_jenis` ('produk'/'jasa'/'campur') ke RPC `create_business`, RPC memvalidasi
nilai jenis (whitelist 7 nilai: 3 baru + 4 legacy) saat membuat usaha sehingga `businesses.jenis` berisi nilai yang
dipilih; jalur ubah jenis di Pengaturan (REST + grant kolom 0002) tetap berfungsi. Auth,
OTP, Empty State, Sample Order, Worker, jurnal, RLS, dan schema tabel `businesses`
**tidak berubah**. Tidak ada deploy produksi di siklus ini (menunggu perintah founder;
soak M1 Extended & gate P1 `0032` tetap berjalan).

## 2. Konteks yang dibaca (PLAN)

- [x] `AGENTS.md`, `sop/SWARM-DISCIPLINE.md`, `rules/03-git-deploy-discipline.md`
- [x] `docs/MODULES/M1-ONBOARDING.md` (termasuk M1 Extended C1/C2)
- [x] `docs/DATA-MODEL.md` (baris `businesses`, bagian Enum & RPC) + `docs/API-CONTRACTS.md` (`create_business`)
- [x] `plans/W4-M1-EXTENDED-ONBOARDING.md` (ACC C1/C2 — Work Mode dipotong) + `plans/TEMPLATE-PLAN.md`
- [x] `tests/m1-extended-smoke.spec.ts`, `scripts/smoke-auth-extended.mjs`, `packages/supabase/tests/0030_onboarding_step_test.sql`
- [x] `apps/web/src/routes/onboarding-cepat.tsx`, `apps/web/src/hooks/use-profil-usaha.ts`, `apps/web/src/routes/settings.tsx`
- [x] `packages/shared/src/schemas/onboarding-cepat.ts` (+ test), `packages/shared/src/schemas/business.ts`
- [x] `packages/supabase/migrations/0001_businesses_accounts_settings.sql`, `0002_products_stock.sql` (grant kolom), `0026_catat_uang_masuk.sql` (`create_business` aktif), `0030_onboarding_step.sql`
- [x] `design/stitch/onboarding_cepat_30_detik/code.html` (SSoT visual project aktif `9722280792257201400`)
- [x] `docs/ROADMAP.md` (Work Mode x4 = backlog C), `LESSONS-LEARNED.md` (#122 ikon Lucide, #123 escape, #129 produksi)

## 3. Fakta verifikasi PLAN — koreksi cakupan terhadap mini-plan

Ditemukan read-only saat PLAN; **tidak ada kode ditulis**:

1. **`apps/web/src/lib/api/business.ts` belum ada** (direktori `apps/web/src/lib/api/` belum ada).
   Panggilan `create_business` saat ini inline di `onboarding-cepat.tsx:60-64` dengan
   `p_jenis: "lainnya"` hardcoded. T3 akan **membuat berkas baru** `lib/api/business.ts` (helper
   `buatUsaha`) dan memakainya di halaman.
2. **RPC `update_business` tidak ada di repo** (grep 0). Jalur ubah jenis existing =
   `useSimpanProfilUsaha()` (REST `.from("businesses").update({nama, jenis, metode_bayar})`,
   `use-profil-usaha.ts:22-31`) dan **grant kolom `jenis` sudah ada** sejak `0002:18-20`
   (`revoke update; grant update (nama, jenis, metode_bayar, onboarding_selesai)`). Input
   "Jenis usaha" di Pengaturan juga sudah ada (`settings.tsx:298-305`). Jadi permintaan
   "update_business allow update jenis" **sudah terpenuhi tanpa migrasi baru**; tidak ada
   RPC baru yang dibuat (kecuali founder minta eksplisit — di luar scope plan ini).
3. **`create_business(p_nama, p_jenis, p_metode_bayar)` sudah menerima `p_jenis text`** sejak
   0001, versi aktif 0026: validasi saat ini **hanya panjang 1–60** (0026:52-54). T2 =
   `create or replace` dengan **validasi whitelist** (signature 3-arg TETAP; tidak ada overload
   yang di-drop; types `db.ts` kemungkinan tidak berubah).
4. **Whitelist wajib kompatibel-mundur.** 30 berkas pgTAP existing memanggil `create_business`
   dengan `'makanan'`, `'fashion'`, `'lainnya'` (mis. `0001_create_business_test.sql:21,62,104`);
   wizard legacy `/onboarding` memakai `businessTypes = ["makanan","fashion","kerajinan","lainnya"]`
   (`packages/shared/src/schemas/business.ts:3-8`). Jika whitelist hanya 3 nilai baru, puluhan
   test & legacy onboarding MERAH. Whitelist ACC final (7 nilai):
   `('produk','jasa','campur','makanan','fashion','kerajinan','lainnya')`; error
   `JENIS_USAHA_TIDAK_VALID` 22023. **Tidak** menambah CHECK constraint kolom (mini-plan:
   schema tabel tidak disentuh; data lama aman; migrasi tidak merusak data).
5. **Schema shared mengunci jenis = `"produk"`** (`onboarding-cepat.ts:6,61-63`; unit test
   `onboarding-cepat.test.ts:63-75` menolak `"jasa"`). Tanpa mengubahnya, pilihan `jasa`/
   `campur` gagal `safeParse` sebelum RPC. **Wajib menambah 2 berkas shared** (schema + unit
   test); ACC final memindahkan perubahan schema shared ke **Commit 1** (T2+T3+shared schema).
   Schema onboarding menerima **3 nilai baru + 4 legacy**, default **`campur`**.
6. **Test/script existing akan MERAH setelah T1**:
   - `tests/m1-extended-smoke.spec.ts` GS-E4 (`:299-308`) menuntut absensi teks "Jasa & Proyek"/
     "Keduanya" dan GS-E6 (`:340-345`) menuntut payload `p_jenis: "lainnya"`.
   - `scripts/smoke-auth-extended.mjs:222` menuntut absensi Work Mode.
   Keduanya wajib diperbarui (assert 3 radio + payload jenis default `"campur"`), jumlah
   assertion tetap (Smoke Extended 88/88, Smoke Auth Extended 30/30).
7. **Default value — PERBAIKAN ACC FOUNDER 16 Des**: Stitch Design (`code.html:211-223`)
   menandai **"Keduanya (Produk + Jasa)"** terpilih; Stitch = SSoT Visual (Ruling UI-STITCH
   6 Des) → state default **`campur`** (Keduanya), bukan `produk`. UI:
   `const [jenis, setJenis] = useState<'produk'|'jasa'|'campur'>('campur');`. GS-F2: load
   halaman → radio "Keduanya" sudah terpilih (border-2 border-primary-container,
   bg-secondary-container/40, check_circle). GS-F3: default submit → `p_jenis='campur'`.
8. **Nilai DB yang disimpan** untuk tiap pilihan: `produk` / `jasa` / `campur` (lowercase,
   string apa adanya). Teks UI/desain tidak disimpan. (`campur` = label "Keduanya (Produk + Jasa)".)
9. **Trace-to-blueprint**: `onboarding_cepat_30_detik` ada di project Stitch aktif (SSoT visual).
   Work Mode **fitur** (katalog layanan, pelacakan pekerjaan, dst.) tetap backlog blueprint §5.2;
   perubahan ini hanya mengisi `jenis` + UI. Changelog SSoT ditambahkan pada commit migrasi
   (mencatat pilihan jenis onboarding; fitur Work Mode tetap backlog).
10. **Nomor migrasi `0033`** sesuai mini-plan; `0032` tetap reserved untuk `W4-0032-STATUS-TOKO`
    (belum ditulis). Additive penuh, tidak menyentuh 0032.

### Berkas terdampak (koreksi dari "Hanya 4")

| Kategori | Berkas |
|---|---|
| Primer mini-plan (4) | `packages/supabase/migrations/0033_onboarding_jenis.sql` · `apps/web/src/lib/api/business.ts` (baru) · `apps/web/src/routes/onboarding-cepat.tsx` · `tests/onboarding-jenis-smoke.spec.ts` (baru) |
| Wajib tambahan (kode/test) | `packages/shared/src/schemas/onboarding-cepat.ts` · `packages/shared/src/schemas/onboarding-cepat.test.ts` · `packages/supabase/tests/0033_onboarding_jenis_test.sql` (baru) · `tests/m1-extended-smoke.spec.ts` (update GS-E4/E6) · `scripts/smoke-auth-extended.mjs` (update assertion) |
| Opsional (hanya bila diff) | `packages/supabase/types/db.ts` (`supabase gen types`) |
| Docs (sinkron) | `docs/DATA-MODEL.md`, `docs/API-CONTRACTS.md`, `docs/MODULES/M1-ONBOARDING.md`, `docs/STITCH-DESIGN.md`, `docs/SSOT/Gerailo_Blueprint.md` (changelog), `plans/W4-0033-ONBOARDING-JENIS.md`, `AGENTS.md`, `LESSONS-LEARNED.md`, `docs/evidence/0033/*` |

## 4. Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| T2 | RED pgTAP 0033 (probe lokal sebelum migrasi) → migrasi `0033_onboarding_jenis.sql` (`create or replace create_business` + whitelist 7 nilai `produk,jasa,campur,makanan,fashion,kerajinan,lainnya` → `JENIS_USAHA_TIDAK_VALID` 22023, signature & seed COA 20 & grant sama) → `supabase gen types` → HIJAU → sinkron `docs/DATA-MODEL.md` + `docs/API-CONTRACTS.md` + changelog SSoT | migrasi + test | `packages/supabase/migrations/0033_onboarding_jenis.sql`, `packages/supabase/tests/0033_onboarding_jenis_test.sql`, docs | [x] |
| T3 | Buat `apps/web/src/lib/api/business.ts` (`buatUsaha`: `supabase.rpc("create_business", { p_nama, p_jenis, p_metode_bayar })`), wire panggilan `onboarding-cepat.tsx` memakai helper + `p_jenis` dari hasil parse; perluas `onboardingCepatSchema` (`jenisOnboardingCepat` 3 baru + 4 legacy, default `campur`) + update unit test shared | kode + shared | `apps/web/src/lib/api/business.ts` (baru), `apps/web/src/routes/onboarding-cepat.tsx`, `packages/shared/src/schemas/onboarding-cepat.ts`, `packages/shared/src/schemas/onboarding-cepat.test.ts` | [x] |
| T1 | UI 3 radio card Stitch di `onboarding-cepat.tsx` (state `jenis` default `'campur'` = "Keduanya" terpilih mengikuti Stitch, 3 kartu: Jual Produk `shopping_bag` / Jasa & Proyek `engineering` / Keduanya `layers` + badge `Populer`, ikon Lucide `data-icon` nama Material, kelas terpilih `border-2 border-primary-container bg-secondary-container/40` + `CheckCircle2` check_circle, teks desain eksak) | UI | `apps/web/src/routes/onboarding-cepat.tsx` | [x] |
| T4 | Tulis `tests/onboarding-jenis-smoke.spec.ts` (GS-F1..F3 + payload tiap pilihan; route intercept tanpa tulis DB) — jalankan **RED vs bundle staging pra-fix** (`index-CUgQdm5P.js`/`index-D-gWl3oB.js`) → update smoke/script existing (GS-E4/E6, smoke-auth-extended) → setelah staging deploy bundle baru, jalankan **HIJAU** | test | `tests/onboarding-jenis-smoke.spec.ts` (baru), `tests/m1-extended-smoke.spec.ts`, `scripts/smoke-auth-extended.mjs` | [x] |
| T5 | CI staging (lint/typecheck/build/mojibake/pgTAP/Vitest) hijau; smoke staging (onboarding-jenis + m1-extended updated + m1-auth 73 + probe guard 10); RED/green evidence `docs/evidence/0033/`; review MERGE; update docs modul + AGENTS + LESSONS + checkbox plan | ops + docs | `docs/evidence/0033/*`, docs, plan | [x] |

### Pemetaan commit (mengikuti mini-plan founder + DoD ECC)

1. **Commit 1 — `fix(onboarding): T2+T3 migrasi 0033 + RPC wire + shared schema`**: migrasi 0033,
   `types/db.ts` (bila diff), pgTAP 0033, `lib/api/business.ts`, wire panggilan di
   `onboarding-cepat.tsx`, `packages/shared/src/schemas/onboarding-cepat.ts` + unit test,
   sinkron `docs/DATA-MODEL.md` + `docs/API-CONTRACTS.md` + changelog SSoT.
2. **Commit 2 — `fix(onboarding): T1 UI 3 radio + T4 smoke + update existing smoke`**: UI 3 radio
   (default `campur`), `tests/onboarding-jenis-smoke.spec.ts` (GS-F1..F4), update
   `tests/m1-extended-smoke.spec.ts` (GS-E4/E6) + `scripts/smoke-auth-extended.mjs` (payload),
   `docs/MODULES/M1-ONBOARDING.md`, `docs/STITCH-DESIGN.md`.
3. **Commit 3 (docs-only) — `docs(0033): evidence + review + AGENTS + LESSONS`**:
   evidence RED/green, `review.json`, AGENTS/LESSONS/plan checkbox.

## 5. Golden test matrix (WAJIB — ditetapkan di PLAN)

### Playwright smoke — `tests/onboarding-jenis-smoke.spec.ts` (baru; route intercept, nol tulis DB)

| # | Test | Fixture (sumber desain/docs) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| GS-F1 | 3 radio terlihat + label + ikon + badge | `design/stitch/onboarding_cepat_30_detik/code.html` kartu "3. Apa yang Anda jalankan?" | 3 kartu `role=radio` / `[data-m1='mode-produk'|'mode-jasa'|'mode-campur']` tampil; teks "Jual Produk" (`data-icon=shopping_bag`), "Jasa & Proyek" (`data-icon=engineering`), "Keduanya (Produk + Jasa)" (`data-icon=layers`) + badge "Populer" | Jalankan smoke vs bundle staging pra-fix: locator `mode-jasa`/`mode-campur` = 0, badge "Populer" absen → FAIL | `tests/onboarding-jenis-smoke.spec.ts` |
| GS-F2 | Load default "Keduanya" terpilih + klik radio mengubah state visual | `code.html:211-223` + fungsi `selectMode` | Load halaman → `mode-campur` selected (`border-2`, bg `bg-secondary-container/40`, `CheckCircle2` `data-icon=check_circle`, `aria-checked=true`); klik `mode-produk` lalu `mode-jasa` → kartu aktif pindah, kelas terpilih & `check_circle` hanya di kartu aktif; klik `mode-campur` kembali aktif | Bundle pra-fix: tidak ada kartu kedua/ketiga & tidak ada state berubah → FAIL | idem |
| GS-F3 | Submit mengirim `p_jenis` terpilih | `onboardingCepatSchema` + RPC `create_business` | Default (`campur`) submit → intercept body persis `{p_nama, p_jenis:'campur', p_metode_bayar:'TRANSFER'}`; pilih `produk` → `p_jenis:'produk'`; pilih `jasa` → `p_jenis:'jasa'` (3 kasus; submit sukses → `/` dengan mock) | Bundle pra-fix: body `p_jenis:'lainnya'` & hanya 1 pilihan → FAIL | idem |
| GS-F4 | **Database** `businesses.jenis` = nilai pilihan | `docs/DATA-MODEL.md` businesses; `0026` create_business; (mini-plan F4) | Diverifikasi di pgTAP 0033 (DB nyata, CI): `create_business(...,'produk'|'jasa'|'campur')` → `businesses.jenis` sama persis; happy-path ini **regression-protective** (schema lama memang menerima string), RED-proof guard-nya = PT8 (`ngawur` diterima pra-migrasi → test invalid FAIL); smoke F4 memverifikasi mapping radio→nilai DB (`produk`/`jasa`/`campur`) = payload F3 | RED probe lokal 0033: `create_business('Toko','ngawur','TRANSFER')` sukses (pre-0033) → assertion invalid FAIL | `packages/supabase/tests/0033_onboarding_jenis_test.sql` + smoke F3/F4 |

### pgTAP — `packages/supabase/tests/0033_onboarding_jenis_test.sql` (baru; `select plan(13)`)

| # | Test | Fixture | Assert | RED proof | File |
|---|---|---|---|---|---|
| PT1 | Signature RPC tetap | `0026` `create_business(text,text,text)` | `has_function('public','create_business', array['text','text','text'])` | fungsi ada sebelum/sesudah (regression) | pgTAP 0033 |
| PT2 | `search_path` ter-pin | pola 0030 | `pg_get_functiondef` memuat `SET search_path TO 'public'` | regression | idem |
| PT3 | `produk` tersimpan | owner A `create_business('Toko P','produk','TRANSFER')` | `businesses.jenis = 'produk'` | — (regression; RED guard di PT8) | idem |
| PT4 | Seed COA 20 + app_settings tetap | bisnis dari PT3 | `count(accounts)=20` dan `count(app_settings)=1` | — (regression wajib 0026) | idem |
| PT5 | `jasa` tersimpan | owner A `create_business('Toko J','jasa','TRANSFER')` | `jenis = 'jasa'` | — | idem |
| PT6 | `campur` tersimpan (label "Keduanya") | owner A `create_business('Toko K','campur','TRANSFER')` | `jenis = 'campur'` | — | idem |
| PT7 | Legacy tetap diterima | `create_business('Toko L','makanan','TRANSFER')` | `jenis = 'makanan'` (regresi wizard legacy + pgTAP existing) | — | idem |
| PT8 | Nilai ngawur ditolak | `create_business('Toko X','ngawur','TRANSFER')` | `throws_ok` `22023` `JENIS_USAHA_TIDAK_VALID` (tidak ada baris dibuat) | **Pre-0033: sukses (hanya cek panjang) → `throws_ok` FAIL** (bukti RED probe lokal dicatat sebelum migrasi) | idem |
| PT9 | String kosong ditolak | `p_jenis = ''` | `throws_ok` `22023` | Regression existing (0001) | idem |
| PT10 | `null`/spasi saja ditolak | `p_jenis = null` (coalesce → `''`) | `throws_ok` `22023` | — | idem |
| PT11 | Anon ditolak | `set local role anon` panggil RPC | `throws_ok` `42501` permission denied | Regression grant 0026 | idem |
| PT12 | Update jenis via grant kolom (owner) | `set local role authenticated` owner A `update businesses set jenis='jasa' where id = biz_a` | nilai `jenis = 'jasa'` (jalur `update_business`/Pengaturan REST sudah diizinkan 0002:19) | — | idem |
| PT13 | RLS negatif lintas usaha | owner B update `businesses` milik A (`where id = biz_a`) | `results_eq` 0 baris / nilai A tidak berubah (`jasa` tetap) | — (regression RLS wajib) | idem |

Target kanonik: pgTAP **Files=32, Tests=942** (929 + 13); angka final dari log CI.

### Vitest shared — `packages/shared/src/schemas/onboarding-cepat.test.ts`

| # | Test | Fixture | Assert | RED proof | File |
|---|---|---|---|---|---|
| V1 | Terima 3 jenis baru + default `campur` | `onboardingCepatSchema` | `safeParse` valid untuk `jenis` `produk`/`jasa`/`campur`; tanpa `jenis` → default `campur` | Sebelum update schema: `jasa`/`campur` gagal `Pilihan jenis tidak didukung` → FAIL (unit test diubah dulu) | `onboarding-cepat.test.ts` |
| V2 | Terima 4 jenis legacy + tolak di luar whitelist | schema | `makanan`/`fashion`/`kerajinan`/`lainnya` diterima (3+4 legacy); `jenis: 'ngawur'` gagal | Regression + RED untuk unknown | idem |
| V3 | Validasi lain tidak berubah | fixtures existing (nama, WA, slug, contoh_order) | test existing tetap hijau | Regression | idem |

Target Vitest: **≥548** (546 + minimal 2 assertion baru; angka final log CI).

### Regresi wajib (diupdate, bukan test baru)

| # | Test | Assert | File |
|---|---|---|---|
| R1 | `tests/m1-extended-smoke.spec.ts` GS-E4 + GS-E6 | GS-E4: 3 kartu radio ada + `Populer` (bukan lagi absensi Work Mode); GS-E6: payload `p_jenis: "produk"` default (bukan `"lainnya"`); assertion lain tetap (total 88→ angka final) | `tests/m1-extended-smoke.spec.ts` |
| R2 | `scripts/smoke-auth-extended.mjs` | assertion "absensi Work Mode" diganti "3 kartu jenis tampil" | `scripts/smoke-auth-extended.mjs` |
| R3 | pgTAP existing (`0001` dst.) | Seluruh 929 test tetap hijau via whitelist union legacy (nilai `'makanan'/'fashion'/'lainnya'` tetap diterima) | CI `db-tests` |
| R4 | Suite smoke lain | `tests/m1-auth-smoke.spec.ts` 73/73; `scripts/probe-guard-publik-m1x.mjs` 10/10 (tidak terdampak) | regresi |

## 6. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Lane Suci (SQL/RPC/types/API/UI/shared) | Execution Engineer (penulis tunggal) | `packages/supabase/migrations/0033_onboarding_jenis.sql`, `packages/supabase/types/db.ts` (bila diff), `packages/supabase/tests/0033_onboarding_jenis_test.sql`, `apps/web/src/lib/api/business.ts`, `apps/web/src/routes/onboarding-cepat.tsx`, `packages/shared/src/schemas/onboarding-cepat.ts`, `packages/shared/src/schemas/onboarding-cepat.test.ts`, sinkron docs kontrak/M1/STITCH/SSoT | **Serial** T2 → T3 → T1 (Lane Suci dulu) | RED pgTAP + probe lokal sebelum migrasi; lint/test/build hijau; CI |
| Lane Aman (test/smoke/docs) | Execution Engineer setelah Lane Suci | `tests/onboarding-jenis-smoke.spec.ts`, `tests/m1-extended-smoke.spec.ts`, `scripts/smoke-auth-extended.mjs`, `docs/evidence/0033/**`, `AGENTS.md`, `LESSONS-LEARNED.md`, `plans/W4-0033-ONBOARDING-JENIS.md` (checkbox) | Boleh disiapkan paralel (file disjoint), dieksekusi setelah Lane Suci; RED smoke vs bundle pra-fix dibuktikan sebelum deploy staging | Smoke RED tercatat → staging deploy → smoke HIJAU + regresi |

- Migrasi/RPC/RLS/grant = **satu penulis, serial** (Lane Suci). Tidak ada agent kedua
  menulis file yang sama. Test ditulis dari docs/desain, bukan dari implementasi.
- Tidak ada berkas area terkunci tersentuh: jurnal, `money.ts`, Worker, `vite.config.ts`,
  `businesses` schema/RLS (grant tidak diubah), `onboardingCepatSchema` adalah schema
  validasi form (bukan area uang/jurnal).

## 7. Rincian implementasi yang direncanakan (untuk ACC)

- **0033_onboarding_jenis.sql**: `create or replace function public.create_business(p_nama text,
  p_jenis text, p_metode_bayar text default 'TRANSFER')` — body 0026:26-101 sama (COA 20,
  `SEED_COA_GAGAL`, `app_settings`), validasi jenis diganti:
  `if v_jenis not in ('produk','jasa','campur','makanan','fashion','kerajinan','lainnya')
  then raise exception 'JENIS_USAHA_TIDAK_VALID' using errcode = '22023'; end if;`
  (trim sudah ada); `comment on function`; re-assert
  `revoke all ... from public, anon, service_role; grant execute ... to authenticated;`.
  Nol DDL tabel/enum/kolom/RLS. Header komentar mencatat ACC + changelog SSoT.
- **`lib/api/business.ts`**: helper `buatUsaha({ nama, jenis, metodeBayar? })` →
  `supabase.rpc("create_business", { p_nama, p_jenis, p_metode_bayar })`, melempar error
  bila `error` / hasil bukan string; dipakai `onboarding-cepat.tsx` menggantikan panggilan
  inline (perilaku consent/store_profiles/trial/step/sample tetap di halaman).
- **UI 3 kartu**: `button type="button" role="radio" aria-checked` dalam `role="radiogroup"`;
  state `jenis` dari `'produk'|'jasa'|'campur'` **default `'campur'`**; data-m1
  `mode-produk`/`mode-jasa`/`mode-campur`; kelas selected/unselected & ikon box persis
  `selectMode` desain + `CheckCircle2` (`data-icon=check_circle`) hanya pada kartu terpilih;
  ikon Lucide `ShoppingBag` (`data-icon=shopping_bag`), `Wrench` (`data-icon=engineering`),
  `Layers` (`data-icon=layers`); badge `Populer`; teks sub persis desain
  ("Kuliner, fashion, hampers, stok & resi" / "Servis AC, bengkel, desain, kontraktor" /
  "Satu pintu untuk order barang & pengerjaan"); judul "3. Apa yang Anda jalankan?" +
  helper "Bisa diubah atau digabung kapan saja di pengaturan."; tidak ada `material-symbols`.
- **Shared**: `jenisOnboardingCepat = ["produk","jasa","campur","makanan","fashion",
  "kerajinan","lainnya"] as const; export type JenisOnboardingCepat = (typeof
  jenisOnboardingCepat)[number];` dan
  `jenis: z.enum(jenisOnboardingCepat, "Pilihan jenis tidak didukung").default("campur")`.

## 8. Definition of Done

- [x] Golden test MERAH dulu terbukti: RED probe lokal pgTAP 0033 (invalid jenis diterima
      pra-migrasi → `throws_ok` gagal; `red-run/pgtap-local-probe.txt`) + smoke GS-F1..F3
      gagal vs bundle staging pra-fix `index-BxD_-B0L.js` (`red-run/smoke-run.txt`).
- [x] Implementasi HIJAU; pgTAP kanonik **Files=32, Tests=942** (dari log CI
      `49714447560`/`49716620037`), Vitest **548 passed (76 file)**; lint/typecheck/build/check:mojibake hijau.
- [x] Smoke staging setelah deploy bundle `index-B8T-8Ngx.js`: `onboarding-jenis-smoke.spec.ts`
      **30/30** pass; `m1-extended-smoke.spec.ts` (updated) **88/88**; `m1-auth-smoke.spec.ts`
      **73/73**; `scripts/smoke-auth-extended.mjs` **30/30**; probe guard **10/10**.
- [x] Review MERGE (`docs/evidence/0033/review.json`) — cek rules 00–03 + HARD-RULES.
- [x] Verify device HP `e8c955c3` (permintaan founder 16 Des, raw CDP 9223): login akun 0 bisnis →
      `/onboarding-cepat`, 3 radio, default "Keduanya" terpilih, submit → Beranda, DB `businesses.jenis=campur`,
      `store_profiles` tersimpan (query authenticated), Pengaturan menampilkan `campur`, akun berbisnis
      `/onboarding-cepat` → Beranda; **16/16 PASS** — `docs/evidence/0033/device/{device-results.json,CEK-D*.png}`.
      (Verify manual founder terpisah tetap opsional sebelum produksi.)
- [x] Evidence `docs/evidence/0033/{red-run,smoke,regresi-*,review.json,retest-results.json,README.md}`
      + provenance CI run/commit/bundle staging/Worker Version ID (staging: `6c2c7200-…` commit 1,
      `a55255da-25cf-4f7a-868a-932a00999ae6` commit 2).
- [x] Docs: `DATA-MODEL.md`, `API-CONTRACTS.md`, `M1-ONBOARDING.md`, `STITCH-DESIGN.md`,
      changelog SSoT v2.7, `AGENTS.md`, `LESSONS-LEARNED.md` (#130, append-only), checkbox plan.
- [x] Tidak ada deploy produksi (menunggu perintah founder; soak/checkpoint tetap).

## 9. Risiko + mitigasi + rollback

| Risiko | Mitigasi |
|---|---|
| Whitelist ketat memutus legacy onboarding + 30 berkas pgTAP (`makanan/fashion/lainnya`) | Whitelist union nilai baru + legacy; regresi penuh pgTAP CI; bila founder ingin hanya 3 nilai → STOP, perlu migrasi data/legacy + test terpisah (di luar scope) |
| Schema shared mengunci `jenis='produk'` → pilihan gagal sebelum RPC | Update `onboardingCepatSchema` + unit test di commit yang sama dengan UI (V1/V2) |
| Smoke/script existing gagal setelah UI berubah | Update GS-E4/E6 (`tests/m1-extended-smoke.spec.ts`) + `scripts/smoke-auth-extended.mjs` di Commit 2; jalankan regresi staging |
| `lib/api/business.ts` belum ada | Dibuat baru; helper pure wrapper, TANPA logika baru (konsent/step/trial tetap di halaman) |
| Default desain (Keduanya) vs mini-plan (`produk`) | Ikuti mini-plan (GS-F3); dicatat di plan + docs; bisa diubah 1 baris bila founder minta default desain |
| Ikon Material `engineering` tidak ada di Lucide | Pakai Lucide `Wrench` + atribut `data-icon="engineering"` (pola existing `data-icon="auto_awesome"`); guard `ikon-guard` memastikan 0 material-symbols/escape |
| Copy "Bisa diubah atau digabung kapan saja di pengaturan" menjanjikan fitur Work Mode | Fitur Work Mode tetap backlog §5.2; yang dijanjikan hanya ubah jenis (input Pengaturan sudah ada); dicatat di SSoT changelog |
| Migrasi mengubah data lama | Nol CHECK/DDL kolom; hanya `create or replace` fungsi; data existing tidak disentuh |
| Rollback | Migrasi forward-only: bila perlu revert perilaku, tulis migrasi baru yang mengembalikan body 0026 (jangan edit 0033 yang sudah ter-apply); frontend rollback via rollback Worker staging; schema shared/UI releasable via commit revert |

## 10. BACKLOG (di luar scope — tidak dikerjakan di siklus ini)

- Fitur Work Mode penuh (katalog layanan, pelacakan pekerjaan, detail layanan, pekerjaan
  selesai/serah terima) = blueprint §5.2 backlog; 4 layar Stitch Work Mode tetap backlog C.
- Radio jenis di Pengaturan (saat ini input teks bebas) — kandidat poles berikutnya.
- RPC `update_business` baru (saat ini update via REST + grant kolom `jenis` 0002) — bila
  founder ingin validasi whitelist juga saat update, putuskan terpisah (bisa menambah
  CHECK/validasi, menyentuh schema — butuh ACC baru).
- P1 `W4-0032-STATUS-TOKO` (migrasi `0032`) tetap menunggu soak ≥2 hari + checkpoint.
- Suite stale pasca-G8h (`katalog-smoke.spec.ts`, `g8-smoke.spec.ts`, S1–S20) tetap backlog
  refresh (sudah tercatat di review M1 Extended).
- Deploy produksi siklus 0033 menunggu perintah + approval founder.

## 11. Gate — ringkasan untuk ACC

- **Task (urutan beku)**: T2 (RED pgTAP → migrasi 0033/validasi whitelist → gen types → docs
  kontrak/SSoT) → T3 (helper `lib/api/business.ts` + wire `p_jenis`) → T1 (UI 3 radio + shared
  schema) → T4 (smoke baru GS-F1..F4 + update smoke existing, RED vs bundle pra-fix → HIJAU
  staging) → T5 (CI/smoke/evidence/review/docs).
- **Commit**: 2 commit kode sesuai mini-plan (`T2+T3`, `T1+T4`) + 1 commit docs-only penutup
  (bisa dilipat ke Commit 2 bila founder minta 2 commit).
- **Jumlah golden test**: 4 GS Playwright (GS-F1..F4; F4 = DB via pgTAP 0033 + payload F3) ·
  **13 pgTAP** (PT1–PT13) · **3 Vitest** (V1–V3) · 4 regresi (R1–R4).
- **Lane**: Lane Suci serial T2→T3→T1 (penulis tunggal: migrasi/RPC/types/shared schema/API/UI);
  Lane Aman setelahnya: test/smoke/docs/evidence (file disjoint).
- **Keputusan ACC founder 16 Des 2026 (final)**:
  1. Whitelist `jenis` di `create_business` = 3 nilai baru (`produk`,`jasa`,`campur`) **+ legacy**
     (`makanan`,`fashion`,`kerajinan`,`lainnya`) — disetujui.
  2. Cakupan berkas diperluas: tambah `onboarding-cepat.ts` shared + unit test, pgTAP 0033,
     update `m1-extended-smoke.spec.ts` + `smoke-auth-extended.mjs`; `lib/api/business.ts`
     dibuat baru — disetujui.
  3. **Default = `campur`** ("Keduanya") mengikuti Stitch SSoT visual (perbaikan dari
     mini-plan default `produk`); GS-F2 default terpilih "Keduanya"; GS-F3 default submit
     `p_jenis='campur'` — disetujui.
  4. `update_business` tidak dibuat (jalur update REST grant kolom `jenis` 0002) dan tabel
     `businesses` tidak diubah constraint-nya — disetujui.
  5. Struktur commit final: Commit 1 `T2+T3+shared schema`, Commit 2 `T1 UI 3 radio + T4 smoke
     + update existing smoke`, Commit 3 docs-only (`evidence + review + AGENTS + LESSONS`) —
     disetujui. Target kanonik: pgTAP **Files=32, Tests=942** · Vitest **≥548** · Smoke
     Extended **88/88** · Smoke Auth Extended **30/30**.

**GATE PLAN: ACC DENGAN PERBAIKAN DEFAULT = "CAMPUR" — DIEKSEKUSI 16 Des 2026**

## 12. Review & penutupan (16 Des 2026)

- **Verdict `/ecc-review`: MERGE** — `docs/evidence/0033/review.json` (CEK1–CEK9 lulus). Cek HARD-RULES:
  tidak ada logika `_post_payment`/jurnal disentuh (nol diff jurnal), tanpa enum/status baru,
  guard whitelist RPC punya RED probe (`red-run/pgtap-local-probe.txt`), angka kanonik dari log CI
  (`Files=32, Tests=942`; Vitest `548`), provenance lengkap (CI `49716620037` @ `d3ed97f` 4/4,
  bundle staging `index-B8T-8Ngx.js`, Worker `a55255da-25cf-4f7a-868a-932a00999ae6`), scope
  sesuai plan, tanpa secret/PII di evidence.
- **Device test HP `e8c955c3` (permintaan founder 16 Des)**: raw CDP 9223, akun uji sementara
  0 bisnis → onboarding 3 jenis → submit default `campur` → Beranda → DB/Pengaturan → redirect
  akun berbisnis; **16/16 PASS**, evidence `docs/evidence/0033/device/` (3 screenshot CEK-D1..D3
  + `device-results.json`), puis cleanup akun uji (`businesses` 9→9), device kembali `/auth/login`.
- **Temuan non-blokir (F1–F7)**: F1 GS-F4 DB truth via pgTAP + mapping payload; F2 transcript RED
  pengganti hasil.json kosong; F3 timeout locator pada RED smoke; F4 Worker version wrangler;
  F5 `update_business` tidak dibuat (update via REST grant kolom 0002:19); F6 verifikasi manual
  founder terpenuhi via device test otomatis (16/16) — manual founder terpisah opsional sebelum
  produksi; F7 verifikasi `store_profiles` via `service_role` ditolak 42501 (0020 least privilege) —
  dibuktikan dengan query authenticated owner (bukan bug aplikasi).
- **Status penutupan**: staging selesai + review MERGE + device test PASS. **Produksi belum**
  (menunggu perintah + approval founder; tag/production separuh gate). Backlog: Work Mode penuh
  (§5.2), update jenis via radio di Pengaturan, fail-fast locator smoke, suite katalog basi G8h,
  serta P1 `W4-0032-STATUS-TOKO` (nonaktifkan toko; menunggu soak ≥2 hari + checkpoint 19 Des);
  P2 pindah toko & P3 hapus akun/data = backlog terpisah.
