# STITCH-DESIGN.md — Sumber Visual Frontend (Google Stitch)

> Status: sumber visual resmi frontend (keputusan founder 20 Nov 2026 — LESSONS #11).
> **PROJECT AKTIF (Rule Refresh, ACC founder 7 Des): `9722280792257201400`
> "GERAILO WhatsApp Business Ops Platform"** (DESIGN_V2, origin REMIX, 23 layar +
> Design System; pasangan SSoT fungsional = **blueprint v2.2**). Project lama
> `8938791381969893546` = **RETIRED** (menyimpan dokumen, bukan desain).
> `design/stitch/` = ekspor in-place dari project aktif per 7 Des 2026
> (`docs/evidence/ui-stitch-rebaseline/delta-map.json`; bukti hash + guard metrik).
> Komposisi & tampilan layar mengikuti design Stitch; token warna/font, bahasa UI,
> aksesibilitas, dan aturan kit tetap mengikuti `docs/UI-UX.md` §1–2 dan `rules/`.
> Bila Stitch diam tentang sesuatu (layar belum didesain), lanjutkan dengan pola
> gaya Stitch + panduan `docs/UI-UX.md` §4.

## Apa ini

10 layar hasil Google Stitch (HTML Tailwind + screenshot PNG) untuk alur inti Gerailo,
dibuat dari design system kit sendiri: teal `#0F766E`, mint `#CCFBF1`, bg `#F7F8FA`,
teks `#17212B`/`#667085`, border `#E6E9ED`, status `#15803D/#D97706/#DC2626/#2563EB`,
font Inter dengan tabular-nums, radius 8–16px, tombol ≥48px, bottom nav 64px — token
identik dengan `docs/UI-UX.md` §2. Audit 20 Nov 2026: SESUAI, diadopsi sebagai acuan
visual frontend. Aset asli tersimpan di `design/stitch/<layar>/` (code.html + screen.png)
plus `design/stitch/ringkas_operasional_umkm/DESIGN.md` (design brief sumber).

## Workflow frontend (keputusan founder)

Per modul: backend/data/RPC + golden test hijau DULU → wiring UI mengikuti design
Stitch layar terkait (komposisi, komponen, microcopy) → polish: token `docs/UI-UX.md`
menang di atas Stitch, bahasa UI Indonesia sehari-hari, tanpa istilah teknis, angka
tabular via `money.ts`, target sentuh ≥44px. Layar tanpa design Stitch dibangun
dengan pola gaya Stitch. Tidak ada perubahan skema/tabel/RPC karena Stitch — Stitch
hanya menyentuh lapisan presentasi.

## Peta layar Stitch → modul kit

| Layar (design/stitch/) | Modul / layar kit | Catatan audit |
|---|---|---|
| beranda_operasional | Beranda (UI-UX §4) | CTA Smart Paste menonjol; "Perlu Ditangani"; aktivitas terkini |
| kelola_pesanan | Pesanan (§4 + §4.1) | 4 work lane seller; aksi berbeda per status; penanda DP/sisa; enum internal tidak ditampilkan |
| smart_paste_whatsapp | Smart Paste (§4 + M3) | Teks sumber dipertahankan; chip Cocok/Periksa; ongkir diminta konfirmasi — sesuai rules/02 |
| detail_order_pembayaran | Pembayaran & Pengiriman (§4 + M4) | Konfirmasi pembayaran + tagih via WA; histori |
| keuangan_sederhana | Keuangan (M7) | Saldo, uang masuk/keluar, tagihan pelanggan (UMP), ekspor PDF/CSV |
| catat_uang_keluar | Pengeluaran (P1) | Form singkat beban operasional |
| produk_stok | Produk & Stok (M2/M5) | Daftar + stok + status teks |
| pengaturan_usaha | Pengaturan + profil usaha (M1) | — |
| pelacakan_pesanan_pembeli | M8 halaman pembeli (§8) | Timeline subset sesuai status; masking PII (0813-****-9988); salin rekening; CTA WA |
| katalog_produk_publik | M9 Fase 1 katalog (§9) | Header toko, kategori chips, harga promo dicoret, share/salin link |
| pesanan_sukses_delivered | **BACKLOG C (freeze)** — detail varian SELESAI/Delivered | Timer auto-selesai 24 jam, POD geotagged, komplain, voucher = TIDAK di blueprint |
| konfirmasi_selesai_pembukuan | **BACKLOG C (freeze)** — interstitial dampak pembukuan | Target omzet + minta ulasan = FITUR-BARU; kartu dampak (kas/piutang) = baca view existing, nanti di G6 |
| template_pesan_wa | **BACKLOG C - ARSIP (17 Des 2026)** (freeze, bukan SSoT aktif) - pustaka template WhatsApp | Template per-status SUDAH ada (`wa-update.ts`, dipakai tombol share); layar pustaka + template kustom + voucher = TIDAK di blueprint |
| rating_ulasan_pembeli | **BACKLOG C — non-kanonik §7.4.10 (DITOLAK)** | Rating/ulasan TIDAK ada sumber data ulasan di kit; aset disimpan, tidak diimplementasi |
| pelacakan_pekerjaan_work_mode | **FASE 7 WORK ORDER — SSoT AKTIF (IN; ACC Blueprint v2.9 19 Des 2026)** | Pelacakan Publik `/t/{token}` — Work Order (Jasa/Proyek) masuk MVP publish |
| katalog_layanan_work_mode | **BACKLOG C — di luar scope Fase 7 (ACC v2.9)** | Katalog Layanan Publik = BACKLOG (keputusan founder #9) |
| detail_progres_pekerjaan | **FASE 7 WORK ORDER — SSoT AKTIF (IN; ACC Blueprint v2.9 19 Des 2026)** | Detail & Update Progres Pekerjaan — referensi desain; acuan versi final ditetapkan technical spec bersama `detail_update_progres_pekerjaan` |
| pekerjaan_selesai_serah_terima | **FASE 7 WORK ORDER — SSoT AKTIF (IN; ACC Blueprint v2.9 19 Des 2026)** | Selesai & Serah Terima — foto after wajib ≥1, nama penerima, stempel waktu |
| onboarding_cepat_30_detik | **M1 Extended E6 + W4-0033 — diimplementasi** (`/onboarding-cepat`, 16 Des) | 1 layar "Setup Cepat • Cuma 30 Detik" (C1); **3 kartu radio jenis usaha** Jual Produk (`produk`), Jasa & Proyek (`jasa`), Keduanya (Produk + Jasa) (`campur`, badge "Populer") — default terpilih `campur` mengikuti Stitch, whitelist `create_business` 0033 (3 baru + 4 legacy), fitur Work Mode diaktifkan sebagai Fase 7 MVP publish via amendemen v2.9 (ACC 19 Des 2026); tanpa multi metode bayar (C3); checkbox contoh order tidak pre-check; "Lewati dulu" → `/onboarding` (C7); teks marketing ACC 15 Des |
| landing_page_v4 | **BACKLOG C — pascalaunch** | Landing marketing desktop (hero, sebelum-sesudah, 3 pilar, harga Starter/Pro Rp49rb) — pengganti/penyempurna `/mulai` minimal; konten harga = kandidat review legal/billing |
| design system | **BACKLOG C — tokens** | Instance Design System (DESIGN_V2) tidak terekspor otomatis via MCP (htmlCode n/a); token terbaca dari `code.html` per layar (identik §2 UI-UX) |

### Layar & aset hasil ekspor 15 Des 2026 (re-baseline lokal founder; M1 K11)

| Folder `design/stitch/` | Status / modul | Catatan |
|---|---|---|
| halaman_masuk_login | **M1 K3 — diimplementasi** | Desain menampilkan tombol Google → **tidak dibuat** (ruling Q1); teks "Buat Toko Gratis (30 Detik)" + trust footer dipakai |
| halaman_daftar_akun_register | **M1 K4 — diimplementasi** | Checkbox consent di desain `checked` → **tidak diikuti** (tidak pre-checked, Q2); tombol Google tidak dibuat; teks marketing "Gratis 100%", "Setup 30 Detik", "Tanpa kartu kredit • 0% komisi transaksi" dipakai + flag `FOUNDER-REVIEW` |
| verifikasi_kode_otp_email | **M1 K5 + Extended E9 — diimplementasi** (`/auth/verify`) | Email penuh sesuai desain (keputusan K1); 6 kotak 48px, timer resend 60 dtk; kartu Promosi/Spam `p-3 rounded-xl bg-background border border-border` + ikon Info Lucide + `<strong>Promosi</strong>/<strong>Spam</strong>` dipisah `border-t` (di atas baris resend — deviasi urutan di-ACC) |
| empty_state_toko_baru | **M1 K9a + Extended E8 — diimplementasi** (Beranda saat belum ada pesanan nyata; `SAMPLE-*` dikecualikan C8) | Progressive checklist dari DB (aktif `bg-primary-container`, selesai `CheckCircle2` hijau + line-through); tombol **"Muat Contoh Order untuk Belajar"** DIPAKAI (ACC C4/E8 — membalik potong Q4); tetap dipotong: kata "Layanan", tombol Notifikasi |
| keuangan_tab_laba_rugi · keuangan_tab_piutang_ump · keuangan_tab_rekap_harian | Selaras 0029 (sudah live) | Desain lokal = acuan tab Keuangan |
| detail_produk_publik | Backlog/poles M9 (belum layar rute) | Kandidat cycle berikut |
| pusat_notifikasi | **BACKLOG C - ARSIP (17 Des 2026)** (FITUR-BARU, belum ada sumber data) | Tidak diimplementasi; data contoh desain bukan fixture test |
| konfirmasi_pesanan_ke_whatsapp | Selaras M8/M4 (template WA existing) | Backlog poles |
| konfirmasi_selesai_update_keuangan | **BACKLOG C** (interstitial dampak pembukuan) | Tidak diimplementasi |
| form_tambah_produk_layanan_hpp · detail_layanan_quick_brief_wa | **BACKLOG C** (di luar scope Fase 7; ACC v2.9) | Tidak diimplementasi; form produk M2 existing tetap (Detail Layanan Quick-Brief = BACKLOG) |
| detail_update_progres_pekerjaan | **FASE 7 WORK ORDER — SSoT AKTIF (IN; ACC Blueprint v2.9 19 Des 2026)** | Detail & Update Progres Pekerjaan — layar IN Fase 7 |
| landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm | **PRODUKSI INTERNAL BETA 17 Des + copy Work Mode live PRODUKSI 23 Des 2026** | `/mulai` Landing v4 production (`fase-0-landing-v4-production-v1` + `landing-v4-copy-production-v1` 23 Des, Worker `b3cb4620-…`); harga/paket/Pro tetap "Segera hadir" (review legal/billing backlog); production gate T4 selesai (bukan Go-Publish) |
| template_pesan_whatsapp_operasional | **BACKLOG C - ARSIP (17 Des 2026)** | Template per-status sudah ada di `wa-update.ts`; tidak diimplementasi ulang |
| logo_splash_screen_gerailo · favicon_address_bar_gerailo_64x64 · icon_pwa_homescreen_gerailo_512x512 · image_2f71fc.png · screen_e68d36.png | Aset brand (sudah terpasang 23 Nov/7 Des) | Sumber ekspor; tidak memicu perubahan kode |
| design_system.md · panduan_desain_ui_ux_umkm_whatsapp.md · gerailo_blueprint.md | Dokumen referensi (bukan layar) | Token final = `apps/web/src/index.css @theme` |

**Catatan 17 Des 2026 (ACC founder Gate PREP Opsi C):** `pusat_notifikasi`, `template_pesan_wa`, `template_pesan_whatsapp_operasional` = **ARSIP — BACKLOG C (bukan SSoT aktif)**; tidak diimplementasi dan data contoh desain tidak boleh menjadi fixture test. Buka kembali hanya lewat ACC eksplisit + amendemen blueprint v2.9; badge notifikasi `HeaderToko` tetap DITOLAK; label "Segera hadir" tidak dipakai.

**Catatan 19 Des 2026 (ACC Blueprint v2.9 — Opsi B Expand MVP Scope):** Work Order (Jasa/Proyek) masuk **MVP publish** sebagai Fase 7; acuan lengkap `docs/SSOT/Blueprint_v2.9_Amendment_WorkOrder.md`. Layar **IN** fase ini: Mode Switcher `/orders` (di layar kelola pesanan existing), Detail & Update Progres (`detail_update_progres_pekerjaan` / referensi `detail_progres_pekerjaan`), Pelacakan Publik `/t/{token}` (`pelacakan_pekerjaan_work_mode`), Selesai & Serah Terima (`pekerjaan_selesai_serah_terima`). **BACKLOG**: Katalog Layanan Publik (`katalog_layanan_work_mode`), Detail Layanan Quick-Brief (`detail_layanan_quick_brief_wa`), `form_tambah_produk_layanan_hpp`. Data contoh desain bukan fixture test (no-fabrication); ikon Lucide only; copy Landing v4 "Segera hadir" Work Mode dipertahankan sampai deploy produksi Work Order.

### Mapping ikon Material Symbols → Lucide (M1 K11 — dokumentasi, bukan file runtime)

Ruling #11/#122: implementasi **Lucide only**; `material-symbols-outlined` dilarang (guard global `apps/web/src/lib/ikon-guard.ts`). **Tidak ada** `src/lib/icon-map.ts` runtime (dead code — ACC PREP M1). Mapping nama ikon desain → komponen Lucide (atribut `data-icon` menjaga nama desain untuk selector smoke):

| Material Symbols (desain) | Lucide | Catatan pemakaian |
|---|---|---|
| verified_user / verified | BadgeCheck | badge hero login, badge profil toko |
| mail | Mail | field email login/register |
| mark_email_read / mark_email_unread | MailCheck | info kode 6 digit, ikon OTP |
| arrow_forward | ArrowRight | CTA submit auth |
| arrow_back | ChevronLeft | tombol kembali / ganti email |
| lock | Lock | trust footer auth |
| bolt | Zap | badge daftar "Buka Toko Pertama" |
| storefront | Store | pill "Katalog Rapi" |
| local_shipping | Truck | pill "Tracking Klien" |
| calculate | Calculator | pill "Hitung HPP" |
| chevron_right | ChevronRight | checklist empty state |
| check_circle | CheckCircle2 | toast, trust item katalog, step selesai checklist |
| info | Info | kartu Promosi/Spam OTP (E9) |
| auto_awesome | Sparkles | tombol "Muat Contoh Order untuk Belajar" (E8) |
| inbox | Inbox | empty orders placeholder Beranda Toko Baru (E8) |
| shopping_bag | ShoppingBag | ikon metode `businesses.metode_bayar` (M1 base) |
| delete | Trash2 | tombol hapus bukti / hapus contoh order |
| search_off | SearchX | empty state katalog |
| link / chat | Link2 / MessageCircle | share & WA katalog |
| format_image_left | Sparkles (pengganti visual) | trust section katalog |
| settings · notifications | Settings · Bell | **notifikasi tidak diimplementasi** (backlog) |

## Divergensi & keputusan (mengikat)

| Temuan di Stitch (project aktif `9722280792257201400`, re-baseline 7 Des) | Keputusan |
|---|---|
| Bottom nav: Beranda, Pesanan, aksi tengah "Paste" (teal menonjol), Produk, Keuangan | Ikuti Stitch — nav lama diganti; Pengaturan/Lainnya pindah ke ikon profil di header (UI-UX §3 diperbarui) |
| Filter chip status DB pada `kelola_pesanan`/`detail_order_pembayaran` | UI-only 25 Nov: 4 work lane (Pesanan Baru · Diproses · Siap Dikirim · Selesai); `DP_DITERIMA` jadi badge pembayaran, bukan langkah fulfillment; satu Next Best Action per order |
| **Katalog desain baru TIDAK lagi memuat keranjang & angka stok** (re-baseline 7 Des: `keranjang=false`, `angkaStok=false`) | Selaras rules/00 §14 + putusan keranjang B — chip status saja; keranjang tetap backlog (kandidat amendemen v2.3) |
| Rating "4.9 (120+ terjual)" pada produk katalog | Rating TOLAK (tidak ada sumber data ulasan di kit). "terjual" boleh tampil saat agregat order tersedia (P2 analitik katalog) |
| "Estimasi Tiba" masih di desain pelacakan | **Tetap DILUAR poles** — putusan C: tidak ada sumber data ETA (fabrikasi = larangan); butuh keputusan sumber data (input manual vs API kurir) = backlog |
| Gradasi teal halus pada kartu hero (Beranda/Keuangan) | Boleh sebagai satu-satunya pengecualian aturan "tanpa gradasi" §2 — hanya kartu hero; sisanya flat |
| Ikon Material Symbols | Implement tetap Lucide (stack §2); bentuk/posisi ikut Stitch |
| Timeline buyer 5 langkah (subset) | Kit tetap 9 langkah §8.3 — Stitch hanya menampilkan langkah yang relevan dengan status saat ini; konsisten, bukan konflik |
| Logo mockup "Ringkas WhatsApp Business" | Placeholder nama produk; footer halaman publik tetap "diterbitkan melalui Gerailo" sampai keputusan merek final |
| Header app desain baru: nama usaha + chip "Buka" + ikon notifikasi dengan badge angka | TOLAK untuk MVP — notifikasi tanpa sumber data (badge angka = karangan); ikut pola "tanpa klaim tanpa data" |

## Gap — layar belum didesain Stitch (tiru pola gaya Stitch)

Onboarding 3 langkah (M1) · form pesanan manual (M4) · pelanggan (M6) · laporan
lengkap laba rugi/arus kas/piutang (M7) · inbox order_leads + konversi (M9 Fase 2) ·
landing + harga + trial · layar katalog seller (share + QR + toggle katalog aktif) ·
lapor bukti bayar di halaman pembeli (M8 P1). Saat membuatnya: token §2, mobile-first
390px, kartu radius 14–16px dengan border #E6E9ED, chip status konsisten, CTA teal
≥48px, satu aksi utama per layar.
