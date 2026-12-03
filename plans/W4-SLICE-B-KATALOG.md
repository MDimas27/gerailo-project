# W4-SLICE-B-KATALOG — Katalog M9 Fase 1 (`/toko/:slug` + foto produk + og:image + share)

> dibuat oleh /ecc-plan pada 2 Des 2026 · status: **SELESAI — produksi 3 Des 2026 (tag `katalog-production-v1` → `927bcf0`)**
> ACC PREP: **DIBERIKAN** (founder, 2 Des — "kualitas PREP terbaik sejauh ini"),
> 4 syarat Q2, 2 ACC + 1 tambahan wajib Q3, 4 tambahan bukti Q4, stop conditions
> Q5, **ACC all-GLM untuk EXECUTE slice B** (pengecualian satu sesi, MODEL-ROUTING
> kembali slice berikutnya).

## Tujuan sesi

Kondisi staging setelah sesi selesai: halaman publik buyer **`/toko/:slug`** tayang
(tanpa login): header toko (logo/fallback inisial, nama, **deskripsi** — TIDAK
dipangkas per ACC, kontak) → grid produk dikelompokkan kategori ("Lainnya" untuk
tanpa kategori): foto (lazy), nama, **varian = LABEL saja** (tanpa angka stok,
tanpa qty per varian), harga / harga-promo-dicoret, chip **Tersedia/Menipis/Habis
TANPA angka**; tombol **"Pesan via WhatsApp"** per produk (wa.me + teks terstruktur
yang terbukti ter-parse M3) → Smart Paste. Sisi seller: form produk (`/products`)
dapat **foto 1–3** (kompres webp, bucket `katalog-media`), deskripsi singkat,
kategori, harga promo, toggle "Tampil di katalog"; `/settings` dapat bagian
**"Katalog publik"** (edit slug + validasi, toggle `katalog_aktif`, salin link,
Share WhatsApp, **QR code** via `qrcode` dynamic-import, preview). Worker baru:
`GET /api/public/catalog/:slug` (rate limit 30/menit, no-store, 404 paritas) +
**og:image server-side** untuk `/toko/*` (meta og:title/description/image/url,
ter-escape, input hostil = FAIL KERAS). Events PostHog **`katalog_view{slug}`** +
**`wa_click{slug, item_id}`** via fetch fire-and-forget (tanpa dependency).
`katalog_aktif=false` / slug salah → API 404; halaman = shell SPA **tanpa meta
per-toko**. Semua terbukti RED dulu; smoke dua-mode hijau; produksi ≤10 Des.

## Konteks yang dibaca

[x] AGENTS.md  [x] sop/HARD-RULES.md  [x] LESSONS-LEARNED #85–#89 (+ #74/#83/#77/
#87/#88)  [x] docs/MODULES/M9-DIGITAL-CATALOG.md  [x] skills/m9-catalog/SKILL.md
[x] rules/00-iron-rules.md §1–§14  [x] docs/DATA-MODEL.md (products/store_profiles/
order_leads/get_public_catalog)  [x] docs/API-CONTRACTS.md §F  [x] docs/SSOT/
Gerailo_Blueprint.md §7.1 blok "01–04" + changelog v2.2 + §9 skema event
[x] docs/UI-UX.md §9 + §10 divergensi mengikat  [x] design/stitch/
katalog_produk_publik/code.html  [x] sop/SWARM-DISCIPLINE.md  [x] docs/ROADMAP.md
[x] plans/W4-SLICE-A-PROFIL.md (pola RED→HIJAU→smoke→provenance)
[ ] docs/ACCOUNTING-RULES.md — **N/A**: nol jurnal/uang/RPC pembayaran (dicatat
    jujur; tidak dibaca karena area tidak disentuh).

## Pembekuan dari ACC PREP (mengikat EXECUTE)

1. **Varian = LABEL saja** (nama varian aktif, `text[]`, urut created_at) — tanpa
   angka stok, **tanpa qty per varian** (usulan qty per varian = DITOLAK). Chip
   per varian = opsional, hanya bila waktu mengizinkan.
2. **RPC pin `search_path`** (adaptasi persis 0019:74) + guard
   `aktif + tampil_katalog + katalog_aktif` dievaluasi DI DALAM fungsi (definer
   melewati RLS).
3. **404 parity penuh**: slug salah ATAU `katalog_aktif=false` → RPC NULL →
   (a) API Worker = 404 JSON; (b) halaman og = shell SPA **status 404 tanpa meta
   per-toko** (manusia melihat 404 aplikasi; tanpa kebocoran eksistensi).
4. **Key RPC Worker = anon** (`klienDasar(env)` — paritas penuh dengan browser;
   pola `get_public_qris` 0019: GRANT EXECUTE anon+authenticated, REVOKE dari
   public/authenticated/service_role).
5. **`qrcode` = dependency baru ber-ACC (pengecualian ADR-10)**: dynamic import
   di kartu share seller; delta bundle (gz sebelum/sesudah + ukuran chunk)
   dicatat di evidence; package dicatat di plan + LESSONS.
6. **PostHog tanpa dependency**: fetch fire-and-forget; payload **persis**
   skema Blueprint (`katalog_view{slug}`, `wa_click{slug, item_id}`) — tanpa PII,
   tanpa user id, tanpa angka uang; `distinct_id` = UUID acak per page-load
   (bukan identitas); tanpa key = no-op + label jujur; posthog-js = backlog.
7. **ogInject escape WAJIB + FAIL KERAS**: `nama_toko`/`deskripsi` berisi
   `<script>`, `>`, `"`, `&`, `'` harus ter-escape di meta yang disuntikkan
   (stored XSS via metadata = test gagal = berhenti).
8. **`/toko/*` TIDAK masuk `navigateFallbackDenylist`; `vite.config.ts` TIDAK
   disentuh.** Crawler tidak menjalankan SW; manusia lewat SW tetap dapat SPA.
9. **Deskripsi header TIDAK boleh dipangkas** (design-verified
   `katalog_produk_publik`; memotong = divergensi desain baru).
10. **Divergensi Stitch yang dibekukan sebagai sah**: rating/"Terlaris" (ditolak),
    angka stok → chip status, badge verified, chip "Respon Cepat", banner
    pengumuman, badge ekspedisi, keranjang "+ Pesan" → tombol per produk (M9 doc
    + UI-UX §9.2), search bar & tabs filter → **grup kategori** + backlog.
11. **All-GLM (ACC sebelum terjadi)**: golden matrix dibekukan di plan ini;
    artefak RED diambil sebelum kode implementasi; deviasi dicatat + rujukan ACC;
    review tetap GLM+founder + checkpoint eksternal; **pengecualian satu sesi**.
12. Provenance: **Worker source berubah** → Worker Version ID baru + diff source
    (BUKAN "unchanged"); rollback Worker `ced509ab-…`; DB forward-only (RPC bisa
    didrop aman); migrasi 0021 additive.
13. Tenggat: **staging hijau ≤ 8 Des pagi** (stop pangkas), **produksi ≤ 10 Des**;
    11–16 Des tetap slot founder (jangan diisi).
14. Catatan founder (slice A): Vitest 271 = 260+11 (lewat janji n≤10 sebanyak 1)
    → koreksi disiplin angka masuk LESSONS entri slice B; angka kanonik slice B
    di-targetkan **n ≤ 30** per jenis test dan dicatat jujur.

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 1 | Sinkron `API-CONTRACTS.md` §F (respons `{toko, produk[]}`, 404 paritas, og:image) + commit plan | docs | docs/API-CONTRACTS.md, plans/W4-SLICE-B-KATALOG.md | [x] `35f13df` |
| 2 | **RED pgTAP**: test `0021` (matrix P1–P10) → jalankan lokal → fungsi tidak ada (`42883`) → artefak `red-pgtap.txt` | test | packages/supabase/tests/0021_katalog_publik_test.sql | [x] `6d31167` (3 ran/33, `42883`) |
| 3 | Migrasi `0021_katalog_publik.sql` (RPC SECURITY DEFINER pin search_path + grant/revoke, nol tabel baru) + `gen types --local --workdir packages` → pgTAP HIJAU (`db reset` + `test db`, workdir packages, port 54322) → artefak | migrasi | packages/supabase/migrations/0021_katalog_publik.sql, packages/supabase/types | [x] `e952402` — **Files=21, Tests=631** |
| 4 | **RED Vitest** V1–V5 (semua `Cannot find module` / parser RED) → artefak `red-vitest.txt` | test | packages/shared/src/katalog-wa.test.ts, apps/worker/tests/{katalog-og,katalog-route}.test.ts, apps/worker/tests/parser/12-wa-katalog-e2e.test.ts, apps/web/src/lib/posthog-katalog.test.ts | [x] `f5b59cb` (5 file gagal) |
| 5 | Implement komposer WA terstruktur di `packages/shared` (format ter-cek golden #11) + schema produk (`foto_paths`/`tampil_katalog`/`kategori`/`harga_promo`/`deskripsi_singkat`) + tests hijau | kode | packages/shared/src/katalog-wa.ts, packages/shared/src/schemas/product.ts (+test) | [x] `d3d12b4` (V1 6 + V2 1 hijau) |
| 6 | Implement worker: lib og-inject (escape keras) + route API katalog + helper `ambilKatalog` (anon) + type `ASSETS` di WorkerEnv + wiring `index.ts` (anti RV-004) + `wrangler.jsonc` `run_worker_first += "/toko/*"` → Vitest hijau + **RED probe curl** (route 404 sebelum wiring; shell tanpa meta sebelum og) → artefak `red-worker.txt` | kode | apps/worker/src/lib/katalog-og.ts, apps/worker/src/routes/katalog.ts, apps/worker/src/lib/supabase.ts, apps/worker/src/index.ts, apps/worker/wrangler.jsonc | [x] `f54eed0` + fix binding `70471fc` |
| 7 | Implement buyer: hook `use-katalog` (fetch relatif Worker) + halaman `/toko/:slug` (header/grid kategori/chip/harga `formatRupiah`/tombol WA/footer/404) + route publik di `main.tsx` + helper events | UI | apps/web/src/routes/katalog-toko.tsx, apps/web/src/hooks/use-katalog.ts, apps/web/src/lib/posthog-katalog.ts, apps/web/src/main.tsx | [x] `24968c1` |
| 8 | Implement seller settings: bagian "Katalog publik" (edit slug + error unik, toggle `katalog_aktif`, link + salin, Share WA, **QR dynamic import** `qrcode`, preview) + extend `use-profil-usaha` (PATCH slug/katalog_aktif) | UI | apps/web/src/routes/settings.tsx, apps/web/src/hooks/use-profil-usaha.ts | [x] `21e78fe` |
| 9 | Implement form produk: komponen `DaftarFotoProduk` (1–3, kompres webp, hapus; reuse `KartuUploadGambar`+`kompresi-gambar`) + field deskripsi/kategori/harga promo/toggle tampil katalog + update hook produk | UI | apps/web/src/components/daftar-foto-produk.tsx, apps/web/src/routes/product-form.tsx, apps/web/src/hooks/use-product.ts | [x] `62bd778` |
| 10 | lint 0 error + typecheck + `pnpm test` (angka kanonik baru) + build + `check:mojibake` → CI staging 4/4 → **smoke dua-mode** `tests/katalog-smoke.spec.ts` CEK0–CEK12 + evidence | ops | tests/katalog-smoke.spec.ts, docs/evidence/katalog/ | [x] CI `46830422157` · smoke **PASSED 25,0 dtk** · Vitest **296** · bundle `index-BVppcOaN.js` |
| 11 | Review `/ecc-review` (assert diff allowlist; escape keras; tanpa HPP/stok di payload) → **cek manual founder** → ACC promosi → `production.yml` → smoke produksi → **tag `katalog-production-v1`** (sebelum docs, pola #75) → provenance (Worker ID baru + diff) | ops | docs/evidence/katalog/produksi/ | [x] ACC 3 Des → CI produksi **`47012153163`** → bundle **`index-Db8KJNDW.js`** / Worker **`9b12c8f4-…`** → smoke **PASSED 18,0 dtk (22 CEK)** → tag → `927bcf0` |
| 12 | Penutup docs: AGENTS (status + kanonik) · LESSONS **#90** (termasuk qrcode ber-ACC + koreksi disiplin n≤10) · ROADMAP sinkron · plan status SELESAI · `/ecc-laporan` | docs | AGENTS.md, LESSONS-LEARNED.md, docs/ROADMAP.md | [x] |

Commit: satu task satu commit (`M9: <task>` untuk kode; `Test:`/`Docs:` mengikuti
pola repo). **Urutan beku** — Task 2 sebelum 3 (RED dulu), Task 4 sebelum 5–9.

## Golden test matrix (WAJIB — dibekukan sekarang, bukan saat coding)

### pgTAP — `packages/supabase/tests/0021_katalog_publik_test.sql`

Fixture diturunkan dari docs: Blueprint §7.1 blok 01–02 (kolom toko/produk aman),
M9 doc (chip, filter, 404), rules/00 §14 (TANPA HPP/stok_min/alias/angka stok),
DATA-MODEL `get_public_catalog`, API-CONTRACTS §F, pola 0019 (grant/revoke/search_path).
Setup: 1 usaha + store_profiles (slug `katalog-uji`, `katalog_aktif`, logo_path,
deskripsi, kontak, alamat_singkat) + 5 produk (A aktif+tampil+promo; B aktif+TANPA
tampil; C nonaktif+tampil; D aktif+tampil tanpa movement; E aktif+tampil saldo ≤
stok_min) + varian aktif/nonaktif + alias + movements MASUK/KELUAR.

| # | Test | Fixture (sumber docs) | Assert | RED proof | File |
|---|---|---|---|---|---|
| P1 | Fungsi ada & konfigurasi aman | pola 0019:69-86 (pin search_path, definer) | `has_function_privilege`; `pg_proc.proconfig` memuat `search_path=public`; `prosecdef=true`; language sql; stable | fungsi tidak ada → `42883 undefined_function` | 0021 test |
| P2 | Grant/revoke EXECUTE | pola 0019:84-86 | EXECUTE → anon & authenticated = true; dari public/service_role = false | fungsi tidak ada | 0021 test |
| P3 | Least privilege tabel (RPC satu-satunya pintu) | rules §14 + 0002:524 + 0020 REVOKE | `has_table_privilege(anon,…)` = false untuk products/product_variants/product_aliases/store_profiles; `set local role anon` SELECT → error | `42501` bila grant bocor; tanpa 0021: fungsi missing | 0021 test |
| P4 | Happy path blok 01+02 | Blueprint §7.1:330-333 | NULL→objek; `toko` = {nama_toko, logo_path, deskripsi_singkat, kontak, alamat_singkat, slug} nilai benar; `produk` hanya A (B tampil=false, C aktif=false gugur) | fungsi tidak ada | 0021 test |
| P5 | 404 parity | Blueprint §7.1:346 + M9 doc | slug salah → NULL; `katalog_aktif=false` → NULL; slug NULL tak diakses → NULL | fungsi tidak ada | 0021 test |
| P6 | TANPA data privat di payload | rules §14 + M9 doc golden | keys `hpp_rata_rata`/`stok_min`/`alias` TIDAK ada; payload::text TIDAK memuat nilai HPP/alias; angka stok tidak muncul | fungsi tidak ada | 0021 test |
| P7 | Chip stok dari saldo MASUK−KELUAR | M9 doc + UI-UX §9.2:244-247 | saldo 0 → "Habis"; 0<saldo≤stok_min → "Menipis"; saldo>stok_min → "Tersedia"; tanpa movement → NULL; **stok_min tidak diekspos** | fungsi tidak ada | 0021 test |
| P8 | Varian = LABEL saja | ACC Q2.1 + M9 doc | `varian` = array nama varian aktif (urut created_at); varian nonaktif gugur; tanpa qty/angka/selisih_harga | fungsi tidak ada | 0021 test |
| P9 | Harga + promo | Blueprint blok 02 | harga_jual & harga_promo benar (angka); promo > harga_jual ditolak CHECK 0002:30 (negative insert) | fungsi tidak ada | 0021 test |
| P10 | RLS tetap utuh (owner-only) | DATA-MODEL + 0017:20 | authenticated owner UPDATE slug/katalog_aktif OK; lintas usaha → 0 baris; slug bentuk invalid → CHECK 0017:21 | `42501`/0-baris bila RLS rusak; tanpa 0021: fungsi missing | 0021 test |

Estimasi **26 ± 4 assertion** → kanonik pgTAP target **≤ 632** (dari 598); angka
final dicatat LESSONS #90.

### Vitest (RED = `Cannot find module`, kecuali V2 parser RED = format gagal)

| # | Test | Fixture (sumber docs) | Assert | RED proof | File |
|---|---|---|---|---|---|
| V1 | Komposer WA terstruktur | golden parser #11 + M9 doc (produk/varian/qty/sumber) | format persis: `Pesanan dari katalog {toko}` / `Produk: …` / `Varian: …` (hanya bila ada) / `Qty: n` / `Sumber: {link}`; varian kosong → baris hilang; qty default 1; URL aman utk wa.me | `Cannot find module katalog-wa` | packages/shared/src/katalog-wa.test.ts |
| V2 | **Pesan komposer ter-parse M3 (ujung-ke-ujung)** | M9 doc golden "format pesan katalog diparse M3" | `parseSmartPaste(teksKomposer)` → sumber POLA; product_id & qty benar (Sosis×2 = 150.000); tanpa `PRODUK_TIDAK_DITEMUKAN`; **tanpa mengubah parser** (format disesuaikan ke fixture #11) | parser RED: items kosong/flag muncul | apps/worker/tests/parser/12-wa-katalog-e2e.test.ts |
| V3 | ogInject **escape keras** | ACC Q3 tambahan (XSS via metadata) | `<script>`/`>`/`"`/`&`/`'` di nama/deskripsi → ter-escape di og:title/description/url; tanpa logo → tanpa `og:image`; slug salah → HTML TIDAK berubah (tanpa meta per-toko); og:url = origin+/toko/slug | `Cannot find module katalog-og` | apps/worker/tests/katalog-og.test.ts |
| V4 | Route API katalog | API-CONTRACTS §F + pola qris-route.test.ts | 200 `{toko, produk}` + `Cache-Control: no-store`; RPC NULL → 404 `{error:"KATALOG_TIDAK_TERSEDIA"}` (paritas); ratelimit 30/menit → 429 | `Cannot find module katalog` | apps/worker/tests/katalog-route.test.ts |
| V5 | Events PostHog persis skema | SSoT §9.1 + ACC Q3② | payload = {api_key, event, distinct_id (UUID acak), properties} SAJA; `katalog_view`→{slug}; `wa_click`→{slug, item_id}; tanpa key → fetch TIDAK dipanggil; tak pernah throw (fire-and-forget) | `Cannot find module posthog-katalog` | apps/web/src/lib/posthog-katalog.test.ts |

Estimasi **≤ 26 test** → kanonik Vitest target **≤ 297** (dari 271); angka final
dicatat LESSONS #90.

### RED probe Worker (manual, HARD-RULES #3) — `docs/evidence/katalog/red-worker.txt`

- Sebelum wiring: `curl /api/public/catalog/{slug}` → **404** (route belum ada);
  `curl /toko/{slug}` → shell SPA **tanpa** `og:` meta per-toko.
- Setelah wiring (staging): API 200 + no-store; og terisi; slug salah → API 404 +
  shell 404 tanpa meta (CEK smoke).

### Smoke — `tests/katalog-smoke.spec.ts` (pola `profil-smoke`, dua-mode desktop+HP)

CEK0 bundle · CEK1 settings bagian katalog (slug/toggle/link) · CEK2 form produk
foto+toggle+kategori+promo tersimpan · CEK3 buyer page tampil (header+grid+chip+
harga+footer) · CEK4 **negatif**: produk tampil=false/nonaktif TIDAK muncul ·
CEK5 link wa.me + teks encoded benar (event: label jujur bila tanpa key) · CEK6
negatif REST anon (products/store_profiles 401; RPC anon 200; **HPP tak ada di
respons**) · CEK7 404 parity (API 404; shell tanpa meta; `curl -o` raw `<head>`)
· CEK8 og:image meta terisi & ter-escape (staging slug nyata + case 404) · CEK9
`katalog_aktif=false` → 404 + restore · CEK10 share/QR/salin link seller (QR =
dynamic import, chunk terpisah) · CEK11 **G7 payments** + restore data (PATCH
afterAll: foto_paths/tampil_katalog/kategori/promo/slug/katalog_aktif) · CEK12
label perangkat jujur (desktop / HP via CDP 9223 / WAF gagal → dicatat).

## Lane & kepemilikan berkas

Semua lane dieksekusi **serial oleh satu agent (GLM — ACC all-GLM)**; lane tetap
dideklarasikan untuk assert diff saat review. Tidak ada penulisan paralel.

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| DB (RPC/grant) | GLM | packages/supabase/migrations/0021*, tests/0021*, packages/supabase/types | **serial, penulis tunggal** | pgTAP RED→HIJAU |
| Shared + worker | GLM | packages/shared/src/{katalog-wa.ts,schemas/product.ts(+test)}, apps/worker/src/**, apps/worker/tests/**, apps/worker/wrangler.jsonc | serial setelah DB lane | Vitest RED→HIJAU + RED probe |
| Web buyer+seller | GLM | apps/web/src/routes/{katalog-toko,settings,product-form}.tsx, apps/web/src/hooks/**, apps/web/src/components/daftar-foto-produk.tsx, apps/web/src/lib/posthog-katalog.ts, apps/web/src/main.tsx | serial setelah worker lane | build + smoke |
| Docs/smoke/evidence | GLM | docs/API-CONTRACTS.md (commit plan), plans/, tests/katalog-smoke.spec.ts, docs/evidence/katalog/**, AGENTS.md, LESSONS-LEARNED.md, docs/ROADMAP.md | paralel aman dengan riset | review |

**Larangan (tetap)**: jurnal/payments/`_post_payment`/`money.ts`/RLS owner/
enum-status/parser M3 logic (kecuali test V2 memaksa format komposer — bukan
parser; bila parser sendiri harus berubah → **stop + lapor**, itu area suci
dengan ACC tersendiri) · `vite.config.ts` (pembekuan #8) · `auth.tsx` ·
`bank_accounts` (backlog) · tabel baru.

## Test pendukung

- Negatif RLS: anon SELECT products/store_profiles → error (P3); authenticated
  lintas usaha PATCH store_profiles → 0 baris (P10); Worker hanya kirim kolom aman.
- Edge: promo > harga_jual ditolak CHECK (P9); foto_paths >3 ditolak CHECK
  0002:31 (UI maks 3 + negative insert bila murah); slug edit ke slug milik toko
  lain → unique `23505` → pesan ramah di UI; kontak kosong → tombol WA per produk
  nonaktif + teks "Hubungi toko" (tanpa wa.me); katalog aktif tanpa produk tampil
  → halaman "Belum ada produk" (bukan 404).

## Definition of Done

- [x] pgTAP **MERAH dulu** (artefak `red-pgtap.txt`, `42883`) → HIJAU: kanonik
      **598 → 631** (target ≤632 tercapai).
- [x] Vitest **MERAH dulu** (artefak `red-vitest.txt`, 5 file gagal) → HIJAU:
      kanonik **271 → 301** (target ≤297 terlampaui +4; dicatat jujur di LESSONS).
- [x] RED probe worker tercatat (`red-worker.txt`: API 404 & shell tanpa og → wired).
- [x] lint 0 error · typecheck · build · `check:mojibake` hijau.
- [x] Smoke dua-mode **CEK0–CEK12 (+CEK1b, 21-22 baris) PASSED** staging
      (28,9 dtk rev-5) & produksi (**18,0 dtk**) — HP fisik/WAF label jujur.
- [x] og:image terbukti: raw `<head>` slug nyata + case 404 tanpa meta (Q4a);
      escape hostil (Q4b); delta bundle `qrcode` gz + chunk (Q4c); event no-op
      label jujur karena key belum diset (Q4d, dicatat).
- [x] Review `/ecc-review` **MERGE** (F1–F7; Worker source berubah = diff dirinci)
      → cek manual founder 2–3 Des (4 putaran UX) → **ACC promosi 3 Des**.
- [x] CI staging 4/4 → CI produksi **`47012153163`** (approval) + **migrasi 0021
      applied** + **tag `katalog-production-v1` → `927bcf0`** sebelum docs (#75).
- [x] Provenance: bundle **`index-Db8KJNDW.js`**, Worker **`9b12c8f4-…`**
      (source berubah), rollback `ced509ab-…`, DB forward-only (RPC droppable).
- [x] Evidence `docs/evidence/katalog/` (+ `produksi/provenance.txt`).
- [x] AGENTS + LESSONS #90 + ROADMAP; hijau produksi **3 Des** (≤10 Des).

## Risiko & mitigasi + rollback

| Risiko | Mitigasi |
|---|---|
| og-inject merusak penyajian `/toko/*` (aset/SWA) | Handler hanya rewrite `text/html` dengan slug valid; path lain passthrough; **stop condition (i)**: bila staging rusak → fallback og meta **generik statis** di `apps/web/index.html` (bukan vite.config) + og worker di-revert + lapor |
| `env.ASSETS` tidak tersedia/typing | Binding implisit dari `assets` config; type minimal inline di WorkerEnv (tanpa dep baru); uji dulu di staging |
| Slug berubah mematikan link lama | By design (Blueprint §7.1:346 slug = identitas, bukan kredensial); teks peringatan di UI saat edit slug |
| BIGINT harga di JSON | jsonb → number (≤2^53 aman utk rupiah); UI format HANYA `formatRupiah(number)` — tanpa `Number()` baru |
| `qrcode` membesarkan bundle buyer | Dynamic import → chunk terpisah, tak dimuat di halaman buyer; delta gz dicatat (ACC Q3①) |
| PostHog down/key salah | fire-and-forget + catch; tak pernah memengaruhi UX; no-op tanpa key |
| Stok besar/movements lambat per produk | Saldo dihitung agregat per produk dalam 1 query dalam RPC; index existing; buka <2s target (M9 doc), foto `loading="lazy"` |
| Molor pagi 8 Des | **Stop condition (ii)**: pangkas multi-foto viewer → grup kategori; TAK dipotong: og:image, `katalog_aktif`, share WA/QR, deskripsi header |
| WAF HP | **Stop condition (iii)**: smoke desktop + sesi HP (label jujur); rerun HP = gate pra-pilot ≤10 Des |

**Rollback**: Worker `wrangler versions rollback` ke `ced509ab-a1e2-4ae1-bdb3-
c5b6a7918698`; DB forward-only (0021 additive — RPC `drop` aman, nol kolom/tabel
baru); bundle sebelumnya tersimpan di Worker sebelumnya.

## Review (ecc-review 2 Des 2026 — Slice B, pre-promosi)

**Bukti:** commit `35f13df` (plan+kontrak) → `6d31167` (pgTAP RED) → `e952402`
(migrasi+types, pgTAP **631**) → `f5b59cb` (Vitest RED) → `d3d12b4` (komposer) →
`f54eed0` (worker) + `70471fc` (fix binding ASSETS) → `24968c1`/`21e78fe`/`62bd778`
(web buyer/seller/form) → CI staging **`46830422157` 4/4** @ `70471fc`
(quality, db-tests **Files=21, Tests=631**, db-migrate 0021 applied, deploy) ·
staging bundle **`index-BVppcOaN.js`** · Worker Version
**`3da13b88-9e2f-47de-8e51-d63296f08cf0`** (source BERUBAH — dicatat) ·
Vitest **271 → 296** · smoke staging **PASSED 25,0 dtk** (19 baris CEK).

**Audit HARD-RULES:** [x] tanpa jurnal/uang (nol RPC tulis; RPC baca saja) ·
[x] tanpa enum/status baru · [x] RED proof (pgTAP `42883`; Vitest 5 file gagal;
worker curl 404 & shell tanpa og) · [x] angka kanonik baru **631/296** ·
[x] provenance (CI, bundle, Worker ID, migrasi, tag menyusul).

**Audit rules/00 §14:** [x] hanya `aktif+tampil_katalog` (pgTAP P4b/P4c; smoke
CEK4) · [x] TANPA HPP/stok_min/alias/angka stok (pgTAP P6 + smoke CEK6d) ·
[x] `katalog_aktif=false` = 404 API + shell 404 tanpa meta (P5c; smoke CEK9) ·
[x] varian = LABEL (P8) · [x] rate limit 30/menit ip+slug + no-store (V4; smoke) ·
[x] RLS owner utuh + anon tabel 401 (P3/P10; smoke CEK6a/b) · [x] tanpa
`service_role` di bundle web (secret Worker) · [x] foto path saja + bucket
owner-prefix (0020) · [x] events tanpa PII (V5 payload persis).

**Temuan:**

| # | Temuan | Bukti | Status |
|---|---|---|---|
| F1 | `env.ASSETS` undefined tanpa `assets.binding` → `/toko/*` = 404 `NOT_FOUND` | smoke run 2 CEK8a 404 | **FIXED** `70471fc` + smoke hijau |
| F2 | `slug` NULL pada baris `store_profiles` lama (0017) — backfill 0020 hanya baris baru | REST staging `slug:null` | **DICATAT** — seller isi slug di Pengaturan; smoke restore NULL |
| F3 | Roundtrip PowerShell → mojibake+BOM di spec smoke (kambuh #84) | node cek `â€`/`â†` | **FIXED** via node |
| F4 | `watch()` RHF → React Compiler warning | lint | **FIXED** → `Controller` (0 error) |
| F5 | Event PostHog no-op (key belum diset staging) | smoke CEK5b | **DICATAT** label jujur |
| F6 | HP fisik/WAF belum terverifikasi | device tidak tersambung | **TERBUKA** — gate pra-pilot ≤10 Des |
| F7 | `dist` lokal ≠ angka CI | 265,0 vs 273,87 KB gz | **DICATAT** (pakai angka CI) |

**Verdict: MERGE (2 Des 2026, pre-promosi)** — promosi menunggu cek manual
founder + ACC; provenance produksi wajib mencatat **Worker source berubah
(route + og) → Version ID baru**, rollback `ced509ab-…`.

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

1. **Binding `ASSETS` wajib eksplisit** (founder Q5 risiko terbesar TERBUKTI): smoke
   staging pertama `/toko/:slug` → `404 NOT_FOUND` (teks) karena `c.env.ASSETS`
   undefined; `wrangler.jsonc` `assets.binding: "ASSETS"` ditambahkan (commit
   `70471fc`) → shell HTML 404 + og meta normal. Smoke menangkap, bukan unit test.
2. **`slug` NULL pada baris `store_profiles` lama** (bukan bug 0020): backfill
   0020 `on conflict do nothing` hanya mengisi baris yang BELUM ada; baris lama
   0017 (staging & produksi) punya `slug = null`. Konsekuensi sah: seller wajib
   mengisi slug di Pengaturan sebelum katalog tayang (UI sudah ada + validasi).
   Smoke menetapkan slug uji lalu **mengembalikan ke NULL** (restore terbukti).
3. **Roundtrip PowerShell mengorupsi spec smoke** (kambuh #84): `.Replace() |
   Set-Content` menulis mojibake (`â€"`, `â†'`, `Â·`) + BOM; diperbaiki via node
   (`\u2014`/`\u2192`/`\u00B7`, BOM dihapus). Pelajaran: **jangan** edit file
   ber-UTF-8 lewat PowerShell; gunakan tool edit atau node.
4. **`watch()` react-hook-form memicu React Compiler warning** → diganti
   `Controller` (0 error; 1 warning lama `auth.tsx` tetap).
5. Angka kanonik aktual: pgTAP **631** (target ≤632), Vitest **296** (target ≤297),
   smoke **19 baris CEK** (bukan 13 — CEK0–CEK12 dengan beberapa sub-CEK, dicatat
   apa adanya per catatan founder).
6. Parser M3 **tidak berubah**: golden #12 membuktikan komposer katalog ter-parse
   lewat fixture #11 yang sudah ada (tanpa perubahan konfigurasi parser).
7. `dist` lokal ≠ angka CI (LESSONS #88): delta bundle dicatat dari angka build CI.
8. **UX pasca cek manual founder (2 Des)** — disetujui sebagai perbaikan dalam
   scope slice: (a) Pengaturan dipisah jelas — **Profil usaha** (internal),
   **Identitas toko** (publik: nama/kontak/alamat/deskripsi/logo), **Katalog
   publik** (slug/status/share/QR/preview), copy tidak lagi menyebut "halaman
   pembeli" tanpa path; (b) daftar **/products** menampilkan **thumbnail foto**
   + badge "Tampil di katalog"; (c) halaman buyer punya **galeri foto 1–3**
   (lightbox, panah + dot) — bukan hanya foto primer. Smoke bertambah CEK3b →
   **20 baris CEK**.

## BACKLOG (temuan sesi ini yang di luar scope)

- (dari PREP) `bank_accounts` least-privilege REVOKE (celah default-privilege
  #74/#87) — REVOKE + test sendiri.
- Search bar katalog + tabs filter kategori (pola Stitch) — Fase 2.
- Multi-foto viewer di halaman buyer (pemangkasan #1); chip per varian
  (opsional #2); grup kategori (pemangkasan #2).
- posthog-js (feature flags) bila dashboard seller butuh; tabel agregat katalog
  Fase 2 (SSoT §9.1:541).
- Parser M3: jika format komposer akhirnya butuh konfigurasi parser baru →
  golden test baru + ACC tersendiri.
