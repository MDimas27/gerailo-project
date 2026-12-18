# GERAILO

## Product, Business & Technical Blueprint

**Dokumen Induk — Single Source of Truth (SSoT)**

| Meta | Nilai |
| --- | --- |
| Versi | 2.9 |
| Tanggal | 19 Desember 2026 |
| Status | Baseline arah produk, bisnis, dan pengembangan (pra-rilis publik) |
| Platform utama | Progressive Web App (PWA) |
| Target pasar awal | Indonesia |
| Model bisnis | SaaS (Software as a Service) |
| Bahasa dokumen | Indonesia |

**Riwayat versi**

| Versi | Tanggal | Perubahan | Status |
| --- | --- | --- | --- |
| 1.0 | 30 November 2026 | Baseline awal blueprint induk: visi, dua mode operasional, halaman publik pelanggan, model data, arsitektur, roadmap, dan strategi bisnis | Baseline |
| 2.0 | 30 November 2026 | Pemantapan konsep: katalog digital (Shareable Business Catalog) disatukan sebagai bagian organik ekosistem produk — tahap pra-pesanan pada rantai nilai, halaman publik kedua, entitas data, target milestone, strategi akuisisi, metrik, dan keputusan final | Baseline baru |
| 2.1 | 30 November 2026 | Pemantapan dengan realita build: M1–M8 produksi; stack ADR-10 (Cloudflare Workers + Hono) menggantikan asumsi Edge Functions; URL publik `/t/{token}` dan `/toko/{slug}`; tulis publik staging-only; rules/00 §13–§14 naik ke §7.4; katalog = tampilan produk master M2 (ADR-12); Smart Paste = modul inti; jurnal double-entry immutable; narasi bisnis §1–4 dimatangkan; terminologi rilis (MVP publik vs backlog pengembangan berikutnya) | Baseline baru |
| 2.2 | 2 Desember 2026 | Keputusan post-audit UI: navigasi global G1 produksi (tag `g1-production-v1`); foto produk 1–3 + logo/deskripsi toko **adalah isi M9 Fase 1** (slice A "profil & identitas toko" + slice B katalog `/toko/{slug}`), termasuk `og:image` server-side untuk preview share WhatsApp; re-open gap audit G7 (foto kartu seller) ke window M9; upload dokumen/quotation **ditolak di MVP** (backlog pascalaunch — citra saja, bukan dokumen); laporan cetak formal **pascalaunch** (print CSS murni, nomor dokumen deterministik `{slug}-{periode}`, disclaimer bukan-audit) | Baseline baru |
| 2.2-r1 | 8 Desember 2026 | **Amendemen freeze (ACC founder 8 Des):** G8 "Catat Uang Keluar" diaktifkan sebagai cycle ber-DB `0024` (RPC `catat_pengeluaran` T9 lines via `post_journal` + `reversi_pengeluaran` koreksi; UI panel Keuangan) — pindah dari backlog paska-launch menjadi A. Tidak mengubah narasi normatif lain; digabung ke changelog v2.3 bersama amendemen keranjang saat disetujui. | Digabung ke 2.3 |
| 2.3 | 8 Desember 2026 | **Ruling L1/L2 (ACC founder 8 Des, mengikat):** L1 = go-live produksi (sudah terjadi) → MVP blueprint kanonik + design Stitch aktif **wajib tuntas**, backlog = **pekerjaan sekarang**; L2 = **launch promosi**, gate = Track D (bisnis + security); **19 Des = checkpoint stabilisasi**, bukan tenggat L2; soak ≥2 hari tetap praktik wajib. **Konsep "paska-launch" DIHAPUS; konsep "pilot" DIHAPUS** — DoD Launch #11 diamendemen (digantikan Uji Penerimaan Track D). **Freeze diamendemen**: "scope = blueprint kanonik + desain aktif". Urutan kerja aktif = `docs/ROADMAP.md` → **ROADMAP L2** (triage Track A/B/C/D). Realita: G8b "Keuangan ala Stitch" produksi (murni UI; RPC 0024 tetap) — panel pengeluaran diganti modal bottom-sheet + kartu kas/riwayat dari `v_arus_kas`/journal_lines. | Baseline baru |
| 2.3-r2 | 8 Desember 2026 | **0025 Catatan Pengeluaran + guard DRAFT (ACC 8 Des):** kolom `journal_entries.keterangan text NULL` (CHECK ≤200; tabel tetap immutable) + `post_journal(…, p_keterangan)` (7-arg; reversi tanpa keterangan menyalin keterangan asli) + `catat_pengeluaran(…, p_keterangan)` (keterangan T9; `KETERANGAN_TIDAK_VALID` >200) + **guard DRAFT** `_post_payment` (`TRANSISI_TIDAK_VALID`; hazard G8c F4 tertutup); UI field "Catatan Pembelian / Keterangan" di modal Catat Keluar + label Riwayat Kas memakai keterangan. Bukti struk (0028) & view saldo (0027) tetap backlog. | Amendemen |
| 2.4 | 9 Desember 2026 | **0026 Catat Uang Masuk (ACC 9 Des — GATE PREP 5 ruling + GATE PLAN N1–N4):** (1) **kejadian jurnal baru T13 "Tambah Modal" (kredit 3-3010 ekuitas) dan T14 "Pemasukan tunai"** — T14 memakai akun kredit per kategori: **Penjualan Tunai → 4-4010**, **Lain-lain → akun baru 4-4030 "Pendapatan lain-lain"** (COA 19 → **20**; usaha lama di-backfill migrasi `0026`, usaha baru via `create_business`); whitelist `post_journal` +T13/T14, T0 tetap ditolak; (2) RPC `catat_pemasukan` (lines eksplisit via `post_journal` — template `_journal_event` T13/T14 = CUT); (3) **pengecualian pengakuan: "Penjualan Tunai" = pengakuan langsung untuk penjualan non-order** (kas & serah terima terjadi bersamaan); aturan pengakuan saat barang DIKIRIM (rules/01 §5) tetap berlaku untuk alur order; penjualan tunai barang fisik TIDAK memotong stok otomatis → form menampilkan caption "Stok tidak terpotong — sesuaikan via menu Stok" (koreksi manual M5); (4) **pemilih pelunasan di dalam modal Catat Masuk**: chip "Pelunasan COD / DP" hanya menawarkan pesanan ber-piutang (1-1030 > 0) → `record_payment(PELUNASAN, sisa, MANUAL)`; COD tidak ditawarkan (penerimaan COD = alur order "Catat COD diterima" → auto-SELESAI per 0013); (5) **kartu "Uang Masuk" mencakup semua arus kas masuk termasuk T13 modal (financing)** — bukan angka pendapatan; `v_pnl_bulan` pendapatan += 4-4030; rekap harian kolom "Penjualan" tetap 4-4010/4-4020 (dideklarasikan jujur; penyelarasan = backlog); (6) bukti transfer/struk (0028) & hero saldo (0027) tetap backlog. | Baseline baru |
| 2.5 | 9 Desember 2026 | **0028 Bukti Transfer / Struk (ACC 9 Des — GATE PREP Q1–Q5 + GATE PLAN N1–N3) + G8f-1 Adopsi Design System (ACC 9 Des):** (1) **lampiran bukti jurnal = tabel terpisah `journal_bukti`** (entry_id unique FK ON DELETE RESTRICT; bucket privat `bukti-transaksi` 1 MB jpeg/png/webp; path `{business_id}/{entry_id}/{uuid}` — **nama file asli dari user tidak pernah tersimpan (PII)**; RLS owner + policy storage 4 arah + REVOKE default privileges) — **jurnal `journal_entries`/`journal_lines` tetap 100% immutable; imutabilitas HANYA kedua tabel itu**; tanpa RPC baru & tanpa endpoint Worker — viewing = signed URL client-side TTL 10 menit (pola QRIS); alur dua-fase Simpan → entry_id → upload → lampir (gagal upload = pesan jujur, entry tetap sah); seksi "Bukti Struk / Nota Belanja" & "Bukti Transfer / Catatan Kas" (badge Opsional) + chip "Bukti terlampir" di Riwayat Kas → lightbox privat seller (TIDAK tampil di halaman publik manapun); (2) **G8f-1 Design System Stitch diadopsi sebagai token aplikasi** (`apps/web/src/index.css @theme`: 53 warna Material-3 nilai eksak dari `design-tokens.json` diekstrak tailwind-config inline code.html + radius/spacing + **skala tipografi Inter label/body/headline/currency**) — token lama dipetakan ke nilai setara (`ink→on-surface #121c26`; `primary #0f766e→#005c55` perbaikan kontras; nilai lama hidup sebagai `primary-container`), sweep per halaman bertahap mulai **Keuangan** (100% desain; halaman lain = G8f-2 pasca-checkpoint 19 Des); ikon Material Symbols vs Lucide = sisa delta (backlog G8g); config Tailwind **bukan ADR** — tidak ada token terkunci. | Baseline baru |
| 2.6 | 10 Desember 2026 | **0029 Tab Keuangan ala Stitch (ACC 10 Des — GATE PREP Q1–Q5 + GATE PLAN N1–N3):** (1) **view `v_laba_produk_bulan`** (migrasi 0029 additive; perluasan §Views — per-produk tidak bisa dari journal_lines karena T3 tidak menyimpan product_id; ACC eksplisit): kolom `business_id, bulan (YYYY-MM WIB dari tanggal T2 terakhir), product_id, nama_produk, qty, pendapatan (Σ order_items — TANPA ongkir), hpp (oi.qty × harga_beli movement KELUAR — snapshot HARD §4; unique index 0011 menegakkan satu KELUAR per order+produk sehingga re-ship HPP-dobel mustahil struktural), laba`; pengakuan eksak pgTAP-tested: order status DIKIRIM/SELESAI + retur tersaring SECARA MOVEMENT (MASUK retur = movement terakhir → keluar; gagal-kirim tersaring meski status dipaksa DIKIRIM; BATAL pra-kirim keluar via status); layanan tanpa movement = HPP 0; T14 penjualan tunai tidak masuk; `security_invoker` + grants (pola 0015); (2) **halaman Keuangan = 4 tab state ala desain** (Arus Kas · Laba Rugi · Piutang & UMP · Rekap Harian — grid-cols-4, chip aktif `bg-surface text-primary`, default Arus Kas, tanpa rute baru; rute laporan lama tetap deep-link): tab Laba Rugi = hero Laba Bersih + rincian P&L + "Paling Menguntungkan Bulan Ini" (dari view; label "Terjual N" tanpa satuan — kolom satuan tidak ada; margin via helper G8d) + Unduh CSV (endpoint existing `pnl`); tab Piutang & UMP = 2 kartu + filter `Semua/Jatuh Tempo/COD/Bayar Nanti/DP Masuk` (count live) + catatan pemula; tab Rekap Harian = Tutup Kas hari ini (rentang WIB pola G8c) + Penerimaan per Metode Bayar (label jujur dari kanal payments — TANPA nama bank; pemetaan rekening = backlog) + "Kirim Rekap Tutup Kas ke WA" (link template, nol backend) + riwayat rekap 7 hari; **badge "Seimbang" dihilangkan** (butuh tutup kas fisis = FITUR-BARU; karangan dilarang); riwayat kas jadi clickable → bottom-sheet detail (kejadian/tanggal/akun/keterangan/nominal + Lihat bukti 0028 + Lihat pesanan); urutan CTA pindah ke bawah kartu Masuk/Keluar; label unit "12 proyek" → "Terjual 12" (kolom satuan tidak ada — FITUR-BARU bila dikehendaki); (3) pelajaran smoke tercatat: guard klien atas filter embed PostgREST + paginasi PGRST 1000 + scope business_id REST multi-usaha (LESSONS #118). | Baseline baru |
| 2.7 | 16 Desember 2026 | **0033 Onboarding Cepat 3 Jenis Usaha (ACC 16 Des - default `campur` mengikuti Stitch SSoT visual):** `/onboarding-cepat` menampilkan 3 kartu radio sesuai `design/stitch/onboarding_cepat_30_detik/code.html` - Jual Produk (`produk`), Jasa & Proyek (`jasa`), Keduanya (Produk + Jasa) (`campur`, badge Populer); default terpilih `campur`. RPC `create_business` (0033, signature 3-arg tetap) memvalidasi `p_jenis` whitelist 7 nilai `produk`/`jasa`/`campur` + legacy `makanan`/`fashion`/`kerajinan`/`lainnya` (`JENIS_USAHA_TIDAK_VALID` 22023; nol DDL tabel/kolom/enum/RLS; seed 20 COA + app_settings tetap); update jenis existing via REST grant kolom 0002:19 (`useSimpanProfilUsaha`, Pengaturan) tidak berubah. Fitur Work Mode (5.2) tetap backlog pengembangan berikutnya - perubahan ini hanya menyimpan jenis usaha. | Baseline baru |
| 2.8 | 16 Desember 2026 | **G8f-2 Tahap C + Audit Fase 2 (ACC 16 Des — Opsi B):** (1) sweep token sisa di `apps/web/src/routes/*` → 0 token lama (baseline 22 token/7 file diarsip; 19 token 7-legacy + 3 `bg-background` bare katalog dihapus; pengecualian desain-eksak 8 terdaftar); (2) **7 token legacy (`primary-soft`, `ink`, `muted`, `success`, `warning`, `danger`, `info`) DIPERTAHANKAN di `@theme`** untuk kompatibilitas 15 berkas shared (`components/**`, `components/ui/*`, `lib/auth.tsx`, `index.css:163`) — sinkronisasi shared = backlog; (3) Audit Fase 2: 3 layar diklasifikasi (Beranda, Produk & Stok, Form Tambah Produk/Layanan HPP) — GAP / FITUR-BARU / visual parity; tanpa implementasi; (4) Backlog: sinkronisasi shared components, implementasi GAP Fase 2, evaluasi FITUR-BARU. Tidak ada perubahan skema/DB. | Baseline baru |
| 2.9 | 19 Desember 2026 | **Amendemen Work Order (Fase 7) — Opsi B Expand MVP Scope (ACC founder 19 Des 2026):** Work Order / Jasa & Proyek masuk **MVP publish**; amendemen lengkap di `docs/SSOT/Blueprint_v2.9_Amendment_WorkOrder.md` (keputusan founder: `work_orders` tabel baru; migrasi dependensi `business_members` → `work_order_core`; token publik `nomor` #WRK-XXXX + `share_token` + RPC `get_public_work_order` masking/rate-limit/no-store; COA `5-5010` HPP Jasa, `6-6020` Biaya Tenaga, `2-2020` Utang Supplier dengan whitelist `_journal_event`; Revenue actor Owner review → `mark completed` setelah teknisi `in_progress → completed`; RLS teknisi deny keuangan/HPP/work order lain; single source pembayaran `work_payments` + cache `dp_received`/`payment_status`; scope layar IN = Mode Switcher `/orders`, Detail & Update Progres, Pelacakan Publik `/t/{token}`, Selesai & Serah Terima; BACKLOG = Katalog Layanan Publik, Detail Layanan Quick-Brief; Landing v4 'Segera hadir' Work Mode dipertahankan sampai deploy produksi Work Order). Seluruh pernyataan 'Work Mode backlog' di bagian lain dokumen dibaca tunduk pada amendemen v2.9 ini. Go-Publish ditunda +3–5 cycle ECC (~2–3 bulan) — ACCEPTED founder. | Aktif |

> Dokumen ini adalah acuan bersama setiap kali mengambil keputusan produk, mendesain database, menulis kode, menentukan prioritas fitur, maupun menyusun strategi bisnis. Dokumen ini tidak berarti semua hipotesis bisnis sudah terbukti; aspek harga, segmentasi, diferensiasi, dan product-market fit harus terus divalidasi.

---

## Daftar Isi

1. Executive Summary
2. Latar Belakang dan Masalah yang Ingin Diselesaikan
3. Visi, Misi, dan Arah Bisnis
4. Target Pasar dan Segmen Pengguna
5. Konsep Produk: Satu Aplikasi, Dua Mode Operasional
6. Ekosistem Produk dari Perkenalan sampai Selesai
7. Halaman Publik Gerailo: Katalog Digital & Customer Order Page
8. Modul Produk dan Prioritas Fitur
9. Model Data dan Prinsip Bisnis
10. Arsitektur Teknis
11. Strategi Platform dan Domain
12. Strategi Bisnis dan Monetisasi
13. Analisis Persaingan dan Diferensiasi
14. Roadmap Pengembangan
15. Metrik Keberhasilan
16. Prinsip Pengembangan Produk
17. Hal yang Tidak Menjadi Prioritas MVP
18. Risiko dan Mitigasi
19. Aturan SSoT dan Pengelolaan Perubahan
20. Keputusan Final yang Dikunci untuk Tahap Saat Ini
21. Arah Eksekusi Selanjutnya

---

## 1. Executive Summary

Gerailo adalah aplikasi manajemen pesanan, pekerjaan, pelanggan, dan transaksi bisnis yang dirancang untuk membantu pelaku usaha kecil dan menengah mengelola operasional secara lebih terstruktur, transparan, dan profesional — **sekaligus membantu mereka memperkenalkan apa yang dijual** melalui katalog digital yang profesional dan mudah dibagikan.

Gerailo berangkat dari masalah umum pelaku usaha yang menerima pesanan atau permintaan pekerjaan melalui WhatsApp, Instagram, telepon, maupun komunikasi langsung. Sebelum pesanan itu lahir, pemilik usaha berulang kali menjawab pertanyaan yang sama: produknya apa saja, harganya berapa, bisa custom, dan cara pesannya bagaimana. Setelah pesanan lahir, informasi pesanan sering tersebar di berbagai percakapan; pemilik usaha harus mengingat status pekerjaan, menginformasikan perkembangan kepada pelanggan, mencatat pembayaran, serta menghitung pemasukan dan pengeluaran secara terpisah.

Gerailo menyatukan seluruh rantai tersebut dalam satu aplikasi. Pelanggan tidak harus menginstal aplikasi atau membuat akun; mereka cukup menerima tautan khusus untuk melihat katalog bisnis, informasi pesanan, perkembangan status, pembayaran, dan dokumen yang relevan.

Gerailo bukan sekadar aplikasi kasir, aplikasi invoice, katalog e-commerce, atau aplikasi pencatat pesanan. Gerailo dibangun sebagai sistem operasional bisnis sederhana yang menghubungkan:

1. Perkenalan produk dan layanan (katalog digital).
2. Pelanggan.
3. Pesanan atau pekerjaan.
4. Proses operasional.
5. Pembayaran.
6. Pencatatan keuangan.
7. Komunikasi dan transparansi kepada pelanggan.

**Janji utama Gerailo:**

- Calon pelanggan mudah melihat apa yang dijual bisnis melalui satu tautan katalog.
- Pesanan dan pekerjaan tidak mudah terlewat.
- Pelanggan tidak perlu terus-menerus menanyakan perkembangan.
- Pemilik usaha tidak perlu mencatat informasi yang sama berulang kali.
- Transaksi bisnis lebih mudah dipantau.

Prinsip fondasi seluruh pengembangan:

**Gerailo harus membantu pemilik usaha mengelola pekerjaan dan pesanan dengan lebih profesional, tanpa membuat mereka memiliki pekerjaan administrasi tambahan.**

**Status dan framing rilis.** Gerailo saat ini berada pada tahap **pra-rilis publik**: fitur inti sudah berjalan di lingkungan staging dan produksi sebagai bagian dari proses build, tetapi aplikasi belum diperkenalkan kepada pengguna publik. **MVP publik** — yaitu yang akan dirilis ke pengguna — terdiri atas M1–M8 yang sudah dibangun (produksi) + katalog digital M9 Fase 1 sesuai `docs/ROADMAP.md` + paket STARTER; tidak ditambah dan tidak dikurangi sebagai syarat rilis. Fitur yang belum dibangun dicatat sebagai **backlog pengembangan berikutnya**, bukan bagian MVP publik. Istilah "launch" dalam dokumen ini selalu berarti rilis publik kepada pengguna — bukan deploy infrastruktur.

---

## 2. Latar Belakang dan Masalah yang Ingin Diselesaikan

### 2.1 Kondisi pasar

Banyak usaha kecil dan menengah sudah menggunakan teknologi digital untuk mendapatkan pelanggan, tetapi operasional internalnya masih bergantung pada cara manual. Contohnya:

- Pesanan diterima melalui WhatsApp.
- Detail produk dicatat di chat atau buku.
- Status pekerjaan diingat sendiri.
- DP dan pelunasan ditagih manual via transfer/QRIS, lalu dicatat terpisah dari pesanan — catatan uang tidak menyambung dengan pesanan.
- Pengeluaran usaha tidak selalu tercatat.
- Pelanggan harus bertanya secara manual mengenai perkembangan pesanan.
- Foto hasil pekerjaan dan bukti serah terima tersebar di galeri atau percakapan.

Permasalahan yang sama juga terjadi di sisi penjualan: ketika calon pelanggan bertanya "kamu jual apa? berapa harganya?", jawaban harus diketik ulang di setiap percakapan, katalog produk hanya hidup sebagai screenshot di galeri, dan informasi harga tidak pernah tampil dengan cara yang meyakinkan. Akibatnya, semakin banyak pesanan dan calon pelanggan, semakin besar risiko kesalahan administrasi dan semakin banyak penjualan yang hilang di tengah jalan.

### 2.2 Masalah inti

Gerailo berfokus pada enam masalah:

**A. Informasi pesanan tidak terpusat**

Informasi pelanggan, detail pesanan, harga, kesepakatan, dan catatan pekerjaan tersebar.

**B. Proses pekerjaan sulit dipantau**

Pemilik usaha tidak memiliki gambaran yang jelas mengenai pekerjaan baru, sedang dikerjakan, tertunda, atau sudah selesai.

**C. Komunikasi pelanggan menyita waktu**

Pelanggan berulang kali bertanya mengenai status pekerjaan, jadwal, dan pembayaran.

**D. Pembayaran tidak terdokumentasi dengan baik**

DP, pembayaran sebagian, pelunasan, dan pengembalian dana berpotensi tidak tercatat secara konsisten.

**E. Keuangan usaha tidak terlihat secara menyeluruh**

Pemilik usaha sulit membedakan nilai pesanan, uang yang benar-benar diterima, biaya operasional, dan estimasi keuntungan.

**F. Produk dan layanan sulit diperkenalkan dengan profesional**

Katalog, harga, dan ketentuan pemesanan tersebar di screenshot, chat, dan kepala pemilik usaha; calon pelanggan yang baru mengenal bisnis tidak punya satu tempat yang rapi untuk melihat apa yang ditawarkan.

### 2.3 Prinsip penyelesaian

Gerailo tidak berusaha menggantikan seluruh sistem bisnis yang sudah digunakan pelanggan. Gerailo menjadi pusat pencatatan dan pemantauan operasional yang mudah digunakan, sementara komunikasi pelanggan tetap berlangsung melalui WhatsApp atau kanal lain. Untuk sisi perkenalan produk, Gerailo menyediakan katalog digital berupa satu tautan publik — bukan toko online — sehingga pemilik usaha menjelaskan produknya sekali, dan tautan itu yang bekerja seterusnya.

Hambatan utama ketika jumlah pesanan bertambah adalah administrasi manual — bukan kurangnya fitur kasir. Karena itu setiap fitur Gerailo dinilai dari apakah ia mengurangi pekerjaan administrasi, bukan dari apakah ia menambah kemampuan.

---

## 3. Visi, Misi, dan Arah Bisnis

### 3.1 Visi

Menjadi platform manajemen operasional bisnis yang sederhana dan dapat digunakan oleh berbagai jenis usaha untuk mengelola pesanan, pekerjaan, pelanggan, dan transaksi secara profesional — dimulai dari memperkenalkan produk sampai pekerjaan selesai.

### 3.2 Misi

1. Menyederhanakan administrasi usaha.
2. Membantu pemilik bisnis mengelola pesanan dan pekerjaan secara terstruktur.
3. Membantu pemilik bisnis memperkenalkan produk dan layanan dengan satu tautan yang profesional.
4. Meningkatkan kepercayaan pelanggan melalui informasi yang transparan.
5. Menghubungkan proses operasional dengan pencatatan keuangan.
6. Menyediakan teknologi yang mudah diakses tanpa mengharuskan pelanggan memasang aplikasi.

### 3.3 Positioning

**Gerailo — Simple Order & Business Management.**

Alternatif positioning untuk komunikasi yang lebih spesifik:

**Manage Orders. Track Work. Keep Customers Informed.**

Gerailo diposisikan sebagai aplikasi pengelolaan pesanan dan pekerjaan yang praktis untuk bisnis kecil dan menengah. Katalog digital adalah bagian dari positioning ini, bukan produk terpisah: Gerailo membantu bisnis terlihat profesional sejak calon pelanggan membuka tautan pertama, sampai pesanan selesai dikerjakan.

Gerailo tidak boleh mengklaim sebagai satu-satunya aplikasi di pasar atau tidak memiliki pesaing. Diferensiasi dibangun melalui kesederhanaan, fleksibilitas, pengalaman pengguna, dan integrasi proses operasional dengan pembayaran serta pencatatan transaksi.

### 3.4 Target jangka panjang

- Menjadi aplikasi operasional harian untuk usaha kecil dan menengah.
- Memiliki ekosistem pelanggan dan pemilik usaha melalui tautan publik — katalog di satu sisi dan halaman pesanan di sisi lain.
- Mengembangkan fitur pembayaran, otomatisasi, dan integrasi bisnis.
- Memungkinkan penggunaan lintas sektor tanpa membuat aplikasi terpisah untuk setiap industri.
- Membuka peluang ekspansi ke pasar internasional setelah validasi pasar awal.

### 3.5 Ukuran keberhasilan

Nilai Gerailo diukur dari lima hasil yang dirasakan pemilik usaha:

1. Pesanan dan pekerjaan tidak terlewat.
2. Pembayaran tercatat dengan rapi sampai lunas.
3. Pelanggan terinformasi melalui satu tautan tanpa perlu terus bertanya.
4. Bisnis memiliki katalog satu tautan yang profesional untuk memperkenalkan produk.
5. Pemilik mengetahui uang masuk, uang keluar, dan estimasi laba.

---

## 4. Target Pasar dan Segmen Pengguna

### 4.1 Target pasar awal

Pelaku usaha kecil dan menengah di Indonesia yang mengelola pesanan atau pekerjaan melalui komunikasi langsung dengan pelanggan.

Karakteristik utama:

- Menggunakan WhatsApp sebagai kanal komunikasi.
- Memiliki pesanan yang membutuhkan proses atau tahapan.
- Memerlukan DP atau pembayaran bertahap.
- Memiliki aktivitas operasional yang perlu dipantau.
- Membutuhkan pencatatan transaksi sederhana.
- Sering diminta menunjukkan daftar produk atau layanan beserta harganya.
- Belum membutuhkan ERP atau sistem akuntansi kompleks.
- Dikelola sendiri atau bersama 1–3 staf, tanpa tim administrasi khusus.
- Menagih DP dan pelunasan secara manual melalui transfer atau QRIS.

### 4.2 Segmen pengguna potensial

**Segmen A — Product & Pre-Order Business**

Contoh: kue dan bakery; hampers dan souvenir; konveksi dan pakaian custom; percetakan; kerajinan tangan; catering dan pesanan makanan; produk made-to-order.

Kebutuhan khas: katalog produk dengan foto dan harga "mulai dari", konfirmasi desain custom, DP sebelum produksi.

**Segmen B — Service & Work Order Business**

Contoh: servis AC; perbaikan elektronik; bengkel dan reparasi; instalasi dan maintenance; jasa konstruksi skala kecil; pekerjaan lapangan; distribusi material dan pengiriman berbasis pesanan; jasa teknis dan pekerjaan proyek.

Kebutuhan khas: katalog layanan/paket servis (harga bisa "mulai dari" atau "setelah survei"), penawaran sebelum pekerjaan, dokumentasi pekerjaan.

### 4.3 Persona utama

**Pemilik usaha atau operator:**

- Mengelola sendiri atau bersama beberapa staf.
- Tidak memiliki tim administrasi khusus.
- Menginginkan proses yang mudah dipelajari.
- Tidak ingin pelanggan diwajibkan menginstal aplikasi.
- Membutuhkan informasi operasional dan keuangan yang mudah dipahami.
- Membutuhkan cara cepat menjawab "jual apa dan berapa" tanpa mengetik ulang.

**Pelanggan akhir:**

- Ingin mengetahui produk atau layanan yang ditawarkan sebelum bertanya lebih jauh.
- Ingin mengetahui status pesanan atau pekerjaan.
- Ingin mengetahui jumlah pembayaran.
- Membutuhkan bukti atau dokumen transaksi.
- Tidak ingin membuat akun hanya untuk memantau pesanan.

---

## 5. Konsep Produk: Satu Aplikasi, Dua Mode Operasional

Gerailo menggunakan satu aplikasi dan satu fondasi data, tetapi mendukung dua jenis proses bisnis. Pemilihan mode dilakukan pada tingkat pesanan atau pekerjaan. Satu bisnis dapat menggunakan kedua mode sekaligus. Katalog digital melayani kedua mode sekaligus: produk untuk Order Mode dan layanan untuk Work Mode (lihat Bagian 5.4). Pada **MVP publik**, yang berjalan adalah Order Mode; Work Mode dipertahankan sebagai konsep dan masuk **backlog pengembangan berikutnya** — dikerjakan setelah segmen jasa tervalidasi.

### 5.1 Order Mode — Product & Pre-Order Management

Ditujukan untuk bisnis yang menerima pesanan produk, baik produk siap jual maupun produk yang perlu dibuat terlebih dahulu.

Contoh alur: pesanan diterima; detail dan harga dikonfirmasi; menunggu pembayaran atau DP; produksi atau persiapan; produk siap; pengiriman atau pengambilan; pesanan selesai.

Informasi yang relevan: nama produk; jumlah; varian atau spesifikasi; harga; tanggal pesanan; target selesai; DP dan pelunasan; catatan produksi; foto produk; informasi pengiriman.

### 5.2 Work Mode — Service & Work Order Management (Fase 7 — MVP publish per amendemen v2.9 19 Des 2026; lihat `docs/SSOT/Blueprint_v2.9_Amendment_WorkOrder.md`)

Ditujukan untuk bisnis yang menerima permintaan pekerjaan atau layanan.

Contoh alur: permintaan pekerjaan diterima; pemeriksaan atau inspeksi; penawaran harga; persetujuan pelanggan; penjadwalan dan persiapan; pekerjaan berlangsung; pekerjaan selesai; serah terima.

Informasi yang relevan: jenis pekerjaan; deskripsi dan ruang lingkup; lokasi pekerjaan; jadwal; estimasi biaya; material atau kebutuhan pekerjaan; petugas atau teknisi; foto sebelum dan sesudah; checklist pekerjaan; bukti serah terima.

Untuk distribusi material atau pengiriman berbasis pekerjaan, informasi tambahan dapat mencakup kendaraan, pengemudi, lokasi pengambilan, lokasi pengiriman, dokumen pengiriman, dan bukti penerimaan. Fitur tersebut dikembangkan sebagai ekstensi Work Mode — bukan sistem logistik terpisah — dan **tidak termasuk MVP publik**.

### 5.3 Prinsip desain dua mode

- Satu aplikasi.
- Satu akun bisnis.
- Satu database inti.
- Satu sistem pelanggan.
- Satu sistem pembayaran.
- Satu sistem transaksi keuangan.
- Satu mesin tautan pelanggan.
- Template status berbeda berdasarkan mode.
- Informasi tambahan muncul sesuai kebutuhan.

Jangan membangun dua aplikasi atau dua sistem order yang terpisah.

### 5.4 Katalog digital untuk kedua mode

Katalog adalah etalase pra-pesanan yang melayani kedua mode dari satu struktur data yang sama:

| Aspek | Order Mode — katalog produk | Work Mode — katalog layanan |
| --- | --- | --- |
| Jenis item | Produk, paket, variasi, ukuran | Jenis pekerjaan, paket servis, cakupan layanan |
| Contoh isi | Hampers, kue custom, konveksi, percetakan | Cuci AC, tambah freon, instalasi AC, maintenance rutin |
| Tampilan harga | Harga tetap atau "mulai dari" | Harga tetap, "mulai dari", atau estimasi melalui penawaran |
| Tindakan lanjutan | Pelanggan menghubungi untuk memesan | Pelanggan menghubungi untuk pemeriksaan atau penawaran final |

Katalog **MVP publik** menampilkan harga pasti: `harga_jual` dan, bila ada, `harga_promo` (mode `fixed`). Empat mode tampilan harga berikut dicatat sebagai **konsep backlog pengembangan berikutnya** — relevan saat katalog menampung jasa yang harganya baru diketahui setelah konsultasi atau survei:

| Mode | Tampilan di katalog | Cocok untuk |
| --- | --- | --- |
| `fixed` | Harga pasti, misal "Rp75.000" | Produk siap jual dengan harga stabil |
| `starting_from` | "Mulai Rp150.000" | Produk custom atau paket dengan variasi ruang lingkup |
| `on_request` | "Minta penawaran" (tombol WhatsApp tetap ada) | Jasa yang harganya baru diketahui setelah survei atau konsultasi |
| `none` | Tanpa elemen harga sama sekali | Daftar layanan/paket yang sifatnya showcase kompetensi |

Ilustrasi konsep backlog — katalog bisnis jasa "Cooling Studio": Cuci AC Reguler mulai Rp75.000/unit (`starting_from`); Isi Ulang Freon mulai Rp150.000/unit (`starting_from`); Instalasi AC Baru harga setelah survei lokasi (`on_request`); Kontrak Maintenance Bulanan untuk perkantoran dan ruko (`none`). Contoh katalog bisnis produk — "Toko Maju": Hampers Premium mulai Rp150.000; Custom Cake mulai Rp250.000.

Katalog **bukan toko online**. Ia tidak memiliki keranjang, checkout, pembayaran online, promo, review, stok real-time, maupun rekomendasi produk. Katalog berhenti pada ajakan kontak WhatsApp; seluruh transaksi dikelola oleh mesin order, invoice, dan keuangan Gerailo.

---

## 6. Ekosistem Produk dari Perkenalan sampai Selesai

Rangkaian nilai Gerailo membentuk satu rantai utuh. Katalog menempati tahap paling awal yang sebelumnya tidak dijamah: tahap sebelum pesanan lahir.

| Tahap | Peran Gerailo | Keluaran |
| --- | --- | --- |
| 1. Katalog digital | Memperkenalkan produk dan layanan kepada publik | Satu tautan katalog profesional |
| 2. Kontak WhatsApp | Percakapan dan klarifikasi kebutuhan | Kebutuhan yang jelas |
| 3. Penawaran & order | Mencatat permintaan dan kesepakatan | Order tercatat, terstruktur, dan terlacak |
| 4. Invoice & pembayaran | Mencatat tagihan dan penerimaan | Tagihan, DP, pelunasan yang rapi |
| 5. Customer tracking | Memberikan informasi perkembangan sampai selesai | Tautan pelanggan yang selalu mutakhir |

Dengan rantai ini, Gerailo tidak hanya membantu bisnis **setelah** pelanggan memesan, tetapi juga membantu bisnis **memperkenalkan apa yang mereka jual**. Dampak pemasarannya langsung: katalog adalah demo produk terbaik saat menjual Gerailo sendiri — pesan akuisisi yang didorong menjadi: *"Buat katalog profesionalmu sekali, bagikan satu link di WhatsApp — dan setiap pesanan yang masuk langsung terkelola di Gerailo."*

Titik serah terima antara tahap 1-2 dan tahap 3-5 tegas dan sederhana: katalog tidak mengumpulkan data pelanggan dan tidak memproses transaksi; identitas pelanggan masuk ke sistem tepat saat pemilik bisnis membuat order, dan order yang berasal dari item katalog ditandai untuk keperluan pengukuran — Fase 1: format pesan terstruktur katalog → Smart Paste + event PostHog; Fase 2: kolom `orders.source` (`manual`/`catalog`) diisi saat konversi lead.

---

## 7. Halaman Publik Gerailo: Katalog Digital & Customer Order Page

Gerailo memiliki **dua halaman publik yang dibangun sebagai satu sistem**: katalog digital untuk memperkenalkan bisnis kepada publik, dan customer order page untuk memantau satu pesanan milik satu pelanggan. Keduanya berbagi komponen desain (header bisnis, tipografi, tombol WhatsApp), satu pola endpoint publik, dan satu prinsip: membuka di browser tanpa login dan tanpa instalasi.

### 7.1 Katalog Digital (Shareable Business Catalog)

Satu halaman publik milik satu bisnis yang menyatukan empat blok: identitas bisnis, produk dan layanan, informasi pemesanan, dan kontak. Halaman dirancang seperti dokumen bisnis yang rapi — dengan hierarki tipografi dan struktur yang terasa seperti penawaran atau invoice profesional — bukan seperti etalase toko online.

| Blok | Isi | Sumber data |
| --- | --- | --- |
| 01 — Business Profile | Nama toko, logo, slug URL, deskripsi singkat, nomor WhatsApp, lokasi (opsional) | Tabel `businesses` + `store_profiles` |
| 02 — Products & Services | Daftar produk aktif yang dipilih tampil; tiap item: nama, 1–3 foto, varian, harga/harga promo, chip ketersediaan | Tabel `products` (`aktif + tampil_katalog`, `foto_paths`, `deskripsi_singkat`, `kategori`) |
| 03 — Order Information | Cara memesan (tombol WhatsApp dengan teks terstruktur) | `store_profiles` + `businesses` |
| 04 — Contact & CTA | Tombol WhatsApp dengan pesan prefilled per produk, ajakan bertindak yang jelas | `store_profiles.kontak` + `businesses` |

Aturan konten: maksimal 3 foto per produk pada MVP (dikompresi di sisi klien sebelum unggah); kategori berupa teks bebas per produk, item tanpa kategori tampil di grup "Lainnya". Alur pemilik bisnis: produk dibuat di master produk (M2) dengan nama, harga/varian, dan alias; tandai "tampil di katalog"; lengkapi foto dan deskripsi singkat; aktifkan katalog; bagikan tautan — target pengalaman **sepuluh menit pertama kali** dengan preview sebelum publikasi. Katalog tidak memerlukan entri data kedua: ia menampilkan produk yang sudah ada.

Contoh struktur URL:

```text
gerailo.app/toko/{slug}
gerailo.app/toko/toko-maju
```

Slug = identitas publik toko (bukan kredensial). `katalog_aktif=false` atau slug tidak dikenal → 404 tanpa mengungkap keberadaan katalog.

### 7.2 Customer Order Page (Customer Tracking)

Setiap pesanan atau pekerjaan memiliki tautan publik khusus yang dapat dibagikan kepada pelanggan:

```text
gerailo.app/t/{public-token}
gerailo.app/t/a8f3x9...
```

Token acak ≥128-bit adalah satu-satunya kredensial; slug tidak disertakan pada URL pesanan agar link pendek dan tidak bergantung pada identitas toko yang bisa berubah.

Pelanggan membuka tautan melalui browser tanpa harus menginstal aplikasi atau membuat akun. Komponen halaman:

**A. Ringkasan pesanan atau pekerjaan** — nama bisnis; nomor pesanan; deskripsi; informasi produk atau layanan; tanggal dan target selesai.

**B. Status dan timeline** — status saat ini; riwayat perubahan status; waktu pembaruan; catatan perkembangan yang aman untuk pelanggan.

**C. Pembayaran** — total tagihan; DP yang telah diterima; pembayaran berikutnya; sisa tagihan; instruksi pembayaran; status pembayaran.

**D. Dokumen dan komunikasi** — foto perkembangan; dokumen yang dibagikan; bukti pekerjaan atau serah terima; tombol komunikasi dengan bisnis.

### 7.3 Dua model akses, satu sistem

Perbedaan model akses kedua halaman disengaja dan penting:

| Aspek | Katalog digital | Customer order page |
| --- | --- | --- |
| Tujuan | Memperkenalkan bisnis kepada publik | Memantau satu pesanan milik satu pelanggan |
| URL | Berbasis slug, publik by design | Berbasis token acak berentropi tinggi |
| Kerahasiaan | Tidak relevan — memang untuk disebarluaskan | Wajib — berisi data transaksi |
| Kendali akses | Status publikasi katalog | Token dapat dicabut atau dirotasi |
| Bila tidak tersedia | 404, keberadaan katalog tidak terungkap | 404, keberadaan pesanan tidak terungkap |

### 7.4 Aturan keamanan halaman publik

Berlaku untuk kedua halaman sekaligus:

1. Katalog hanya menampilkan produk `aktif + tampil_katalog`; halaman pesanan tanpa token valid mengembalikan 404 tanpa mengungkap keberadaan pesanan.
2. ID database berurutan bukan kredensial akses; slug hanya identitas, bukan keamanan.
3. Token pesanan acak ≥128-bit, terpisah dari ID internal, dapat dicabut/dirotasi; rotasi = link lama mati (404).
4. Endpoint publik memvalidasi di server melalui RPC `SECURITY DEFINER` dan hanya mengembalikan whitelist field — tabel internal tidak pernah dibaca langsung.
5. Masking data sensitif: TANPA telepon, alamat penuh, HPP/harga beli, atau margin — berlaku di halaman pembeli dan katalog. Angka stok dilarang tampil; chip status ketersediaan (Tersedia/Menipis/Habis) diizinkan.
6. Label "terverifikasi" hanya muncul setelah seller konfirmasi — bukan dari unggahan buyer.
7. Akses file publik dibatasi pada dokumen/gambar yang memang ditujukan publik; bucket katalog publik terpisah dari bucket order privat.
8. Rate limit per IP + header `no-store` pada data transaksi; service worker tidak menyimpan cache halaman transaksi (`/t/*`).
9. Tulis publik hanya melalui tabel staging (lapor pembayaran M8 → `payment_reports`; order-lead M9 Fase 2 → `order_leads`) + rate limit + konfirmasi seller — tidak pernah mengubah transaksi, uang, atau jurnal langsung.
10. Katalog bukan toko online: tanpa keranjang, checkout, review, atau pembayaran online; satu-satunya ajakan adalah tombol WhatsApp.
11. Aturan operasional turunan yang mengikat agent: `rules/00` §13–§14.

---

## 8. Modul Produk dan Prioritas Fitur

### 8.1 MVP publik — fitur inti yang wajib tersedia

**1. Business Management**

- Registrasi dan login.
- Profil bisnis: nama usaha, jenis usaha, metode bayar, serta identitas toko (nama tampil, kontak, alamat singkat) dan rekening pembayaran melalui halaman Pengaturan.
- Pengaturan dasar (paket dan kuota).

**2. Customer Management**

- Data pelanggan.
- Nama dan nomor kontak.
- Riwayat pesanan atau pekerjaan.
- Catatan pelanggan.

**3. Order Management & Smart Paste**

- Smart Paste: menempel teks chat WhatsApp → draft order terstruktur (parser pola + fallback AI berkuota; AI hanya di Worker).
- Membuat pesanan manual (Order Mode; Work Mode masuk backlog).
- Nomor pesanan.
- Detail produk atau pekerjaan.
- Harga dan estimasi biaya.
- Tanggal dan target penyelesaian.
- Status dan riwayat perubahan.
- Catatan internal.
- Pembuatan order dari item katalog: Fase 1 lewat teks terstruktur katalog → Smart Paste; Fase 2 lewat `order_leads` + konversi seller (penandaan `orders.source`).

**4. Customer Tracking Page**

- Pembuatan tautan publik (`/t/{token}`); rotasi token = link lama mati.
- Tampilan status dan timeline.
- Ringkasan pesanan.
- Informasi pembayaran + salin rekening.
- Lapor pembayaran dari buyer (status DILAPORKAN — tidak mengubah uang/jurnal).
- Informasi yang dibagikan pelanggan.
- Tombol WhatsApp atau komunikasi.

**5. Payment Management**

- Tagihan.
- DP.
- Pembayaran sebagian.
- Pelunasan.
- Sisa tagihan.
- Riwayat pembayaran.
- Status pembayaran.

Metode: transfer/QRIS manual ke rekening seller + COD. Platform tidak memegang dana buyer; gateway hanya untuk tagihan langganan seller→Gerailo.

**6. Financial Management**

- Jurnal double-entry immutable per transaksi (COA 20 akun — 0026: + 4-4030 Pendapatan lain-lain; koreksi/batal = entri reversi).
- Pemasukan (T14 tunai/lain-lain + pemilih pelunasan), pengeluaran, T13 modal, HPP rata-rata bergerak.
- Referensi transaksi ke pesanan; piutang dan UMP terpisah.
- Laporan laba rugi, arus kas, piutang/UMP; rekap harian; export CSV.

**7. Katalog Digital & Business Showcase (Fase 1 — sesuai `docs/ROADMAP.md`)**

- Katalog publik per toko di `/toko/{slug}`: produk `aktif + tampil_katalog` (foto maks. 3, deskripsi singkat, kategori teks bebas, harga/harga promo, chip ketersediaan Tersedia/Menipis/Habis — tanpa angka stok).
- Kendali publikasi melalui profil toko (`katalog_aktif`; `false` → 404); share WhatsApp + salin link + QR code.
- Tombol "Pesan via WhatsApp" per produk dengan teks terstruktur → masuk ke Smart Paste → draft order.
- Penghitung funnel ringan via event PostHog (`katalog_view`, `wa_click`).
- Backlog terkait (tidak termasuk MVP publik): form pemesanan publik → `order_leads` (Fase 2), mode harga `starting_from`/`on_request`/`none`, tabel kategori, item featured, tema kustom.

**8. Sharing**

- Berbagi tautan pesanan.
- Berbagi tautan katalog melalui WhatsApp, media sosial, atau bio profil usaha.
- QR code katalog untuk materi cetak/offline.
- Berbagi ringkasan melalui WhatsApp.
- Membagikan informasi pembayaran.

### 8.2 Backlog pengembangan berikutnya

Fitur yang **belum dibangun** dan **tidak termasuk MVP publik**. Dikerjakan setelah MVP publik berjalan, dengan fokus pada fitur yang lebih advance.

**Melengkapi dasar:**

- Work Mode penuh (pekerjaan jasa, penugasan staf/teknisi, checklist, foto sebelum/sesudah, garansi, penjadwalan, pengingat otomatis).
- Katalog layanan + mode harga `starting_from`/`on_request`/`none`, tabel kategori, item featured, tema kustom katalog.
- Form pemesanan publik → `order_leads` (M9 Fase 2) + kolom `orders.source`.
- Dokumen pengiriman, bukti serah terima, pengiriman bertahap, manajemen material sederhana.
- Template pesan pelanggan, dashboard performa usaha.
- Edit profil usaha dan edit pengaturan usaha (sisa M1).
- Business slug alias; multi-bisnis per pengguna.

**Fitur advance:**

- Payment gateway untuk tagihan langganan (ADR-6) dan integrasi akuntansi.
- WhatsApp Business API (Cloud API) dan otomatisasi notifikasi.
- Multi-user dengan hak akses lanjutan, multi-cabang.
- Custom domain (termasuk untuk katalog).
- AI Business Assistant untuk operasional.
- API integrasi eksternal.
- Aplikasi Android (TWA/pembungkus).

Semua fitur di backlog harus berdasarkan kebutuhan pengguna yang sudah tervalidasi.

---

## 9. Model Data dan Prinsip Bisnis

Fondasi database harus dirancang dengan benar sejak awal karena akan memengaruhi seluruh pengembangan.

### 9.1 Entitas inti

Struktur konseptual:

**Business** — identitas bisnis; pemilik; pengaturan; kontak dan informasi profil; `store_profiles` (slug unik, nama tampil, kontak, alamat singkat, `katalog_aktif`) sebagai sumber blok Business Profile pada halaman publik.

**Business Membership** — relasi pengguna dengan bisnis; peran dan hak akses. MVP publik berjalan dengan satu pemilik per usaha; multi-bisnis dan hak akses lanjutan masuk backlog (prinsip `business_id` di semua data tetap berlaku sejak awal).

**Customer** — identitas pelanggan; kontak; informasi tambahan.

**Order** — identitas pesanan; Business ID; Customer ID; status; nilai transaksi; tanggal; target penyelesaian; nomor; public token; `source` (`manual`/`catalog`, default `manual`; diisi `catalog` oleh konversi lead di Fase 2).

**Order Item** — detail produk; jumlah; varian/spesifikasi; harga; referensi produk bila order berasal dari katalog. Work Detail menyusul bersama Work Mode (backlog).

**Order Activity** — riwayat perubahan status (order history); catatan perkembangan; waktu; pengguna yang melakukan perubahan.

**Invoice / Payment Obligation** — MVP tidak memiliki objek Invoice terpisah; tagihan dihitung dari order + payments (DP/pelunasan/COD), termasuk `due_date` DP.

**Payment** — pembayaran yang diterima; nominal (BIGINT rupiah); metode (`text[]`: TRANSFER/COD/QRIS/LAINNYA); waktu; referensi; bukti di Storage privat (signed URL).

**Jurnal double-entry** — `journal_entries`/`journal_lines` + COA 19 akun; pemasukan, pengeluaran, HPP; referensi order bila relevan; immutable (koreksi = entri reversi). Menggantikan entitas "Financial Transaction" pada konsep awal.

**Order Attachment** — foto/dokumen/bukti via Supabase Storage; bucket privat untuk order (signed URL), bucket publik terpisah untuk katalog; visibilitas publik/internal diatur per bucket.

**Business Slug Alias** — riwayat slug lama; redirect agar tautan lama tetap berfungsi. Belum dibangun; masuk backlog pengembangan berikutnya.

**Katalog (tampilan publik produk master)** — katalog bukan entitas terpisah; ia adalah tampilan publik atas produk yang sudah ada, dengan kendali publikasi pada profil toko:

| Sumber data | Fungsi | Field kunci |
| --- | --- | --- |
| `products` | Master produk (M2) yang tampil di katalog | `aktif`, `tampil_katalog`, `nama`, `harga_jual`, `harga_promo?`, `deskripsi_singkat`, `kategori` (teks bebas), `foto_paths` (maks. 3, Storage), varian |
| `store_profiles` | Kendali publikasi dan identitas tampil | `slug` (unik), `nama_toko`, `kontak`, `alamat_singkat`, `katalog_aktif` (`false` → 404) |
| `order_leads` (Fase 2) | Staging pesanan dari form katalog | `business_id`, `slug`, `items` (jsonb), `nama`, `telepon`, `alamat?`, `catatan?`, `status` (`BARU`/`DIKONVERSI`/`DITOLAK`) — tidak pernah otomatis menjadi order |

Opsi yang dipertimbangkan dan ditunda: keluarga entitas katalog terpisah (`catalogs`, `catalog_categories`, `catalog_items`, `catalog_item_images`) — aktif kembali hanya bila muncul kebutuhan nyata, misalnya katalog layanan terpisah dari produk.

Untuk metrik funnel, skema event PostHog dikunci sejak Fase 1: `katalog_view` (`slug`) dan `wa_click` (`slug`, `item_id`). Tabel agregat baru dibuat di Fase 2 hanya bila dashboard seller membutuhkannya — bukan syarat rilis publik.

### 9.2 Aturan penting database

- Setiap data milik bisnis harus memiliki `business_id`.
- Relasi antar data harus memeriksa kepemilikan bisnis yang sama — termasuk gambar katalog yang hanya boleh menunjuk item dalam bisnis yang sama.
- Pengguna dapat menjadi anggota lebih dari satu bisnis; jangan mengasumsikan satu pengguna hanya memiliki satu bisnis.
- Gunakan UUID untuk ID internal.
- Gunakan token publik acak terpisah dari ID internal (halaman pesanan); katalog memakai slug sebagai identitas publik dengan status publikasi sebagai kendali.
- Simpan riwayat perubahan status.
- Simpan transaksi pembayaran sebagai catatan tersendiri.
- Gunakan timestamp yang konsisten dan simpan timezone bisnis.
- Gunakan tipe numerik yang tepat untuk nominal uang dan harga, bukan floating point.
- Pertimbangkan soft delete dan audit log untuk data penting, termasuk perubahan status publikasi katalog.
- Akses publik katalog hanya melalui endpoint/fungsi publik yang mengembalikan whitelist field; jangan membuka tabel internal secara luas demi menampilkan halaman publik.

### 9.3 Prinsip keuangan

Gerailo harus membedakan: nilai pesanan; nilai tagihan; uang yang sudah diterima; sisa tagihan; pengeluaran; estimasi biaya; estimasi keuntungan.

Contoh: pesanan Rp1.000.000; DP diterima Rp300.000; pelunasan Rp700.000 — total penerimaan Rp1.000.000. Pengeluaran material Rp400.000. Estimasi keuntungan sederhana Rp600.000, sebelum biaya lain yang belum tercatat.

Perubahan status pesanan tidak boleh otomatis menciptakan pemasukan yang sama berulang kali. Pembayaran, refund, pembatalan, dan pengeluaran harus memiliki catatan transaksi yang jelas.

Mesin keuangan MVP adalah **jurnal double-entry ringan yang immutable**: setiap transaksi tercatat sebagai pasangan debit-kredit di `journal_entries`/`journal_lines` dengan COA 20 akun (0026: + 4-4030); jurnal tidak pernah diubah atau dihapus — koreksi dan pembatalan dilakukan dengan entri reversi. Invariant debit = kredit dijaga ganda: assertion di RPC `post_journal` dan constraint trigger DEFERRED di database; menulis jurnal hanya lewat RPC. Ini bukan sistem akuntansi lengkap atau laporan pajak — laporan MVP meliputi laba rugi, arus kas, piutang/UMP, dan export CSV.

**Pengecualian pengakuan (SSoT v2.4 — ACC 9 Des):** kejadian **T14 "Penjualan Tunai"** = pengakuan langsung untuk **penjualan non-order** (kas & serah terima terjadi bersamaan); aturan pengakuan saat barang DIKIRIM tetap berlaku untuk alur order. Penjualan tunai barang fisik tidak membuat movement stok (persediaan bisa lebih besar) — form menampilkan caption jujur "Stok tidak terpotong — sesuaikan via menu Stok"; **T13 "Tambah Modal"** = ekuitas (3-3010), bukan pendapatan. Kartu "Uang Masuk" di halaman Keuangan = Σ arus kas masuk **termasuk T13 modal (financing)** — bukan angka pendapatan.

**Platform tidak pernah memegang dana buyer.** Pembayaran buyer→seller bersifat manual ke rekening/QRIS seller dan dicatat lewat `record_payment` (DP, pelunasan, COD). Gateway pembayaran hanya dipakai untuk tagihan langganan seller→Gerailo pada slice billing.

---

## 10. Arsitektur Teknis

### 10.1 Keputusan teknologi

| Lapisan | Teknologi |
| --- | --- |
| UI | React 19 + Vite + TypeScript (strict) |
| Styling & komponen | Tailwind CSS + shadcn/ui |
| Server state | TanStack Query v5 |
| Routing & form | react-router + react-hook-form + zod |
| PWA | vite-plugin-pwa (Workbox) |
| Platform | PWA (web-first) |
| API / server-side logic | Cloudflare Workers + Hono — SATU Worker untuk `/api/*` dan aset statis PWA (ADR-10) |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Data access | supabase-js di browser + RPC Postgres untuk operasi atomik; TANPA ORM |
| Security | Supabase RLS (`business_id`) + verifikasi JWT dan validasi zod di Worker |
| File storage | Supabase Storage (bucket katalog publik terpisah dari bucket order privat) |
| Observability | Sentry + PostHog |
| AI | NVIDIA NIM, dipanggil hanya dari Worker (kunci = secret Worker) |
| Billing langganan | Midtrans/Xendit (ADR-6) pada slice billing — bukan pembayaran buyer |
| Source control & CI | Git + GitHub Actions; monorepo pnpm (`apps/web`, `apps/worker`, `packages/shared`, `packages/supabase`) |

Supabase Edge Functions tidak dipakai. Backend Node.js terpisah juga tidak diperlukan: Worker Hono sudah berperan sebagai backend tipis. Detail keputusan teknis ada di `docs/TECH-STACK.md`.

### 10.2 Arsitektur sistem

**Frontend: React + Vite** — antarmuka dashboard; formulir; navigasi; validasi input dasar; tampilan data; pengalaman pengguna; halaman publik pelanggan (katalog dan halaman pesanan).

**Supabase PostgreSQL** — penyimpanan data; relasi; query; constraint; database functions bila diperlukan.

**Supabase Auth** — registrasi; login; session; identitas pengguna.

**Supabase RLS** — isolasi data antar bisnis; hak akses berdasarkan membership dan role; perlindungan data pada level database.

**Supabase Storage** — foto pekerjaan; dokumen pesanan; lampiran; bukti serah terima; foto katalog (bucket publik terpisah, kompresi otomatis, `alt_text` untuk aksesibilitas).

**Cloudflare Worker (Hono)** — backend tipis untuk seluruh `/api/*` dan penyaji aset statis PWA: verifikasi JWT Supabase + validasi zod; endpoint publik kedua halaman publik (`GET /api/public/order/:token`, `POST /api/public/order/:token/payment-report`, katalog `GET /api/public/catalog/:slug`); integrasi AI (NVIDIA NIM); rate limit; `service_role` hanya untuk endpoint terbatas (webhook billing langganan).

Endpoint publik memiliki lima sifat: hanya mengembalikan data berstatus publik (katalog `published`; halaman pesanan dengan token valid — selain itu 404 tanpa mengungkap keberadaan); hanya mengembalikan whitelist field aman melalui RPC `SECURITY DEFINER` (tabel internal tidak pernah dibaca langsung); menerapkan rate limit per IP; header `no-store` pada data transaksi; dan tulis publik hanya ke tabel staging (`payment_reports`, `order_leads`) yang tidak pernah mengubah transaksi, uang, atau jurnal. Pola ini menjadi acuan seluruh halaman publik Gerailo.

### 10.3 Environment configuration

Frontend menggunakan konfigurasi environment, misalnya `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (atau publishable key sesuai konfigurasi proyek). Nilai tersebut digunakan untuk menginisialisasi Supabase client. Jangan pernah memasukkan service role key, secret API key, atau kredensial server ke dalam frontend maupun variabel `VITE_`.

### 10.4 Keamanan wajib

Keamanan merupakan persyaratan dasar, bukan fitur tambahan.

1. RLS aktif pada seluruh tabel yang dapat diakses melalui API.
2. Policy harus membatasi akses berdasarkan business membership dan hak akses.
3. Jangan mempercayai `business_id` yang dikirim oleh frontend tanpa memverifikasinya.
4. Operasi sensitif harus divalidasi di server.
5. Token publik harus acak dan dapat dicabut.
6. Endpoint publik hanya mengembalikan field yang diizinkan.
7. File pelanggan dan file internal harus memiliki aturan akses berbeda — bucket publik katalog terpisah dari bucket privat order.
8. Webhook pembayaran harus diverifikasi.
9. Perubahan transaksi dan status penting harus memiliki audit trail.
10. Database harus memiliki strategi backup dan pemulihan.

### 10.5 Kapan backend yang lebih besar diperlukan?

Cloudflare Worker (Hono) sudah berperan sebagai backend tipis sejak awal: satu Worker menyajikan seluruh `/api/*` dan aset statis PWA (ADR-10), tanpa CORS dan dengan satu deploy. Backend terpisah yang lebih besar baru dipertimbangkan bila muncul kebutuhan nyata — antrean pekerjaan, background job kompleks, integrasi API eksternal yang banyak, atau pemrosesan data berat — dan tidak diperlukan untuk MVP publik. Rust tidak digunakan (ADR-10). Detail keputusan teknis ada di `docs/TECH-STACK.md`.

---

## 11. Strategi Platform dan Domain

### 11.1 PWA sebagai platform utama

Gerailo dimulai sebagai PWA agar dapat digunakan dari browser; dapat dipasang di perangkat yang mendukung instalasi PWA; dapat diakses melalui desktop dan ponsel; tidak memerlukan proses publikasi aplikasi untuk setiap perubahan; dan pelanggan dapat membuka tautan katalog maupun tautan pesanan tanpa instalasi.

### 11.2 Struktur domain

Rekomendasi:

- `gerailo.app` — landing page dan informasi produk.
- `app.gerailo.app` — dashboard pemilik usaha.
- `gerailo.app/toko/{slug}` — katalog publik bisnis.
- `gerailo.app/t/{token}` — halaman pesanan pelanggan.

Saat ini aplikasi berjalan pada domain `*.workers.dev` (staging dan produksi); pemetaan ke domain di atas menyusul tanpa mengubah pola path.

Custom domain untuk bisnis — termasuk untuk katalog — dapat menjadi fitur berbayar di masa depan.

### 11.3 Android dan Play Store

Aplikasi Android native belum menjadi prioritas. Jika kebutuhan pengguna sudah terbukti, Gerailo dapat dipaketkan melalui pendekatan seperti Trusted Web Activity atau teknologi pembungkus yang sesuai. Kualitas PWA, keamanan, pengalaman pengguna, dan persyaratan distribusi tetap harus dipenuhi; publikasi ke Play Store bukan jaminan otomatis.

### 11.4 Kesiapan internasional

Arsitektur perlu menyiapkan locale, currency, timezone, format tanggal, dan bahasa. Namun pemasaran dan validasi awal difokuskan pada Indonesia.

---

## 12. Strategi Bisnis dan Monetisasi

### 12.1 Model bisnis

Gerailo menggunakan model SaaS dengan kemungkinan paket gratis dan berlangganan. Pendapatan utama berasal dari langganan bulanan atau tahunan. Pendapatan tambahan dapat berasal dari: custom domain; kapasitas penyimpanan tambahan; fitur otomatisasi; integrasi premium; paket multi-user; fitur bisnis lanjutan.

### 12.2 Rancangan paket awal

Harga dan batas penggunaan berikut merupakan hipotesis awal untuk diuji, bukan harga final. Paket eksekusi untuk rilis publik saat ini adalah **STARTER** (fitur MVP publik + kuota AI; billing QRIS/link dengan fallback transfer manual terdokumentasi).

**Free** — satu bisnis; fitur dasar pesanan; customer tracking page; katalog digital dasar (etalase + tombol WhatsApp); pencatatan transaksi sederhana; batas penggunaan tertentu.

**Pro** — pengelolaan order lebih banyak; fitur keuangan lebih lengkap; foto dan dokumen lebih banyak; template dan pengaturan tambahan; kustomisasi katalog (tema tampilan, item featured); riwayat dan laporan lebih lengkap.

**Business** — multi-user; pengaturan role; operasional tim; fitur Work Mode lanjutan; otomatisasi; fitur bisnis tambahan; domain kustom untuk katalog (kandidat).

Katalog dasar sengaja tersedia sejak paket Free karena berfungsi sebagai alat akuisisi: semakin banyak katalog publik yang hidup, semakin banyak bisnis yang terikat pada alur order Gerailo. Paket dan harga final ditentukan setelah pengujian willingness to pay.

### 12.3 Strategi masuk pasar

Fokus awal pada kelompok pengguna yang memiliki masalah operasional jelas. Prioritas validasi: usaha produk custom dan pre-order; usaha jasa perbaikan atau servis; usaha teknis dan pekerjaan lapangan. Jangan langsung memasarkan Gerailo sebagai aplikasi untuk semua industri dengan pesan yang terlalu umum. Gunakan contoh penggunaan yang spesifik untuk setiap segmen, tetapi tetap menggunakan produk inti yang sama.

### 12.4 Kanal pemasaran

- Konten edukasi melalui Instagram dan TikTok.
- Video demonstrasi alur pesanan.
- Konten tentang masalah administrasi usaha.
- Komunitas UMKM.
- Kemitraan dengan konsultan atau pendamping UMKM.
- Program referral.
- SEO melalui artikel dan landing page.
- Demo langsung kepada calon pengguna.

### 12.5 Strategi akuisisi utama

Ada dua pesan pintu masuk yang dipakai bersama:

1. **Perkenalan (katalog):** "Buat katalog profesionalmu sekali, bagikan satu link di WhatsApp — dan setiap pesanan yang masuk langsung terkelola di Gerailo."
2. **Transparansi (tracking link):** "Bagikan satu link kepada pelanggan. Mereka bisa melihat status pesanan, informasi pembayaran, dan perkembangan pekerjaan tanpa harus terus bertanya melalui WhatsApp."

Katalog adalah demo produk terbaik untuk materi pemasaran, konten edukasi Instagram/TikTok, dan bahan program referral; katalog nyata milik pengguna awal menjadi bukti sosial. Kedua pengalaman tersebut harus menjadi pengalaman pertama yang mudah dipahami calon pengguna.

---

## 13. Analisis Persaingan dan Diferensiasi

Gerailo memasuki pasar yang sudah memiliki aplikasi POS, invoice, order management, accounting, dan field service management. Contoh kategori kompetitor: aplikasi POS dan manajemen jasa; aplikasi invoice dan pembayaran; aplikasi pencatatan order; aplikasi manajemen pekerjaan lapangan; sistem ERP dan akuntansi. Beberapa produk yang pernah menjadi referensi analisis antara lain Sadee POS, BengkelBaik POS, NotaPro, CatatOrder, Pantauin, JastipOS, dan Krealogi. Keberadaan produk tersebut berarti Gerailo tidak boleh mengandalkan klaim bahwa pasar belum memiliki solusi.

**Diferensiasi yang ingin dibangun:**

1. Satu sistem untuk pesanan produk dan pekerjaan jasa.
2. Katalog etalase yang menyatu dengan alur order — perkenalan, kesepakatan, dan pelaporan dalam satu rantai, bukan tiga alat terpisah.
3. Alur sederhana tanpa konfigurasi rumit.
4. Halaman publik tanpa instalasi aplikasi — katalog untuk calon pelanggan, tracking link untuk pelanggan yang sudah memesan.
5. Pembayaran dan transaksi terhubung dengan pesanan.
6. Cocok untuk usaha kecil yang belum membutuhkan ERP kompleks.
7. Fokus pada pengurangan pekerjaan administrasi.

Diferensiasi ini harus dibuktikan melalui penggunaan nyata dan feedback pelanggan.

---

## 14. Roadmap Pengembangan

Roadmap di bawah menyatakan **semantik milestone** (kriteria selesai), bukan jadwal. Jadwal eksekusi yang berlaku ada di `docs/ROADMAP.md` (W1–W4, DoD launch 13 butir, deviasi urutan ber-ACC). Setiap milestone harus memenuhi kriteria selesai sebelum berpindah ke tahap berikutnya.

### Milestone 1 — Fondasi

- Audit aplikasi React + Vite yang sudah ada.
- Audit struktur folder dan dependency.
- Memastikan Supabase terhubung.
- Menetapkan database schema (termasuk skema katalog).
- Menetapkan Auth.
- Mengaktifkan dan menguji RLS.
- Membuat business profile dan membership.

**Hasil:** Fondasi aplikasi dan isolasi data siap digunakan.

### Milestone 2 — Core Order Management (Work Mode: backlog)

- Customer management.
- Order Mode.
- Order detail.
- Status dan timeline.
- Catatan internal.
- Nomor pesanan.
- Work Mode — backlog pengembangan berikutnya.

**Hasil:** Pemilik usaha dapat membuat dan mengelola pesanan (Order Mode).

### Milestone 3 — Halaman Publik: Tracking & Katalog

- Public token (≥128-bit), generator tautan, dan revocation/rotasi token — selesai (M8 produksi).
- Halaman pelanggan `/t/{token}`: status, timeline, informasi pembayaran, lapor pembayaran, dokumen yang dapat dibagikan — selesai (M8 produksi).
- Katalog publik `/toko/{slug}` (Fase 1): tampilan produk `aktif + tampil_katalog`, share WhatsApp + QR, tombol "Pesan via WhatsApp" → Smart Paste — sesuai `docs/ROADMAP.md`.
- Form pemesanan publik → `order_leads` (Fase 2) — backlog pengembangan berikutnya.
- Pola endpoint publik bersama (Worker `/api/public/*`, RPC `SECURITY DEFINER`, rate limit, no-store) dan komponen halaman publik bersama.

**Hasil:** Pelanggan dapat memantau pesanan tanpa akun, dan calon pelanggan dapat menjelajah katalog bisnis — satu sistem halaman publik untuk keduanya.

### Milestone 4 — Payment & Finance

- Invoice atau tagihan.
- DP.
- Pembayaran bertahap.
- Pelunasan.
- Pengeluaran.
- Transaksi keuangan.
- Ringkasan keuangan.

**Hasil:** Pesanan terhubung dengan pencatatan uang masuk dan keluar.

### Milestone 5 — PWA & Product Readiness

- Responsive design.
- PWA manifest.
- Service worker.
- Installability.
- Loading dan error states.
- Empty states.
- Backup dan monitoring.
- Pengujian keamanan (termasuk pengujian akses halaman publik).
- Pengujian penggunaan nyata.

**Hasil:** Produk siap diuji secara lebih luas.

### Milestone 6 — Beta dan Monetisasi

- Onboarding pengguna.
- Dokumentasi singkat.
- Pengumpulan feedback.
- Analisis penggunaan.
- Penyempurnaan UX.
- Eksperimen paket dan harga.
- Referral dan kanal pemasaran.

**Hasil:** Validasi product-market fit tahap awal.

### Milestone 7 — Backlog pengembangan berikutnya

Berdasarkan kebutuhan nyata (lihat Bagian 8.2): multi-user; penjadwalan; checklist; otomatisasi; payment gateway; integrasi WhatsApp; AI Business Assistant; custom domain; aplikasi Android.

---

## 15. Metrik Keberhasilan

Gerailo tidak boleh hanya mengukur jumlah pendaftaran. Metrik harus menunjukkan apakah aplikasi benar-benar dipakai untuk mengelola bisnis.

Sumber data metrik: event produk (PostHog) untuk funnel katalog — skema `katalog_view` dan `wa_click` dikunci sejak Fase 1 — serta laporan internal dari database. Tabel agregat katalog baru dibuat bila dibutuhkan (Fase 2, bukan syarat rilis publik).

### 15.1 Product metrics

- Jumlah bisnis yang membuat order pertama.
- Jumlah order aktif.
- Jumlah bisnis yang aktif setiap minggu.
- Persentase order yang memiliki customer link.
- Persentase order dengan status yang diperbarui.
- Persentase pembayaran yang tercatat.
- Persentase bisnis yang mempublikasikan katalog dalam 14 hari pertama.
- Jumlah item aktif per katalog dan persentase item dengan foto.
- CTR katalog: katalog views ke klik tombol WhatsApp.
- Persentase order baru dengan `source = catalog`.
- Retensi bisnis setelah 30 dan 90 hari.

### 15.2 Business metrics

- Free-to-paid conversion.
- Monthly Recurring Revenue (MRR).
- Churn rate.
- Customer Acquisition Cost (CAC).
- Customer Lifetime Value (LTV).
- Pendapatan rata-rata per bisnis berbayar.
- Konversi free-ke-paid pada kohort pengguna katalog aktif vs non-katalog.

### 15.3 North Star Metric

**Jumlah pesanan atau pekerjaan yang berhasil dikelola melalui Gerailo setiap bulan.**

Metrik ini lebih dekat dengan nilai utama produk dibandingkan sekadar jumlah akun terdaftar. Katalog berkontribusi pada North Star dari hulu: funnel katalog (views → klik WhatsApp → order bersumber katalog) adalah indikator awal apakah fitur ini benar-benar menghasilkan pesanan, bukan sekadar halaman yang ada.

---

## 16. Prinsip Pengembangan Produk

Prinsip berikut menjadi pedoman untuk setiap keputusan fitur.

1. **Simplicity first.** Fitur harus mengurangi pekerjaan, bukan menambah administrasi.
2. **One core, multiple use cases.** Jangan membuat aplikasi berbeda untuk setiap industri.
3. **Customer-first transparency.** Pelanggan harus mudah memperoleh informasi yang memang boleh mereka lihat.
4. **Data integrity.** Pembayaran dan transaksi harus konsisten dan dapat ditelusuri.
5. **Security by design.** Keamanan harus menjadi bagian dari desain database dan API sejak awal.
6. **Mobile-first.** Pengalaman utama harus nyaman digunakan dari ponsel.
7. **Progressive enhancement.** Fitur tambahan dikembangkan ketika kebutuhan nyata muncul.
8. **Validate before scaling.** Validasi kebutuhan dan kesediaan membayar sebelum memperbesar investasi.
9. **No premature complexity.** Jangan menambahkan microservices, backend terpisah, atau teknologi baru tanpa kebutuhan nyata.
10. **Showcase dengan batas.** Katalog memperkenalkan produk dan layanan; ia tidak memproses transaksi, tidak menyimpan keranjang, dan tidak meniru toko online. Begitu katalog menuntut fitur e-commerce, itu tanda kehilangan arah.
11. **One source of truth.** Semua keputusan harus konsisten dengan blueprint ini atau diperbarui secara resmi.

---

## 17. Hal yang Tidak Menjadi Prioritas MVP

Untuk menjaga fokus, Gerailo tidak akan langsung membangun:

- Sistem akuntansi lengkap.
- ERP perusahaan.
- Marketplace.
- POS retail kompleks.
- Manajemen inventori skala besar.
- Sistem logistik lengkap.
- Payroll.
- Sistem perpajakan.
- Aplikasi native Android dan iOS terpisah.
- Workflow builder yang kompleks.
- AI assistant sebelum alur operasional dasar stabil.
- Fitur e-commerce pada katalog: keranjang belanja, checkout otomatis, pembayaran online di katalog, promo dan voucher, review pelanggan, stok real-time, sistem rekomendasi, dan manajemen varian kompleks.

Fitur tersebut tidak ditolak selamanya. Hanya tidak menjadi prioritas pada tahap awal.

---

## 18. Risiko dan Mitigasi

**Risiko: Produk terlalu luas**
Mitigasi: Fokus pada dua mode inti, satu pengalaman pengguna, dan fitur MVP.

**Risiko: Katalog melorot ke arah e-commerce (scope creep)**
Mitigasi: Batasan MVP katalog ditulis sebagai kontrak (Bagian 8.1 dan 17); setiap permintaan fitur diuji dengan prinsip "showcase dengan batas" (Bagian 16) dan diklasifikasikan sebagai keputusan produk pada Bagian 19.

**Risiko: Pengguna tidak mau mengubah kebiasaan**
Mitigasi: Tetap dukung WhatsApp sebagai kanal komunikasi dan buat input order sesederhana mungkin.

**Risiko: Persaingan produk sejenis**
Mitigasi: Fokus pada pengalaman yang sederhana, implementasi cepat, dan validasi segmen pengguna.

**Risiko: Kebocoran data antar bisnis**
Mitigasi: RLS, membership-based authorization, pengujian akses, dan validasi server-side; halaman publik katalog hanya membaca whitelist field melalui endpoint khusus.

**Risiko: Konten katalog usang (harga berubah, item tidak lagi tersedia)**
Mitigasi: Edit item semudah edit order; status aktif/nonaktif per item satu ketukan; blok "terakhir diperbarui" pada halaman.

**Risiko: Ketidaksesuaian catatan keuangan**
Mitigasi: Pisahkan tagihan, pembayaran, refund, dan transaksi keuangan. Gunakan audit trail dan aturan konsistensi.

**Risiko: Biaya infrastruktur meningkat**
Mitigasi: Pantau penggunaan database, storage, bandwidth, dan Edge Functions. Tetapkan batas paket berdasarkan biaya aktual; caching dan rate limiting pada halaman publik.

**Risiko: Pengguna tidak bersedia membayar**
Mitigasi: Validasi willingness to pay melalui wawancara, beta berbayar, dan eksperimen harga.

---

## 19. Aturan SSoT dan Pengelolaan Perubahan

Dokumen ini menjadi acuan utama pengembangan Gerailo. Setiap perubahan besar harus diklasifikasikan:

**A. Keputusan produk** — perubahan positioning; penambahan atau penghapusan fitur; perubahan target pasar; perubahan alur pengguna.

**B. Keputusan teknis** — perubahan stack; perubahan arsitektur; perubahan schema database; perubahan sistem keamanan; perubahan integrasi.

**C. Keputusan bisnis** — perubahan paket harga; perubahan model monetisasi; perubahan strategi akuisisi; perubahan prioritas segmen pasar.

Setiap keputusan yang mengubah blueprint harus memiliki: tanggal; alasan; dampak; bagian yang berubah; dan versi dokumen baru (lihat tabel riwayat versi di awal dokumen). Keputusan teknis yang terkunci (misalnya stack pada ADR-10) dicatat sebagai ADR di repo; perubahan dokumen ini wajib lewat versi baru, bukan edit diam-diam. `Gerailo_Blueprint.md` adalah sumber yang diedit; `.docx`/`.pdf` adalah artefak publikasi.

---

## 20. Keputusan Final yang Dikunci untuk Tahap Saat Ini

| Area | Keputusan |
| --- | --- |
| Nama produk | Gerailo |
| Arah produk | Simple Order & Business Management |
| Status | Pra-rilis publik — MVP publik = M1–M8 produksi + katalog M9 Fase 1 (ROADMAP) + paket STARTER |
| Target awal | UMKM Indonesia |
| Model bisnis | SaaS |
| Platform | PWA / web-first |
| Frontend | React + Vite + TypeScript (strict) |
| Backend / API | Cloudflare Workers + Hono — satu Worker: `/api/*` + aset statis PWA (ADR-10) |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth (JWT diverifikasi di Worker) |
| Authorization | RLS `business_id` + RPC `SECURITY DEFINER` untuk halaman publik |
| AI | NVIDIA NIM via Worker — Smart Paste (parser + fallback AI berkuota) |
| API Node.js terpisah | Belum diperlukan (Worker tipis sudah menjadi backend) |
| Rust API | Tidak digunakan |
| Model operasional | Order Mode pada MVP publik; Work Mode = backlog pengembangan berikutnya |
| Ekosistem | Katalog digital → Kontak WhatsApp → Penawaran & Order → Invoice & Pembayaran → Customer Tracking |
| Katalog digital | Tampilan publik produk master M2 (`aktif + tampil_katalog`); bukan e-commerce |
| Mode harga katalog | MVP publik: `fixed` (harga/harga promo). `starting_from`/`on_request`/`none` = backlog |
| URL katalog | `/toko/{slug}` publik by design; kendali = `katalog_aktif` |
| URL halaman pesanan | `/t/{token}` — token acak ≥128-bit; rotasi = link lama 404 |
| Halaman publik | Tracking (token) + Katalog (slug) — satu sistem komponen dan endpoint Worker |
| Tulis publik | Hanya tabel staging (`payment_reports`; `order_leads` Fase 2) + rate limit + konfirmasi seller |
| Kanal kontak katalog | Tombol WhatsApp dengan pesan prefilled per produk |
| Atribusi katalog | Fase 1: teks terstruktur → Smart Paste + event PostHog; Fase 2: `orders.source` (`manual`/`catalog`) |
| Pembayaran | Manual buyer→seller (rekening/QRIS seller + `record_payment`); DP, partial, pelunasan, COD; platform tidak memegang dana buyer |
| Keuangan | Jurnal double-entry immutable + COA 20 akun (0026); laba rugi, arus kas, piutang/UMP; bukan akuntansi lengkap/pajak |
| Pasar awal | Indonesia |
| Android | Backlog pengembangan berikutnya |
| Internasionalisasi | Disiapkan secara arsitektural, bukan fokus awal |

---

## 21. Arah Eksekusi Selanjutnya

Blueprint ini berstatus **pra-rilis publik**. Audit awal aplikasi sudah selesai; modul M1–M8 berjalan di produksi dan katalog M9 Fase 1 dijadwalkan sesuai `docs/ROADMAP.md`. Arah eksekusi berikutnya:

1. Selesaikan sisa MVP publik: sisa M1 (edit profil/pengaturan usaha) — tiga item kecil M8 (PDF print, resi link-tracking, template update WhatsApp) sudah selesai produksi 1 Desember 2026 (tag `m8-production-v3`, M8 `[x]`).
2. Jalankan hardening W4 sesuai `docs/ROADMAP.md` (backup + uji restore, Sentry + halaman status, billing, landing + trial, privasi).
3. Rilis publik MVP (target 19 Desember 2026) — tanpa menambah atau mengurangi fitur.
4. Setelah MVP publik berjalan, kerjakan **backlog pengembangan berikutnya** (Bagian 8.2) berdasarkan kebutuhan pengguna tervalidasi.

**Peta dokumen di repo** (blueprint ini adalah kompas; dokumen turunan menjadi petunjuk teknis):

| Dokumen | Isi |
| --- | --- |
| `docs/PRODUCT.md` | PRD ringkas: fitur, aturan bisnis, batas MVP |
| `docs/DATA-MODEL.md` + `rules/01-accounting-safety.md` | Skema, RPC, RLS, aturan jurnal |
| `docs/UI-UX.md` + `docs/STITCH-DESIGN.md` | User flow dan UI/UX |
| `docs/TECH-STACK.md` + `docs/ARCHITECTURE.md` | Implementasi teknis (ADR-10) |
| `docs/ROADMAP.md` | Jadwal W1–W4 + DoD launch 13 butir |
| `rules/` + `AGENTS.md` + `sop/` | Aturan mengikat dan proses kerja agent |

**Hierarki dokumen** (rules/00 §12): SSoT > `docs/` > `AGENTS.md` > `rules/` > `skills/` > `commands/`. Perubahan SSoT wajib lewat versi baru di tabel riwayat di awal dokumen, bukan edit diam-diam. `Gerailo_Blueprint.md` adalah sumber yang diedit; `.docx`/`.pdf` adalah artefak publikasi.

**Prinsip akhir:**

Jangan membangun Gerailo sebagai aplikasi yang memiliki fitur sebanyak mungkin.

Bangun Gerailo sebagai aplikasi yang membuat pemilik usaha merasa bahwa memperkenalkan produk, mengelola pesanan, pekerjaan, pelanggan, dan uang bisnisnya menjadi jauh lebih mudah.

Itulah nilai produk yang harus selalu dijaga.
