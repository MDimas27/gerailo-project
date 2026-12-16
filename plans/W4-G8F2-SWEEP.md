# W4-G8F2-SWEEP — Sweep Design System Stitch ke halaman lain (G8f-2) · Modul 1: Tahap C + audit Fase 2

> **Update 16 Des 2026 — RULING UI-FIRST BETA (ACC founder 16 Des):** Tahap C **tidak lagi menunggu checkpoint 19 Des**; dieksekusi sebagai **Modul 1** (didahului PREP read-only) bersama **audit Fase 2** (Beranda, Produk & Stok, Form Tambah Produk/Layanan HPP). SSoT changelog Tahap C = **v2.8** (v2.7 sudah dipakai W4-0033). Production deploy internal boleh per modul via CI + smoke + tag + approval founder; Go-Publish gate terpisah (`docs/ROADMAP.md` §Ruling UI-FIRST BETA).

> **Update 16 Des 2026 — GATE PREP Tahap C ACC founder (OPSI B):** sweep `routes/*` → 0
> token lama **TANPA menghapus 7 token legacy dari `@theme`** (masih dipakai 15 berkas
> shared: `components/**`, `components/ui/*`, `lib/auth.tsx` + `index.css:163`
> `@apply ... text-ink`) — sinkronisasi shared = backlog butuh ACC terpisah. SSoT
> **v2.8** ditulis jujur. Audit Fase 2 = **klasifikasi dokumen saja** (tanpa
> implementasi temuan). Baseline aktual = **±22 token di 7 file route** (recount resmi
> T13a). Detail: §Keputusan GATE PREP Tahap C + §Audit Fase 2 + §Peta re-baseline.

> W4-G8F2-SWEEP.md · dibuat oleh /ecc-plan pada 10 Des 2026 · status:
> **TAHAP A + B SELESAI — PRODUKSI 10 & 11 Des** (A: tag `g8f-2-production-v1` →
> `15a113d`, CI `48498848924`; B: tag `g8f-2-production-v2` → `41f3a54`, CI
> `48696964019`; bundle B `index-B_9SiOxl.js`; Worker B `d13d009c-…`; rollback B
> = A `39034d25-…`; **23 file routes = 0 token lama (656→18)**; RED 22+6 FAIL →
> HIJAU computed; regresi 11 suite hijau staging & produksi keduanya; review
> gabungan A+B **MERGE 11 Des** — `docs/evidence/g8f2/review.json`) · GATE PREP
> **ACC founder 10 Des** · GATE PLAN **ACC + 3 catatan arsitek** · **TAHAP C
> (Modul 1) = PRODUKSI INTERNAL BETA 16 Des — tag `g8f-2-production-v3`** (OPSI B:
> sweep routes saja; 7 token legacy DITAHAN; SSoT v2.8; review
> `review-tahap-c.json`; production run `49781242740`; bundle produksi
> `index-CW0VtQ-J.js`; Worker `6ade1e37-…`; rollback `e9b9ac9b-…`; Go-Publish gate
> Track D terpisah).

## Tujuan sesi

Membawa **seluruh halaman non-Keuangan** memakai Design System Stitch yang sama
dengan Keuangan (G8f-1): ganti kelas token lama → kelas token Stitch eksak
(`text-on-surface/text-secondary`, lapisan `surface-container*`, skala
`--text-*` label/body/headline, chip status `status-*`, CTA
`bg-primary text-on-primary`) — **murni CSS/UI, nol DB/logika/migrasi** (pgTAP
879 tetap · Vitest 491 tetap). Kondisi setelah Tahap A: halaman harian seller
(Beranda, Pesanan+detail+new, Produk&Stok, Pengaturan, Smart Paste/konfirmasi,
Pelanggan) tampil dengan token Stitch; fungsi, angka, dan seluruh smoke hijau;
staging + produksi ter-deploy dengan soak ≥2 hari sebelum 14 Des. Tahap B
selesai 11 Des (10 file publik/auth/admin = 0 token lama). **Tahap C (ACC PREP
16 Des — OPSI B)**: sisa token lama di file route → 0; **7 token legacy TETAP
di `@theme`** (kompatibilitas 15 berkas shared; sinkronisasi shared = backlog);
SSoT changelog **v2.8** jujur; **audit Fase 2 = klasifikasi 3 layar** (GAP /
FITUR-BARU / visual parity — tanpa implementasi). Angka historis Tahap A
(pgTAP 879/Vitest 491) digantikan kanonik sekarang: **pgTAP Files=32, Tests=942
· Vitest 548** (log CI hijau terakhir).

## Konteks yang dibaca

[x] AGENTS.md (PROSES WAJIB + status + ruling UI-STITCH/RULE-REFRESH)
[x] sop/HARD-RULES.md (§3 RED probe, §5 angka kanonik, §6 provenance)
[x] LESSONS-LEARNED #50–#118 (kunci: #84/#90-3/#109-6 edit tool; #101 bukti
kanonik; #102 append-only; #104 project aktif; #105-2 stop condition; #107
paritas dua metrik; #110-3; #113 cache device; #114-4/#115-1 anti
RED-overtake; #115-5 uppercase/lowercase assert; #116–#118; #117-4 kebab-case
+ oklab; #117-6 batas shared)
[x] rules/00 §13–§14 (halaman publik; mask PII) · rules/03 git-deploy
[x] docs/STITCH-DESIGN.md (SSoT visual project `9722280792257201400`; divergen
& putusan: katalog tanpa keranjang/angka stok; Estimasi Tiba dilarang; rating
DITOLAK; ikon Material Symbols → tetap Lucide; badge notif tanpa data = TOLAK)
[x] docs/UI-UX.md (pola visual, §11 audit) · docs/ROADMAP.md (ROADMAP L2)
[x] plans/TEMPLATE-PLAN.md · sop/SWARM-DISCIPLINE.md · plans/W4-G8F-DESIGN-SYSTEM.md
(peta token §Peta + ruling N1–N3 G8f-1) · plans/W4-0029-TAB-KEUANGAN.md (pola
RED 3 lapis + evidence)
[x] STEP 0 (paritas 8/8 IDENTIK + updateTime identik 0029 + tabel ukuran sweep
31 file + 16 PNG + sampel desain) → `docs/evidence/g8f2/prep-visual/`
[x] apps/web/src/index.css (@theme G8f-1: 53 warna + token lama dipetakan)
[x] tests/*.spec.ts (18 suite) · tests/g8-smoke.spec.ts (CEK0–CEK37)
[x] **Tahap C (16 Des 2026 — PREP/PLAN)**: `LESSONS-LEARNED.md` #119–#132 ·
`docs/ROADMAP.md` §Ruling UI-FIRST BETA · `docs/STITCH-DESIGN.md` ·
`docs/UI-UX.md` · `docs/MODULES/{M1-ONBOARDING,M2-PRODUCTS,M5-STOCK,M9-DIGITAL-CATALOG}.md`
· `plans/{W4-G2-BERANDA,W4-UI-STITCH-3-POLES-GABUNGAN}.md` · `design/stitch/`
(`beranda_operasional`, `produk_stok`, `form_tambah_produk_layanan_hpp`,
`katalog_produk_publik`, `detail_order_pembayaran`, `detail_progres_pekerjaan`,
`keuangan_sederhana`, `tab_rekap_harian`) · `scripts/cek-token-g8f2.mjs` ·
`apps/web/src/hooks/{use-reports,use-products}.ts` · `tests/g8f2-sweep.spec.ts`,
`tests/g8h-fidelity.spec.ts` (GS15–GS31 — tabrakan label) · kode rute
`home.tsx`, `products.tsx`, `product-form.tsx`, `stock.tsx`, `reports-*.tsx`,
`tab-*.tsx`, `auth.tsx`, `katalog-toko.tsx`, `index.css`.

## Keputusan GATE PREP (ACC founder 10 Des — mengikat)

1. **Q1 Scope**: G8f-2 = sweep token/kelas murni, 3 tahap (A seller · B
   publik+auth · C penutup hapus token); **TIDAK menambah fitur/elemen baru**;
   elemen desain terlarang (Jadwal Jasa, badge notif berangka, kuota AI,
   Mode Operasional, Multi-User/Business, Otomasi Stok, Ekspedisi matrix,
   Pustaka Template, Estimasi Tiba, rating, keranjang) **tetap tidak
   diimplement** — sweep hanya restyle elemen yang fungsinya sudah ada.
2. **Penetapan 1**: `customers.tsx` + `customers-detail.tsx` masuk Tahap A;
   grep ukuran sweep mencakup **SEMUA `routes/*.tsx`** (31 file) — tabel di
   `docs/evidence/g8f2/prep-visual/ukuran-sweep.json` (grand-total **656 token
   lama**; Tahap A **444**/13 file; Tahap B **194**/10 file; sisa Keuangan-lama
   **18**/6 file = kontrol).
3. **Penetapan 2**: Tahap A target ≤14 Des (ikut checkpoint 19 Des); Tahap B+C
   pasca-checkpoint, soak masing-masing.
4. **Q2 Data & safety**: nol DB/RPC/jurnal/RLS/money; rollback = `git revert`
   commit sweep + redeploy CI (paling bersih).
5. **Q3 Golden**: computed-style sampel per halaman **RED dulu** vs bundle
   pra-sweep (#115-1), nilai eksak dikutip FILE (entity `&amp;`, #114-5),
   kebab-case + oklab (#117-4), teks toLowerCase (#115-5); regresi penuh
   `--workers=1` + kuitansi print + halaman publik utuh; pgTAP 879 tetap ·
   Vitest 491 tetap.
6. **Q4 Bukti**: prep-visual (✅) + red-run per tahap + BEFORE/AFTER per
   halaman + provenance lengkap (CI run/bundle/Worker/rollback/tag).
7. **Q5 Risiko**: drift visual kecil global sejak G8f-1 diterima & dinyatakan
   jujur; volume besar → pecah per halaman/2-commit dengan GATE tambahan;
   **stop condition**: sweep memaksa logika JS/komponen shared di luar kelas =
   BERHENTI; uppercase kambuh = bagian peta sweep, bukan perubahan copy.

**Ruling tambahan PLAN (diberlakukan bila GATE PLAN ACC):**

- **N1 (sampel halaman tanpa layar eksak)**: Pelanggan (customers) tidak punya
  layar Stitch khusus (audit §11; STITCH-DESIGN gap-list) → sweep = peta N3
  (text-ink→on-surface, text-muted→text-secondary, status-lama→status-*, dsb.)
  mengikuti pola kelola_pesanan; assert computed hanya pada pola bersama
  (badge status/kartu) — dinyatakan jujur di plan + evidence.
- **N2 (routing)**: semua task = UI/CSS/smoke/evidence — routing GLM penuh
  (pola 0029 N2) = **ACC founder via question tool sebelum T1**.
- **N3 (uppercase)**: desain eksplisit memakai `uppercase` di beberapa chip
  (mis. pelacakan chip kurir `uppercase font-semibold`, code.html) → **ikut
  desain eksak per elemen**: uppercase dipertahankan BILA desain memakainya,
  dihapus BILA tidak; assert teks selalu toLowerCase (#115-5).
- **N4 (sisa Keuangan-lama 18)**: `reports-*/tab-*` sisanya disweep di **Tahap
  C** — kelas di FILE ROUTE saja; **LaporanShell & komponen shared tetap tidak
  disentuh** (G8f-1 GATE PLAN); rute laporan lama tetap deep-link.
- **N5 (admin/legal)**: `admin-billing`, `admin-parser`, `legal` masuk Tahap B
  (non-seller) — sweep kelas saja, tanpa sentuh logika guard admin.
- **N6 (angka kanonik)**: **nol test Vitest baru** — computed-style & smoke
  sweep = Playwright (spec baru `tests/g8f2-sweep.spec.ts`, tidak masuk angka
  Vitest); cek sisa token = **skrip evidence** `scripts/cek-token-g8f2.mjs`
  (bukan test). pgTAP `Files=29, Tests=879` tetap · Vitest `491` tetap.
- **N7 (peta kelas desain→aplikasi)**: kelas desain `text-text-secondary` =
  token aplikasi `text-secondary` (nilai identik #667085); `font-label-*`
  + `text-label-*` sudah ada di `@theme` (G8f-1); `bg-status-warning/15` &
  `bg-surface-container-low/70` = alpha modifier → assert prefix oklab
  (#117-4b); `rounded-2xl`/`rounded-xl`/`rounded-full` ikut desain; ikon
  tetap Lucide (bentuk/posisi ikut Stitch, N1 G8f-1).
- **N8 (routing tertulis — catatan arsitek GATE PLAN)**: routing GLM penuh
  ACC founder VIA QUESTION TOOL — **HASIL (10 Des 2026): "ACC + mulai
  eksekusi" + routing "GLM penuh"** (dua jawaban question tool; dikutip
  eksplisit — sop/MODEL-ROUTING.md = ruling founder, tidak boleh hanya di
  chat; LESSONS saat laporan memakai kutipan ini).
- **N9 (urutan penutup Tahap C — catatan arsitek)**: `cek-token-g8f2.mjs`
  hasil **0 di 31 file dibuktikan + arsip output SEBELUM** `@theme`
  membersihkan 7 token lama — mencegah menghapus token yang masih dipakai
  (build gagal = terlambat mengetahui).
- **N10 (tag hanya setelah tahap hijau penuh — catatan arsitek)**: sweep
  serial per commit = visual (risiko rendah), tapi **tag produksi per tahap
  DILARANG sebelum regresi penuh + kuitansi print + CEK26 hijau** (T7/T12/
  T14); dilarang men-tag per-commit tengah tahap.

## Keputusan GATE PREP Tahap C — Modul 1 (ACC founder 16 Des 2026 — mengikat)

> Menggantikan bagian Tahap C pada keputusan 10 Des (sisa 18 + hapus 7 token dari
> `@theme` + SSoT v2.7). ACC = 5 jawaban gate PREP + 3 catatan founder.

| # | Keputusan |
|---|---|
| **Q1 — Scope (OPSI B)** | Tahap C = sweep token lama **`apps/web/src/routes/*.tsx` → 0** (kecuali pengecualian desain-eksak terdaftar). **7 token legacy @theme DITAHAN** (`primary-soft`, `ink`, `muted`, `success`, `warning`, `danger`, `info`) — masih dipakai 15 berkas shared (`components/**` 8 + `components/ui/*` 6 + `lib/auth.tsx`) + `index.css:163` `@apply ... text-ink`; sinkronisasi shared = **backlog** (butuh ACC cycle terpisah). **Audit Fase 2 = klasifikasi di plan saja** (GAP / FITUR-BARU / visual parity) — tanpa implementasi temuan; temuan ke backlog + triage mingguan (Ruling UI-STITCH §3). |
| **Q2 — Data & safety** | **Nol** migrasi/RPC/jurnal/RLS/money.ts/Worker/`vite.config.ts`/`main.tsx`/routing/enum. Hanya: `apps/web/src/routes/*` (kelas SAJA), `tests/`, `scripts/`, `docs/evidence/`, `docs/SSOT/`, `AGENTS.md`, `LESSONS-LEARNED.md`, plan. `index.css` **TIDAK disentuh** (Opsi B: `@theme` tetap; kelas hanya di file route). Rollback = `git revert` + redeploy CI. Temuan audit butuh DB/enum/fitur baru → backlog + tanya founder. |
| **Q3 — Golden & baseline** | Baseline = **kondisi aktual** (recount T13a; per pembacaan statis PREP = **22 token di 7 file**: 19 token 7-legacy + 3 `bg-background` bare — §Peta re-baseline). Target `routes/*` = 0 kecuali pengecualian desain-eksak. Golden Tahap C = **GS-C1–GS-C11** di `tests/g8f2-sweep-tahap-c.spec.ts` (lanjutan "GS15+"; prefix **C** menghindari tabrakan GS15–GS31 `tests/g8h-fidelity.spec.ts`) **RED dulu vs bundle pra-Tahap C** (CEK0 hash) → HIJAU. Regresi penuh `--workers=1` + kuitansi print + CEK26 + `check:mojibake`. **N6: nol Vitest baru** — pgTAP **32/942** · Vitest **548** tetap. |
| **Q4 — Evidence & deploy** | Evidence staging di `docs/evidence/g8f2/`: `cek-token-c/` (baseline + hasil 0), `red-run-c/`, `staging/` (green + after + `retest-results.json` kanonik #101), `review.json` MERGE, provenance CI/bundle/Worker/rollback. **Staging dulu**; production internal = **gate terpisah** (T15): `production.yml` + approval founder + tag **`g8f-2-production-v3`** SETELAH regresi penuh hijau + verify manual founder (incognito + refresh ×2). Go-Publish = gate Track D terpisah. |
| **Q5 — Risiko (mengikat)** | Mitigasi terpilih: Opsi B token; recount + arsip baseline SEBELUM sweep (N9); edit tool saja; RED-first vs pre-bundle; regresi penuh + lint sebelum dispatch. **STOP condition**: sweep memaksa ubah logika/komponen shared di luar ACC; temuan butuh DB/enum/FITUR-BARU; build/typecheck gagal; angka pgTAP/Vitest berubah. |
| **Catatan founder (a) — Audit Fase 2** | Klasifikasi `form_tambah_produk_layanan_hpp`: **GAP** = toggle "Tampilkan di Katalog Publik", field dasar (nama, harga, kategori, foto max 3, deskripsi singkat), HPP input. **FITUR-BARU** = type switch "Produk Fisik / Jasa & Proyek", field "Garansi Kerja", live margin calculator (client-side), badge "HPP Aktif". Visual parity only untuk elemen GAP; FITUR-BARU → backlog C. |
| **Catatan founder (b) — `bg-background`** | `bg-background` = token Stitch SAH (`--color-background` di @theme), BUKAN token lama. Klasifikasi `cek-token-g8f2.mjs` diperbaiki: **`bg-background` tanpa utility spacing/layout (p-*, px-*, mx-*, dst.) = DIHITUNG**; **`bg-background` disertai utility spacing/layout = pengecualian desain-eksak** (tidak dihitung). Daftar eksplisit di §Peta re-baseline. |
| **Catatan founder (c) — SSoT v2.8** | Changelog minimal: (1) Tahap C — routes/* sweep selesai (0 token lama); (2) 7 token legacy di @theme dipertahankan (kompatibilitas shared); (3) Audit Fase 2 — 3 layar terklasifikasi (GAP/FITUR-BARU/visual parity); (4) Backlog — sinkronisasi shared components, implementasi GAP Fase 2, evaluasi FITUR-BARU. |

## Audit Fase 2 — klasifikasi 3 layar (read-only; ACC PREP 16 Des; TANPA implementasi)

> Sumber: `design/stitch/` (project aktif `9722280792257201400`) —
> `beranda_operasional/code.html`, `produk_stok/code.html`,
> `form_tambah_produk_layanan_hpp/code.html`; SSoT fungsional blueprint v2.2;
> implementasi `apps/web/src/routes/{home,products,product-form,stock}.tsx`.
> Artefak terstruktur: `docs/evidence/g8f2/audit-fase-2.json` (untuk backlog tracking).
> **GAP** = fungsi sudah ada di blueprint / data ada tetapi belum/berbeda di
> implementasi (boleh dikerjakan SOP ECC — **bukan cycle ini**); **FITUR-BARU** =
> tidak ada di blueprint v2.2/SSoT → **backlog C** + evaluasi (butuh amendemen
> blueprint/ACC); **visual parity** = kelas/presentasi token Stitch.
> **Cycle ini: dokumen saja** (tidak ada perubahan kode dari audit).

### 1) Beranda (`beranda_operasional`)

| Elemen desain | Klasifikasi | Dasar |
|---|---|---|
| Hero sapaan + chip "Buka · jenis" + subjudul (jenis · metode bayar) | GAP — visual parity (ada `home.tsx:200–212`; selesai Tahap A) | G2 Beranda |
| Pulse "Penjualan Hari Ini" (WIB, jurnal) + 3 kartu Pesanan Masuk / Tunggu Bayar / Perlu Kirim | GAP — ada (`home.tsx:214–248`); parity Tahap A | `lib/beranda.ts`; LESSONS #94 |
| Aksi Cepat: kartu Smart Paste (CTA `[data-cta-paste]`) + Order Manual + Cek Stok | GAP — ada (`home.tsx:250–286`); parity Tahap A | G2; GS1 |
| Aksi cepat **"Catat Kas"** | **FITUR-BARU** (TOLAK di G2 = backlog G8; pencatatan kini di Keuangan 0025/0026; shortcut Beranda bukan blueprint) | `plans/W4-G2-BERANDA.md:87,128` |
| Perlu Ditangani Segera: badge angka + "Lihat semua" + daftar tugas | GAP — ada (list-link `home.tsx:288–339`) | `lib/beranda.ts` prioritas |
| Task card Work Mode "Jadwal Pekerjaan Hari Ini" (Teknisi/Target/Progres/Update Progres/Link Klien) | **FITUR-BARU** (Work Mode §5.2 backlog C) | `docs/STITCH-DESIGN.md:48–55` |
| Aksi inline task: "Kirim Pengingat WA", "Lunas", "Isi Resi & Kirim WA", "Link Tracking" | GAP (fungsi ada: template WA G8d, `record_payment`, `ship_order`, halaman buyer M8) — **tidak diimplementasi cycle ini** | `API-CONTRACTS`; backlog poles |
| Task "Peringatan Stok Rendah" (Tersisa 2 pcs) | GAP (saldo/stok_min ada) — tidak diimplementasi cycle ini | M2/M5 |
| Ikon notifikasi + badge angka (header & bottom-nav) | **FITUR-BARU** (tanpa sumber data — TOLAK/tunda) | `STITCH-DESIGN.md:120` |
| Aktivitas Terkini (feed) | GAP — ada (`home.tsx:341–372`) | `aktivitasTerkini` |
| Ringkasan bulanan + 4 tautan laporan | GAP — ada (kompres; fungsi tidak hilang — `home.tsx:374–421`) | G2 |
| Empty state progressive Toko Baru | GAP — implementasi M1 Extended E8 (bukan layar audit ini) | `docs/evidence/m1/extended/` |

### 2) Produk & Stok (`produk_stok`)

| Elemen desain | Klasifikasi | Dasar |
|---|---|---|
| H1 + subjudul + tombol "Tambah" | GAP — ada (`products.tsx:161–179`; judul kini "Katalog & Stok Produk" — label lama dipertahankan anti-drift smoke) | `products.tsx`; Tahap A |
| 3 kartu ringkasan (Total SKU / Stok Aman / Restock) | GAP — implementasi 4 kartu (Produk aktif / Stok aman / Menipis / Habis) | `products.tsx:155–199` |
| Pencarian (nama/alias) + toggle arsip | GAP — ada (`products.tsx:201–225`) | M2 alias |
| Kategori chips + "Urutkan" + "Menampilkan x dari y Produk" | GAP-logic → **backlog B** (state/filter/pengurutan baru) | ROADMAP backlog (search+filter chips = GAP-logic B) |
| Kartu produk: foto/inisial, nama, harga, chip status (Tersedia/Menipis/Habis), badge katalog, alias, tombol Edit | GAP — ada (`products.tsx:27–112`) | M2/M9 |
| Baris "HPP: Rp…" di kartu produk | GAP (data `products.hpp_rata_rata` ada; `stock.tsx:63` menampilkan) — **tidak diimplementasi cycle ini** (list `use-products.ts:46–48` belum memilih kolom) | DATA-MODEL products |
| Quick +/- stok di kartu produk | GAP-logic → **backlog B** (butuh alur stok baru) | `plans/W4-UI-STITCH-3-POLES-GABUNGAN.md:116` |
| Quick bar "Katalog Publik Aktif (n item) — slug — Bagikan" | GAP (fungsi share katalog + data slug/toggle ada di Pengaturan M9) — permukaan baru; tidak diimplementasi cycle ini | M9 `store_profiles` |
| "Batas minimum: 5 pcs" + CTA "Tambah Stok (+)" / "Catat Pasokan Masuk" | GAP (stok_min + alur `/stock/adjust` ada) — tidak diimplementasi cycle ini | M5 |
| Produk "Paket Hemat" (bundle multi-item) + "Terkait stok satuan" + "Rincian Bundle" | **FITUR-BARU** (bundle/SKU majemuk tidak ada di blueprint/skema) | M2; blueprint v2.2 |
| Footer info "Otomatisasi Stok, HPP & Katalog" | GAP — copy edukasi (parity visual minor, tidak diimplementasi cycle ini) | — |
| Ikon notifikasi + badge angka | **FITUR-BARU** | `STITCH-DESIGN.md:120` |

### 3) Form Tambah Produk / Layanan HPP (`form_tambah_produk_layanan_hpp`)

| Elemen desain | Klasifikasi | Dasar |
|---|---|---|
| Toggle "Tampilkan di Katalog Publik" | **GAP** — ada (`tampil_katalog`, tombol `product-form.tsx:653–666`); visual parity only (tombol, bukan switch) — tidak diimplementasi cycle ini | Blueprint M9/M2; catatan founder (a) |
| Field dasar: nama, harga jual, kategori, foto max 3, deskripsi singkat | **GAP** — ada (`product-form.tsx:459–480,610–638`) | Blueprint M2/M9; catatan founder (a) |
| Input HPP (Harga beli / HPP) | **GAP** — ada (`harga_beli` `product-form.tsx:516–527`; `hpp_rata_rata` dihitung M5) | Blueprint M2/M5; catatan founder (a) |
| Type switch "Produk Fisik / Jasa & Proyek" | **FITUR-BARU** | Work Mode §5.2; catatan founder (a) |
| Field "Garansi Kerja" (30/7/90 hari/Tanpa) | **FITUR-BARU** | catatan founder (a) |
| Live margin calculator (client-side) + "Estimasi Untung Kotor / Item" + badge "Margin x%" | **FITUR-BARU** | catatan founder (a) |
| Badge "HPP Aktif" | **FITUR-BARU** | catatan founder (a) |
| Tombol sticky "Simpan ke Daftar" / "Batal" | GAP — visual parity (implementasi "Simpan produk"/"Batal" `product-form.tsx:684–694`) — tidak diimplementasi cycle ini | `product-form.tsx` |
| Varian, alias, stok awal/minimum | GAP — sudah ada di implementasi (`product-form.tsx`), tidak tampil di layar ringkas desain | M2 |

> **Tindakan**: hanya klasifikasi. **Tidak ada implementasi** GAP/FITUR-BARU Fase 2
> di cycle ini. FITUR-BARU → backlog C (evaluasi/amendemen blueprint/ACC); GAP
> Fase 2 → backlog B (triage mingguan); layar Work Mode tetap backlog §5.2.

## Peta ukuran sweep (hasil grep SEMUA routes — penetapan Q1-2)

| Kelompok | File (baris) | Token lama | Catatan |
|---|---|---|---|
| **Tahap A seller** | orders-detail (1221) 90 · settings (1047) 72 · home (364) 44 · orders (315) 26 · paste-confirm (587) 34 · stock (321) 33 · orders-new (477) 28 · products (251) 22 · paste (377) 22 · product-form (731) 20 · customers-detail (298) 21 · stock-adjust (288) 17 · customers (238) 15 | **444** | 13 file ≈6.055 baris |
| **Tahap B publik/auth/admin** | transaction (724) 62 · onboarding (781) 44 · katalog-toko (362) 16 · admin-parser (134) 24 · admin-billing (158) 17 · auth (265) 11 · mulai (69) 7 · auth-callback (95) 4 · legal (69) 6 · share (88) 3 | **194** | 10 file ≈2.785 baris |
| **Tahap C sisa Keuangan-lama** | tab-arus-kas (494) 1 · reports-cashflow (80) 6 · reports-receivables (99) 6 · reports-pnl (61) 4 · reports-daily (1609) 1 (+2 uppercase) | **18** | 6 file — kelas di file route saja (N4) |
| **TOTAL** | 31 file routes | **656** | uppercase kambuh 10 · label-md terpasang 51 (sisa 0029) |

Rincian per pola: text-ink 178 · text-muted 226 · status-lama 106 ·
bg-background 24 · primary-soft 21 · bg-muted 1 (sumber:
`ukuran-sweep.json`).

### Re-baseline Tahap C (16 Des 2026 — ACC PREP OPSI B; recount resmi T13a)

Pembacaan statis PREP (belum dijalankan skrip; target recount T13a): **22 token
di 7 file** = **19 token 7-legacy** + **3 `bg-background` bare**.

**(a) 19 token 7-legacy (target sweep → token Stitch):**

| File route | Jumlah | Token (baris) | Pemetaan |
|---|---|---|---|
| `reports-cashflow.tsx` | 6 | text-muted (19, 41, 47); text-danger (43, 62); text-success (59) | `text-text-secondary` · `text-status-danger` · `text-status-success` |
| `reports-pnl.tsx` | 4 | text-muted (14, 32, 38); text-danger (34) | idem |
| `reports-receivables.tsx` | 6 | text-muted (35, 56, 62); text-danger (58); bg-warning/10 + text-warning (89 = 2 token) | idem + `bg-status-warning/10` · `text-status-warning` |
| `reports-daily.tsx` | 1 | `focus:ring-primary-soft` (368 — `inputPengeluaran`, dipakai 745 & 1324) | `focus:ring-primary-container` |
| `tab-arus-kas.tsx` | 1 | `focus:ring-primary-soft` (108 — input date chip Pilih Tanggal) | `focus:ring-primary-container` |
| `auth.tsx` | 1 | text-muted (278 — drift M1 pasca-Tahap B) | `text-text-secondary` |

**(b) 3 `bg-background` bare (tanpa utility spacing/layout — DIHITUNG; sweep = hapus kelas redundan):**
`katalog-toko.tsx:402, 413, 432` (`min-h-screen bg-background ...`, drift G8i).
Alasan: body global sudah `@apply bg-background ...` (`index.css:163`); desain
memakai `bg-background` pada `<body>` (`katalog_produk_publik/code.html:20`);
wrapper root React setara body → hapus kelas `bg-background` (visual tetap;
dibuktikan GS-C10 + AFTER).

**Pengecualian desain-eksak `bg-background` (TIDAK dihitung — catatan founder b):**
disertai utility spacing/layout pada baris yang sama — `paste.tsx:227`
(`bg-background p-space-sm`, desain `smart_paste code.html:44`) ·
`transaction.tsx:687` (`bg-background px-4`, body layar /t/) ·
`katalog-toko.tsx:434` (`... mx-auto ... px-gutter bg-background`) ·
`katalog-toko.tsx:511` (`-mx-gutter px-gutter bg-background/95`) ·
`orders-detail.tsx:862` (`bg-background p-3`) · `auth-verify.tsx:284`
(`p-3 ... bg-background`) · `tab-rekap-harian.tsx:218, 222`
(`bg-background px-3 py-2.5`).

> Catatan aturan skrip (T13a): pengecualian berlaku **hanya untuk token
> `bg-background`** — token legacy lain pada baris yang sama tetap dihitung
> (jangan skip seluruh baris seperti regex lama).

## Task berurutan (urutan beku)

> Satu task satu commit `g8f-2: T<n>`; setiap commit sweep → `pnpm lint +
> typecheck + build + check:mojibake` hijau + smoke fungsi halaman ts. di
> staging CI. Tahap A berjalan SEKARANG (sesi ini); Tahap B+C pasca-checkpoint
> (sesi berikutnya, plan ini tetap kontrak; GATE tambahan bila membengkak).
>
> **Update 16 Des (ACC PREP Tahap C):** Tahap A+B selesai; **Tahap C =
> T13a → T13b → T13c → T13d → T14 → T15** (urutan beku baru; baris T13/T14
> lama diganti — OPSI B: `index.css`/`@theme` TIDAK disentuh). Satu task satu
> commit `g8f-2: T<n><huruf> …`; tiap commit sweep = lint/typecheck/build/
> mojibake hijau + smoke area terdampak di staging CI.

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 0 | STEP 0 + plan ini (evidence prep-visual: paritas 8/8 + updateTime + ukuran 31 file + 16 PNG + sampel desain + 5 skrip) | riset+evidence | `docs/evidence/g8f2/prep-visual/*` · `scripts/paritas-g8f2.mjs` · `ukuran-sweep-g8f2.mjs` · `render-desain-g8f2.mjs` · `sampel-desain-g8f2.mjs` · `tarik-baris-g8f2.mjs` | [x] |
| 1 | **N2 routing ACC via question tool** | gate | — | [x] |
| 2 | **T1 RED Tahap A** — spec baru `tests/g8f2-sweep.spec.ts` (GS1–GS8 computed Beranda/Pesanan/Produk/Pengaturan/Paste + fungsi ringan per halaman) dijalankan **SEBELUM T3 di-push** vs bundle pra-sweep live (CEK0 = hash bundle == pra-sweep; nilai lama eksak dicatat) + skrip `scripts/cek-token-g8f2.mjs` (baseline 444 Tahap A) + arship red-run | test | `tests/g8f2-sweep.spec.ts` · `scripts/cek-token-g8f2.mjs` · `docs/evidence/g8f2/red-run/` | [x] |
| 3 | **T2 sweep Beranda** — home.tsx (peta N3 + nilai desain §Peta token; hero bg-surface + CTA bg-surface text-primary-container label-lg; heading on-surface label-lg; badge angka bg-status-danger text-on-primary) → CI hijau → commit | UI | `apps/web/src/routes/home.tsx` | [x] |
| 4 | **T3 sweep Pesanan** — orders.tsx · orders-detail.tsx · orders-new.tsx (tab lane bg-surface text-on-surface-variant label-md + count chip bg-surface-container text-primary; badge status text-status-* label-sm; kartu rounded-xl shadow-sm; stepper ala detail) → CI hijau → commit | UI | 3 file routes | [x] |
| 5 | **T4 sweep Produk & Stok** — products.tsx · product-form.tsx · stock.tsx · stock-adjust.tsx (chip stok bg-surface text-status-* + dot; kartu rounded-xl p-space-lg; label-md) → CI hijau → commit | UI | 4 file routes | [x] |
| 6 | **T5 sweep Pengaturan** — settings.tsx (kartu rounded-2xl surface + chip status dot bg-status-success; chip "Aktif" bg-primary-container text-on-primary label-sm; label-md) → CI hijau → commit | UI | `settings.tsx` | [x] |
| 7 | **T6 sweep Smart Paste + Pelanggan** — paste.tsx · paste-confirm.tsx (textarea bg-background focus:bg-surface; chip Cocok bg-secondary-container text-status-success; CTA) · customers.tsx · customers-detail.tsx (peta N3 pola kelola_pesanan — N1) → CI hijau → commit | UI | 4 file routes | [x] |
| 8 | **T7 smoke HIJAU Tahap A + regresi staging** — g8f2-sweep GS hijau (computed eksak) + smoke fungsi 6 halaman + regresi penuh `--workers=1` (beranda · order-stitch · pengaturan · m8-t10 · katalog · m8 · m8-p1 · legal · billing) + kuitansi print + CEK26 halaman publik + `cek-token-g8f2.mjs` Tahap A = 0 + BEFORE/AFTER capture per halaman + `hasil-staging.json` | ops | `docs/evidence/g8f2/staging/` | [x] |
| 9 | **T8 produksi Tahap A** — dispatch `Production` (`gh workflow run Production --ref main`) → **approval founder** → health + smoke produksi + regresi → **tag `g8f-2-production-v1` SEBELUM docs (#75)** → docs Tahap A (AGENTS status + LESSONS + plan deviasi + verify-manual-founder.md) | ops+docs | tag · `docs/evidence/g8f2/produksi/` | [x] |
| 10 | **T9 RED Tahap B** (pasca-checkpoint 19 Des) — GS9–GS14 computed katalog//t//auth + baseline cek-token 194 | test | spec yang sama · `docs/evidence/g8f2/red-run-b/` | [x] |
| 11 | **T10 sweep publik** — katalog-toko.tsx · transaction.tsx (strip bg-surface-container-low/70; CTA bg-primary text-on-primary active:bg-primary-container; chip kurir bg-secondary-container text-on-secondary-container uppercase DESAIN EKSAK N3; stepper; **buyer readability tidak boleh turun**) → CI + smoke katalog/m8 → commit | UI | 2 file routes | [x] |
| 12 | **T11 sweep auth/admin/legal** — auth.tsx · auth-callback.tsx · onboarding.tsx (7 label-md sudah ada — lanjutkan) · mulai.tsx · share.tsx · admin-billing.tsx · admin-parser.tsx · legal.tsx (peta N3; tanpa sentuh guard admin) → CI + smoke legal/billing/g1 → commit | UI | 8 file routes | [x] |
| 13 | **T12 produksi Tahap B** — staging smoke + produksi + **tag `g8f-2-production-v2`** sebelum docs + docs Tahap B | ops+docs | tag · `docs/evidence/g8f2/produksi-b/` | [x] |
| 14 | **T13a — perbaiki `cek-token-g8f2.mjs` + recount baseline Tahap C** — (a) klasifikasi `bg-background`: dihitung HANYA bila tanpa utility spacing/layout pada baris sama; dengan spacing/layout (p-*, px-*, mx-*, dst.) = pengecualian desain-eksak; hitung per-token tanpa skip baris (pengecualian hanya untuk `bg-background`); (b) recount resmi 33 file route → arsip `docs/evidence/g8f2/cek-token-c/baseline.json` (hasil: **22 token / 7 file** — sama dengan §Peta re-baseline; `bg-background` dihitung 3, pengecualian desain-eksak 8; **N9: arsip SEBELUM sweep**); (c) update komentar/daftar pengecualian + `docs/evidence/g8f2/audit-fase-2.json` terstruktur. Commit `g8f-2: T13a baseline token Tahap C`. | ops/script | `scripts/cek-token-g8f2.mjs` · `docs/evidence/g8f2/cek-token-c/` · `docs/evidence/g8f2/audit-fase-2.json` | [x] |
| 15 | **T13b — RED Tahap C `tests/g8f2-sweep-tahap-c.spec.ts` GS-C0–GS-C11** — spec Playwright baru (N6: bukan Vitest); GS-C0 bundle pra-Tahap C (`SMOKE_EXPECT_BUNDLE`; hash; throw anti RED-overtake #115-1); dijalankan **SEBELUM T13c di-push** vs bundle pra-Tahap C live → arsip `docs/evidence/g8f2/red-run-c/` (JSON + log + screenshot; **27 assertion: 12 PASS-flag / 15 FAIL-flag**; computed MERAH tepat GS-C8/C9/C10; class-guard MERAH GS-C1–C7/C10/C11; nilai lama eksak tercatat jujur). Commit `g8f-2: T13b RED Tahap C`. | test | `tests/g8f2-sweep-tahap-c.spec.ts` · `docs/evidence/g8f2/red-run-c/` | [x] |
| 16 | **T13c — sweep Tahap C (7 file route; kelas SAJA)** — (1) `reports-cashflow.tsx`: L19/41/47 text-muted→text-text-secondary; L43/62 text-danger→text-status-danger; L59 text-success→text-status-success. (2) `reports-pnl.tsx`: L14/32/38 muted; L34 danger. (3) `reports-receivables.tsx`: L35/56/62 muted; L58 danger; L89 bg-warning/10→bg-status-warning/10 + text-warning→text-status-warning. (4) `reports-daily.tsx:368` + `tab-arus-kas.tsx:108` focus:ring-primary-soft→focus:ring-primary-container. (5) `auth.tsx:278` text-muted→text-text-secondary (hanya kelas; logika `useAuth` di lib/ tidak disentuh). (6) `katalog-toko.tsx:402,413,432` hapus `bg-background` redundan. **`@theme`/`index.css`/LaporanShell/`components/**` TIDAK disentuh.** Commit `485d40c` — CI `49737397233` 4/4 (bundle staging baru `index-D_nHq2_U.js`, Worker `457d75a3-…`); cek-token lokal 0/33 file (A0/B0/C0). | UI | 7 file `apps/web/src/routes/*` | [x] |
| 17 | **T13d — GREEN Tahap C + evidence staging** — CI staging hijau (quality 4/4: lint/typecheck/build/mojibake + db tetap); spec Tahap C hijau **27/27** vs bundle `index-D_nHq2_U.js` (GS-C0 hash cocok; GS-C8/C9 boxShadow `rgb(15, 118, 110)`; GS-C10 wrapper transparan) → `staging/hasil-hijau-c.json` + log; `cek-token-g8f2.mjs` → **0 di semua file route** (`cek-token-c/hasil.json`); After screenshots 11 di `staging/after-c/` (8/11 byte-identik BEFORE=AFTER; 3 beda tepat GS-C8/C9/C10 — bukti parity + nol drift); regresi area terdampak: probe guard publik **10/10**, smoke ringan **18/18** (`scripts/smoke-tahap-c-ringan.mjs`: reports/daily 4 tab · auth publik · katalog subset guard), m1-auth **73/73**; `hasil-staging-c.json` (provenance CI/bundle/Worker/rollback `e62e1f5e-…`/token 0). `pnpm test` Vitest **548** tetap; pgTAP **32/942** tetap (dari log CI; nol DB). | ops/evidence | `docs/evidence/g8f2/staging/` · `docs/evidence/g8f2/cek-token-c/` | [x] |
| 18 | **T14 — regresi penuh + `/ecc-review` + docs penutup staging** — regresi `--workers=1` segmen penuh: **10 suite hijau** (beranda, pengaturan [retry env `SMOKE_NAMA_TOKO`], m8-t10, m8, m8-p1, billing, g1, m1-auth 73/73, m1-extended, onboarding-jenis) + **7 suite basi pra-ada** dinyatakan (order-stitch, legal, ui-quickwins, profil, qris, launch-gate, m8-sisa — bukan regresi Tahap C; `pwa-smoke` butuh perangkat CDP) + 3 suite basi terdahulu dikecualikan (#128); ringkasan `staging/regresi-c/ringkasan.json`; `/ecc-review` **MERGE** (CEK1–CEK10; `docs/evidence/g8f2/review-tahap-c.json` — review.json A+B lama tidak ditimpa aturan evidence #3); docs: **SSoT changelog v2.8 minimal** + `AGENTS.md` + `LESSONS-LEARNED.md` #133 + plan `[x]`. | ops/test/docs | `docs/evidence/g8f2/` · `docs/SSOT/Gerailo_Blueprint.md` · AGENTS · LESSONS · plan | [x] |
| 19 | **T15 — production gate terpisah** — verify manual founder (checklist `docs/evidence/g8f2/produksi/verify-manual-founder-c.md`) + ACC eksplisit founder → `production.yml` run `49781242740` (quality + deploy-production success; approval founder environment production) → bundle produksi `index-CW0VtQ-J.js` (CSS `index-luIZDu4S.css`), Worker `6ade1e37-8f55-4859-9c1c-9f06a9609afd`, rollback `e9b9ac9b-9df8-477d-89ab-1fb3efb518a5`; health 200 ok; smoke produksi GS-C 27/27 · probe 10/10 · ringan 18/18 · sanity 10/10; **tag `g8f-2-production-v3`** dibuat SEBELUM docs penutup (#75); catatan jujur P1: migrasi `0033_onboarding_jenis.sql` + UI W4-0033 ikut main → ter-apply/terbundle (backward-compatible; rollback aman); evidence `docs/evidence/g8f2/produksi/` + `hasil-produksi-c.json`; LESSONS #134. Go-Publish tetap gate Track D terpisah. | ops | tag · `docs/evidence/g8f2/produksi/` | [x] |

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

Semua = smoke **computed-style** (Playwright `getComputedStyle`, kebab-case;
oklab prefix untuk alpha modifier; teks toLowerCase) — nilai dari
`design-tokens.json` + kutip FILE (entity eksak; bukti
`sampel-desain.json`/`sampel-desain-baris.json`). RED = dijalankan vs bundle
pra-sweep SEBELUM T2 di-push (#115-1) — nilai lama eksak dicatat dari run.
pgTAP `Files=29, Tests=879` tetap · Vitest `491` tetap (N6).

| # | Test | Fixture (sumber dok) | Assert | RED proof | File |
|---|---|---|---|---|---|
| GS1 | Beranda CTA Smart Paste | `beranda_operasional/code.html:104` `bg-surface text-primary-container font-label-lg text-label-lg rounded-xl` | CTA `[data-cta-paste]`/role button "Tempel Chat Sekarang": `backgroundColor = rgb(255, 255, 255)` (surface); `color = rgb(15, 118, 110)` (primary-container); `fontSize = 15px` + `fontWeight = 600` (label-lg); `borderRadius ≈ 12px` (rounded-xl) | RED vs bundle pra-sweep: bg lama `rgb(247, 248, 250)`/primary #0f766e beda kombinasi + fontSize lama ≠15px → FAIL | g8f2-sweep.spec.ts |
| GS2 | Beranda hero label | `code.html:32` `font-label-md text-label-md text-text-secondary`; hero `code.html:24` `bg-surface rounded-2xl shadow-sm` | label "Penjualan Hari Ini" `color = rgb(102, 112, 133)` (text-secondary); kartu hero `backgroundColor = rgb(255, 255, 255)`; `fontSize = 13px` (label-md) | RED: nilai lama (text-muted nilai sama tapi class ≠; angka hero kelas teks lama ≠ currency/label skala) → FAIL pada fontSize/kelas | g8f2-sweep |
| GS3 | Beranda heading Perlu Ditangani | `code.html:136` `font-label-lg text-label-lg text-on-surface` | heading `color = rgb(18, 28, 38)` (on-surface); `fontSize = 15px` + `fontWeight = 600` | RED: heading lama text-ink → kelas beda; font skala lama ≠ | g8f2-sweep |
| GS4 | Beranda badge angka | `code.html:136` `rounded-full bg-status-danger text-on-primary font-label-sm text-[10px] font-bold` | badge count `backgroundColor = rgb(220, 38, 38)` (status-danger); `color = rgb(255, 255, 255)` (on-primary) | RED: badge lama bg-danger (nilai sama #DC2626) TAPI kelas text lama ≠ on-primary → assert color gagal bila kelas tak diganti (on-primary belum ada di kelas lama) → FAIL | g8f2-sweep |
| GS5 | Pesanan tab lane nonaktif | `kelola_pesanan/code.html:43` `bg-surface text-on-surface-variant font-label-md text-label-md rounded-full shadow-sm` | chip lane nonaktif `backgroundColor = rgb(255, 255, 255)`; `color = rgb(62, 73, 71)` (on-surface-variant); `fontSize = 13px` + `fontWeight = 500` (label-md) | RED: tab lama bg-background/text-muted → bg & fontWeight beda → FAIL | g8f2-sweep |
| GS6 | Pesanan badge Lunas | `code.html:297` `text-status-success font-label-sm text-label-sm` | badge `color = rgb(21, 128, 61)` (status-success); `fontSize = 11px` + `fontWeight = 600` (label-sm) | RED: kelas text-success lama (nilai sama) — FAIL pada fontSize/weight skala | g8f2-sweep |
| GS7 | Pesanan chip count | `code.html:45` `rounded-full bg-surface-container text-primary font-label-sm text-[10px] font-bold` | count chip `backgroundColor = rgb(228, 239, 253)` (surface-container); `color = rgb(0, 92, 85)` (primary) | RED: count chip lama bg-primary-soft (#ccfbf1) → bg BEDA → FAIL | g8f2-sweep |
| GS8 | Produk chip stok menipis | `produk_stok/code.html:92` `bg-surface text-status-warning font-label-md text-label-md shadow-sm` + dot `bg-status-warning` | chip `backgroundColor = rgb(255, 255, 255)`; `color = rgb(217, 119, 6)` (status-warning); dot sama; `fontSize = 13px`/500 | RED: chip lama bg-primary-soft/kombinasi lama → FAIL | g8f2-sweep |
| GS9 | Pengaturan chip paket "Aktif" | `pengaturan_usaha/code.html:99` `rounded-full bg-primary-container text-on-primary font-label-sm text-[10px] font-semibold` | chip `backgroundColor = rgb(15, 118, 110)` (primary-container); `color = rgb(255, 255, 255)` (on-primary) | RED: chip lama text-primary-soft/putih → FAIL color | g8f2-sweep |
| GS10 | Paste chip "Cocok" | `smart_paste_whatsapp/code.html:138` `rounded bg-secondary-container text-status-success font-label-sm text-[10px] shrink-0 font-semibold` | chip `backgroundColor = rgb(189, 236, 226)` (secondary-container); `color = rgb(21, 128, 61)` | RED: chip lama bg-primary-soft → FAIL | g8f2-sweep |
| GS11 | Katalog CTA "Pesan via WA" | `katalog_produk_publik/code.html:123` `rounded-lg bg-primary text-on-primary font-label-md text-label-md active:bg-primary-container shadow-sm` | CTA `backgroundColor = rgb(0, 92, 85)` (primary); `color = rgb(255, 255, 255)` (on-primary); `fontSize = 13px` (label-md) | RED: CTA katalog lama bg-primary-soft → bg #ccfbf1 ≠ → FAIL | g8f2-sweep |
| GS12 | Katalog strip status | `code.html:118` `px-space-md py-2.5 bg-surface-container-low/70` | strip `backgroundColor` **prefix oklab** + anggota ≈ `rgb(237, 244, 255)` (surface-container-low, alpha 0,7) (#117-4b) | RED: strip lama bg-background → FAIL | g8f2-sweep |
| GS13 | /t/ chip kurir | `pelacakan_pesanan_pembeli/code.html` `bg-secondary-container text-on-secondary-container px-2.5 py-1 rounded-full font-label-sm text-label-sm uppercase font-semibold` (uppercase DESAIN EKSAK — N3) | chip `backgroundColor = rgb(189, 236, 226)`; `color = rgb(65, 108, 101)` (on-secondary-container); assert TEKS toLowerCase | RED: chip lama bg-primary-soft/text-ink → FAIL | g8f2-sweep |
| GS14 | /t/ stepper/kartu status | `code.html` `bg-primary-container text-on-primary` (dot aktif) + `bg-surface-container-low rounded-lg p-3 text-on-surface` | elemen status aktif `backgroundColor = rgb(15, 118, 110)`; `color = rgb(255, 255, 255)` | RED: stepper lama warna lain → FAIL | g8f2-sweep |

> GS1–GS8 = Tahap A (T1 RED); GS9–GS10 ikut Tahap A (Pengaturan/Paste); GS11–GS14
> = Tahap B (T9 RED). assert dijalankan di staging; produksi rerun saat T8/T12.

**Test pendukung (regresi, bukan RED)**: smoke fungsi 6 halaman Tahap A
(buka + interaksi kunci: Beranda nav/Cek Stok, Pesanan tab+pencarian, Produk
form/stock, Pengaturan kartu, Paste tempel, Pelanggan daftar) + **regresi
penuh `--workers=1`**: beranda · order-stitch · pengaturan · m8-t10 · katalog
(22 CEK) · m8 · m8-p1 · legal · billing (+ g8 42 CEK; + ui-quickwins/profil/
qris/g1/launch-gate/pwa/m8-sisa/katalog-pelacakan bila menyentuh area ts.);
kuitansi print M8 (`page.pdf`); CEK26 halaman publik tanpa bukti-seller;
`check:mojibake`; `cek-token-g8f2.mjs` per tahap = 0.

**Edge/kejujuran**: (a) halaman tanpa layar eksak (customers — N1) = assert
pola bersama saja; (b) uppercase ikut desain eksak (N3); (c) guard
empty-state: elemen state-kosong (ikon bukti dsb.) hanya muncul bila terisi
(#117-7) → goto kembali + guard count; (d) mock/dummy: tidak ada — semua
assert computed dari desain aset nyata.

### Golden test matrix Tahap C (GS-C1–GS-C11 — ditetapkan PLAN 16 Des 2026)

> Spec baru `tests/g8f2-sweep-tahap-c.spec.ts` (Playwright — **bukan Vitest**, N6).
> Label **GS-C…** = lanjutan G8f-2 Tahap C (turunan "GS15+"; prefix **C**
> menghindari tabrakan GS15–GS31 yang sudah dipakai `tests/g8h-fidelity.spec.ts`).
> Angka kanonik Tahap C (log CI hijau terakhir): pgTAP **Files=32, Tests=942**
> tetap · Vitest **548** (76 file) tetap. **RED dulu (#115-1)**: GS-C0 = hash
> bundle harus bundle pra-Tahap C (`SMOKE_EXPECT_BUNDLE`) SEBELUM T13c di-push →
> arsip `docs/evidence/g8f2/red-run-c/`.
> **Kejujuran RED (#119)**: 6 token 7-legacy sudah dipetakan ke NILAI identik
> sejak G8f-1 (`#667085/#dc2626/#15803d/#d97706`) → `getComputedStyle` tidak
> bisa MERAH untuk warna; RED memakai **class-guard** (kelas lama absen / kelas
> baru hadir via `getAttribute("class")`) + computed sebagai kunci nilai HIJAU.
> **Computed MERAH** hanya bila nilai berubah: `ring-primary-soft #ccfbf1 →
> ring-primary-container #0f766e` (GS-C8/C9) dan penghapusan `bg-background`
> wrapper (GS-C10). Halaman `reports-*` tanpa layar Stitch eksak (gap list
> `docs/STITCH-DESIGN.md:124`) → peta N1/N3 (`text-text-secondary` = nama kelas
> desain eksak #667085, `index.css:75`); ring mengikuti desain
> `focus:ring-primary-container` (`detail_order_pembayaran/code.html:176`,
> `detail_progres_pekerjaan/code.html:315`); semua intercept REST memakai pola
> `**/rest/v1/<view>*` (tanpa tulis DB).

| # | Test | Fixture (sumber dok) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| GS-C0 | Bundle pra-Tahap C | `SMOKE_EXPECT_BUNDLE` = hash bundle live sebelum T13c | `script[src*='index-']` == `/assets/<harap>`; bila ≠ throw (anti RED-overtake #115-1) | run tidak valid bila bundle sudah berubah pasca-sweep | `tests/g8f2-sweep-tahap-c.spec.ts` |
| GS-C1 | `/reports/pnl` empty | intercept `v_pnl_bulan` → `[]`; `reports-pnl.tsx:38` | `<p>` "Belum ada pengakuan pendapatan..." class TANPA `text-muted`, MEMUAT `text-text-secondary`; computed `color = rgb(102, 112, 133)` | vs pra-Tahap C: class masih `text-muted` → class-guard GAGAL | sama |
| GS-C2 | `/reports/pnl` error | intercept abort → `role=alert` "Gagal memuat laba rugi." (`:34`) | class `text-status-danger` tanpa `text-danger`; computed `color = rgb(220, 38, 38)` | RED class `text-danger` | sama |
| GS-C3 | `/reports/cashflow` empty | intercept `v_arus_kas` → `[]`; `reports-cashflow.tsx:47` | `<p>` "Belum ada pergerakan kas..." class `text-text-secondary` (tanpa `text-muted`); computed rgb(102,112,133) | RED class `text-muted` | sama |
| GS-C4 | `/reports/cashflow` tabel | intercept `v_arus_kas` → 1 row `{tanggal:"2026-12-01", akun_kode:"1-1010", akun_nama:"Kas", masuk:"50000", keluar:"50000"}` (shape `use-reports.ts:40–46`) | `td` masuk class `text-status-success` + color rgb(21,128,61); `td` keluar class `text-status-danger` + rgb(220,38,38); tanpa `text-success`/`text-danger` | RED class `text-success`/`text-danger` | sama |
| GS-C5 | `/reports/receivables` empty | intercept `v_piutang_ump` → `[]`; `reports-receivables.tsx:62` | `<p>` "Tidak ada piutang atau uang muka..." class `text-text-secondary`; computed rgb(102,112,133) | RED class `text-muted` | sama |
| GS-C6 | `/reports/receivables` error | intercept abort → `role=alert` "Gagal memuat piutang & UMP." (`:58`) | class `text-status-danger`; computed rgb(220,38,38) | RED class `text-danger` | sama |
| GS-C7 | `/reports/receivables` UMP warning | intercept `v_piutang_ump` → 1 row fixture (shape `use-reports.ts:48–58`; `uang_muka:"10000"`, `piutang:"0"`, `status:"DIKIRIM"`) → `<p>` `:89` | class `bg-status-warning/10` + `text-status-warning` (tanpa `bg-warning`/`text-warning`); computed color rgb(217,119,6); background alpha-modifier prefix oklab/`color(` (#117-4b) | RED class `bg-warning/10 text-warning` | sama |
| GS-C8 | `/reports/daily` modal Catat Keluar — date input focus ring | desain `detail_order_pembayaran/code.html:176`; `reports-daily.tsx:367–368` (dipakai `:745`, `:1324`) | buka modal "Catat Keluar" → `input[type=date]` → `.focus()` → computed `boxShadow` memuat `rgb(15, 118, 110)`; class memuat `focus:ring-primary-container`, tanpa `primary-soft` | RED computed: pra-sweep `boxShadow` memuat `rgb(204, 251, 241)` (primary-soft) → GAGAL | sama |
| GS-C9 | tab Arus Kas — chip "Pilih Tanggal" | click `[data-chip-periode="PILIH_TANGGAL"]` → input date `tab-arus-kas.tsx:105–112` | input muncul → `.focus()` → computed `boxShadow` memuat `rgb(15, 118, 110)`; class tanpa `primary-soft` | RED computed: pra-sweep `rgb(204, 251, 241)` | sama |
| GS-C10 | katalog wrapper bare `bg-background` | `/toko/<slug-tidak-ada-…>` (error state deterministik `katalog-toko.tsx:413`); desain body `katalog_produk_publik/code.html:20`; body global `index.css:163` | wrapper root `backgroundColor = rgba(0, 0, 0, 0)` (transparan); `body` computed `rgb(247, 248, 250)`; wrapper class tanpa `bg-background` | RED computed: pra-sweep wrapper `rgb(247, 248, 250)` → GAGAL assert transparan | sama |
| GS-C11 | `/auth` loading "Memuat sesi..." (drift M1) | `auth.tsx:278`; sesi (`SMOKE_SESSION_JSON`) + route delay `**/rest/v1/businesses*` | `<p>` "Memuat sesi..." class `text-text-secondary` (tanpa `text-muted`); computed rgb(102,112,133) | RED class `text-muted` | sama |

> **Data-state jujur**: GS-C4/C7 memakai fixture intercept deterministik (bukan
> data nyata; tidak menulis DB). GS-C11 butuh sesi + delay — bila tidak
> tersedia, dicatat `lulus=false` + alasan (guard #117-7), tidak throw.
> `cek-token-g8f2.mjs` = bukti utama source 0 token (bukan test Vitest).

## Lane & kepemilikan berkas

Satu penulis semua lane (seri tunggal — pola G8f-1/0029; routing = N2 ACC).

| Lane | Agent (routing ACC N2) | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Sweep UI routes | GLM 5.3 Flash (usul) | file route yang disebut per task SAJA | SERIAL (T2→T6, T10→T11, T13) | lint/typecheck/build/mojibake + smoke fungsi |
| Smoke RED/computed | GLM 5.3 Flash | `tests/g8f2-sweep.spec.ts` · `scripts/cek-token-g8f2.mjs` | serial (SEBELUM sweep di-push) | log red-run tersimpan |
| CSS token (T13 saja) | GLM 5.3 Flash | `apps/web/src/index.css` | serial, SETELAH semua file ter-sweep | build + grep 0 |
| Evidence/docs | GLM 5.3 Flash | `docs/evidence/g8f2/*` · LESSONS · AGENTS · SSoT (Tahap C) · plan | paralel-aman | review |

> Baris "CSS token (T13 saja)" **tidak berlaku Tahap C** (OPSI B: `index.css`
> / `@theme` TIDAK disentuh).

**Lane Tahap C (ACC PREP 16 Des — routing GLM 5.3 Flash untuk PREP/PLAN/test/
evidence per `sop/MODEL-ROUTING.md`; implementasi pasca-test beku boleh
DeepSeek 4.1 Flash; penulis tunggal serial):**

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Tahap C sweep (T13c) | GLM 5.3 Flash (pemilik test/evidence) · implementasi = DeepSeek 4.1 Flash setelah test beku | `apps/web/src/routes/{reports-cashflow,reports-pnl,reports-receivables,reports-daily,tab-arus-kas,auth,katalog-toko}.tsx` — **kelas SAJA** | SERIAL (T13a→T13b→T13c→T13d→T14→T15) | lint/typecheck/build/mojibake + computed + cek-token 0 |
| Tes/evidence Tahap C | GLM 5.3 Flash | `tests/g8f2-sweep-tahap-c.spec.ts` · `scripts/cek-token-g8f2.mjs` · `docs/evidence/g8f2/**` | serial — T13b SEBELUM T13c di-push | log red-run-c + arsip 0 |
| Docs penutup | GLM 5.3 Flash | `docs/SSOT/Gerailo_Blueprint.md` (v2.8) · `AGENTS.md` · `LESSONS-LEARNED.md` · `plans/W4-G8F2-SWEEP.md` | setelah T14 (review) | review MERGE |
| Lane aman paralel (Ruling UI-FIRST BETA) | test-only | refresh smoke katalog S1–S20 (`tests/katalog-pelacakan-smoke.spec.ts` basi G8h; `tests/katalog-smoke.spec.ts` CEK26) — **tidak wajib cycle ini**; bila dikerjakan: test-only, tanpa ubah angka Vitest | paralel-aman | suite ts. hijau (bukan gate Tahap C) |

**TERLARANG (nol)**: migrasi/RPC/jurnal/RLS/money.ts/parser/worker/`vite.config.ts`/`auth.tsx` (logika `useAuth` di lib)/`main.tsx`/routing/enum/LaporanShell/komponen shared
(components/*)/`index.css` (termasuk `@theme`)/`index.html`/wrangler/.github.
`routes/auth.tsx` hanya kelas di baris 278 (file design halaman — pola Tahap B).
Desain Stitch TIDAK di-edit MCP (desain beku — paritas 8/8).

## Definition of Done — Tahap C (Modul 1; ACC PREP 16 Des)

- [ ] pgTAP **tetap Files=32, Tests=942** · Vitest **tetap 548** (dari log CI hijau terakhir — nol logika/DB; **N6: nol Vitest baru**).
- [ ] `cek-token-g8f2.mjs` (klasifikasi diperbaiki): baseline diarsipkan **SEBELUM** sweep (N9) → sesudah T13c = **0 token lama di semua file route** (`docs/evidence/g8f2/cek-token-c/hasil.json`); **7 token legacy TETAP di `@theme`** (Opsi B — tidak dihapus) dan `index.css` tidak berubah (`git diff --name-only` = nol).
- [ ] Golden test Tahap C `tests/g8f2-sweep-tahap-c.spec.ts` (GS-C0–GS-C11) **RED dulu** vs bundle pra-Tahap C (`red-run-c/` + CEK0 hash; nilai lama eksak tercatat) → **HIJAU** di staging (data-state jujur dicatat).
- [ ] Regresi penuh `--workers=1` (suite relevan yang hijau; suite basi pra-ada dikecualikan & dinyatakan) + kuitansi print M8 + CEK26 halaman publik + `check:mojibake` hijau; area terlarang nol (`git diff --name-only` pola eksplisit).
- [ ] Verify manual founder ≤24 jam sebelum production: incognito + refresh ×2 (`docs/evidence/g8f2/verify-manual-founder-c.md`; checklist V-c).
- [ ] Review `/ecc-review` **MERGE** (CEK1–CEK10) — `docs/evidence/g8f2/review.json`.
- [ ] Evidence staging `docs/evidence/g8f2/` kanonik (#101): `cek-token-c/` baseline + hasil 0 · `red-run-c/` · `staging/` (green + After screenshots + `retest-results.json` + `hasil-staging-c.json`) + provenance (CI run, bundle hash, Worker Version ID, rollback) + mask PII.
- [ ] Docs penutup staging: **SSoT changelog v2.8 minimal** (catatan founder c: sweep routes selesai; 7 token legacy dipertahankan; audit Fase 2 terklasifikasi; backlog), `AGENTS.md` status, `LESSONS-LEARNED.md` entri baru (append-only, #133), plan `[x]`.
- [ ] Production = **gate terpisah** (T15): SETELAH verify manual founder + approval → `production.yml` → **tag `g8f-2-production-v3`** dibuat **SEBELUM** commit docs penutup (#75); payload produksi dicatat (bundle/Worker/rollback); Go-Publish tetap gate Track D terpisah. **Tidak ada tag sebelum itu.**
- [ ] Lane aman refresh smoke katalog S1–S20: opsional test-only (bukan gate Tahap C) — bila dikerjakan dicatat hasil hijau; tidak mengubah angka Vitest.

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Drift visual global N2 (nilai token sudah dipetakan sejak G8f-1) | sweep hanya ganti KELAS; dinyatakan jujur di AFTER; verify founder |
| Volume besar (656/31 file) → membengkak | pecah per halaman (T2–T6) / 2-commit; **GATE tambahan bila membengkak**; satu halaman satu commit |
| Sweep memaksa logika JS / edit komponen shared | **STOP condition** — berhenti, tanya founder (Q5) |
| Halaman publik (katalog//t/) keterbacaan buyer turun | regresi katalog 22 CEK + m8 suite + GS11–GS14 computed; buyer readability eksplisit |
| Kuitansi print / print CSS rusak | regresi m8 + `page.pdf` |
| RED-overtake (#115-1) | T1 RED dijalankan vs bundle pra-sweep SEBELUM T2 di-push (CEK0 hash) |
| Typo token/class | computed-style assert eksak + smoke fungsi + build/typecheck |
| Mojibake (#84/#90-3) | edit tool saja + `check:mojibake` |
| CF cache edge menyajikan bundle lama (#96/#118-7) | CEK0 hash + cache-buster `goto` + tunggu TTL |
| Halaman belum sweep terlihat "berubah sendiri" (nilai token) | urutan Tahap A dulu (halaman harian); Tahap B+C menyusul; catat di verify checklist |
| Rollback | `git revert` commit sweep + redeploy CI (Q2); nol DB |

### Risiko Tahap C (ACC PREP 16 Des — mengikat)

| Risiko | Mitigasi |
|---|---|
| 7 token legacy dihapus tanpa sengaja → build gagal (`@apply ... text-ink`) / komponen shared tak ber-style | **Opsi B**: `@theme` & `index.css` TIDAK disentuh; review `git diff --name-only` (nol `index.css`) + build |
| Drift token muncul lagi pasca-sweep (mis. M1 menambah `text-muted` di `auth.tsx`) | `cek-token-g8f2.mjs` = bukti utama 0; sweep hanya file route yang terdaftar; usul jadikan cek berkala (bukan gate CI — butuh ACC terpisah) |
| Intercept REST fixture tidak cocok shape → hasil palsu | Shape dari `hooks/use-reports.ts`; GS-C4/C7 deterministik; bila intercept gagal → catat `lulus=false` + alasan (#117-7), tidak throw/klaim PASS |
| Cache CF/SAW menyajikan bundle lama (#96/#118-7) | cache-buster `?b=` + tunggu TTL; **GS-C0** hash wajib bundle pra-Tahap C (`SMOKE_EXPECT_BUNDLE`) |
| Sweep kelas route merusak halaman karena shared (`LaporanShell`) masih token lama | LaporanShell & `components/**` tidak disentuh; halaman memakai campuran kelas route baru + shared lama (nilai warna identik — #119); AFTER + regresi |
| Uppercase/transform CSS mengubah innerText (#115-5) | assert teks `toLowerCase`/regex; tidak ada perubahan copy |
| `bg-background` salah dihitung (bare vs spacing) | Aturan eksplisit §Peta re-baseline + daftar pengecualian; recount resmi T13a wajib cocok sebelum sweep |
| **STOP condition (mengikat)** | sweep memaksa ubah logika/komponen shared · temuan butuh DB/enum/FITUR-BARU · build/typecheck gagal · angka pgTAP/Vitest berubah → **BERHENTI, tanya founder** |

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **PLAN 16 Des (ACC PREP — Opsi B)**: rencana 10 Des (Tahap C = sisa 18 + hapus 7 token `@theme` + SSoT v2.7) digantikan: sweep `routes/*` → 0; 7 token legacy dipertahankan; baseline aktual **22 token / 7 file** (drift pasca-Tahap B: `auth.tsx:278`, `katalog-toko.tsx:402,413,432`; `bg-background` + spacing = pengecualian desain-eksak); SSoT **v2.8**; audit Fase 2 = klasifikasi (tanpa implementasi). Alasan: 7 token dipakai 15 berkas shared + `index.css:163` — penghapusan = build gagal/komponen tak ber-style. ACC founder 16 Des.
- **T13d — `scripts/smoke-tahap-c-ringan.mjs`** (lane evidence; baru): cakupan smoke fungsi ringan area terdampak — `reports/daily` 4 tab state, `/auth/login` publik, katalog `/toko/:slug` subset guard (read-only) — karena `tests/g8-smoke.spec.ts` & `tests/katalog-smoke.spec.ts` basi pra-ada sejak redesign G8h (LESSONS #128; `docs/evidence/m1/extended/regresi-catatan.md`). Hasil: probe guard publik 10/10 + smoke ringan 18/18 + m1-auth 73/73; suite basi tidak dipakai sebagai gate (refresh = lane aman terpisah).

- **T1 — GS6 locator diperbaiki 2×** saat RED run: `data-slot="badge"` tidak ada
  (Badge shadcn tanpa data-slot) lalu fallback locator terkunci sebelum data
  order ter-load → final = filter teks eksak `^Lunas$` + re-pilih setelah poll
  (badge "Lunas" bg-primary-soft #ccfbf1 = nilai lama tercatat).
- **T2/T7 — GS1 selector `[data-cta-paste]`**: desain menempatkan tombol putih
  "Tempel Chat Sekarang" DALAM kartu hijau (code.html:104) → Link = kartu
  `bg-primary-container` + span tombol putih ber-`data-cta-paste` (tanpa
  menambah fungsi; badge "AI Instan" terlarang tetap tidak diimplement).
- **T7 — BUG warna teks sekunder (temuan computed HIJAU pertama)**: kelas
  `text-secondary` di Tailwind v4 = token Stitch `secondary #3b665f`, BUKAN
  muted #667085 (`--color-text-secondary`); desain eksak memakai
  `text-text-secondary` → 186 pemakaian diganti word-boundary di 13 file
  (commit T7b). Pelajaran: pemetaan N3 harfiah "text-muted→text-secondary"
  SALAH untuk Tailwind v4 token Stitch — yang benar = nama kelas desain eksak.
- **T7 — skala tidak di-assert pada GS4/GS9/GS10-fontSize**: desain eksak
  memuat `font-label-sm` + `text-[10px]` sekaligus (dua utility font-size;
  urutan CSS ambigu bahkan di desain sendiri) → assert bg/color saja,
  dinyatakan jujur.
- **T7 — badge pembayaran "Lunas" → span kelas lokal** (desain kelola:297
  teks status-success transparan); komponen shared `Badge` TIDAK disentuh.
- **T7 — regresi run pertama 3 gagal = env kurang** (SMOKE_LOGO_PNG /
  SMOKE_STATE / SMOKE_SERVICE_ROLE — billing timeout karena admin seed gagal
  tanpa service-role) — rerun env lengkap PASSED; bukan regresi sweep.
- **T7 — cek-token pengecualian terdokumentasi**: baris
  `bg-background p-space-sm` (textarea Smart Paste) = desain eksak
  smart_paste code.html:44 — token Stitch sah, tidak dihitung sisa lama.
- **T7 — BEFORE visual tidak di-capture terpisah**: bukti pra-sweep = RED run
  computed values + prep-visual render desain (jujur).
- **T9 — RED Tahap B slug+token dinamis**: katalog/buyer butuh slug aktif &
  share_token → diambil via REST jwt (scope business_id #118-5); token MASKED
  di evidence; urutan status dipilih (DIKIRIM→…→fallback) untuk GS13/GS14.
- **T12 — GS14 locator diperbaiki setelah sweep**: dot dalam badge jadi
  `bg-on-primary` sehingga locator `span.bg-primary` basi → assert pindah ke
  badge `size-6` = rgb(15,118,110) desain eksak (RED dot #005c55 tetap valid —
  seluruh kelompok stepper berubah warna).
- **T12 — 2× run produksi dibatalkan oleh lint skrip evidence** (no-undef
  capture-g8f2; unused `ref` capture-g8f2-b) — fix dulu, dispatch ulang
  (run `48695089164` → `48696964019`); bukan kode sweep.

## BACKLOG (temuan sesi ini yang di luar scope — tanpa ACC tidak dibuka)

**Review Tahap C (16 Des 2026) — verdict MERGE** (bukti: `docs/evidence/g8f2/review-tahap-c.json`,
CEK1–CEK10 lulus; temuan non-blokir F1–F6):
- F1 regresi penuh: 10 suite hijau; 7 suite **basi pra-ada** (order-stitch, legal, ui-quickwins,
  profil, qris, launch-gate, m8-sisa) + `pwa-smoke` butuh perangkat CDP + 3 suite basi terdahulu
  (katalog-smoke, g8-smoke, katalog-pelacakan) — bukan regresi Tahap C; backlog test-refresh.
- F2 run regresi pertama gagal karena sesi staging kedaluwarsa + env `SMOKE_STATE`/`SMOKE_NAMA_TOKO`
  belum diset → diarsip `regresi-c-awal-sesi-kedaluwarsa/`; rerun dengan sesi fresh = hasil final.
- F3 Worker Version ID berubah pada deploy docs-only (perilaku wrangler).
- F4 `hasil-hijau-c.json` field `mode` masih `RED-vs-pra-Tahap-C` (spec bersama) — dinyatakan.
- F5 verify manual founder + production gate T15 belum (gate terpisah).
- F6 file review Tahap C = `review-tahap-c.json` (evidence lama `review.json` A+B tidak diubah — README #3).

- **G8g**: swap ikon Material Symbols ↔ Lucide 1:1 (N1 G8f-1).
- Elemen desain terlarang yang muncul di layar acuan (Jadwal Jasa, badge notif
  berangka, kuota AI "38/100", Mode Operasional, Multi-User/Paket Business,
  Otomasi Stok, Ekspedisi matrix, Pustaka Template, Cadangan Cloud, Estimasi
  Tiba, rating, keranjang) = tetap ROADMAP L2 Track C/FITUR-BARU — tidak di-sweep.
- Polish pasca-sweep (empty-state visual, micro-interaction) → catat saat T7/T12.

**Backlog dari ACC PREP Tahap C (16 Des 2026 — tanpa ACC tidak dibuka):**

- **Sinkronisasi 7 token legacy di shared components** (15 berkas: `components/**`
  8 + `components/ui/*` 6 + `lib/auth.tsx`; + `index.css:163` `@apply ... text-ink`)
  → baru setelah itu 7 token (`primary-soft`, `ink`, `muted`, `success`,
  `warning`, `danger`, `info`) dapat dihapus dari `@theme`; butuh ACC cycle
  terpisah + regresi visual penuh (Button/Badge/Card/Input/sidebar/header/
  bottom-nav/LaporanShell/stock drawer — dipakai semua halaman).
- **GAP Fase 2 (backlog B — triage mingguan; bukan cycle ini)**: Beranda task
  card inline actions (Kirim Pengingat WA / Lunas / Isi Resi & Kirim WA /
  Link Tracking) + task Peringatan Stok Rendah; Produk & Stok: baris HPP di
  kartu, kategori chips + Urutkan, quick +/- stok, Katalog Publik Quick Bar +
  Bagikan, Batas minimum + CTA Tambah Stok; Form: toggle switch katalog &
  tombol sticky "Simpan ke Daftar" (visual parity).
- **FITUR-BARU Fase 2 (backlog C — evaluasi/amendemen blueprint/ACC)**: Beranda
  "Catat Kas" quick action (TOLAK G2), Jadwal Pekerjaan Hari Ini/Work Mode,
  badge notif berangka; Produk bundle "Paket Hemat" + "Terkait stok satuan" +
  "Rincian Bundle"; Form `form_tambah_produk_layanan_hpp`: type switch
  "Produk Fisik / Jasa & Proyek", field "Garansi Kerja", live margin calculator
  + "Estimasi Untung Kotor / Item" + badge "Margin x%", badge "HPP Aktif".
- **Lane aman test-refresh**: refresh smoke katalog S1–S20
  (`tests/katalog-pelacakan-smoke.spec.ts`), `tests/katalog-smoke.spec.ts`,
  `tests/g8-smoke.spec.ts` — basi sejak redesign G8h (LESSONS #128); test-only.
