# W4-SLICE-A-PROFIL — Profil & identitas toko (sisa M1 + persiapan M9)

> dibuat oleh /ecc-plan pada 2 Des 2026 · status: **SELESAI — produksi 2 Des 2026 (tag `profil-toko-production-v1` → `9b4c92e`)**
> ACC PREP founder 2 Des 2026: 3 konfirmasi (deskripsi ≤200 dua-lapis; WAF aksi ops — rerun HP
> tetap gate pra-pilot ≤10 Des; bucket publik `katalog-media`) + binding (a)–(f) + catatan slice B.
> Mandat kalender: **hijau produksi ≤ 5 Des**; slice B ≤10 Des; 11–16 = prioritas founder §4.
> MODEL-ROUTING penuh tanpa deviasi (LESSONS #88 tindak lanjut): **test = GLM, implementasi = DeepSeek**.

## Tujuan sesi

Seller dapat menyunting identitas usahanya sendiri — menutup sisa M1 yang tersisa sejak sesi
M1 awal: satu form **"Profil usaha & katalog"** di `/settings` berisi nama usaha (1–120), jenis
(1–60), metode bayar (text tunggal: TRANSFER/COD/QRIS/LAINNYA), deskripsi singkat (≤200, dua-lapis),
dan **logo toko** (upload/ganti/hapus). Logo menggantikan avatar inisial di `HeaderToko` (4 halaman)
dan disimpan sebagai **path** (binding a) di `store_profiles` — persiapan langsung untuk slice B
(katalog `/toko/:slug` + `og:image`). Kondisi staging setelah sesi: form tersimpan & tampil, logo
tampil di header (fallback inisial bila kosong), bucket publik `katalog-media` live dengan policy
owner-prefix, **pgTAP 584 → 584+n**, Vitest **260 → 260+n**, bundle staging baru; produksi menyusul
setelah ACC (tag, pola #75) dengan **Worker unchanged `4c7388a2-…`** (binding d).

## Keputusan founder ACC PREP (BINDING — disalin, jangan diubah di EXECUTE)

- **(i)** Deskripsi ≤200 **dua-lapis**: `CHECK (char_length(deskripsi_singkat) <= 200)` di migrasi
  0020 + `maxlength` form; boundary test **200 diterima / 201 ditolak** masuk golden matrix.
- **(ii)** WAF Cloudflare = **aksi founder/ops hari ini**; ACC slice A tidak diblok; **rerun smoke
  HP produksi tetap gate pra-pilot, tuntas ≤10 Des**; status WAF dilapor di PREP slice B.
- **(iii)** Bucket publik **`katalog-media`**: path `{business_id}/{uuid}`, 1 MB, jpeg/png/webp,
  SELECT publik via bucket publik, INSERT/UPDATE/DELETE owner-only path-check; trade-off
  akses-publik sudah eksplisit di PREP.
- **(a)** `logo_path` menyimpan **PATH saja** (pola QRIS `get_public_qris`); URL publik dibangun
  helper dari path + env — tahan perubahan domain; slice B og:image butuh path.
- **(b)** Policy storage = **adaptasi persis pola `qris-seller`** (`0019:91-165`): prefix check owner
  `b.id::text = split_part(name,'/',1)` (lintas-usaha 0/403, anon INSERT ditolak) + konfigurasi
  native bucket (`allowed_mime_types` + `file_size_limit`) = lapis validasi ke-2. pgTAP: anon
  INSERT ditolak, owner lintas-usaha ditolak, path acak → **404 bukan 200** (probe smoke), owner
  sendiri OK.
- **(c)** **Pre-approval**: perbaikan header komentar `use-store-profile.ts` ("0017/0018" → "0017")
  — 1 file, comment-only + menambah kolom baru ke select; cantum di allowlist agar tidak
  salah-flag review.
- **(d)** **Worker tidak tersentuh**; deploy = bundle web + migrasi DB; provenance wajib catat
  **"Worker Version unchanged: `4c7388a2-3557-48ac-8be3-abbf46212942`"**.
- **(e)** Golden matrix wajib uji negatif & boundary: 200/201 karakter, file >1 MB, MIME salah,
  lintas-usaha, anon, **fallback inisial** saat logo kosong/dihapus.
- **(f)** Form: bila Stitch tidak punya layar form eksplisit di balik "Ubah Profil & Katalog Menu",
  ikuti pola form eksisting (onboarding/QRIS); **stop + minta ACC bila butuh elemen visual baru**.
- **Catatan slice B (mengikat slice A)**: **grant publik `store_profiles` = N/A, milik slice B**
  (least privilege — anon tetap tanpa grant; strategi baca publik = keputusan PREP slice B dengan
  RED test sendiri). Sumber desain katalog buyer = `design/stitch/katalog_produk_publik` (PREP
  slice B wajib mengutip + verifikasi blok Business Profile vs Blueprint "01"; og:image = keputusan
  teknis, tidak butuh desain Stitch).
- **Kanonik**: pgTAP 584 → 584+n & Vitest 260 → 260+n — RED dulu; baseline baru dicatat AGENTS
  saat penutupan (HARD-RULES #5). Rollback baseline berikutnya: **`4c7388a2-…`**.

## Konteks yang dibaca

- [x] AGENTS.md (PROSES WAJIB + status G1 produksi + kalender) · sop/HARD-RULES.md (6 butir)
- [x] LESSONS-LEARNED #50–#88 (khusus #40 SW cache, #74 default privileges/REVOKE, #75 tag-sebelum-docs,
  #77 smoke dua-mode, #83 selector exact, #84/#87 encoding, #88 G1 + tindak lanjut ACC-lane)
- [x] `plans/W4-G1-APPSHELL.md` (SELESAI; rollback baseline; pola smoke dua-mode)
- [x] `plans/W4-QRIS-SELLER.md` + `0019_qris_seller.sql` (pola bucket & policy **adaptasi persis**)
  + `tests/0019_qris_seller_test.sql` (pola RED anon/bucket)
- [x] migrasi `0001` (businesses kolom + RLS owner policies), `0002` (grant update kolom),
  `0017` (store_profiles + grant authenticated + anon tanpa grant)
- [x] `apps/web/src/hooks/use-store-profile.ts` (pola **TANPA RPC**, RLS owner) · `use-businesses.ts`
  · `components/header-toko.tsx` (avatar inisial) · `routes/settings.tsx` (form identitas/rekening/QRIS)
- [x] `design/stitch/pengaturan_usaha/code.html:23-45` — "Profil Usaha Ringkas": **avatar bulat
  w-16 h-16 rounded-full** + tombol "Ubah Profil & Katalog Menu" → **desain eksisting, tanpa
  desain baru** (binding f)
- [x] docs/SSOT v2.2 (§7 Business Profile "01"; kompresi sisi klien; foto maks 3 = slice B)
  · `docs/UI-UX.md` §11 (G10 parsial) · docs/ROADMAP.md W4 (sinkron 2 Des) · rules/00 (#1, §13, §14)
- [x] docs/DATA-MODEL.md + docs/API-CONTRACTS.md (pola supabase-js RLS owner TANPA RPC)
- N/A: docs/ACCOUNTING-RULES.md — nol jurnal/uang. `apps/worker/**` = **dilarang** (binding d).
- [x] sop/SWARM-DISCIPLINE.md · sop/MODEL-ROUTING.md (tanpa deviasi)

### Amendemen ACC PLAN (2 Des 2026 — WAJIB, dibekukan sebelum Task ④)

- **§2 Backfill & UPDATE-only**: `create_business` (0001:125) tidak membuat `store_profiles`;
  `0017` tanpa backfill ⇒ baris **tidak dijamin** ada. Keputusan: 0020 menambah **backfill
  idempotent** (`on conflict (business_id) do nothing`, `katalog_aktif=false`, **`nama_toko` =
  `businesses.nama`** — NOT NULL 0017:12) + hook **UPDATE-only**; pgTAP menambah assertion
  backfill (jalankan statement 2× → cakupan `count(store_profiles) ≥ count(businesses)` dan
  tidak berlipat).
- **P7 (baru)**: grant `UPDATE` kolom `businesses(nama,jenis,metode_bayar)` untuk `authenticated`
  diuji via `information_schema.column_privileges` — jangan sampai Task ⑥ berhenti di tengah.
- **V3 no-upscale**: `ukuranTarget(800,600) → (800,600)` (kompresi tidak memperbesar).
- **Fallback `<img onError>`** di HeaderToko (logo hilang/URL rusak → avatar inisial) — S3/S5.
- **Satu keluarga query key**: hook gabung + HeaderToko memakai key identik (dedup TanStack).
- **`KartuUploadGambar` parametrizable** (`bucket`, `prefixPath`, `onUpload`) — reusable slice B.
- **PK/grant**: granat kolom `0002:19` mencakup ketiga kolom — P7 membuktikannya, bukan asumsi.

## Keputusan desain dibekukan (usulan PLAN — final di GATE PLAN)

1. **Migrasi `0020_profil_usaha.sql`** (additive murni):
   `alter table public.store_profiles add column logo_path text, add column deskripsi_singkat text;`
   + named constraint `store_profiles_deskripsi_max`
   `check (deskripsi_singkat is null or char_length(deskripsi_singkat) <= 200)` — nullable,
   tanpa backfill data bisnis, tanpa tabel baru, tanpa RPC, tanpa sentuh kolom eksisting.
   **+ BACKFILL idempotent (amendemen ACC PLAN §2; koreksi teknis: `nama_toko` NOT NULL):**
   `insert into public.store_profiles (business_id, nama_toko, slug, katalog_aktif)
    select id, nama, 'toko-' || id, false from public.businesses
    on conflict (business_id) do nothing;`
   — `nama_toko` wajib diisi dari `businesses.nama` (0017:12 NOT NULL; usulan awal tanpa kolom
   ini akan gagal — koreksi dicatat); slug default unik aman (format constraint 0017),
   `katalog_aktif=false` = tidak mengubah permukaan publik. **Fakta pendukung**: `create_business`
   (0001:125) TIDAK membuat `store_profiles`; `0017` tanpa backfill → baris tidak dijamin ada ⇒
   hook = **UPDATE-only** (bukan upsert; `nama_toko not null` membuat INSERT parsial gagal).
2. **Bucket `katalog-media`**: `public=true, file_size_limit=1048576,
   allowed_mime_types=['image/jpeg','image/png','image/webp']`, `on conflict (id) do nothing`.
   Policy `katalog_media_{insert,select,update,delete}_own` = **adaptasi persis 0019**
   (prefix `b.id::text = split_part(name,'/',1)` + owner).
3. **`logo_path` = PATH saja** (binding a); helper `urlGambarPublik(path)` membangun
   `${VITE_SUPABASE_URL}/storage/v1/object/public/katalog-media/${path}` — helper menolak
   input ber-URL (harus path). File: `apps/web/src/lib/katalog-media.ts` (dipakai ulang slice B).
4. **Helper & schema**: `apps/web/src/lib/profil-usaha.ts` — `profilUsahaSchema` (zod:
   nama 1–120 trim, jenis 1–60, metode_bayar enum 4 nilai, deskripsi 0–200 opsional) +
   `batasDeskripsi = 200` konstanta. Zod = validasi form; **CHECK DB = sumber kebenaran** (dua-lapis).
5. **Kompresi**: `apps/web/src/lib/kompresi-gambar.ts` — fungsi **murni** yang diuji unit:
   `tipeUkuranValid(file)` (whitelist mime + ≤1 MB) + `ukuranTarget(w,h)` (scale max sisi 1200);
   **re-encode canvas → image/webp** (EXIF hilang otomatis) diuji via smoke (upload sukses +
   path `.webp`), bukan unit (tanpa jsdom — diungkap jujur di matrix).
6. **Form `/settings`**: blok **"Profil usaha & katalog"** DI ATAS `FormIdentitasToko`
   (pola form QRIS/identitas eksisting — binding f); judul `HeaderToko` di halaman ini diganti
   **"Pengaturan usaha"** (teks eksisting "Identitas toko" — konsisten Stitch `pengaturan_usaha`);
   tautan header "← Beranda" tetap. `KartuUploadGambar` reusable (ganti/hapus; pola UI QRIS).
7. **HeaderToko logo**: `useProfilToko` diperluas select `logo_path` (+komentar 0017/0018 → 0017,
   pre-approved binding c); header memakai `urlGambarPublik(logo_path)` bila ada — **query key
   sama `store-profile`** (cache TanStack, tanpa endpoint baru); fallback avatar inisial.
8. **Hook baru `use-profil-usaha.ts`**: query gabung (businesses + store_profiles) + mutations:
   `simpanProfilUsaha` (UPDATE `businesses` set nama/jenis/metode_bayar — RLS owner, tanpa RPC),
   `simpanProfilKatalog` (**UPDATE-only** `store_profiles.deskripsi_singkat` — bukan upsert,
   amendemen §2), `unggahLogo` (storage upload + set logo_path), `hapusLogo` (remove + null-kan).
   **Satu keluarga query key (pembekuan #4)**: hook gabung dan `HeaderToko` memakai key yang sama
   (`["store-profile", businessId]` diperluas / key gabungan tunggal) — tidak ada dua key untuk
   data identik; HeaderToko boleh konsumsi hook gabung (dedup cache TanStack).
9. **`KartuUploadGambar` parametrizable (pembekuan #5)**: props `bucket`, `prefixPath`,
   `onUpload(path)` — TIDAK hardcode store_profiles; slice B memakainya untuk `foto_paths`.
10. **Fallback `<img onError>` (pembekuan #3)**: logo yang gagal dimuat (objek hilang/URL rusak)
    → HeaderToko jatuh ke avatar inisial; diuji S3/S5.
9. **Tag produksi `profil-toko-production-v1`** — dibuat **sebelum** docs penutup (pola #75);
   provenance mencatat **Worker Version unchanged: `4c7388a2-…`** (binding d).
10. **Dilarang**: menyentuh `apps/worker/**`, `packages/shared`, `main.tsx`, `app-shell`,
    bottom-nav/sidebar, kolom `products.foto_paths` (slice B), grant anon `store_profiles` (slice B).

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Agent | Selesai |
|---|---|---|---|---|---|
| 1 | Verifikasi riset PLAN: pola 0019 bucket/policy ✓, hook TANPA RPC ✓, Stitch avatar 16×16 ✓, kolom businesses ✓ | riset | — | GLM | [x] |
| 2 | **pgTAP 0020 MERAH**: kolom & bucket belum ada (42703/42P01) + boundary 200/201 + anon + policy; artefak disimpan | test | `packages/supabase/tests/0020_profil_usaha_test.sql` | GLM | [ ] |
| 3 | **Vitest MERAH**: `profil-usaha`, `katalog-media`, `kompresi-gambar` (modul tidak ada); artefak disimpan | test | `apps/web/src/lib/*.test.ts` (3 file) | GLM | [ ] |
| 4 | Migrasi `0020` + **gen types** (`--db-url`, pola QRIS) → pgTAP HIJAU (584+n) | migrasi | `packages/supabase/migrations/0020_profil_usaha.sql`, `types/db.ts` | DeepSeek | [ ] |
| 5 | Implement helper → Vitest HIJAU (260+n): schema zod, `urlGambarPublik` (tolak URL absolut), validasi tipe/ukuran + scale murni | kode | `lib/profil-usaha.ts`, `lib/katalog-media.ts`, `lib/kompresi-gambar.ts` | DeepSeek | [ ] |
| 6 | UI: hook `use-profil-usaha` + `KartuUploadGambar` + form "Profil usaha & katalog" di `/settings` + judul header + `HeaderToko` logo (fallback inisial) + komentar 0017 (binding c) | kode | `hooks/use-profil-usaha.ts`, `hooks/use-store-profile.ts`, `components/kartu-upload-gambar.tsx`, `components/header-toko.tsx`, `routes/settings.tsx` | DeepSeek | [ ] |
| 7 | Quality: lint 0 error · typecheck · `pnpm test` · build · `check:mojibake` → push → CI staging hijau (quality + db-tests + migrate "1 migration" + deploy) → catat bundle staging | ops | — | DeepSeek | [ ] |
| 8 | **Smoke dua-mode** `tests/profil-smoke.spec.ts` CEK0–CEK10 (staging; desktop + sesi HP; HP bila WAF hidup — label jujur) + evidence | ops | `tests/profil-smoke.spec.ts` | DeepSeek | [x] staging **13/13 PASSED 22,1 dtk** (desktop 390×844 + sesi HP); HP fisik belum tersambung/WAF — dicatat |
| 9 | Review `/ecc-review` (assert diff: allowlist; **Worker unchanged**) → cek manual founder → **ACC promosi** → `production.yml` + smoke produksi + tag **`profil-toko-production-v1`** (sebelum docs) + provenance + "Worker Version unchanged" | ops | — | GLM+founder | [x] ACC 2 Des → CI **`46801292304`** → bundle **`index-QPfVbnTv.js`** / Worker **`ced509ab-…`** (source unchanged) → smoke produksi **13/13 PASSED 18,8 dtk** → tag → `9b4c92e` |
| 10 | Penutup docs: AGENTS (status slice A + **angka kanonik baru**) · LESSONS **#89** · laporan `/ecc-laporan` | docs | AGENTS.md, LESSONS-LEARNED.md | GLM | [x] |

- **P4 REALITY CHECK (2 Des, EXECUTE)**: `0017` ternyata **tidak** me-REVOKE grant default
  Supabase — anon/service_role otomatis mendapat akses `store_profiles` (bukti: P4 gagal
  "anon SELECT ditolak"). `0020` menutupnya (`revoke all ... from anon, service_role` — postur
  #74/#87); **test `0017 G6` disesuaikan** dari "0 baris" → **42501** (satu assertion, bukan
  pelanggaran scope — akibat langsung keputusan least-privilege; masuk allowlist).
  `bank_accounts` (celah default privilege serupa) = **BACKLOG**, bukan scope slice A.
- **GEN TYPES PARITAS CI (2 Des, EXECUTE)**: `gen types --db-url` menghasilkan format **tanpa**
  `graphql_public` → **type drift CI gagal** (`Files=20, Tests=598` PASS, step drift FAIL). Koreksi:
  generate dengan **`--local --workdir packages`** (config `schemas = ["public","graphql_public"]`);
  terbukti tidak menggantung lagi (koreksi catatan lama). Types disinkronkan; CI diulang.

## Golden test matrix (WAJIB — dibekukan di fase PLAN)

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| P1 | Kolom baru | ACC PREP (i) + keputusan #1 | `logo_path`, `deskripsi_singkat` ada & nullable (`column_default` null) | MERAH: `42703 column does not exist` sebelum migrasi — artefak `red-pgtap.txt` | `tests/0020_profil_usaha_test.sql` |
| P2 | Boundary deskripsi | ACC (i) + `0001` pola check | INSERT 200 karakter **OK**; 201 → **23514** `store_profiles_deskripsi_max`; NULL OK | MERAH bersama P1 | idem |
| P3 | RLS owner tetap | `0017` policies | owner update profil sendiri OK; owner update `store_profiles` usaha lain = **0 baris** | MERAH: `42P01` sebelum migrasi (tabel uji menset baris) — kalau tabel ada sejak 0017, assertion ini guard-regresi (bukti MERAH di migrasi baru untuk kolom; baris RLS = guard permanen, dicatat) | idem |
| P4 | Anon ditolak | `0017:110-112` + LESSONS #74 | anon SELECT `store_profiles` → **42501** (tanpa grant); anon INSERT ditolak | Guard permanen (0017 sudah benar); RED utama = P1/P5 | idem |
| P5 | Bucket config | ACC (iii) + `0019:89-98` | `storage.buckets`: public=**true**, limit=1048576, mime = 3 (jpeg/png/webp) | MERAH: bucket belum ada (`select ... = 0`) | idem |
| P6 | Policy storage owner | binding (b) + `0019:100-165` | owner INSERT path `{own_id}/x` **OK**; INSERT path usaha lain **ditolak**; DELETE path sendiri OK; anon INSERT ditolak | MERAH: policy belum ada (insert anon diterima bila bucket belum ada → test gagal) | idem |
| P7 | Grant update businesses | amendemen ACC §3.1 + `0002:19` | `information_schema.column_privileges`: `authenticated` punya UPDATE untuk `nama`,`jenis`,`metode_bayar` (3 baris) | Bukan RED (grant sejak 0002) — **guard permanen**; bila gagal, EXECUTE berhenti sebelum Task ⑥ | idem |
| P8 | Backfill idempotent | amendemen ACC §2 | jalankan statement backfill **2×** setelah fixture business → `count(store_profiles) ≥ count(businesses)` & count tidak berlipat | MERAH: kolom/bucket belum ada; sebelum migrasi statement gagal (42703) | idem |
| V1 | `profilUsahaSchema` | ACC (i) + `0001` kolom | nama 1–120 (trim), jenis 1–60, metode_bayar ∈ 4 nilai, deskripsi 0–200; **200 ok / 201 ditolak**; nama kosong/121 ditolak | MERAH: `Cannot find module './profil-usaha.js'` — artefak `red-vitest.txt` | `lib/profil-usaha.ts` + test |
| V2 | `urlGambarPublik` | binding (a) | path valid → URL publik `…/object/public/katalog-media/{path}`; **URL absolut ditolak**; path kosong ditolak | MERAH bersama V1 | `lib/katalog-media.ts` + test |
| V3 | Validasi gambar murni | ACC (iii) + Blueprint kompresi + amendemen §3.2 | `tipeUkuranValid`: jpeg/png/webp ≤1 MB **ok**; >1 MB **ditolak**; `image/gif`/txt **ditolak**; `ukuranTarget(2400,800)` → (1200,400); **`ukuranTarget(800,600)` → (800,600) tanpa upscale**; EXIF-drop via re-encode = **smoke CEK5** (jujur, tanpa jsdom) | MERAH bersama V1 | `lib/kompresi-gambar.ts` + test |
| S1 | CEK0 bundle | kontrak #56 | bundle staging ter-load (SW/cache dibersihkan #40) | bundle lama → fail | `tests/profil-smoke.spec.ts` |
| S2 | CEK1 form profil tersimpan | binding (f) pola form QRIS | edit nama/jenis/metode_bayar/deskripsi → tersimpan & tampil; badge sukses | form belum ada → fail | idem |
| S3 | CEK2 upload logo → header | binding (a)/(c)+Stitch | upload → pratinjau + **HeaderToko 4 halaman menampilkan logo** (bukan inisial) | logo belum ada → fail | idem |
| S4 | CEK3 ganti | pola QRIS | ganti gambar → path baru, URL berubah | — | idem |
| S5 | CEK4 hapus → fallback | binding (e) | hapus → logo_path null; **header fallback avatar inisial** | — | idem |
| S6 | CEK5 validasi dua-lapis | binding (e) | file >1 MB & `.txt` ditolak UI **sebelum upload**; upload valid sukses (bukti kompresi+EXIF) | — | idem |
| S7 | CEK6 negatif | binding (b)+#74 | storage path acak → **404**; `store_profiles` anon → **401**; update lintas-usaha (REST JWT usaha lain) → **0 baris** | bocor → FAIL KERAS | idem |
| S8 | CEK7 G7 payments | tradisi G7 | count payments tak berubah sebelum/sesudah | berubah → fail | idem |
| S9 | CEK8 boundary UI | ACC (i) | deskripsi `maxlength=200` di input (attr) + error zod bila lewat | — | idem |
| S10 | CEK9 mode HP / CEK10 CEK6b akun baru | (ii)/LESSONS #86 | HP bila WAF hidup (label jujur); onboarding akun baru dev-lokal Mailpit (label jujur bila belum) | — | idem |

> RED dulu (HARD-RULES §3): P1/P2/P5/P6 MERAH sebelum migrasi; V1–V3 MERAH sebelum helper ada;
> S2/S3/S5/S6 berjalan sebelum UI bila memungkinkan — sisanya guard permanen (dicatat jujur).

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| T — golden test + RED | GLM-5.3-Flash | `tests/0020_profil_usaha_test.sql`, `lib/*.test.ts` (3), artefak evidence | serial, SEBELUM implementasi | P1–P6 + V1–V3 MERAH + artefak |
| I — implementasi | DeepSeek 4.1 Flash (penulis tunggal) | `migrations/0020_profil_usaha.sql`, `types/db.ts`, `lib/{profil-usaha,katalog-media,kompresi-gambar}.ts`, `hooks/use-profil-usaha.ts`, `hooks/use-store-profile.ts`, `components/kartu-upload-gambar.tsx`, `components/header-toko.tsx`, `routes/settings.tsx` | serial | test HIJAU; lint/typecheck/build hijau |
| O — smoke & evidence | DeepSeek 4.1 Flash | `tests/profil-smoke.spec.ts`, `docs/evidence/profil-toko/*` | serial, setelah I | smoke dua-mode PASSED |
| R — review & penutup | GLM-5.3-Flash | plan (status), AGENTS.md, LESSONS-LEARNED.md | serial, setelah O | MERGE + provenance |

- **Allowlist file (assert diff review)**: 12 file kode di atas + `tests/profil-smoke.spec.ts` +
  `packages/supabase/types/db.ts` + **`tests/0017_m8_public_order_test.sql`** (1 assertion G6
  disesuaikan 0-baris → 42501 akibat REVOKE 0020; tercatat di deviasi) + evidence +
  plan/AGENTS/LESSONS. **Pre-approved (binding c): `hooks/use-store-profile.ts`** (comment
  0018→0017 + select menambah 2 kolom baru).
- **Dilarang menulis**: `apps/worker/**` (**Worker unchanged `4c7388a2-…`**, binding d),
  `packages/shared`, `main.tsx`, `components/app-shell|bottom-nav|sidebar`, `apps/web/vite.config.ts`,
  `docs/SSOT/**` (tanpa keputusan baru; foto produk = slice B).
- **Migrasi/RLS/Storage policy = satu penulis (DeepSeek), serial**; nol RPC, nol jurnal/uang.

## Test pendukung

- Negatif RLS/storage (pengganti uang): owner lintas-usaha 0 baris (P3/S7); anon INSERT storage ditolak
  (P6); anon `store_profiles` 42501 (P4/S7); path acak 404 (S7).
- Edge: deskripsi NULL (belum diisi) → form kosong, header fallback; nama dengan spasi berlebih
  (trim 1–120); `logo_path` ber-URL absolut ditolak helper (V2); file tepat 1 MB diterima (bucket limit
  ≥ payload); upload ulang menimpa path lama (object lama dihapus setelah ganti — keputusan: hapus
  objek lama untuk hemat storage; gagal hapus → tetap sukses set path baru, log saja).
- Assert diff (review): `apps/worker/**`, `packages/shared/**`, `apps/web/src/main.tsx`,
  `apps/web/vite.config.ts`, `docs/SSOT/**` **TIDAK berubah**; halaman tersentuh = `settings.tsx` saja.

## Definition of Done

- [x] Golden P1–P8 & V1–V3 terbukti **MERAH dulu** (artefak) → HIJAU; pgTAP **584 → 598**;
      Vitest **260 → 271**; angka baru dicatat AGENTS.
- [x] lint 0 error · typecheck · build · `check:mojibake` hijau.
- [x] Smoke **CEK0–CEK10 PASSED** staging **13/13 (22,1 dtk)** & produksi **13/13 (18,8 dtk)**
      (desktop+sesi HP; HP fisik/WAF & CEK10 akun baru = gate pra-pilot, dicatat jujur).
- [x] Review `/ecc-review` **MERGE** (assert diff + allowlist; Worker source unchanged).
- [x] Cek manual founder → ACC promosi: CI **`46801292304`** + tag **`profil-toko-production-v1` → `9b4c92e`** + provenance (bundle staging `T2c8UuUX` / produksi **`QPfVbnTv`**, Worker **`ced509ab-…`**, source unchanged).
- [x] Evidence `docs/evidence/profil-toko/`: RED + HIJAU + `retest-results.json` (2 lingkungan) + screenshot + probe + migrate + `produksi/provenance.txt`.
- [x] Rollback tercatat: Worker **`ced509ab-…`** (sebelumnya `4c7388a2-…`); DB forward-only (kolom nullable additive).
- [x] AGENTS + LESSONS **#89** diperbarui; hijau produksi 2 Des (≤5 Des).

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Divergensi desain (form tanpa layar Stitch eksplisit) | binding (f): pola form eksisting; elemen visual baru → stop + ACC |
| Bucket publik = akses-oleh-URL | trade-off eksplisit; path acak; dilarang konten internal (HPP/quotation); mime+limit native |
| `HeaderToko` menambah query di 4 halaman | query key `store-profile` yang SAMA (cache TanStack; 1 fetch/halaman, read-only kecil) — diungkap di gate, bukan N1 endpoint baru |
| Supabase default privileges / policy keliru | adaptasi persis 0019 (P6 RED dulu) + RED anon P4 + probe smoke S7 |
| Encoding korup (#84/#87) | edit tool saja; guard `check:mojibake`; grep pasca-edit |
| Selector smoke tabrakan (QRIS "Nonaktifkan" dsb) | label unik + `exact: true` (#83) |
| SW/cache HP bundle lama (#40) | bersihkan SW/cache + assert bundle CEK0 |
| WAF HP belum dibenahi | smoke desktop + cek manual; rerun HP = **gate pra-pilot ≤10 Des** (bukan penghalang slice A) |
| Akun baru onboarding (CEK6b) belum tersedia | dev-lokal Mailpit (#86); label jujur; bukan blok slice A |
| Molor | pangkas dalam slice (mis. hapus-objek-lama → backlog), jangan geser ≤5 Des |

**Rollback:** `git revert` + redeploy; produksi tidak tersentuh sampai ACC; rollback Worker =
`wrangler versions rollback` ke **`4c7388a2-…`**; DB forward-only (kolom nullable additive — aman
dibiarkan).

## Review (ecc-review 2 Des 2026 — Slice A, pre-promosi)

**Bukti:** commit `e587366` (pgTAP RED) → `3d4ca9c` (DB+types) → `72eca6b` (helper) → `bd6c9d1`
(UI) → `c91422e` (types paritas CI) + spec/evidence · CI staging **`46790210759` 4/4**
@ `c91422e` (quality, db-tests **Files=20, Tests=598**, drift hijau, migrate **0020 applied**,
deploy) · staging **`index-T2c8UuUX.js`** · Vitest **260 → 271** · smoke staging **13/13
PASSED 22,1 dtk** (form, logo, ganti, hapus/fallback, validasi, anon 400/401, lintas usaha 0,
boundary 200, G7 31→31, restore data).

**Audit HARD-RULES:** [x] tanpa jurnal/uang (nol RPC) · [x] tanpa enum baru · [x] RED proof
(pgTAP `42703`; Vitest module missing) · [x] angka kanonik baru **598/271** · [x] provenance.

**Audit rules/00:** [x] RLS owner tetap + **REVOKE anon/service_role** (least privilege, temuan
nyata P4) · [x] bucket publik trade-off eksplisit, path acak 400, anon tabel 401 · [x] tanpa
secret · [x] `logo_path` path-saja (bukan URL) · [x] tanpa menyentuh Worker/`packages/shared`.

**Temuan:**

| # | Temuan | Bukti | Status |
|---|---|---|---|
| F1 | `0017` tidak me-REVOKE default privileges → anon/service_role punya akses `store_profiles` | P4 gagal sebelum REVOKE | **FIXED** di 0020 + test 0017 G6 disesuaikan (42501) |
| F2 | Usulan backfill ACC tanpa `nama_toko` (NOT NULL 0017:12) akan gagal | grep 0017 | **FIXED** — backfill menyertakan `nama_toko = businesses.nama` |
| F3 | `gen types --db-url` ≠ CI (`graphql_public`) → drift FAIL | CI run pertama db-tests failure | **FIXED** — `--local`, CI 4/4 |
| F4 | Strict-mode "Simpan profil" vs "Simpan profil toko" | smoke run 1 | **FIXED** — `exact: true` (#83) |
| F5 | Mode HP: device terputus & WAF belum terverifikasi | `adb devices` kosong | **TERBUKA** — item gate pra-pilot ≤10 Des (bukan blocker slice A) |
| F6 | CEK10 onboarding akun baru baru diuji dev-lokal (belum) | spec | **DICATAT** — label jujur, jangan diklaim |

**Verdict: MERGE (2 Des 2026, pre-promosi)** — promosi menunggu cek manual founder + ACC;
provenance produksi wajib mencatat **"Worker Version unchanged: `4c7388a2-…`"**.

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- —

## BACKLOG (temuan sesi ini yang di luar scope)

- **Slice B**: strategi baca publik `store_profiles` (grant kolom selektif / view / RPC / Worker)
  dengan RED test sendiri — **grant anon tetap N/A di slice A**; katalog `/toko/:slug` + `og:image`
  Worker + foto produk (`foto_paths`, maks 3) + share WA/QR + events; sumber desain =
  `design/stitch/katalog_produk_publik` (PREP slice B wajib verifikasi blok Business Profile vs Blueprint "01").
- G10 sisa (preferensi lain) · M1 sisa lain · hapus-objek-lama otomatis (bila dipangkas dari slice ini)
  · rerun smoke HP produksi (WAF — gate pra-pilot ≤10 Des) · CEK6b akun baru (jika belum).
