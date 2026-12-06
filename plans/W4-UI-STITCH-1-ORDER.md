# W4-UI-STITCH-1-ORDER — Poles aliran order sesuai Stitch (Modul 1/5)

> dibuat 6 Des 2026 · status: **SELESAI — PRODUKSI 7 Des (tag
> `ui-stitch-order-production-v1` → `4c166b0`)** · ceiling ≤16 Des (freeze fitur 7 Des aktif —
> poles presentasi layar existing dikecualikan ACC founder) · tag pola #75 ·
> 1 penulis serial (all-GLM ACC).
> SSoT VISUAL = `design/stitch/{smart_paste_whatsapp,kelola_pesanan,detail_order_pembayaran}/`
> (terverifikasi identik dengan project Stitch remote `8938791381969893546` — AGENTS ruling 5).
> SSoT FUNGSIONAL = blueprint v2.2 + `docs/UI-UX.md` §4/§4.1 + `docs/STITCH-DESIGN.md`.
> Tabu tetap: jurnal/`_post_payment`, logika parser M3, status/enum baru, `vite.config.ts`,
> RPC 0022, schema/DDL/RLS, AppShell & nav (`nav-items.ts`).

## 0. Keputusan ACC yang mengikat (GATE PREP + GATE PLAN)

1. **Scope**: tepat 3 layar Stitch → 4 route (`paste.tsx`, `paste-confirm.tsx`,
   `orders.tsx`, `orders-detail.tsx`). **`orders-new` SKIP TOTAL** cycle ini
   (tanpa desain Stitch = tidak boleh improvisasi); bila tampak jomplang → item B,
   putusan founder dari before/after.
2. **Putusan GAP vs FITUR-BARU (ACC founder)**:
   - "Sisa stok: N" per item detail order (seller) = **GAP** — wajib dari payload
     layar; larangan angka stok hanya di katalog PUBLIK (rules/00 §14).
   - "Cetak Nota Kasir" = **GAP** — reuse kuitansi M8; angka wajib `money.ts`;
     cetak = `window.print()` + CSS, BUKAN printer termal (itu C).
   - **SPLIT**: "Telepon" (`tel:`) = **GAP** (data M6 existing di layar);
     "Pelanggan Tetap (order ke-N)" = **FITUR-BARU → C** (pasal blueprint yang ada
     (UI-UX §4 baris Pelanggan) menspesifikasikan jumlah transaksi di halaman
     `/customers`, bukan di detail order).
   - "Divalidasi oleh: Admin" = **FITUR-BARU → C** (`payments` tanpa `dibuat_oleh`;
     backlog gabung Track B enforcement 0022).
3. **Data & safety**: nol migrasi/DDL/RLS/jurnal s.d. 19 Des; rollback = revert
   commit UI. Pengecualian terkontrol: field di luar payload layar → USULKAN
   RPC baca-only di PLAN dengan justifikasi + pgTAP RED-first + ACC GATE PLAN;
   dilarang RPC diam-diam/hack klien. → **Usulan cycle ini: TANPA RPC baru**;
   kebutuhan "sisa stok" + "thumbnail produk" dipenuhi dengan **menambah kolom ke
   SELECT existing** TanStack Query (`products.foto_paths` pada join
   order_items→products; `customers.alamat` pada tabel yang sudah di-query) —
   baca murni, tanpa fungsi baru, tanpa write path. **ACC tambahan founder
   6 Des (saat EXECUTE)**: "Sisa stok" memakai SELECT kedua ke **view
   `v_stock_balance`** (view existing M5 `use-stock.ts`, RLS owner, read-only,
   nol DDL/RPC) karena saldo stok bukan kolom `products`.
4. **Golden test**: unit RED dulu — pemetaan stepper, badge pembayaran, formatter
   ringkas; fixture UI-UX §4 + kanonik order-presentation. **Koreksi founder**:
   formatter ringkas = **wrapper `money.ts`** (bukan format ad-hoc); Vitest PENUH
   358 wajib hijau; angka kanonik baru dicatat AGENTS saat hijau.
5. **Bukti**: screenshot **BEFORE/AFTER per layar** (desktop + viewport HP);
   regresi smoke minimal += suite daftar pesanan (poles 1 Des, LESSONS #81) +
   suite paste/parser. Stop condition PREP disetujui; tambahan: kebutuhan field
   API baru = jalur (3), bukan hack klien.
6. **MCP Stitch**: output disimpan + commit sebagai SSoT (sudah — commit
   `d39d38d`); desain **BEKU** mulai plan ini; tanpa `update_screen`/`edit_screens`
   sampai cycle ditutup; layar baru tetap tunggu 19 Des.

## 1. Tujuan sesi & kondisi akhir staging

Alur order terlihat dan terasa seperti Stitch: Smart Paste jadi satu kartu
input→konfirmasi dengan banner verifikasi, stepper qty, kartu ongkir, rincian
DP/sisa; daftar pesanan jadi kartu kerja dengan thumbnail, micro-card DP/sisa,
aksi cepat per status + sticky aksi; detail order jadi halaman ber-stepper dengan
kartu pelanggan (Chat WA/Telepon/salin alamat), daftar item berfoto + sisa stok,
audit pembayaran, callout sisa tagihan, nota kasir, dan sticky Tagih WA/Catat
Lunas. **Semua aksi tetap memanggil RPC existing; backend tetap authoritative;
nol perubahan DB.** Vitest ≥ **372**; pgTAP tetap **678**; lint/typecheck/build
hijau; smoke order-stitch + regresi hijau di staging; evidence BEFORE/AFTER.

## 2. Konteks yang dibaca

[x] AGENTS.md + ruling UI-STITCH · [x] docs/MODULES/M3-SMART-PASTE.md + M4-ORDERS-PAYMENTS.md
[x] docs/STITCH-DESIGN.md + docs/UI-UX.md §2–§4.1 + §8.5 · [x] rules/00 + sop/HARD-RULES.md
[x] LESSONS-LEARNED #50–#98 (kritis: #11, #81, #84/#86, #88, #97) · [x] plans/TEMPLATE-PLAN.md
[x] apps/web: paste.tsx/paste-confirm.tsx/orders.tsx/orders-detail.tsx/lib/order-presentation.ts(+test)
[ ] docs/DATA-MODEL.md — TIDAK dibaca penuh: nol DB cycle ini (kolom dibaca dari SELECT existing)

## 3. Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 0 | Verifikasi MCP + aset backlog + AGENTS/STITCH-DESIGN sync | docs | `AGENTS.md`, `docs/STITCH-DESIGN.md`, `design/stitch/{3 layar baru}/code.html` | [x] `d39d38d` |
| 1 | Screenshot BEFORE 3 layar (bundle staging sekarang; desktop + viewport HP) | evidence | `docs/evidence/ui-stitch-order/before/` | [x] |
| 2 | RED unit `uang-ringkas` (6 test) — wrapper `money.ts` | test | `apps/web/src/lib/uang-ringkas.test.ts` | [x] |
| 3 | Implement `uang-ringkas.ts` → HIJAU | kode | `apps/web/src/lib/uang-ringkas.ts` | [x] |
| 4 | RED unit `order-stitch-mapping` (5 test) — stepper 5 langkah dari `LANGKAH_UI` + (status, sisa) | test | `apps/web/src/lib/order-stitch-mapping.test.ts` | [x] |
| 5 | Implement `order-stitch-mapping.ts` → HIJAU | kode | `apps/web/src/lib/order-stitch-mapping.ts` | [x] |
| 6 | RED unit `qty-stepper` (3 test) — naik/turun qty tanpa ≤0 | test | `apps/web/src/lib/qty-stepper.test.ts` | [x] |
| 7 | Implement `qty-stepper.ts` → HIJAU | kode | `apps/web/src/lib/qty-stepper.ts` | [x] |
| 8 | Poles layar Smart Paste: `paste.tsx` (hero, kartu textarea + counter + Bersihkan, CTA) dan `paste-confirm.tsx` (banner verifikasi dari data draft — TANPA % karangan, kartu item + thumbnail + stepper, kartu ongkir "Butuh konfirmasi", rincian subtotal/ongkir/total + DP diterima + sisa, CTA "Konfirmasi & Simpan Pesanan" + sekunder) | UI | `paste.tsx`, `paste-confirm.tsx` | [x] |
| 9 | Poles layar Kelola Pesanan: kartu Stitch (no. order + waktu, nama+telepon, badge status, box item pertama + thumbnail + total, micro-card DP masuk/sisa, aksi cepat = nextAction existing + tombol sekunder "Ingatkan WA" reuse `wa-update`, sticky bottom "Pesanan manual"+"Smart Paste"). **Tanpa**: banner Pickup Kurir, badge notif, "Est. 1–2 Hari" | UI | `orders.tsx` | [x] |
| 10 | Poles layar Detail Order: header ringkas (no. order + salin + badge + waktu), stepper visual 5 langkah (mapping task 5), kartu pelanggan (Chat WA + Telepon + salin alamat; tanpa "order ke-N"), daftar item (thumbnail + varian + qty + sisa stok dari SELECT yang ditambah), rincian finansial, audit pembayaran (riwayat `payments`; TANPA "Divalidasi oleh"), callout sisa, sub-aksi "Kirim link resi" (reuse `kurir.ts`) + "Cetak nota" (`window.print` reuse kuitansi; angka `money.ts`), sticky bottom "Tagih WA" + "Catat pelunasan Rp…" (modal bottom-sheet memanggil form `record_payment` existing, validasi zod sama) | UI | `orders-detail.tsx` | [x] |
| 11 | Query read-only: tambah kolom stok + foto pada SELECT existing (lihat §0.3; ACC khusus) — TANPA RPC | UI-data | `orders.tsx`, `orders-detail.tsx` (query di route) | [x] |
| 12 | `pnpm lint` + `typecheck` + `test` + `build` hijau; guard `check:mojibake` hijau | ops | — | [x] |
| 13 | Smoke `tests/order-stitch-smoke.spec.ts` (10 CEK, §5) RED dulu terhadap bundle lama → HIJAU di staging; regresi: g1, beranda, katalog, ui-quickwins | test | `tests/order-stitch-smoke.spec.ts` | [x] |
| 14 | Screenshot AFTER + evidence + `retest-results.json` (pemetaan CEK↔audit) | evidence | `docs/evidence/ui-stitch-order/` | [x] |
| 15 | CI staging → ACC promosi → produksi → smoke produksi → **tag `ui-stitch-order-production-v1` SEBELUM docs** (#75) | ops | — | [x] |
| 16 | LAPORAN: AGENTS status + LESSONS #99 + REVIEW + ROADMAP backlog + provenance | docs | AGENTS/LESSONS/REVIEW/ROADMAP | [x] |

## 4. Golden test matrix (WAJIB — dibekukan di fase PLAN)

Fixture diturunkan dari dokumen: `docs/UI-UX.md` §2 (token) + §4 (aturan layar) +
`docs/MODULES/M4-ORDERS-PAYMENTS.md` (badge pembayaran terpisah, satu Next Best
Action) + `apps/web/src/routes/orders-detail.tsx` `LANGKAH_UI` (5 langkah kanonik
UI) + `packages/shared/src/money.ts` (satu-satunya sumber format uang — AGENTS
aturan besi 6).

| # | Test | Fixture (sumber) | Assert | RED proof | File |
|---|---|---|---|---|---|
| 1 | `formatRupiahRingkas(180_000)` = "Rp180 rb" | money.ts + UI-UX §2 tabular | ringkas rb, ratusan dibulatkan bawah | `Cannot find module` (file belum ada) | `uang-ringkas.test.ts` |
| 2 | `(1_200_000)` = "Rp1,2 jt" | idem | jt dengan 1 desimal koma | idem | idem |
| 3 | `(950)` = "Rp950" (di bawah 1000 apa adanya) | money.ts format penuh | tanpa satuan | idem | idem |
| 4 | `(0)` = "Rp0" | idem | nol eksplisit | idem | idem |
| 5 | `("180000")` STRING BIGINT dari Supabase → "Rp380 rb" analog | AGENTS #6 (BIGINT = string) | parse via `parseRupiah`, bukan `Number()` | idem | idem |
| 6 | NEGATIF `(‑1)` → throw | rules uang (sisa tak pernah negatif; pelunasan berlebih ditolak RPC) | guard defensif throw | idem | idem |
| 7 | `langkahStepper({status:"DIKONFIRMASI", sisa>0})` → index 0 "Dibuat", DP tampil menunggu | LANGKAH_UI + M4 (DP_DITERIMA bukan langkah fulfillment) | pemetaan eksak | `Cannot find module` | `order-stitch-mapping.test.ts` |
| 8 | `DP_DITERIMA` → langkah 1 "DP masuk" selesai, aktif = pelunasan | idem | idem | idem | idem |
| 9 | `sisa=0` (prepaid) di DIKONFIRMASI → langkah pelunasan lewati (lunas), aktif = kemas | UI-UX §4.1 (badge pembayaran terpisah dari fulfillment) | idem | idem | idem |
| 10 | `SIAP_DIKIRIM` → "Dikemas" aktif; `DIKIRIM` → "Kirim" aktif; `SELESAI` → semua selesai | LANGKAH_UI | idem | idem | idem |
| 11 | `DRAFT`/`BATAL` → stepper tidak tampil (null) | M4 (terminal/awal) | idem | idem | idem |
| 12 | `naikQty("2")` = "3" | UI-UX §4 Paste (qty konfirmasi) | string tetap string (state form) | `Cannot find module` | `qty-stepper.test.ts` |
| 13 | `turunQty("3")` = "2"; `turunQty("1")` = "1" (tombol minus tak boleh 0/negatif) | qtyAman existing (0 = item invalid) | idem | idem | idem |
| 14 | `naikQty` dari input kosong/`""` → "1" | idem | idem | idem | idem |

Smoke `order-stitch-smoke.spec.ts` (staging, business TEST-…, desktop + viewport
HP, jeda antar suite — LESSONS #97):

| CEK | Assert | Guard anti-regresi |
|---|---|---|
| O1 | `/paste` 200: hero "Smart Paste", textarea, counter karakter, CTA | teks sumber dipertahankan |
| O2 | tempel teks fixture → halaman periksa: kartu item, total = jumlah server, CTA "Konfirmasi & Simpan Pesanan" → DRAFT tersimpan | TIDAK ada angka "%" akurasi di UI (anti-karangan) |
| O3 | stepper ± di kartu item mengubah total via `money.ts` (label subtotal berubah) | qty 0 ditolak |
| O4 | `/orders`: pencarian + tab lane + jumlah tampil (fitur 1 Des utuh) | LESSONS #81 |
| O5 | kartu: badge status + micro-card "DP masuk"/"Sisa" + tombol aksi utama = nextAction | badge pembayaran ≠ langkah kerja |
| O6 | sticky bottom: "Pesanan manual" → `/orders/new`, "Smart Paste" → `/paste` | tanpa route baru |
| O7 | `/orders/:id`: stepper 5 langkah + langkah aktif sesuai status; DRAFT tanpa stepper | LANGKAH_UI |
| O8 | kartu pelanggan: "Chat WA" (`wa.me`) + "Telepon" (`tel:`) + salin alamat | TANPA teks "order ke-N" (anti-FITUR-BARU) |
| O9 | daftar item: thumbnail/alt + "sisa stok" tampil dari SELECT | tanpa fetch tambahan |
| O10 | audit pembayaran riwayat tampil + **TIDAK mengandung** "Divalidasi oleh", "#TRX", "Promo Diskon" (guard anti-FITUR-BARU); sticky detail "Tagih WA" + "Catat pelunasan" muncul dan batal TIDAK menulis apa pun | HARD-RULES (uang hanya `record_payment`) |

RED proof smoke: CEK O5/O7/O10 GAGAL di bundle lama (elemen belum ada) — dibuktikan
sebelum poles layar; O2/O3/O4/G1 regressi wajib tetap HIJAU di bundle lama.

## 5. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Suci (kode+test) | 1 penulis (GLM serial) | `apps/web/src/lib/{uang-ringkas,order-stitch-mapping,qty-stepper}*(+test)`, `paste.tsx`, `paste-confirm.tsx`, `orders.tsx`, `orders-detail.tsx`, `tests/order-stitch-smoke.spec.ts` | SERIAL | RED→HIJAU per task |
| Aman (evidence/docs) | 1 penulis (setelah suci per task) | `docs/evidence/ui-stitch-order/**`, AGENTS/LESSONS/REVIEW/ROADMAP/plan | paralel-setelah-commit | tag #75 |
| DILARANG | — | migrasi `packages/supabase/**`, `types/db.ts`, `worker/**`, `nav-items.ts`, `vite.config.ts`, `wa-update.ts` (hanya konsumsi), parser `apps/worker/src/services/parser/**` | — | stop condition |

## 6. Test pendukung / penjaga

- Negatif (anti-FITUR-BARU): smoke O2 (tanpa %), O8 (tanpa "order ke-N"), O10
  (tanpa "Divalidasi oleh"/"#TRX"/"Promo") — guard teks absen, bukan fitur.
- Anti-regresi: `order-presentation.test.ts` TIDAK boleh berubah (32 test existing
  tetap hijau); smoke O4 menuntut pencarian+tab+progres; G1 shell tetap 18.
- Edge: `uang-ringkas` string BIGINT + throw negatif; `qty-stepper` bawah 0;
  DRAFT/BATAL tanpa stepper; COD (sisa=0) lewati langkah pelunasan.

## 7. Definition of Done

- [x] Vitest **≥372** (358 + 14; angka final dicatat AGENTS + LESSONS saat hijau)
- [x] pgTAP tetap **678** (CI "up to date", nol migrasi)
- [x] RED terbukti dulu untuk 14 unit + smoke CEK baru (artefak tersimpan)
- [x] Lint/typecheck/build + `check:mojibake` hijau; satu task = satu commit
- [x] Smoke order-stitch 10/10 staging + regresi (g1/beranda/katalog/ui-quickwins) hijau
- [x] Screenshot BEFORE/AFTER 3 layar × (desktop + HP) di evidence
- [x] Verify manual 5 menit di HP (alur: paste → konfirmasi → daftar → detail → sticky) — founder, staging/produksi ≤24 jam; hasil ke evidence
- [x] Review `/ecc-review` MERGE (rules 00–03 + HARD-RULES)
- [x] Produksi: CI + approval + smoke + tag `ui-stitch-order-production-v1` sebelum docs
- [x] Status AGENTS + LESSONS + ROADMAP backlog diperbarui

## 8. Risiko & mitigasi & rollback

| Risiko | Mitigasi |
|---|---|
| Poles meregres fitur UX 1 Des (cari/tab/progres/badge) | `order-presentation.test.ts` beku; smoke O4; review diff per layar |
| Angka mengarang (akurasi %, target omzet, estimasi hari) | banner pakai data draft (jumlah cocok/periksa); unit guard; smoke O2 |
| SELECT tambahan dianggap pelanggaran §0.3 | ACC khusus di GATE PLAN (butir D); baca-only, tanpa RPC/fungsi |
| Mojibake PowerShell (LESSONS #84/#86) | edit tool + node saja; `check:mojibake` di CI |
| Modal sticky memicu tulis ganda | tombol sekunder non-destruktif; batal = tutup; submit satu kali via handler existing |
| Batas Cloudflare pada smoke HP | desktop bukti utama; HP dengan jeda (LESSONS #97); manual founder |
| `orders-new` tampak jomplang setelah poles | DILARANG improvisasi; catat item B untuk putusan founder |
| Rollback | revert commit UI per layar; DB nol perubahan; bundle versi sebelumnya sebagai baseline |

## 9. Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **6 Des — pairing commit test+implementasi**: task 2+3 (dan analog 4+5, 6+7)
  digabung dalam satu commit per pasangan agar `main` tetap hijau (HARD-RULES:
  suite hijau = syarat commit). Bukti RED tetap direkam sebagai artefak
  `docs/evidence/ui-stitch-order/red-*.txt` sebelum implementasi.
- **6 Des — stepper detail = reuse `tahapanBuyer` kanonik** (5 tahap sudah
  dipakai daftar order sejak LESSONS #81). Langkah Stitch "DP Masuk/Pelunasan/
  Kemas" TIDAK dijadikan langkah baru (ruling: tanpa label/status baru); semuanya
  sudah termodelkan sebagai detail tahap "Pembayaran" (Sisa/Lunas) + "Siap
  dikirim". Fixture test dikoreksi ke label kanonik; jumlah test tetap 5.
- **6 Des — sisa stok via `v_stock_balance`** (ACC founder saat EXECUTE): saldo
  bukan kolom `products`; memakai view existing M5 (SELECT-only, RLS owner).
  Thumbnail via embedded `products(foto_paths)`; alamat pelanggan via kolom
  `customers.alamat` (tabel sudah di-query). Nol RPC/DDL/write path.
- **6 Des — sticky bottom bar Stitch TIDAK diadopsi** di daftar/detail: AppShell
  (G1) sudah punya bottom-nav fixed + `pb-24`; sticky bar akan bertabrakan dan
  menduplikasi aksi. Aksi utama tetap Next Best Action di kartu/detail (ruling
  STITCH-DESIGN: ikuti shell existing). **Klarifikasi (ACC produksi #4)**: yang
  ditolak = bottom NAV ala Stitch (LESSONS #88); sticky CTA per layar juga tidak
  dipakai karena tabrakan `pb-24` — aksi tetap terlihat (O6 CTA "Order baru",
  O10 "Tagih via WA"/"Cetak nota").
- **7 Des — smoke 10 → 15 assert (additif, O1–O10 beku utuh)**: O2c pemisahan
  assert simpan dari O2 (isolasi kegagalan); O3b edge negatif DP > total (bug
  nyata ditemukan smoke staging — RED `red-dp-melebihi-total.txt`); O7a DRAFT
  tanpa stepper (matrix #11 dipindah ke smoke); O7c viewport HP 390px (bukti
  DoD HP); O6 CTA "Order baru" (pengganti sticky O6 asli yang ditolak). Pemetaan
  di `docs/evidence/ui-stitch-order/retest-results.json` + REVIEW.
- **7 Des — cleanup**: subscriptions TEST dihapus (204 staging+produksi); auth
  user/business TEST **ditahan FK `journal_entries` RESTRICT by design**
  (HARD-RULES #1 — jurnal tidak pernah dihapus; tanpa PII). Bukti
  `docs/evidence/ui-stitch-order/cleanup.txt`.

## 10. BACKLOG (temuan sesi ini di luar scope — TIDAK dikerjakan di cycle ini)

- **C (paska-launch, desain SSoT sudah disimpan)**: layar "Pesanan Sukses &
  Delivered" (timer auto-selesai 24 jam, POD geotagged, komplain, voucher);
  layar "Konfirmasi Selesai & Update Keuangan" (target omzet, minta ulasan; kartu
  dampak kas/piutang = kandidat G6); layar "Pustaka Template WhatsApp" (template
  kustom + voucher + mitra; template per-status SUDAH ada di `wa-update.ts`);
  "Rating & Ulasan" (tanpa sumber data — pola keputusan 20 Nov).
- **C**: kolom `payments.dibuat_oleh` untuk "Divalidasi oleh" (gabung Track B
  enforcement 0022).
- **C**: printer termal struk 80 mm (ruling: cetak = print browser saja cycle ini).
- **B**: `orders-new` jomplang check (putusan founder dari before/after poles).
- **B**: badge notif bell dengan jumlah (butuh sumber data notifikasi — bukan scope).
