# ROADMAP.md — 4 Sprint Menuju Launch 19 Desember 2026

> Sumber: SSoT Bab 11. Tanggal = komitmen. Terlambat → pangkas scope modul,
> JANGAN geser tanggal. Perbarui status di AGENTS.md tiap akhir sesi.
> **Status 8 Des 2026: arsip sprint W1–W4 di bawah tetap sebagai sejarah; urutan
> kerja aktif = ROADMAP L2 (Ruling L1/L2) di bagian berikut.**

## ROADMAP L2 — Ruling L1/L2 (ACC founder 8 Des 2026, mengikat)

> **L1** = go-live produksi (sudah terjadi) → MVP blueprint kanonik + design
> Stitch aktif **wajib tuntas**; backlog = **pekerjaan sekarang**. **L2** = launch
> promosi; gate = **Track D bisnis + security**. **19 Des = checkpoint
> stabilisasi**, bukan tenggat L2. Soak ≥2 hari tetap praktik wajib. Konsep
> "paska-launch" **DIHAPUS**; konsep "pilot" **DIHAPUS** (DoD #11 diamendemen).
> Freeze diamendemen: **"scope = blueprint kanonik + desain aktif"**. Tanpa
> tanggal-batas (Rule Refresh tetap); estimasi = ukuran S/M/L, bukan janji tanggal.

| Track | Definisi | Isi prioritas (verifikasi 8 Des) | Estimasi |
|---|---|---|---|
| **A — MVP kanonik + desain aktif tuntas** | Elemen blueprint/desain yang datanya SUDAH ada (nol DB) | **G8c Keuangan lanjutan — SELESAI produksi 8 Des** + **G8d poles visual — SELESAI produksi 9 Des** + **0026 Catat Uang Masuk — SELESAI produksi 9 Des** + **0027 Saldo Operasional — SELESAI produksi 9 Des** + **0028 Bukti Transfer / Struk — SELESAI produksi 9 Des** + **G8f-1 Adopsi Design System (token + Keuangan) — SELESAI produksi 9 Des** + **0029 Tab Keuangan 4 tab ala desain — SELESAI produksi 10 Des** (tag `0029-production-v1`; view `v_laba_produk_bulan` + Laba Rugi/Piutang & UMP/Rekap Harian + bottom-sheet riwayat): halaman Keuangan = struktur 4 tab 100% desain (polish elemen lama di luar struktur = G8f-2); **sisa**: G8f-2 sweep halaman lain (Beranda→Pesanan→Produk→Pengaturan→Auth→publik; pasca-checkpoint 19 Des), tombol "Batalkan pengeluaran", lampir bukti pasca-simpan, badge Seimbang/tutup kas fisis (FITUR-BARU), pemetaan rekening, unit satuan produk; **G8e ditutup tertulis**; ikon Material Symbols vs Lucide = backlog G8g | S–M / item |
| **B — Backend/DB/security/utang teknis** | Butuh migrasi/kolom/bucket/view atau enforcement | **Keterangan pengeluaran + guard DRAFT — SELESAI produksi 8 Des** (tag `0025-production-v1`: kolom `journal_entries.keterangan` ≤200, post_journal 7-arg, catat 5-arg, DRAFT ditolak); **Cycle B-1 DB: 3 view WIB (`v_rekap_harian`/`v_arus_kas`/`v_pnl_bulan`) + REVOKE `bank_accounts` (celah #89) — PRODUKSI INTERNAL BETA 23 Des 2026 (tag `track-b1-production-v1` → `7c44da0`; ACC founder "ACC PRODUCTION TRACK B-1"; `production.yml` run `51278441088`; migrasi `0038_wib_revoke` ter-apply produksi; bundle `index-DOy5rJQc.js`, Worker `34d15bbc-5226-4d31-8bcc-d1d1340c859d`, rollback `b3cb4620-…`; smoke produksi read-only 15/15 PASS; staging commits T0–T4 `22021d2`→`7c44da0`; pgTAP **37/1217** · Vitest 598; CI `51251654229` · `51253189678` · `51257298811` · `51275525041`; evidence `docs/evidence/wib-rekap/` + `bank-accounts-revoke/` + `produksi/`)**; **Cycle B-2 Infra: R2 `gerailo-backups` + `restore-test-production` — PRODUKSI INTERNAL BETA 23 Des 2026** (R2 bucket `gerailo-backups` privat 30 hari + upload staging/production; `restore-test-production` manual dispatch; counts match 12 tabel; evidence `docs/evidence/r2-backup/`); **Cycle B-3 Partial: OTP Custom + OPSI Custom — PRODUKSI INTERNAL BETA 24 Des 2026 — OVERRIDE SOAK oleh founder** (tag **`track-b3-partial-production-v1` → `6fb710c`**, SEBELUM docs penutup #75; ACC `"ACC PRODUCTION TRACK B-3 PARTIAL"` + `"OVERRIDE SOAK — DEPLOY TRACK B-3 PARTIAL PRODUKSI SEKARANG"`; `production.yml` run **`51538476709`** @ `6fb710c` 2/2, approval env production `28735554315` via API `pending_deployments` deployment `8814916618`; **`0039_opsi_custom.sql` ter-apply produksi**; bundle produksi `index-DOy5rJQc.js` (CSS `index-De7tLWPC.css`, identik produksi sebelumnya; staging `index-CFfQ0gfN.js` karena env build), Worker **`3023ec78-ef64-48c2-98d0-42bd6fa63c1b`**, rollback `34d15bbc-5226-4d31-8bcc-d1d1340c859d`; smoke produksi read-only **9/9 PASS** + staging 7/7 + regresi 10/10 & 18/18; `0039_opsi_custom.sql` additive JSONB + types `55d4e58`, config Auth `ac890b6`, Vitest 610 (83 file), pgTAP 37/1217, CI staging `51483068911` @ `6903846` 4/4 (pra-T8b `51480072236` @ `2749e70`); ACC "DB+OTP saja": OP-7/8/9 UI/toggle/gating sengaja tidak diimplementasi; ACC Opsi A 24 Des: staging+produksi dilaporkan sudah 6 digit + link (per founder; agent tidak ubah/verifikasi dashboard cloud, SSoT lokal token-only, `docs/ENV-SETUP.md` §4.1); evidence `docs/evidence/track-b3p-produksi/` + `otp-custom/` + `opsi-custom/`; LESSONS #156); **Backlog Teknis Track B (4 item) = SELESAI STAGING — REVIEW MERGE 24 Des** (`plans/W4-BACKLOG-TEKNIKAL-TRACK-B.md`; CI `51553301179` @ `7c44bba` 4/4; fixture `katalog-pelacakan-smoke` JWT owner `bank_accounts` GREEN 22/22 + komentar WIB `use-reports.ts`; **evaluasi tertulis saja**: rate-limit Worker 4 inline limiter per request → 429 tak tercapai, tetap backlog butuh ACC baru + `production.yml`; `pwa-smoke` CDP absen = EVALUATED / TIDAK LULUS; evidence `docs/evidence/backlog-teknis-track-b/`; LESSONS #157); sisa: gateway langganan Midtrans/Xendit (DITUNDA total), fix limiter module-scope + probe 429, jalankan `pwa-smoke` saat CDP HP tersedia, invoice PDF/dunning/billing history, verify manual founder HP produksi, Go-Publish Track D terpisah | M–L |
| **C — FITUR-BARU / backlog non-kanonik** | Tidak ada di blueprint v2.2 → **butuh amendemen tertulis** sebelum kode | Catat Masuk (butuh RPC pasangan); keranjang ringan katalog (kandidat amendemen v2.3 — rancangan golden test tersimpan); Landing v4; Onboarding 30 detik; search+filter chips katalog; "Estimasi Tiba" (butuh sumber data); Rating/Ulasan = **DITOLAK** (tetap) | L |
| **D — Bisnis/ops (gate L2)** | Founder-owned; bukan sprint engineering | Bentuk hukum penyelenggara + alamat legal; UptimeRobot; iOS homescreen + cek iOS fisik; CEK10 akun baru; verify HP per cycle; materi promosi/landing marketing; kanal dukungan WA; **Uji Penerimaan** (pengganti konsep "pilot") | founder |

**Urutan eksekusi L2**: A (G8c Keuangan) → B prioritas security/utang
(`bank_accounts` REVOKE, view WIB) → C hanya setelah amendemen blueprint
tertulis → D paralel founder. Setiap merge tetap soak ≥2 hari; **19 Des =
checkpoint stabilisasi** + keputusan go/no-go promosi.

## RULING UI-FIRST BETA — ACC founder 16 Des 2026 (mengikat)

> Menggantikan gate eksekusi L2 di atas untuk **cycle internal**; Gate Go-Publish tetap terpisah.

| Poin | Keputusan |
|---|---|
| Pisah 3 status | **Staging** (kerja) → **Production Deploy** (internal beta, per modul, via CI) → **Go-Publish** (promosi publik, gate Track D terpisah) |
| Soak/checkpoint/freeze | **Tidak blokir cycle internal**; hanya blokir Go-Publish |
| Production deploy | Boleh per modul setelah **CI 4/4 + smoke + tag + approval founder** |
| Yang tetap kaku | Jurnal immutable, BIGINT via `money.ts`, RLS, no-fabrication, RED-first, evidence, CI-only deploy, migrasi forward-only + types |
| Urutan modul | 1) **G8f-2 Tahap C + audit Fase 2** (Beranda, Produk & Stok, Form Tambah Produk/Layanan HPP) → 2) Fase 3 sisa → 3) Fase 0 Landing v4 → 4) Fase 6 Pusat Notifikasi + Template WA → 5) Fase 7 Work Mode |
| Lane aman paralel | Refresh smoke katalog S1–S20 |

**Catatan 17 Des 2026 (ACC founder Gate PREP Modul 5 - Opsi C): Fase 6 Pusat Notifikasi + Template WA DITUNDA ke BACKLOG C.** Pertentangan dokumen: baris "Urutan modul" di atas menyebut Fase 6 sebagai urutan ke-4, tetapi `docs/STITCH-DESIGN.md` (pusat_notifikasi, template_pesan_wa, template_pesan_whatsapp_operasional = BACKLOG C) + blueprint v2.8 §8.2 (Template pesan pelanggan + otomatisasi notifikasi = backlog pengembangan berikutnya) + `rules/00` §1 (scope freeze) menang per hierarki SSoT ⇒ FITUR-BARU dilarang tanpa amendemen blueprint + ACC eksplisit. **Tidak ada M10; M1–M8 final.** Folder `design/stitch/pusat_notifikasi`, `template_pesan_wa`, `template_pesan_whatsapp_operasional` = **ARSIP (bukan SSoT aktif)**. Badge notifikasi `HeaderToko` tetap DITOLAK; label "Segera hadir" TIDAK dipakai untuk Fase 6. Buka kembali hanya dengan ACC eksplisit + amendemen blueprint v2.9 yang mendefinisikan scope notifikasi (read-only derived vs tabel DB + "Tandai dibaca"), template custom (DB vs client-side), data source (`orders`/`payments`/`payment_reports` derived vs real-time), Work Mode bila ada; no-fabrication (data contoh desain bukan fixture test), ikon Material Symbols → Lucide (guard #122), masking PII template WA (rules/00 §13–§14), dan penulis tunggal serial untuk migrasi/RLS/RPC (SWARM-DISCIPLINE).

**Catatan 19 Des 2026 (ACC founder — Opsi B Expand MVP Scope: Work Order masuk MVP publish):** Work Order (Jasa/Proyek) resmi masuk **MVP publish** sebagai **Fase 7** melalui amendemen tertulis **Blueprint v2.9** (`docs/SSOT/Blueprint_v2.9_Amendment_WorkOrder.md`; changelog v2.9 di dokumen induk) — **Go-Publish ditunda +3–5 cycle ECC (~2–3 bulan), ACCEPTED founder**. Keputusan founder yang mengikat: `work_orders` **tabel baru** (pisah dari `orders`); dependensi migrasi `business_members` → `work_order_core` (file numerik berurutan `0034_business_members` → `0035_work_order_core` → `0036_work_order_jurnal`); token publik `nomor` (#WRK-XXXX) + `share_token` + RPC `get_public_work_order` (masking/rate-limit/no-store) di `/t/{token}`; COA memakai `5-5010` HPP Jasa, `6-6020` Biaya Tenaga, `2-2020` Utang Supplier + perluasan whitelist `_journal_event` untuk Tj1–Tj5 (tanpa akun COA baru); Revenue actor **Owner review → `mark completed`** (teknisi `in_progress → completed`; pengakuan pendapatan dipicu aksi final Owner/Admin); RLS teknisi: `SELECT/UPDATE` work order sendiri, **DENY** `journal_*`, `payments`, `work_payments`, `expenses`, `accounts`, products/HPP, work order lain; payment model **single source `work_payments`** (RPC atomik) dengan `dp_received`/`payment_status` cache; scope layar **IN** = Mode Switcher `/orders`, Detail & Update Progres, Pelacakan Publik `/t/{token}`, Selesai & Serah Terima; **BACKLOG** = Katalog Layanan Publik, Detail Layanan Quick-Brief; copy Landing v4 "Segera hadir" Work Mode **dipertahankan sampai deploy produksi Work Order**. Urutan wajib berikut: Technical Spec Work Order → `/ecc-prep` → PLAN → EXECUTE serial (RED-first). Track C di atas tidak lagi memuat Work Mode ×4.

**Cara kerja per modul**: PREP audit desain Stitch vs implementasi (gap visual / gap fungsional / FITUR-BARU) → PLAN (UI-first; gap fungsional yang ada di blueprint dikerjakan dengan SOP ECC; FITUR-BARU butuh amendemen blueprint/ACC) → EXECUTE serial lane + RED-first → `/ecc-review` MERGE → staging CI → production deploy internal (opsional) → catat evidence/LESSONS. Gerailo.com boleh dipakai internal beta tester; promosi publik menunggu gate Go-Publish.

## Sprint W1–W4 (arsip sejarah — bukan urutan aktif)

| Periode | Fokus | Deliverable | Kriteria selesai |
|---|---|---|---|
| W1 · 19–25 Nov | Fondasi: repo, CI deploy, skema DB+migrasi, auth, COA seed, **M2 produk** (+ kolom katalog M9: foto/deskripsi/kategori/harga promo/tampil_katalog), onboarding dasar; daftar KYC | Produk mentah di staging; CRUD produk jalan; KYC terkirim | Deploy otomatis jalan; pengguna internal bisa daftar & buat produk |
| W2 · 26 Nov–2 Des | **M3 Smart Paste**: parser pola, matching katalog, form konfirmasi, golden test, fallback AI; KYC follow-up | Alur chat→draft order; log ekstraksi aktif | Seluruh kasus uji parser lulus; draft tersimpan & bisa diedit |
| W3 · 3–9 Des | **M4 order & pembayaran** + **M5 stok** + **M6 pelanggan** + mesin jurnal + **M7 laporan inti** + export | Alur ujung-ke-ujung: chat→order→DP→kirim→lunas→laporan | Semua jurnal fixture seimbang; laba rugi & arus kas cocok jurnal |
| W4 · 10–16 Des | **Realita (sinkron 2 Des + 3 Des):** M8 produksi 29 Nov–1 Des (tag `m8-production-v3`); **G1 AppShell produksi 2 Des** (tag `g1-production-v1`); **3–10 Des: slice A profil & identitas toko** (migrasi additive `store_profiles` + bucket publik `katalog-media` + komponen foto + edit profil usaha = sisa M1) **→ slice B katalog M9 Fase 1** (`/toko/{slug}` per Blueprint: header toko + kartu foto 1–3 + kategori + chip ketersediaan + share WA/QR + `og:image` Worker + events `katalog_view`/`wa_click`; foto juga di kartu seller — re-open gap audit G7); **11–16 Des: hardening** (backup/restore, Sentry+status, billing STARTER, landing+trial, legal PDP, onboarding) + **micro-slice `pwa-update` (Opsi A, ACC 3 Des — cek update berkala + toast "Muat ulang"; **SELESAI PRODUKSI 3 Des**, tag `pwa-update-production-v1` → `6b7b997`; lihat `plans/W4-PWA-UPDATE.md`)** + uji iOS fisik + dry run pilot. Molor → pangkas scope dalam slice (urutan pemangkasan: multi-foto → slogan; tak dipotong: og:image, `katalog_aktif`, share), JANGAN geser tanggal | Produk siap jual; navigasi global terealisasi; katalog tayang & teruji; dokumen legal tayang; monitoring aktif | Uji penerimaan 3–5 penjual kenalan lolos tanpa bug penghalang |
| 17–19 Des | Soft launch 10–20 UMKM pilot (17 Des) → **LAUNCH + trial 19 Des** | Pilot aktif; kanal dukungan WA siap | Checklist DoD launch 12/12 (di bawah) |

## Sprint → modul mapping

- W1: infra + M1 (parsial) + M2
- W2: M3 (utama) + M1 selesai
- W3: M4 → M5 → M6 → M7 (urutan beku; M4 sebelum M5 karena jurnal kas dulu)
  - **Deviasi 27 Nov 2026 (ACC founder):** M7 dikerjakan **sebelum M6** —
    urutan aktual W3 = M4 → M5 → M7 → M6. M6 tidak dibatalkan, tetap setelah
    M7; alasan: laporan memvalidasi angka M1–M5 + menutup utang `.env`/smoke.
- W4: realita (2 Des): M8 produksi → G1 AppShell produksi → slice A (profil/identitas, sisa M1) → slice B (M9 Fase 1 katalog + foto + og:image) → hardening + iOS fisik + dry run (11–16 Des)
  - **Slice B produksi 3 Des 2026** (tag `katalog-production-v1` → `927bcf0`): katalog `/toko/{slug}` + foto 1–3 + galeri buyer + og:image Worker + QR/share + events + Smart Paste satu tombol.
  - **ACC 3 Des 2026:** micro-slice `pwa-update` (Opsi A: cek update berkala + toast "Muat ulang") — **SELESAI PRODUKSI 3 Des** (tag `pwa-update-production-v1` → `6b7b997`; regresi katalog 22 CEK hijau). `vite.config.ts` tetap utuh. Lihat `plans/W4-PWA-UPDATE.md`.
  - **Task ① legal PDP produksi 3 Des 2026** (tag `legal-pdp-production-v1` → `e3f19cc`): `/privasi` + `/syarat` konten penuh (ACC founder + 4 penyempurnaan), link footer buyer + Pengaturan + cross-link; smoke 5/5 staging+produksi + regresi katalog 22/22. Lihat `plans/W4-LEGAL-PDP.md`; **gap DoD #8 tersisa**: tautan/consent PDP di form registrasi (perlu ACC).
  - **Task ② G2 Beranda** (ACC 5/5 3 Des): branch `feat/g2-beranda` (PR #1) — hero sapaan, pulse jurnal WIB, aksi cepat, perlu ditangani, aktivitas; unit 16 hijau; merge pasca-tag ①; staging 5/5 + G1 18 + katalog 22 hijau; **produksi 3 Des** (tag `g2-beranda-production-v1` → `556cccc`; smoke produksi 5/5 8,1 dtk + G1 23,1 dtk + katalog 22/22 20,5 dtk). Lihat `plans/W4-G2-BERANDA.md`.
  - **Task ③ backup selesai 3 Des**: workflow `.github/workflows/backup.yml` harian 02:00 WIB staging+produksi (environment `backup`, tanpa reviewer) + restore test staging PASSED (run `47057393793`; integritas jurnal 0 selisih); produksi dump `47058378898`. Sentry menunggu ACC SDK/DSN. Lihat `plans/W4-BACKUP-SENTRY.md`.
  - **Task ④ billing produksi 4 Des**: slice launch aktivasi manual — migrasi `0022` (`app_admins`+`subscriptions`+3 RPC guard), `/admin/billing`, kartu Langganan di Pengaturan, soft tanpa blokir; pgTAP **658**, Vitest **346**; smoke produksi billing 5/5 19,8 dtk + regresi hijau; tag `billing-production-v1` → `e090617`. Gateway ditunda (ADR-6). Lihat `plans/W4-BILLING.md`.
  - **Sesi launch-gate selesai produksi 6 Des** (tag `launch-gate-production-v1` → `f851ead`): landing minimal `/mulai`+`/daftar` (DoD #5), consent PDP registrasi (DoD #8), `trial_start` 0023 (DoD #5), Sentry live (DoD #10; status page = UptimeRobot founder), fallback billing manual (DoD #6), PostHog event live, DATA-MODEL sinkron (**MIGRASI=SSoT**); pgTAP **678**, Vitest **358**; smoke produksi 12/12 + regresi 5 suite. Lihat `plans/W4-LAUNCH-GATE.md`.
  - **Cycle UI-STITCH-1 Modul 1 (aliran order) produksi 7 Des** (tag `ui-stitch-order-production-v1` → `4c166b0`): poles 3 layar Stitch → 4 route (`paste`, `paste-confirm`, `orders`, `orders-detail`); 14 unit RED-first → Vitest **372**; smoke order-stitch 15/15 staging+produksi; bundle `index-i4rKqzIH.js`, Worker `299f2e3d-…`. Lihat `plans/W4-UI-STITCH-1-ORDER.md`. Urutan modul poles berikutnya (ACC): **katalog+pelacakan → beranda → produk_stok → pengaturan**; micro-slice aset brand (logo/splash/icon) setelah Modul 1 sebelum Modul 2.
  - **Micro-slice aset brand (UI-STITCH-1a) produksi 7 Des** (tag `brand-assets-production-v1` → `4f1d914`): audit placement (sudah live sejak `8252df5`; file Stitch = preview 200×200); delta `apple-touch-icon.png` opaque 180 `colorType=2`; smoke produksi 8/8 aset + manifest 4 ikon; ikon homescreen Android terbukti. Lihat `plans/W4-UI-STITCH-1a-ASET-BRAND.md`.
  - **Cycle UI-STITCH-2 Modul 2 (katalog+pelacakan) produksi 7 Des** (tag `ui-stitch-katalog-pelacakan-production-v1` → `3d09ea2`): poles 2 layar publik + smoke S1–S20 + regresi 5 suite; evidence `docs/evidence/ui-stitch-katalog-pelacakan/`. Lihat `plans/W4-UI-STITCH-2-KATALOG-PELACAKAN.md`.
  - **Cycle UI-STITCH-3 (poles gabungan) produksi 7 Des** (tag `ui-stitch-3-production-v1` → `eb8044e`): delta re-baseline dipoles — Beranda/Produk/Pengaturan/Keuangan + sisa delta publik; smoke produksi S1–S20 + katalog + beranda + order-stitch 15/15; elemen Work Mode/Catat Kas/badge notifikasi/mode operasional = backlog (stop condition). Lihat `plans/W4-UI-STITCH-3-POLES-GABUNGAN.md`.
  - **Cycle UI-STITCH-4 (poles Pengaturan lanjutan) produksi 8 Des** (tag `ui-stitch-4-production-v1` → `5d42ec1`): kartu WA usaha (wa.me + salin + empty-state jujur) + restyle kartu profil; kuota AI DIBUANG; elemen desain terlarang (Mode Operasional/Pustaka/Jam Operasional/verified/kuota) = backlog C. Smoke pengaturan 7/7 + regresi m8-t10 + katalog; evidence `docs/evidence/ui-stitch-4/`. Lihat `plans/W4-UI-STITCH-4-PENGATURAN-LANJUTAN.md`.
  - **Cycle G8 Catat Uang Keluar produksi 8 Des** (tag `g8-production-v1` → `75cc76a`): migrasi `0024` (RPC `catat_pengeluaran` T9 via `post_journal` + `reversi_pengeluaran` koreksi; REVOKE K2) + panel Keuangan; pgTAP **708** + Vitest **385**; smoke staging g8 11,6 + produksi 13,3 + regresi; evidence `docs/evidence/g8/`. Lihat `plans/W4-G8-UANG-KELUAR.md`.
  - **Cycle G8b "Keuangan ala Stitch" produksi 8 Des** (tag `g8b-production-v1` → `d1df93a`): modal bottom-sheet Catat Uang Keluar (7 chip kategori c, quick chips BIGINT, sumber tanpa saldo, tanggal native N2) + CTA (panel G8 dihapus) + kartu inflow/outflow `v_arus_kas` + Riwayat Kas Terbaru label N1; **murni UI nol DB**; Vitest **393**; smoke staging 12,6 + produksi 14,3 + fix z-index modal; evidence `docs/evidence/g8b/`. Lihat `plans/W4-G8B-KEUANGAN-ALASTITCH.md`.
  - **Cycle G8c "Keuangan lanjutan" produksi 8 Des** (tag `g8c-production-v1` → `ad42920`): chips periode (journal_lines WIB eksak), kartu Ringkasan Laba Rugi (`v_pnl_bulan`, SAK EMKM), Piutang & UMP + **Catat Lunas** (`record_payment` → T4; lunas ≠ selesai per 0013; N1/N2), Ubah Kategori; **murni UI nol migrasi**; Vitest **400**; smoke staging 24,2 + produksi 16,8; hazard DRAFT = backlog; evidence `docs/evidence/g8c/`. Lihat `plans/W4-G8C-KEUANGAN-PAGE.md`.
  - **Cycle 0025 Catatan Pengeluaran + guard DRAFT produksi 8 Des** (tag `0025-production-v1` → `dc89de9`): migrasi `0025` — `journal_entries.keterangan` (≤200) + `post_journal` 7-arg (reversi salin keterangan) + `catat_pengeluaran` 5-arg + guard DRAFT `_post_payment`; UI catatan posisi desain + label riwayat keterangan (N2); **pgTAP Files=25 Tests=738** (regresi penuh) + Vitest **409**; smoke staging 13,7 + produksi 16,0; evidence `docs/evidence/0025/`. Lihat `plans/W4-0025-CATATAN-GUARD-DRAFT.md`.
  - **Cycle G8d Poles Visual Keuangan produksi 9 Des** (tag `g8d-production-v1` → `7dc3bf8`): header "Laporan & Keuangan", kartu Tagihan Pelanggan (avatar/badge/kolom/WA links/Pengingat), ikon arah, chip Laba Kotor % (BigInt), riwayat kaya (chip akun + waktu relatif), collapsible Rekap Harian + footer; **murni UI nol DB**; Vitest **416**; smoke staging 18,2 + produksi 22,4; **AFTER vs render desain berdampingan** + verify incognito; evidence `docs/evidence/g8d/`. Lihat `plans/W4-G8D-KEUANGAN-VISUAL.md`.
  - **Cycle 0026 Catat Uang Masuk produksi 9 Des** (tag `0026-production-v1` → `6b7d137`): migrasi `0026` — akun `4-4030` (backfill + seed COA 20 via `create_business`, N1) + CHECK kejadian T13/T14 + whitelist post_journal + RPC `catat_pemasukan` (lines eksplisit, template CUT) + `v_pnl_bulan` +4-4030; UI CTA "Catat Masuk" + modal masuk ala desain (4 chip, caption stok, sumber tanpa saldo) + pemilih pesanan ber-piutang → `record_payment` (COD tidak ditawarkan); label riwayat akun lawan (N2); **SSoT v2.4**; **pgTAP Files=26 Tests=775** + Vitest **446**; smoke staging 23/23 19,6 + produksi 23/23 25,7; evidence `docs/evidence/0026/`. Lihat `plans/W4-0026-UANG-MASUK.md`.
  - **Cycle 0027 Saldo Operasional produksi 9 Des** (tag `0027-production-v1` → `0531560`): migrasi `0027` = **view saja** — `v_saldo_akun` (security_invoker; saldo net Kas/Bank; left join 2 baris selalu); UI hero teal Total Saldo (Σ REST eksak + 2 pill COA + caption) + **mata = toggle SEMUA angka saldo** (hidden `Rp ••••` + attr dihapus) + "Saldo: Rp…" 2 modal + **Dampak Saldo Otomatis** (± nominal live; hanya nominal>0); `saldo.ts` negatif aman (N1); smoke RED SEBELUM UI (koreksi urutan #114-4); **pgTAP Files=27 Tests=791** + Vitest **455**; smoke staging 27/27 24,6 + produksi 27/27 25,9; evidence `docs/evidence/0027/`. Lihat `plans/W4-0027-SALDO.md`.
  - **Cycle 0028 Bukti Transfer / Struk produksi 9 Des** (tag `0028-production-v1` → `2f685d0`): migrasi `0028` — bucket privat `bukti-transaksi` (1 MB config; jpeg/png/webp) + tabel `journal_bukti` (entry_id unique FK RESTRICT; CHECK path `{business_id}/{entry_id}/{uuid}` — N1 nama file UUID) + RLS owner + policy storage 4 arah + REVOKE (#74); jurnal immutable utuh; TANPA RPC/endpoint baru (createSignedUrl client-side — Q5); UI seksi bukti 2 modal (badge Opsional; posisi Tanggal→Bukti→Dampak) + alur dua-fase Simpan→upload→lampir (gagal = pesan jujur) + chip "Bukti terlampir" + LightboxBukti (N3 TTL 10 mnt + re-fetch) + Hapus Bukti (N2); **pgTAP Files=28 Tests=821** + Vitest **463**; smoke staging 31/31 (1,1 mnt) + produksi 31/31; evidence `docs/evidence/0028/`. Lihat `plans/W4-0028-BUKTI.md`. **Checkpoint 19 Des = status Track D founder.**
  - **Cycle G8f-1 Adopsi Design System Stitch produksi 9 Des** (tag `g8f-production-v1` → `473f67a`): **nol DB** (pgTAP 821 & Vitest 463 tetap); Tahap token — `@theme` 53 warna Material-3 nilai eksak (`design-tokens.json` ekstrak code.html; `ink→#121c26`; `primary→#005c55` N2; `primary-soft` legacy) + skala tipografi v4 `--text-*`; Tahap sweep Keuangan — `reports-daily.tsx` saja (hero primary-container + on-primary-container + headline-lg; CTA desain; Dampak on-surface-variant; peta mekanis ≈130; LaporanShell tak disentuh); RED computed-style SEBELUM sweep (31+3); smoke staging 34/34 + M8/katalog 3/3+3/3 + produksi 5/5 suite; LESSONS #117; **SSoT v2.5**; sisa delta jujur: ikon (G8g) + halaman belum sweep = **G8f-2 pasca-checkpoint 19 Des**. Lihat `plans/W4-G8F-DESIGN-SYSTEM.md`.
  - **Cycle 0029 Tab Keuangan ala Stitch produksi 10 Des** (tag `0029-production-v1` → `e421529`): migrasi `0029` — view `v_laba_produk_bulan` additive (`security_invoker`; bulan WIB dari T2 terakhir; HPP = snapshot KELUAR — unique index 0011 menegakkan satu KELUAR per order+produk; pengakuan pgTAP-tested: DIKIRIM/SELESAI + retur tersaring secara movement; layanan HPP 0; pgTAP RED 42P02 → HIJAU 1..58) + **4 tab state** (Laba Rugi/Produk teruntung+CSV · Piutang & UMP/filter live · Rekap Harian/WIB+metode+kirim WA — tanpa badge Seimbang) + bottom-sheet riwayat + CTA di bawah kartu + 4 komponen di routes; **kanonik pgTAP Files=29 Tests=879 · Vitest 491**; smoke staging+produksi 42/42; regresi 5/5 keduanya; pelajaran: guard embed PostgREST + paginasi PGRST 1000 + scope business_id + sanisasi log CI (Push Protection) — LESSONS #118; **SSoT v2.6**. Lihat `plans/W4-0029-TAB-KEUANGAN.md`.

## DoD Launch (13 item — semua wajib; gagal = launch mundur via changelog SSoT)

1. Alur inti ujung-ke-ujung di production: daftar→katalog→Smart Paste→konfirmasi→DP→kirim→lunas→laporan cocok.
2. Seluruh golden test parser + mesin jurnal lulus di pipeline.
3. Balance assertion server teruji di semua fixture (DP, COD, pelunasan, batal, prive).
4. Backup harian aktif + restore pernah berhasil sekali.
5. Trial 14 hari bisa dibuat dari landing tanpa kartu kredit.
6. Pembayaran STARTER bisa diselesaikan via QRIS/link (atau fallback manual terdokumentasi).
7. PWA terpasang di Android + Web Share Target menerima teks dari WhatsApp.
8. Privasi, syarat layanan, consent PDP tayang & tertaut saat registrasi.
9. Onboarding 3 langkah mengantarkan pengguna baru ke order pertama (uji dengan orang awam).
10. Sentry + alert aktif; halaman status sederhana tersedia.
11. **(AMENDEMEN 8 Des — Ruling L1/L2)** Kriteria uji penerimaan **Track D** (bisnis + security) ditetapkan founder; konsep "pilot" DIHAPUS — lihat **ROADMAP L2** di atas.
12. Halaman transaksi pembeli (M8) tayang: link dibagikan via WhatsApp, ketiga kondisi
    (menunggu bayar / terkonfirmasi / dikirim) teruji di HP, rotasi token jalan.
13. Freeze fitur sejak 17 Des: hanya bugfix.

### Status DoD (6 Des 2026, jujur)

**11 terbukti** di produksi (tag `launch-gate-production-v1` → `f851ead`): #1–#4
(alur/golden/balance/backup), #5 (`/mulai` + `trial_start` 0023 live), #6 (fallback
manual — RUNBOOK B2), #7 (PWA+Share Target), #8 (consent PDP gate + timestamp),
#10 (Sentry live; status page = UptimeRobot founder), #12 (M8 3 kondisi + rotasi).
**#11 diamendemen 8 Des (Ruling L1/L2)**: konsep "pilot" dihapus; gate L2 =
Track D (bisnis + security) + Uji Penerimaan — lihat ROADMAP L2. **#13 freeze**
= "scope = blueprint kanonik + desain aktif" (diamendemen 8 Des), bukan
"hanya bugfix s.d. 19 Des". Sisa founder-manual: iOS fisik + CEK10 (checklist
`docs/evidence/launch-gate/ios-cek10.md`), UptimeRobot, bentuk hukum penyelenggara.

## Backlog pengembangan berikutnya (ringkas)

- **Fase 6 Pusat Notifikasi + Template WA = BACKLOG C (ACC founder 17 Des 2026, Opsi C — ditunda).**
  Kontradiksi ROADMAP UI-FIRST BETA vs STITCH-DESIGN/blueprint v2.8 §8.2/rules/00 §1 diputuskan:
  scope freeze menang; FITUR-BARU butuh amendemen blueprint + ACC. Tidak ada M10 (M1–M8 final).
  Folder desain `pusat_notifikasi`, `template_pesan_wa`, `template_pesan_whatsapp_operasional` =
  ARSIP (bukan SSoT aktif); data contoh desain (nama/order/nominal/Work Mode `#WRK-2041`) TIDAK boleh
  jadi fixture test; badge notifikasi `HeaderToko` tetap DITOLAK; label "Segera hadir" tidak dipakai.
  Stop condition pembukaan: ACC eksplisit + amendemen blueprint v2.9 (scope notif read-only derived vs
  tabel DB + "Tandai dibaca"; template custom DB vs client-side; data source; Work Mode bila ada) +
  Lucide only (#122) + masking PII template WA (rules/00 §13–§14) + penulis tunggal serial migrasi/RLS/RPC.
  Template WA per status existing (`wa-update.ts`, `tagihan-wa.ts`, dll.) tetap live dari M8/M4/G8d — tidak
  diimplementasi ulang.
- **Backlog C cycle UI-STITCH-1 (desain SSoT tersimpan)**: layar "Pesanan Sukses &
  Delivered" (timer auto-selesai 24 jam, POD geotagged, komplain, voucher); layar
  "Konfirmasi Selesai & Update Keuangan" (target omzet, minta ulasan; kartu dampak
  kas/piutang kandidat G6); "Pustaka Template WhatsApp" (template kustom/voucher/
  mitra; template per-status sudah ada di `wa-update.ts`); "Rating & Ulasan"
  (tanpa sumber data). `payments.dibuat_oleh` untuk "Divalidasi oleh" (gabung
  Track B enforcement 0022). Printer termal struk 80 mm.
- **Backlog C — Rule Refresh re-baseline (project Stitch aktif `9722280792257201400`,
  ekspor in-place 7 Des)**: **Work Mode (Fase 7) DIPINDAHKAN KE MVP PUBLISH** via amendemen blueprint v2.9 (ACC founder 19 Des 2026, Opsi B) — bukan backlog lagi: layar IN = Mode Switcher `/orders`, Detail & Update Progres, Pelacakan Publik `/t/{token}`, Selesai & Serah Terima; **BACKLOG** = Katalog Layanan Publik + Detail Layanan Quick-Brief (lihat `docs/SSOT/Blueprint_v2.9_Amendment_WorkOrder.md`); **Onboarding Cepat 30 Detik**
  (1 layar + pilihan mode Produk/Jasa/Keduanya) = kandidat poles M1 pasca-launch
  (M1 3-langkah produksi tetap); **Landing Page v4** (`/mulai`) = sudah diimplementasi
  **PRODUKSI INTERNAL BETA 17 Des 2026** (OPSI B: harga/paket/Pro tetap "Segera hadir"
  tanpa angka); **20 Des 2026 copy Work Mode disinkronkan** (hapus "Segera hadir" Work
  Mode pasca deploy Work Order 19 Des; plan `W4-LANDING-V4-COPY.md`; staging REVIEW MERGE
  20 Des → **PRODUKSI INTERNAL BETA 23 Des** `landing-v4-copy-production-v1` → `4fd0499`,
  smoke produksi 42/42; production gate T4 selesai, Go-Publish tetap terpisah) — harga
  nyata/Pro tetap menunggu review legal/billing;
  **Rating & Ulasan** = non-kanonik §7.4.10 (DITOLAK, aset
  disimpan); **Design System instance** = tokens tidak terekspor via MCP (dibaca
  dari code.html layar). Desain baru katalog sudah TANPA keranjang/angka stok
  (selaras putusan B + §14); "Estimasi Tiba" tetap ada di desain pelacakan → tetap
  dilarang tampil (putusan C) sampai sumber data diputuskan.
- **Backlog B**: `orders-new` jomplang check pasca poles (putusan founder dari
  before/after); badge notif bell (butuh sumber data notifikasi).
- **Backlog B cycle UI-STITCH-2 (katalog+pelacakan, putusan gate 7 Des)**:
  ① **Keranjang ringan katalog — TERKUNCI keluar dari launch; kandidat AMENDEMEN
  BLUEPRINT v2.3 pasca-pilot**. Konsep founder (7 Des, disimpan UTUH): **daftar
  pilihan → satu pesan WA → draft Smart Paste divalidasi seller**. Rancangan
  golden test WAJIB dipakai saat implementasi (RED-first): tambah/hapus item
  (qty min 1, produk Habis tidak bisa masuk); total = Σ(harga efektif promo×qty)
  BIGINT `money.ts` tanpa `Number()`; format SATU teks WA multi-item kompatibel
  parser M3 (fixture: nama toko, daftar "- produk (varian) ×qty", total, link
  katalog — turunan `katalog-wa.ts` + `teksPesanKatalog`); boundary: chip Habis
  disabled, keranjang kosong → tombol "Pesan via WA" tersembunyi; "N item
  dipilih" persisten saat scroll. Tanpa amendemen blueprint tertulis = tidak
  diimplementasi. Sumber desain (jika diaktifkan):
  `design/stitch/katalog_produk_publik/code.html` (versi lama ada keranjang).
  ② **Search + category filter chips katalog** — GAP-logic (state/filter) → B.
  ③ **"Estimasi Tiba" pelacakan** — FITUR-BARU C; butuh keputusan sumber data
  (input manual seller vs API kurir) + kemungkinan migrasi (gabung Track B).
  ④ Update spec `m8-t10-smoke` sudah diperbaiki label (drift Slice A) — jadikan
  cek berkala saat UI settings berubah.
  ⑤ **G8 Catat uang keluar (+G6)** = **DIBUKA 8 Des 2026 (ACC founder eksplisit — amendemen freeze, B→A)**: cycle ber-DB `plans/W4-G8-UANG-KELUAR.md` — migrasi `0024` (RPC `catat_pengeluaran` T9 lines via `post_journal` + `reversi_pengeluaran` koreksi), UI panel di Keuangan; catatan tersimpan/foto/saldo chips = backlog (kolom/bucket/view baru). Verifikasi backend 7 Des (engine `post_journal` T9 + COA BEBAN live) menjadi dasar.
- **Micro-slice aset brand**: logo/splash/favicon/icon PWA (ACC prinsip; butuh
  pilot: icon homescreen) — PLAN kecil + ACC placement, tanpa `vite.config.ts`.
- Bulan 2 (20 Des–17 Jan): stabilisasi, metrik mingguan, parser dari log nyata,
  neraca + wizard saldo awal + CaLK, multi-user, billing langganan penuh (BUSINESS),
  M9 Fase 2 (form pemesanan dari katalog → order_leads), validasi praktisi akuntansi.
- Bulan 3: AI Business Assistant (premium), WhatsApp Cloud API opsional berbayar
  (termasuk evaluasi sinkronisasi katalog WA Business — ADR-12), integrasi sesuai
  permintaan pilot.

## Monetisasi — putusan pasca-pilot (tertunda data pilot)

> ACC founder 15 Des 2026 (penutupan E12). Menunggu data pilot; bukan komitmen harga publik.

- **Jalur C terkunci**: teks marketing model-agnostic; pricing diputuskan pasca-pilot dengan data 10 chat.
- **Kandidat model**: freemium free-tier permanen + Pro Rp 29.000/bln atau Rp 299.000/thn (efektif ~Rp 24.742/bln, diskon 14%).
- **Angka kunci** (kalkulasi 15 Des 2026, kurs asumsi Rp 16.000/USD): fixed produksi ~Rp 547.000/bln — Supabase Pro Rp 400.000 WAJIB sebelum launch publik (free tier Supabase pause otomatis setelah 7 hari idle), Cloudflare $5, domain, buffer.
- **Break-even** (fee QRIS 0,7%): 19 user bayar @Rp29rb, 16 user @Rp35rb. Hindari VA (Rp 4.000 = 13,8% dari paket Rp 29rb).
- **Anchor pasar**: Majoo Starter Rp 249rb, Moka Basic Rp 299rb.
- **Margin @Rp35rb**: 37% (25 user), 69% (50 user), 84% (100 user).
- **Anchor kompetitif Gerailo**: 0% komisi + nol biaya marginal WA (seller chat dari nomor sendiri, tanpa API gateway).
