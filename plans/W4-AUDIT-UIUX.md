# W4-AUDIT-UIUX — Audit UI/UX Global vs Stitch (docs-only)

> dibuat oleh /ecc-plan pada 1 Des 2026 · status: DRAFT
> ACC PREP: founder 1 Des 2026 (scope dibekukan di bagian "Keputusan founder").

## Tujuan sesi

Sesi **keputusan, bukan pekerjaan**: setelah sesi selesai **tidak ada kode yang berubah**
(bundle produksi/staging dan angka kanonik tetap: pgTAP `Files=18, Tests=557`, Vitest 247,
produksi `index-liqlkr5K.js`). Artefak yang jadi:

1. `plans/W4-AUDIT-UIUX.md` (file ini) — **inventaris penuh**: 28 route + 1 wildcard ↔
   10 layar Stitch ↔ status (`sesuai` / `parsel` / `belum-dibuat` / `status-saja` / `n-a`)
   + **bukti file/baris** per baris gap.
2. `docs/UI-UX.md` **§11 baru** — artefak final tahan waktu: gap list **berklasifikasi**
   (wajib-sebelum-pilot vs pasca-launch) + estimasi **kecil/sedang/besar** + slot
   "Quick wins terpilih — keputusan founder" (diisi founder setelah sesi, bukan di sini).
   Tabel 28 route **tidak diduplikasi** ke §11.
3. Laporan penutup menyajikan **daftar quick wins KANDIDAT**; pemilihan quick wins =
   keputusan founder setelah gap list jadi (di luar sesi audit).

## Keputusan founder (mengikat, dari ACC PREP)

- admin-parser/halaman internal: **inventaris lengkap** (semua route di `routes/*.tsx`)
  tapi **status-saja** (tanpa usulan gap). Layar user-facing seller/buyer: **audit penuh**.
- **Onboarding M1 user-facing WAJIB masuk audit penuh** (terkena pilot 17 Des).
- **M9**: hanya penanda posisi (0 layar terpasang, menunggu ADR-12/W4 sisa waktu).
- Klaim `parsel` **wajib membuka file** (bukan grep saja); status wajib untuk **SEMUA route**.
- Klasifikasi "wajib-sebelum-pilot" **konservatif**: hanya **navigasi global**
  (AppShell/bottom-nav/sidebar) + **layar utama seller**; sisanya pasca-launch.
- Stop condition: menyentuh `apps/web`/`packages/*` = pelanggaran scope; temuan yang
  membalik keputusan lama STITCH-DESIGN (angka stok, rating, keranjang) atau menyentuh
  SSoT/ADR = **BERHENTI, lapor, minta ACC**; gap halaman publik `/t/:token` tunduk
  rules/00 §13/§14.

### Amend ACC PLAN (1 Des 2026 — 3 binding, tanpa gate baru)

1. **Halaman internal/admin = status saja, TANPA usulan gap** (agar §11 tidak tercemar
   gap yang tidak relevan pilot). Route internal/admin yang ternyata tidak punya entri
   di `apps/web/src/routes/*.tsx` (murni RPC/Worker) otomatis **keluar cakupan**.
2. **Taksonomi status wajib punya opsi `di luar referensi Stitch`** — 10 layar Stitch ≠
   29 entri; route tanpa padanan (auth, sub-halaman, wildcard) TIDAK dipaksa dicocokkan.
   Gap untuk entri semacam ini hanya dicatat bila menyentuh navigasi/konsistensi krusial
   (sudah diikat klasifikasi konservatif).
3. **Peta file → path wajib tampil** di tabel inventaris (24 file ↔ 29 entri) supaya
   setiap status bisa diverifikasi balik ke file sumbernya.

> DoD yang bisa lolos diam-diam diberi A-check eksplisit: A13 (diff hanya plans/docs),
> A14 (§11 tanpa duplikasi tabel route), A15 (mojibake/BOM 0).

## Konteks yang dibaca

- [x] AGENTS.md (PROSES WAJIB + status M8 v3) · [x] sop/HARD-RULES.md (6 butir)
- [x] LESSONS-LEARNED #50–#84 (khusus #84 encoding, #71/#75 tag-before-docs, #40 SW cache)
- [x] plans/TEMPLATE-PLAN.md + plans/README.md · plan aktif W4-M8-SISA (MERGE)
- [x] docs/STITCH-DESIGN.md (peta layar + divergensi mengikat + gap lama)
- [x] docs/UI-UX.md §1–§10 (§3 navigasi; §4 alur seller; §8 M8; §9 M9; §10 sumber Stitch)
- [x] docs/ROADMAP.md (W4 + pilot 17 Des + DoD launch)
- [x] rules/00-iron-rules.md (#1 scope freeze; #10 sesi; #12 SSoT; #13/#14 halaman publik)
- N/A: docs/DATA-MODEL.md · API-CONTRACTS.md · ACCOUNTING-RULES.md — **tanpa DB/RPC/endpoint/keuangan**.
- [x] sop/SWARM-DISCIPLINE.md (disiplin penulis tunggal tetap berlaku untuk docs)

## Objek audit (bahan — status diisi saat eksekusi, bukan sekarang)

**Route aktual (sumber `apps/web/src/main.tsx:37-239`, 24 file `routes/*.tsx`):**

| # | Path | File |
|---|---|---|
| 1 | `/` (index) | home.tsx |
| 2 | `/auth/login` | auth.tsx |
| 3 | `/auth/register` | auth.tsx |
| 4 | `/auth/callback` | auth-callback.tsx |
| 5 | `/onboarding` | onboarding.tsx |
| 6 | `/admin/parser` | admin-parser.tsx |
| 7 | `/share` | share.tsx |
| 8 | `/tes-smart-paste` | paste.tsx |
| 9 | `/paste` | paste.tsx |
| 10 | `/paste/confirm` | paste-confirm.tsx |
| 11 | `/orders` | orders.tsx |
| 12 | `/orders/new` | orders-new.tsx |
| 13 | `/orders/:id` | orders-detail.tsx |
| 14 | `/products` | products.tsx |
| 15 | `/products/new` | product-form.tsx |
| 16 | `/products/:id/edit` | product-form.tsx |
| 17 | `/customers` | customers.tsx |
| 18 | `/customers/:id` | customers-detail.tsx |
| 19 | `/stock` | stock.tsx |
| 20 | `/stock/adjust` | stock-adjust.tsx |
| 21 | `/reports/daily` | reports-daily.tsx |
| 22 | `/reports/pnl` | reports-pnl.tsx |
| 23 | `/reports/cashflow` | reports-cashflow.tsx |
| 24 | `/reports/receivables` | reports-receivables.tsx |
| 25 | `/settings` | settings.tsx |
| 26 | `/t/:token` | transaction.tsx |
| 27 | `/privasi` | legal.tsx |
| 28 | `/syarat` | legal.tsx |
| 29 | `*` (404) | di main.tsx |

**Layar Stitch (`design/stitch/<layar>/code.html` + brief `ringkas_operasional_umkm/DESIGN.md`):**
beranda_operasional · kelola_pesanan · smart_paste_whatsapp · detail_order_pembayaran ·
keuangan_sederhana · catat_uang_keluar · produk_stok · pengaturan_usaha ·
pelacakan_pesanan_pembeli · katalog_produk_publik.

**Fakta awal yang sudah terverifikasi (baris awal inventaris):**
- Navigasi global: grep `Sidebar|AppShell|BottomNav|md:hidden` di `apps/web/src` = **0**;
  `components/` hanya primitif shadcn + `laporan-shell.tsx` + `stock-history-drawer.tsx`;
  navigasi hari ini = tautan per-halaman (mis. `home.tsx:121-207`). UI-UX §3 (bottom-nav
  5 tujuan + sidebar desktop) **terdefinisi, belum terealisasi**.

**Taksonomi status (dipakai di tabel inventaris):**

| Status | Arti |
|---|---|
| `sesuai` | Komposisi/elemen kunci sama dengan layar Stitch rujukan |
| `parsel` | Ada elemen inti tetapi berbeda dari Stitch (gap dicatat berbukti) |
| `belum-dibuat` | Layar Stitch ada, halaman kit belum ada |
| `status-saja` | Halaman internal/admin: hanya status, TANPA usulan gap |
| `di luar referensi Stitch` | Route tanpa padanan layar Stitch (auth, sub-halaman, wildcard): tidak dipaksa dicocokkan; gap hanya bila menyentuh navigasi/konsistensi krusial |
| `n-a` | Entri non-UI (wildcard 404) |

**Peta file → path (24 file ↔ 29 entri; binding 3):**

| File | Path yang didefinisikan |
|---|---|
| home.tsx | `/` |
| auth.tsx | `/auth/login`, `/auth/register` |
| auth-callback.tsx | `/auth/callback` |
| onboarding.tsx | `/onboarding` |
| admin-parser.tsx | `/admin/parser` (status-saja) |
| share.tsx | `/share` |
| paste.tsx | `/tes-smart-paste`, `/paste` |
| paste-confirm.tsx | `/paste/confirm` |
| orders.tsx | `/orders` |
| orders-new.tsx | `/orders/new` |
| orders-detail.tsx | `/orders/:id` |
| products.tsx | `/products` |
| product-form.tsx | `/products/new`, `/products/:id/edit` |
| customers.tsx | `/customers` |
| customers-detail.tsx | `/customers/:id` |
| stock.tsx | `/stock` |
| stock-adjust.tsx | `/stock/adjust` |
| reports-daily.tsx | `/reports/daily` |
| reports-pnl.tsx | `/reports/pnl` |
| reports-cashflow.tsx | `/reports/cashflow` |
| reports-receivables.tsx | `/reports/receivables` |
| settings.tsx | `/settings` |
| transaction.tsx | `/t/:token` |
| legal.tsx | `/privasi`, `/syarat` |
| main.tsx (bukan `routes/`) | `*` (404) — `n-a` |

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 1 | **Buka & baca setiap route** (24 file) + catat struktur halaman (header/nav/CTA/empty state); klaim `parsel` wajib hasil membuka file | riset | `apps/web/src/routes/*.tsx` (baca; TANPA tulis) | [ ] |
| 2 | **Cocokkan ke layar Stitch** per halaman (komposisi, CTA utama, chip status, bottom-nav) menggunakan STITCH-DESIGN §peta + divergensi yang mengikat | riset | `design/stitch/*/code.html` (baca) | [ ] |
| 3 | **Tulis status SEMUA 29 entri route** di tabel inventaris (file ini): `sesuai`/`parsel`/`belum-dibuat`/`status-saja`/`n-a` + **bukti file:baris** | docs | `plans/W4-AUDIT-UIUX.md` | [ ] |
| 4 | **Tulis gap berbukti** (file:baris; satu gap = satu baris; tanpa solusi implementasi) | docs | `plans/W4-AUDIT-UIUX.md` | [ ] |
| 5 | **Klasifikasi konservatif**: wajib-sebelum-pilot = navigasi global + layar utama seller SAJA; sisanya pasca-launch; gap publik tunduk rules/00 §13/§14 | docs | `plans/W4-AUDIT-UIUX.md` | [ ] |
| 6 | **Estimasi kecil/sedang/besar** per gap (tanpa membuka pekerjaan) | docs | `plans/W4-AUDIT-UIUX.md` | [ ] |
| 7 | **Tulis `docs/UI-UX.md` §11** (gap list final + estimasi + slot quick wins founder; tanpa duplikasi tabel route) | docs | `docs/UI-UX.md` | [ ] |
| 8 | **Verifikasi LESSONS #84**: grep mojibake (`â€|â†`) = 0 + BOM = 0 untuk semua file yang disentuh; commit kecil per task; push; CI docs hijau | ops | — | [ ] |
| 9 | **Laporan penutup**: hasil vs DoD, bukti, deviasi, daftar quick wins KANDIDAT (bukan terpilih), AGENTS/LESSONS diperbarui | docs | AGENTS.md, LESSONS-LEARNED.md | [ ] |

Urutan beku sesuai keputusan founder: **baca route → cocokkan Stitch → tulis status →
tulis gap berbukti → klasifikasi → estimasi**; tidak ada task "menyiapkan implementasi".

## Bukti audit matrix (pengganti golden test — WAJIB, ditetapkan di fase PLAN)

> Sesi docs-only: tidak ada test kode. "Fixture" = dokumen; "RED proof" = cara membuktikan
> bahwa status/gap saya SALAH (klaim harus falsifiable).

| # | Cek | Fixture (sumber dokumen) | Assert | Bukti salah (RED-equivalent) | File |
|---|---|---|---|---|---|
| A1 | Navigasi global | UI-UX §3 + STITCH-DESIGN (bottom nav 5 tujuan; sidebar desktop) | TIDAK ada AppShell/bottom-nav/sidebar di kode; navigasi = tautan per-halaman | Grep menemukan implementasi nav global → status berubah; jika tidak, gap "nav belum terealisasi" sah | grep `apps/web/src` + `components/` |
| A2 | Beranda seller | beranda_operasional + UI-UX §4 | status home.tsx vs layar (CTA Paste menonjol, "Perlu Ditangani", aktivitas) | Membuka file menunjukkan struktur sudah cocok → `sesuai`, bukan gap | home.tsx + stitch/beranda_operasional/code.html |
| A3 | Daftar pesanan | kelola_pesanan + UI-UX §4.1 | 4 lane + pencarian + badge + progres (v3, 1 Des) | Buka file: elemen hilang → gap | orders.tsx |
| A4 | Smart Paste | smart_paste_whatsapp + rules/02 | textarea + penanda Cocok/Periksa; teks sumber dipertahankan | Buka paste.tsx/paste-confirm.tsx/share.tsx | paste.tsx, paste-confirm.tsx, share.tsx |
| A5 | Detail order & pembayaran | detail_order_pembayaran + UI-UX §4/§8.5 | Next Best Action + konfirmasi bayar + kirim (form kurir) + share sheet | Buka orders-detail.tsx | orders-detail.tsx |
| A6 | Keuangan/laporan | keuangan_sederhana + UI-UX §4 (laporan) | dashboard 4 angka + 4 route laporan + CSV/print | Buka reports-*.tsx; catatan: `catat_uang_keluar` = layar P1 yang BELUM punya layar terpasang | reports-*.tsx |
| A7 | Produk & stok | produk_stok + UI-UX §4 | daftar + form + stok + status teks | Buka products.tsx/product-form.tsx/stock*.tsx | products.tsx, product-form.tsx, stock.tsx, stock-adjust.tsx |
| A8 | Pengaturan | pengaturan_usaha | identitas toko + rekening (T10) | Buka settings.tsx | settings.tsx |
| A9 | Halaman pembeli | pelacakan_pesanan_pembeli + UI-UX §8 + rules/00 §13 | stepper 5 tahap + satu-ketukan + salin rekening + masking; TANPA PII | Buka transaction.tsx; gap apapun TETAP tunduk §13 (dilarang menambah telepon/alamat/HPP) | transaction.tsx |
| A10 | Onboarding M1 | UI-UX §4 (onboarding) + DoD launch #9 | 3 langkah user-facing terealisasi? | Buka onboarding.tsx | onboarding.tsx |
| A11 | Katalog M9 | katalog_produk_publik + rules/00 §14 | **0 layar terpasang** — penanda posisi saja (ADR-12) | Membuat tabel/route katalog = pelanggaran scope | — |
| A12 | Semua route berstatus | — | 29/29 entri punya status + bukti; TANPA "kira-kira oke" | Satu route tanpa status = DoD gagal | tabel inventaris |
| A13 | Scope tidak bocor | ACC PREP (docs-only) | `git diff` sesi hanya `plans/`, `docs/`, `AGENTS.md`, `LESSONS-LEARNED.md` | Ada diff di `apps/`/`packages/` = pelanggaran → stop | `git status`/`git diff --stat` |
| A14 | §11 tanpa duplikasi | ACC PLAN binding (tanpa duplikasi tabel route) | §11 memuat gap+estimasi+slot quick wins; TIDAK memuat tabel 29 entri | Tabel route muncul di §11 = DoD gagal | `docs/UI-UX.md` §11 |
| A15 | Encoding bersih | LESSONS #84 | grep `â€|â†` = 0 dan BOM = 0 pada file yang disentuh | 1 match/BOM = revert & re-apply | file yang disentuh |

> Divergensi yang TIDAK boleh dibalik (STITCH-DESIGN mengikat): tanpa angka stok di katalog,
> tanpa rating, keranjang WA hanya Fase 1, timeline buyer = 9 langkah kit (Stitch subset),
> ikon Lucide. Audit mencatat gap, bukan mengubah keputusan.

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| D1 — plan & inventaris | GLM-5.3-Flash (penulis tunggal) | `plans/W4-AUDIT-UIUX.md` | serial | status 29/29 + bukti |
| D2 — docs final | GLM-5.3-Flash (penulis tunggal) | `docs/UI-UX.md` §11 | serial, SETELAH D1 | gap berklasifikasi + estimasi |
| D3 — penutup | GLM-5.3-Flash | AGENTS.md, LESSONS-LEARNED.md | serial, SETELAH D2 | CI hijau + #84 verified |
| R — riset | (same) | **tidak menulis apa pun di `apps/`/`packages/`** | boleh paralel dengan penulisan | bukti file:baris |

> Tidak ada lane kode. Migrasi/RPC/jurnal/RLS/uang: TIDAK DISENTUH.

## Test pendukung

- Negatif scope: `git diff` tidak boleh menyentuh `apps/web/`, `apps/worker/`, `packages/`.
- Negatif encoding: grep `â€|â†` = 0 + BOM 0 di file yang disentuh (LESSONS #84).
- Edge: rute tanpa file (wildcard `*`), file multi-route (auth.tsx, paste.tsx,
  product-form.tsx, legal.tsx) dicatat eksplisit agar 29 entri ↔ 24 file konsisten.

## Definition of Done

- [ ] Inventaris 29/29 entri route berstatus + bukti file:baris (A12).
- [ ] Setiap klaim `parsel` dibuktikan dengan file yang DIBUKA (bukan grep).
- [ ] `docs/UI-UX.md` §11 tersimpan: gap berklasifikasi + estimasi + slot quick wins.
- [ ] Klasifikasi konservatif: ≤ (navigasi + layar utama seller) masuk wajib-sebelum-pilot.
- [ ] Tanpa perubahan kode: `git diff` hanya plans/ + docs/ + AGENTS/LESSONS.
- [ ] Verifikasi LESSONS #84 (grep mojibake 0 + BOM 0) dicantumkan di laporan.
- [ ] Commit kecil per task (`Docs:`/`Plan:`), CI docs hijau; provenance = CI run id.
- [ ] Review `/ecc-review` MERGE.
- [ ] Laporan menyajikan daftar quick wins KANDIDAT (pemilihan = founder, di luar sesi).
- [ ] Angka kanonik tidak berubah: pgTAP 557 · Vitest 247.
- [ ] Status AGENTS + LESSONS diperbarui.

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Scope creep — audit jadi eksekusi kode | Stop condition tegas: menyentuh `apps/web`/`packages/*` = pelanggaran; bug UI dicatat, bukan diperbaiki |
| Membalik keputusan lama (angka stok/rating/keranjang) | BERHENTI + lapor + minta ACC; STITCH-DESIGN "Divergensi" adalah tembok |
| Overcommit window 18 hari | Klasifikasi konservatif; wajib-sebelum-pilot hanya navigasi + layar utama seller |
| Audit dangkal (kira-kira oke) | A12: 29/29 status + bukti file dibuka; review menolak baris tanpa bukti |
| Korupsi encoding (LESSONS #84) | Edit tool saja; grep mojibake 0 + BOM 0 sebelum commit |
| Menyentuh SSoT/ADR | Dilarang; temuan sekalipun diarahkan ke UI-UX §11; perubahan SSoT = lapor |
| Waktu | 1 sesi; hasil = daftar keputusan, bukan pekerjaan |

**Rollback:** `git revert` commit docs (tanpa deploy; produksi/staging tidak tersentuh).

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- —

## BACKLOG (temuan sesi ini yang di luar scope)

- —
