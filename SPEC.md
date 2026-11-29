# SPEC.md — Project Status & Specification (Gerailo)

> Layer spesifikasi Product Manager. Dibuat PM · 28 Nov 2026 · berdasarkan scan kode,
> `AGENTS.md`, `docs/ROADMAP.md`, `docs/MODULES/M8-SMART-TRANSACTION-PAGE.md`,
> `docs/DATA-MODEL.md`, `docs/API-CONTRACTS.md` §E, `rules/00-iron-rules.md` §13.
> Disiplin proses ECC (`AGENTS.md`: PREP → GATE → PLAN → GATE → EXECUTE → LAPORAN)
> tetap mengikat; detail golden test/lane dibekukan di `plans/W<n>-<MODUL>.md`.
> PM DILARANG mengedit source code — instruksi ke Developer harus menyebut file
> target + Definition of Done.

## 1. Konteks Arsitektur Eksisting

- **Tech Stack (terkunci, ADR-10):** React 19 + Vite 8 + TypeScript strict + Tailwind 4 +
  TanStack Query + react-router 8 + RHF/zod + vite-plugin-pwa (`apps/web`) · Cloudflare
  Workers + Hono — SATU Worker untuk `/api/*` + aset statis (`apps/worker`) · Supabase
  Postgres (RLS per `business_id`) via supabase-js di browser · **TANPA ORM** — operasi
  atomik = RPC Postgres (`packages/supabase/migrations`, saat ini 0001–0016) ·
  `packages/shared` (zod schemas, `money.ts`, logika parser/laporan) · pnpm monorepo,
  Node ≥22.
- **Pola/Pattern:**
  - Server state via TanStack Query; validasi input zod dari `packages/shared`.
  - Uang = BIGINT rupiah; supabase-js mengembalikan BIGINT sebagai STRING — parse/format
    HANYA via `packages/shared/src/money.ts`, dilarang `Number()` di komponen.
  - Jurnal double-entry immutable; tulis jurnal HANYA via RPC dengan assertion
    Debit=Kredit + constraint trigger DEFERRED.
  - RLS deny-by-default per `business_id`; test negatif lintas usaha wajib.
  - Worker endpoint: verifikasi JWT Supabase + zod, error JSON `{ error: "KODE" }`.
  - CI 4 job (quality, db-tests, db-migrate-staging, deploy-staging) + `production.yml`
    dengan approval founder; commit kecil `M<n>: <task>`, 1 task 1 commit.
- **Angka regulasi kanonik terakhir (M6, 28 Nov):** pgTAP `Files=16, Tests=499`;
  Vitest `165`.

## 2. Status Modul (terverifikasi scan 28 Nov 2026)

| # | Modul | Status | Catatan |
|---|---|---|---|
| M1 | Registrasi & onboarding 3 langkah | `[~]` parsial | auth OTP + usaha + 19 COA + settings jalan; backlog: edit profil usaha, edit pengaturan |
| M2 | Master produk & harga (+ varian, alias) | `[x]` produksi | RPC `create_product`/`record_stock_move`, kuota paket |
| M3 | Smart Paste (parser pola + fallback AI + konfirmasi) | `[x]` produksi | 12 golden parser, kuota AI, PWA share target |
| M4 | Order & pembayaran (status, DP, COD, pelunasan) | `[x]` produksi | jurnal T1–T7/T9–T12, `gagal_kirim`, auto-SELESAI COD-only; **kolom `orders.nomor`, `share_token`, trigger DB, `mark_ready`, `set_shipping` sudah ada (0003/0005)** |
| M5 | Stok sederhana (HPP rata-rata bergerak) | `[x]` produksi | blokir stok minus, UI `/stock` |
| M6 | Pelanggan (profil + histori otomatis) | `[x]` produksi | 4 RPC satu pintu, arsip; tag `m6-production-v1` |
| M7 | Laporan & export | `[x]` produksi | 3 views + dashboard + CSV + print; tag `m7-production-v1` |
| **M8** | **Smart Transaction Page (halaman pembeli ber-token)** | `[ ]` **BELUM ADA KODE** | grep `get_public_order`/route `/t/` kosong; `store_profiles`/`bank_accounts`/`payment_reports` belum dibuat |
| M9 | Digital Catalog & Product Showcase | `[ ]` belum | hanya kolom katalog di `products` (W1); Fase 1 P1 bila sisa waktu |

**Sisa kritis menuju launch 19 Des (ROADMAP W4):** M8 P0 → hardening (billing langganan,
landing + trial, backup/restore, Sentry + status page, legal) → DoD Launch 13 item
(item #12 = M8 tayang: share WA, 3 kondisi teruji, rotasi token).

## 3. Task Aktif (Kerjakan Berurutan)

> Kontrak sesi = `plans/W4-M8-SMART-TRANSACTION.md` (GATE PLAN: MENUNGGU ACC).
> Golden test MERAH dulu → implement → HIJAU → bukti RED probe per guard.

### [x] Task 1 — M8 P0: Halaman Transaksi Pembeli ber-Token (`/t/:token`) — SELESAI PRODUKSI 29 Nov

- **Tujuan:** setiap order punya halaman publik ber-token yang dibagikan via WhatsApp;
  buyer melihat detail + instruksi bayar + status yang selalu diperbarui di LINK YANG
  SAMA; seller share/rotasi link dari `/orders/:id`. SATU-satunya jalur data buyer =
  RPC `get_public_order` (SECURITY DEFINER, masking PII). Write publik DILARANG
  (lapor bayar = P1, task terpisah).
- **Target File & urutan (urutan beku):**

  | # | Sub-task | Target File | Jenis |
  |---|---|---|---|
  | T1.1 | Golden test pgTAP MERAH (`get_public_order`, `rotate_share_token`, masking, lintas usaha, RLS negatif) | `packages/supabase/tests/0017_m8_public_order_test.sql` | test |
  | T1.2 | Migrasi `0017_m8_public_order.sql` (`store_profiles`, `bank_accounts` + RLS; RPC `get_public_order`, `rotate_share_token`; grants/REVOKE) + `supabase gen types` | `packages/supabase/migrations/0017_m8_public_order.sql`, `packages/supabase/types/db.ts` | migrasi |
  | T1.3 | Golden test Vitest MERAH → modul mapping status buyer 9-langkah + masking + sisa DP/jatuh tempo | `packages/shared/src/buyer-status.test.ts`, `packages/shared/src/buyer-status.ts` | kode |
  | T1.4 | RED probe route test → endpoint publik `GET /api/public/order/:token` (tanpa JWT, rate limit, 404 token salah/dirotasi, token tidak di-log penuh) | `apps/worker/tests/public-order-route.test.ts`, `apps/worker/src/routes/public-order.ts`, `apps/worker/src/index.ts` | kode |
  | T1.5 | UI buyer `/t/:token` publik (TANPA `RequireAuth`): header identitas toko, timeline, panel DP (total/DP/sisa/jatuh tempo), salin rekening, badge "aman · tanpa login", footer "diterbitkan melalui Gerailo"; exclude `/t/*` dari cache service worker | `apps/web/src/routes/transaction.tsx`, `apps/web/src/main.tsx`, `apps/web/vite.config.ts` (workbox config) | UI |
  | T1.5b | UI onboarding wizard langkah **opsional** "Identitas toko & rekening" (isi / "Lewati dulu"): INSERT/UPDATE langsung supabase-js (RLS owner, tanpa RPC baru); schema zod + test | `apps/web/src/routes/onboarding.tsx`, `packages/shared/src/store-profile.ts` (+test) | UI |
  | T1.6 | UI seller di `/orders/:id`: "Lihat halaman pembeli", "Share WhatsApp" (wa.me + template per status), "Salin link", "Rotasi/cabut link" | `apps/web/src/routes/orders-detail.tsx` | UI |
  | T1.7 | lint/typecheck/test/build hijau → CI 4/4 → deploy staging → smoke HP ≥4 tahap status di link sama + rotasi 404 + masking → evidence `docs/evidence/m8/` | `docs/evidence/m8/` | ops |

- **Detail Teknis (kunci, sumber docs — bukan kode):**
  - `nomor` & `share_token` SUDAH dibuat trigger DB (0003:130–157) — JANGAN dibuat ulang.
  - `get_public_order(p_token)`: SECURITY DEFINER; kembalikan HANYA kolom aman — nomor,
    status, tanggal, nama toko (`store_profiles`, fallback `businesses.nama`), item
    (nama/qty/harga — TANPA HPP), total/DP dibayar/sisa/due_date, kurir+resi, telepon
    ter-mask `0813-****-5678`, TANPA alamat penuh, TANPA share_token, TANPA data usaha
    lain; token salah = kosong (Worker → 404).
  - `rotate_share_token(p_order_id)`: guard owner (`auth.uid()`), token baru acak;
    link lama mati (404).
  - Status buyer = TURUNAN dari status internal + payments (mapping 9-langkah
    `docs/UI-UX.md` §8.3; satu-satunya enum tambahan `SIAP_DIKIRIM` sudah ada).
  - Label "terkonfirmasi/terverifikasi" HANYA setelah `record_payment`.
  - Rate limit endpoint publik (rules/00 §13) — pakai binding Ratelimit Cloudflare
    bila tersedia, fallback in-memory + catat caveat di evidence.
  - Uang BIGINT string; format via `money.ts`; masking & mapping status di
    `buyer-status.ts` (single source, di-test).
- **Acceptance Criteria (Syarat Lulus Review):**
  - [ ] pgTAP `0017` terbukti MERAH dulu (fungsi belum ada) → HIJAU; kanonik baru
        tercatat (target `Files=17, Tests≥523`)
  - [ ] Vitest ≥175; lint/typecheck/build hijau; CI 4/4; types drift 0
  - [ ] Test negatif: token salah → 404; token usaha A tidak menampilkan data usaha B;
        anon TIDAK bisa SELECT `orders`/INSERT tabel baru (RLS)
  - [ ] `rotate_share_token` oleh non-owner ditolak; link lama 404
  - [ ] Halaman buyer TANPA telepon/alamat penuh/HPP; label terkonfirmasi hanya
        setelah `record_payment`
  - [ ] Onboarding langkah opsional identitas toko bisa diisi & bisa dilewati
        (fallback nama usaha, tanpa error); identitas tampil di `/t/:token`
  - [ ] `/t/*` tidak di-cache service worker; smoke HP ≥4 tahap status di link sama;
        rotasi → 404; salin rekening jalan
  - [ ] Evidence + provenance deploy (CI run, bundle hash, Worker Version ID) di
        `docs/evidence/m8/`

### [~] Task 2 — M8 P1: Lapor Pembayaran Buyer (ACC addendum 29 Nov — eksekusi dimulai)

- **Tujuan:** buyer melaporkan pembayaran di halaman yang sama → status
  "Menunggu konfirmasi"; seller konfirmasi via `record_payment` (uang tetap hanya
  lewat jalur M4).
- **Target File:** `packages/supabase/migrations/0018_m8_payment_reports.sql` (+test
  pgTAP `0018`), `apps/worker/src/routes/public-order.ts` (POST payment-report),
  `apps/web/src/routes/transaction.tsx` (form lapor bayar),
  `apps/web/src/routes/orders-detail.tsx` (konfirmasi laporan).
- **Detail Teknis:** tabel `payment_reports` (status DILAPORKAN/KONFIRMASI/DITOLAK);
  RPC `add_payment_report(p_token, ...)` SECURITY DEFINER by token;
  `resolve_payment_report(p_report_id, p_status)` guard owner + sekali-putus;
  laporan TIDAK PERNAH menulis `payments`/jurnal/`orders.status` — test negatif
  wajib; rate limit ketat (5/menit). Matrix lengkap + RED proof:
  `plans/W4-M8-SMART-TRANSACTION.md` §Task P1 (addendum ACC 29 Nov).
- **Acceptance Criteria:**
  - [ ] pgTAP `0018` MERAH → HIJAU; test negatif "add_payment_report tidak menulis
        payments/jurnal/orders.status" hijau
  - [ ] Status buyer "Menunggu konfirmasi" muncul hanya ada laporan DILAPORKAN;
        hilang setelah DITOLAK
  - [ ] Rate limit endpoint POST teruji; smoke HP lapor bayar → konfirmasi seller

### [x] Task 3 — Halaman Pengaturan: identitas toko & rekening — SELESAI PRODUKSI 29 Nov

- **Dikerjakan:** route `/settings` (Profil toko: nama/kontak/alamat singkat;
  Rekening: tambah + Nonaktifkan/Aktifkan — `aktif=false`, bukan hapus),
  `use-store-profile.ts` (RLS owner, tanpa RPC baru), schema `rekeningFormSchema`
  (RED→HIJAU 8), link "Pengaturan toko" di beranda. Smoke T10 PASSED (desktop,
  17,0 dtk): nama toko berubah → buyer page ikut di LINK SAMA → rekening
  nonaktif → fallback "Hubungi toko" → aktifkan kembali + nama dikembalikan.
  CI `46231377532` + deploy `46234269383` (Worker `397c1279-…`, bundle
  `index-CWiyMheW.js`); tag `m8-production-v2` → `aac71da`.
- **Target File:** `apps/web/src/routes/settings.tsx`, `apps/web/src/main.tsx`
  (route `/settings`), `packages/shared/src/store-profile.ts` (schema reuse).
- **Detail Teknis:** UPDATE langsung via supabase-js dengan RLS owner (pola §C produk,
  TANPA RPC baru); hapus/nonaktifkan rekening = `aktif=false` (bukan hapus keras jika
  dipakai riwayat); ini BUKAN backlog M1 "edit profil usaha" (`businesses`) — tetap
  dua task terpisah.
- **Acceptance Criteria:**
  - [ ] Edit tersimpan & tampil di `/t/:token`; lintas usaha ditolak RLS (pgTAP row 6)
  - [ ] lint/typecheck/test/build hijau; CI 4/4

## 4. Backlog (tidak dijadwalkan / menunggu keputusan founder)

- M9 Fase 1 katalog publik `/toko/:slug` + share WA + QR + pesan via WA (W4 P1 bila
  sisa waktu — ADR-12); M9 Fase 2 pasca-launch (`order_leads`).
- Hardening W4: billing QRIS/link langganan (merchant Gerailo), landing + harga +
  trial, backup harian + uji restore, Sentry + halaman status, PWA hardening.
- Backlog M1: edit profil usaha, edit pengaturan.
- PDF/kuitansi (P1, print CSS dari halaman yang sama); resi = link tracking kurir
  (`packages/shared/src/kurir.ts`); template "Bagikan update" WA per status.
- Lainnya: lihat `LESSONS-LEARNED.md` §Backlog.

## 5. Catatan Review (`REVIEW.md` Reference)

- Status: **Task 1 (M8 P0) SELESAI PRODUKSI** — tag `m8-production-v1` → `7ab2bd0`
  (Worker `f537c26c-…`, bundle `index-DnDryxyt.js`, smoke HP produksi PASSED 2×).
  Lanjutan terjadwal: Task 2 (M8 P1) / Task 3 (Pengaturan). Hasil review Developer
  dicatat di `REVIEW.md` (ID temuan `RV-###`); temuan berdampak masuk kembali ke
  §3 sebagai task.
