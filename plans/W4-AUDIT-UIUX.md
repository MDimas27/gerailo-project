# W4-AUDIT-UIUX — Audit UI/UX Global vs Stitch (docs-only)

> dibuat oleh /ecc-plan pada 1 Des 2026 · status: SELESAI (1 Des 2026 — docs-only, tanpa perubahan kode)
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

## Inventaris & status (hasil Task 3 — 29/29 entri, bukti file dibuka)

| # | Path | Status | Bukti (file:baris) | Catatan |
|---|---|---|---|---|
| 1 | `/` | `parsel` | `home.tsx:87-213` | Ringkasan 4 angka + 4 link laporan + checklist; TIDAK ada hero sapaan, "Perlu Ditangani", aktivitas, nav global; mojibake `Â·`/`â†’` (`home.tsx:96,122`) |
| 2 | `/auth/login` | `di luar referensi Stitch` | `auth.tsx:104-212` | Form email+kode; tanpa padanan Stitch; konsisten token |
| 3 | `/auth/register` | `di luar referensi Stitch` | `auth.tsx:102` | Sama (mode daftar) |
| 4 | `/auth/callback` | `di luar referensi Stitch` | `auth-callback.tsx:63-93` | Halaman proses tautan; internal |
| 5 | `/onboarding` | `parsel` | `onboarding.tsx:239-761` | 3 langkah + 1 opsional (2.5); progress bar langkah 3 tetap `w-1/3` (`:624`); step 3 pakai Material Symbols + gambar Google (`:652,689`) ≠ keputusan Lucide |
| 6 | `/admin/parser` | `status-saja` | `admin-parser.tsx:19-120` | Internal; 6 kartu metrik; TANPA usulan gap (binding 1) |
| 7 | `/share` | `parsel` | `share.tsx:42-86` | Textarea + tempel clipboard + Baca pesanan; tanpa penanda Cocok/Periksa (ada di `/paste`); tanpa nav |
| 8 | `/tes-smart-paste` | `parsel` | `paste.tsx:156-200` | Alias `/paste`; struktur cocok smart_paste (Baca pesanan + Coba AI + penanda) |
| 9 | `/paste` | `parsel` | `paste.tsx:156-200` | Sama; beda dari Stitch: tanpa header toko/nav, lebar `max-w-3xl` |
| 10 | `/paste/confirm` | `di luar referensi Stitch` | `paste-confirm.tsx:135-200` | Form konfirmasi (tidak ada di Stitch); gaya konsisten |
| 11 | `/orders` | `parsel` | `orders.tsx:144-200` | 4 lane + jumlah + cari + badge + progres (v3); header kita "← Beranda", Stitch pakai nama toko + chip "Buka" + notifikasi |
| 12 | `/orders/new` | `di luar referensi Stitch` | `orders-new.tsx:146-219` | Form manual (gap resmi di STITCH-DESIGN §Gap) |
| 13 | `/orders/:id` | `parsel` | `orders-detail.tsx:588-705` | Item/total/sisa + riwayat + Next Best Action; Stitch header back+share kanan atas |
| 14 | `/products` | `parsel` | `products.tsx:108-200` | Judul sama dengan Stitch ("Katalog & Stok Produk"); statistik + cari + arsip; tanpa nav; kartu tanpa foto (Stitch ada foto) |
| 15 | `/products/new` | `di luar referensi Stitch` | `product-form.tsx:63-160` | Form (tidak didesain Stitch) |
| 16 | `/products/:id/edit` | `di luar referensi Stitch` | `product-form.tsx:91-109` | Sama (mode edit) |
| 17 | `/customers` | `di luar referensi Stitch` | `customers.tsx:79-120` | Gap resmi STITCH-DESIGN (pelanggan belum didesain) |
| 18 | `/customers/:id` | `di luar referensi Stitch` | `customers-detail.tsx:46-110` | Sama |
| 19 | `/stock` | `parsel` | `stock.tsx:40-129` | Stitch `produk_stok` menggabung katalog+stok; kit memisah `/products` + `/stock` (+HPP/T8) |
| 20 | `/stock/adjust` | `di luar referensi Stitch` | `stock-adjust.tsx:30-120` | Form penyesuaian |
| 21 | `/reports/daily` | `parsel` | `reports-daily.tsx:30-78` | Tabel rekap + CSV; Stitch `keuangan_sederhana` = layar keuangan tunggal (saldo/masuk-keluar/tagihan/ekspor) |
| 22 | `/reports/pnl` | `parsel` | `reports-pnl.tsx:24-58` | Tabel laba rugi |
| 23 | `/reports/cashflow` | `parsel` | `reports-cashflow.tsx:33-77` | Tabel arus kas |
| 24 | `/reports/receivables` | `parsel` | `reports-receivables.tsx:48-96` | Piutang & UMP terpisah (keputusan akuntansi) |
| 25 | `/settings` | `parsel` | `settings.tsx:29-67` | Hanya identitas toko + rekening (M8 T10); Stitch `pengaturan_usaha` mencakup profil/preferensi; edit profil usaha = backlog M1 |
| 26 | `/t/:token` | `parsel` | `transaction.tsx:132-251` | Stepper 5 tahap + satu-ketukan + salin rekening + masking + print/PDF; melampaui Stitch (P1) |
| 27 | `/privasi` | `di luar referensi Stitch` | `legal.tsx:10-23` | Placeholder "Dokumen lengkap akan tayang sebelum peluncuran" (`:17-20`) → risiko DoD launch #8, dicatat bukan gap UI |
| 28 | `/syarat` | `di luar referensi Stitch` | `legal.tsx:10-23` | Sama |
| 29 | `*` (404) | `n-a` | `legal.tsx:25-36` | Non-UI (halaman error) |

## Gap berbukti (hasil Task 4)

| ID | Gap | Bukti | Klasifikasi (Task 5) | Estimasi (Task 6) |
|---|---|---|---|---|
| G1 | **Navigasi global belum ada**: tidak ada AppShell/bottom-nav 5 tujuan/sidebar desktop; tiap halaman punya tautan "← Beranda" manual (8 file) | grep `Sidebar\|AppShell\|BottomNav\|md:hidden` = 0; `home.tsx:121-207`; **6/10** layar Stitch memakai nav bawah 5 tujuan (`<nav fixed bottom-0>` + `data-path`), 3 layar sisanya sub-halaman ber-header kembali, 9/10 punya elemen `fixed bottom-0` (sebagian bar aksi, bukan nav) | **wajib-sebelum-pilot** | sedang |
| G2 | **Beranda seller** belum mengikuti `beranda_operasional`: tanpa hero sapaan, tanpa "Perlu Ditangani", tanpa aktivitas; berisi checklist onboarding | `home.tsx:87-213` vs `beranda_operasional/code.html:20` (h1 sapaan) | **wajib-sebelum-pilot** | sedang |
| G3 | Header layar tidak konsisten dengan Stitch (nama toko + chip "Buka" + notifikasi + avatar) | `home.tsx:89-109` (label "Beranda" + tombol "Keluar"); `orders.tsx:146-163`; Stitch header (`beranda_operasional/code.html:9`) | pasca-launch | kecil |
| G4 | Mojibake tampil ke pengguna: `Â·` (pemisah) dan `â†’` (panah) — **5 baris / 3 file** | `home.tsx:96,122`, `customers-detail.tsx:138,283`, `orders-new.tsx:225` | pasca-launch | kecil |
| G5 | Onboarding langkah 3: progress bar tetap 1/3, ikon Material Symbols + gambar Google (bukan Lucide), demo hardcoded | `onboarding.tsx:624`, `:652`, `:689`, `:205-229` | pasca-launch | kecil |
| G6 | Tidak ada layar "Keuangan Usaha" tunggal (saldo, uang masuk/keluar, tagihan, ekspor) seperti `keuangan_sederhana`; fungsi tersebar di Beranda + 4 tabel laporan | `reports-daily.tsx:30-78` dkk; Stitch `keuangan_sederhana/code.html:20` | pasca-launch | sedang |
| G7 | `produk_stok` Stitch menggabung katalog+stok dengan foto; kit memisah 2 layar dan kartu tanpa foto | `products.tsx:25-59`; `stock.tsx:40-129` | pasca-launch | kecil–sedang |
| G8 | Stitch punya layar `catat_uang_keluar` (pengeluaran P1); kit **belum punya** route/layar | tidak ada route di `apps/web/src/routes`; `design/stitch/catat_uang_keluar/code.html` | pasca-launch (belum-dibuat) | besar |
| G9 | Katalog M9 belum terpasang (layar Stitch ada) | 0 route `/toko/:slug`; `katalog_produk_publik/code.html` | pasca-launch (M9, ADR-12) | besar |
| G10 | `/settings` baru identitas toko+rekening; belum profil/preferensi seperti `pengaturan_usaha` | `settings.tsx:29-67`; backlog M1 (edit profil/pengaturan) | pasca-launch | sedang |
| G11 | Legal `/privasi` & `/syarat` masih placeholder | `legal.tsx:17-20` | **di luar UI** — jalur legal (DoD launch #8), dicatat untuk founder | — |

> Catatan konservatif: hanya **G1 + G2** masuk "wajib-sebelum-pilot" (navigasi + layar utama seller).
> Divergensi Stitch yang mengikat TIDAK dibalik (tanpa angka stok/rating; timeline 9 langkah kit).

## Quick wins KANDIDAT (belum dipilih — keputusan founder setelah membaca §11)

G4 (mojibake 2 baris) · G5 (progress bar + Lucide) · G3 (header konsisten) · G7 (foto kartu produk) —
semua estimasi kecil dan tidak menyentuh data/RPC.

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 1 | **Buka & baca setiap route** (24 file) + catat struktur halaman (header/nav/CTA/empty state); klaim `parsel` wajib hasil membuka file | riset | `apps/web/src/routes/*.tsx` (baca; TANPA tulis) | [x] |
| 2 | **Cocokkan ke layar Stitch** per halaman (komposisi, CTA utama, chip status, bottom-nav) menggunakan STITCH-DESIGN §peta + divergensi yang mengikat | riset | `design/stitch/*/code.html` (baca) | [x] |
| 3 | **Tulis status SEMUA 29 entri route** di tabel inventaris (file ini): `sesuai`/`parsel`/`belum-dibuat`/`status-saja`/`n-a` + **bukti file:baris** | docs | `plans/W4-AUDIT-UIUX.md` | [x] |
| 4 | **Tulis gap berbukti** (file:baris; satu gap = satu baris; tanpa solusi implementasi) | docs | `plans/W4-AUDIT-UIUX.md` | [x] |
| 5 | **Klasifikasi konservatif**: wajib-sebelum-pilot = navigasi global + layar utama seller SAJA; sisanya pasca-launch; gap publik tunduk rules/00 §13/§14 | docs | `plans/W4-AUDIT-UIUX.md` | [x] |
| 6 | **Estimasi kecil/sedang/besar** per gap (tanpa membuka pekerjaan) | docs | `plans/W4-AUDIT-UIUX.md` | [x] |
| 7 | **Tulis `docs/UI-UX.md` §11** (gap list final + estimasi + slot quick wins founder; tanpa duplikasi tabel route) | docs | `docs/UI-UX.md` | [x] |
| 8 | **Verifikasi LESSONS #84**: grep mojibake (`â€|â†`) = 0 + BOM = 0 untuk semua file yang disentuh; commit kecil per task; push; CI docs hijau | ops | — | [x] |
| 9 | **Laporan penutup**: hasil vs DoD, bukti, deviasi, daftar quick wins KANDIDAT (bukan terpilih), AGENTS/LESSONS diperbarui | docs | AGENTS.md, LESSONS-LEARNED.md | [x] |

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

- [x] Inventaris 29/29 entri route berstatus + bukti file:baris (A12).
- [x] Setiap klaim `parsel` dibuktikan dengan file yang DIBUKA (bukan grep).
- [x] `docs/UI-UX.md` §11 tersimpan: gap berklasifikasi + estimasi + slot quick wins.
- [x] Klasifikasi konservatif: ≤ (navigasi + layar utama seller) masuk wajib-sebelum-pilot.
- [x] Tanpa perubahan kode: `git diff` hanya plans/ + docs/ + AGENTS/LESSONS (A13).
- [x] Verifikasi LESSONS #84: mojibake 0 (kecuali baris dokumentasi guard) + BOM 0 (A15).
- [x] Commit kecil per task (`Docs:`/`Plan:`); CI `46560966648` hijau @ `fee4cc0` (provenance).
- [x] Review `/ecc-review` **MERGE** (1 Des 2026) — F1 (klaim 6/10 vs 7/10) diperbaiki; lihat bagian Review.
- [x] Laporan menyajikan daftar quick wins KANDIDAT (pemilihan = founder, di luar sesi).
- [x] Angka kanonik tidak berubah: pgTAP 557 · Vitest 247 (tanpa diff kode).
- [x] Status AGENTS + LESSONS diperbarui (#85).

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

- Foto kartu produk (G7) — ditunda founder pasca-launch.

## Review (ecc-review 1 Des 2026 — audit UI/UX, docs-only)

**Bukti:** diff sesi `dbc85be..HEAD` = **4 file** (`plans/W4-AUDIT-UIUX.md`, `docs/UI-UX.md`, `AGENTS.md`, `LESSONS-LEARNED.md`); `git diff --name-only` **tidak menyentuh** `apps/`, `packages/`, `docs/SSOT/`, `docs/STITCH-DESIGN.md`; CI `46560966648` @ `fee4cc0` + `46561360594` @ `33c30d5` hijau; kanonik tidak berubah (pgTAP 557 / Vitest 247).

**(a) Spot-check binding 3 (peta file→path):** `main.tsx` berisi **29** baris `path:`; `routes/*.tsx` = **24 file**; tabel peta = 24 baris file + 1 baris `main.tsx (bukan routes/)`; 4 file multi-path (auth 2, paste 2, product-form 2, legal 2) → 24 + 4 = 28 path + wildcard = **29 entri**. ✓

**(b) Verifikasi klaim G1–G2:** grep `Sidebar|AppShell|BottomNav|md:hidden` = **0** (ulang, benar); tautan "← Beranda"/"Kembali ke beranda" manual = **8 file** (`admin-parser:23`, `customers:84`, `legal:33`, `orders:149`, `paste-confirm:257`, `products:113`, `settings:63`, `stock:202`); G2: `home.tsx` tanpa hero sapaan/"Perlu Ditangani"/aktivitas, ada checklist `home.tsx:196` + mojibake `:96,122`. Distribusi status 29 entri: `parsel` 15 · `di luar referensi Stitch` 12 · `status-saja` 1 · `n-a` 1 · **`sesuai` 0** ✓ (klaim "0 halaman sesuai penuh" benar).

**(c) Kepatuhan STITCH-DESIGN/SSoT:** tidak ada diff di keduanya; §11 tidak membalik divergensi mengikat (angka stok/rating/keranjang/timeline 9 langkah); M9 tetap penanda posisi.

**Temuan:**

| # | Temuan | Bukti | Status |
|---|---|---|---|
| F1 | Klaim "**7/10** layar Stitch memakai bottom-nav" **salah** — sebenarnya **6/10** (beranda, kelola_pesanan, smart_paste, keuangan, produk_stok, catat_uang_keluar); 3 layar sisanya sub-halaman ber-header kembali; 9/10 hanya punya elemen `fixed bottom-0` (sebagian bar aksi) | hitung `data-path` per `code.html` | **FIXED** — dikoreksi di plan G1, `docs/UI-UX.md` §11 G1, dan LESSONS #85 (catatan koreksi review) |
| F2 | Peta file→path baru *implisit* di laporan penutup (binding 3 minta eksplisit) | tabel peta plan | Terverifikasi ✓ (a); tidak perlu ubah |
| F3 | Klasifikasi wajib-sebelum-pilot memuat tepat 2 gap (G1, G2) | tabel gap | Sesuai ACC ✓ |
| F4 | Pekan ini quick wins belum dipilih di artefak | §11.3 slot kosong | Sesuai kontrak (keputusan founder; ACC: G4+G3+G5, G7 ditunda) |

**Verdict: FIX (docs, non-kode) → MERGE (1 Des 2026)** — F1 diperbaiki; tidak ada pelanggaran scope/keputusan; §11 siap jadi fondasi slice G1.

