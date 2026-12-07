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
| template_pesan_wa | **BACKLOG C (freeze)** — pustaka template WhatsApp | Template per-status SUDAH ada (`wa-update.ts`, dipakai tombol share); layar pustaka + template kustom + voucher = TIDAK di blueprint |
| rating_ulasan_pembeli | **BACKLOG C — non-kanonik §7.4.10 (DITOLAK)** | Rating/ulasan TIDAK ada sumber data ulasan di kit; aset disimpan, tidak diimplementasi |
| pelacakan_pekerjaan_work_mode | **BACKLOG C — blueprint §5.2 Work Mode (backlog pengembangan berikutnya)** | Tracking pekerjaan untuk bisnis jasa; TIDAK di scope launch |
| katalog_layanan_work_mode | **BACKLOG C — blueprint §5.2** | Katalog layanan/"mulai dari" untuk bisnis jasa; TIDAK di scope launch |
| detail_progres_pekerjaan | **BACKLOG C — blueprint §5.2** | Update progres + foto lapangan untuk Work Mode |
| pekerjaan_selesai_serah_terima | **BACKLOG C — blueprint §5.2** | Serah terima + POD pekerjaan untuk Work Mode |
| onboarding_cepat_30_detik | **BACKLOG C** | Onboarding 1 layar "30 detik" + pilihan mode Produk/Jasa/Keduanya; M1 saat ini 3 langkah produksi — desain = kandidat poles M1 pasca-launch |
| landing_page_v4 | **BACKLOG C — pascalaunch** | Landing marketing desktop (hero, sebelum-sesudah, 3 pilar, harga Starter/Pro Rp49rb) — pengganti/penyempurna `/mulai` minimal; konten harga = kandidat review legal/billing |
| design system | **BACKLOG C — tokens** | Instance Design System (DESIGN_V2) tidak terekspor otomatis via MCP (htmlCode n/a); token terbaca dari `code.html` per layar (identik §2 UI-UX) |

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
