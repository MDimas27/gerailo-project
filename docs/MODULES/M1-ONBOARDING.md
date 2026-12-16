# M1 — Registrasi Usaha & Onboarding

## Tujuan & nilai
Pengguna baru dari registrasi sampai **order pertama terkonfirmasi** tanpa bantuan,
median ≤10 menit. Onboarding 3 langkah: profil usaha → tambah produk pertama →
coba Smart Paste dengan chat contoh.

## Entitas & relasi
`auth.users` (Supabase Auth) → `businesses` (1 owner MVP) → seed `accounts` (20 akun,
termasuk 4-4030 sejak 0026) + `app_settings` — ketiganya dibuat ATOMIK oleh RPC `create_business`.

## Halaman & API
- Routes (react-router): `/auth/login`, `/auth/register` (phone/email OTP via
  supabase-js), `/auth/verify` (OTP 6 kotak + kartu Promosi/Spam), `/onboarding-cepat`
  (Setup Cepat 1 layar — default pengguna baru), `/onboarding` (wizard 3 langkah legacy —
  fallback "Lewati dulu" & step 1/2).
- Data: buat usaha = `supabase.rpc('create_business', {...})` (bukan REST); profil
  usaha = query `businesses` (RLS); progress tersimpan DB (`onboarding_step` 0..2 +
  `onboarding_selesai`).

## Alur user
Register → buat usaha (nama, jenis dari daftar ICP, metode bayar) → RPC seed otomatis
19 akun COA + settings → tambah 2–3 produk (form cepat M2) → demo Smart Paste (chat
contoh Siti, tombol "coba dengan contoh ini") → arahan ke dashboard.
Langkah OPSIONAL (bisa dilewati): identitas toko — logo, kontak, rekening
(`store_profiles`/`bank_accounts`) — dipakai halaman transaksi pembeli M8; bisa diisi
belakangan di Pengaturan.

## M1 Extended (15 Des 2026) — Onboarding Cepat + Empty State Progressive + Contoh Order + OTP Polish

- **`/onboarding-cepat`** (0030 `onboarding_step` + RPC `set_onboarding_step`; W4-0033 16 Des): 1 layar
  "Siapkan Toko WhatsApp Anda" — Nama Usaha/Toko + preview slug, Nomor WhatsApp (+62),
  **3 kartu radio jenis usaha** ala Stitch: Jual Produk (`produk`), Jasa & Proyek (`jasa`),
  Keduanya (Produk + Jasa) (`campur`, badge "Populer"); default terpilih `campur` mengikuti
  Stitch SSoT visual; RPC `create_business` (0033) whitelist 7 nilai (3 baru + legacy
  `makanan`/`fashion`/`kerajinan`/`lainnya`; `JENIS_USAHA_TIDAK_VALID` 22023) — fitur Work Mode
  tetap backlog blueprint §5.2. Checkbox "Isi contoh order & produk awal" tidak pre-check,
  CTA "Buat Toko & Mulai Sekarang", "Lewati dulu" → `/onboarding`. Submit: `create_business` (helper `lib/api/business.ts`) → `store_profiles` upsert →
  `trial_start` → `set_onboarding_step(1)` → opsional `create_sample_order()` → `/`.
- **Redirect pasca-OTP (`lib/auth-redirect.ts`)**: belum punya usaha / `onboarding_step=0`
  → `/onboarding-cepat`; selesai → `/`; belum selesai step 1/2 (legacy) → `/onboarding`
  (wizard lama menandai step 2 saat selesai).
- **Empty state progressive Beranda** (progress dari DB, tanpa localStorage): 3 langkah
  (produk aktif → order nyata → katalog aktif slug + `katalog_aktif`); step aktif
  `bg-primary-container`, step selesai `CheckCircle2` + line-through; tombol
  **"Muat Contoh Order untuk Belajar"** → RPC `create_sample_order()`.
- **Contoh order** (0031): `create_sample_order()` TANPA parameter (business dari
  `auth.uid()`) idempoten membuat order `DRAFT` `SAMPLE-001` + 1 item + customer + produk
  contoh via RPC existing (`create_product` + `create_manual_order`) — **tanpa jurnal,
  stok, atau pembayaran**; `hapus_sample_order(p_order_id)` hanya menghapus DRAFT
  `SAMPLE-001` tanpa payment/jurnal/stock movement. Order `SAMPLE-*` tidak dihitung
  sebagai order nyata (dashboard/empty state).
- **OTP polish**: kartu Promosi/Spam `p-3 rounded-xl bg-background border border-border`
  + ikon Info Lucide (`data-icon="info"`) + `<strong>Promosi</strong>`/`<strong>Spam</strong>`,
  `border-t` memisahkan dari OTP boxes (kartu di atas baris "Kirim ulang" — deviasi urutan
  di-ACC E9).
- Guard: `tests/m1-extended-smoke.spec.ts` (88 assertion), `tests/m1-auth-smoke.spec.ts`
  (73 assertion), `scripts/smoke-auth-extended.mjs` (30 assertion), pgTAP 0030/0031
  (Files=31, Tests=929). Teks marketing desain tetap `// FOUNDER-REVIEW` sampai ACC + E12.

## Aturan khusus
- Consent PDP + link privasi/syarat WAJIB di registrasi (W4 tayang penuh; dari awal
  tampil checkbox).
- Seed COA gagal = transaksi `create_business` gagal (tidak ada usaha tanpa COA).
- Contoh chat demo di-hardcode (bukan LLM).
- Identitas toko/rekening tidak menghalangi aktivasi (opsional); tanpa rekening,
  halaman pembeli M8 menampilkan instruksi transfer generik + kontak toko.
- `VITE_SUPABASE_*` = publik; tanpa service_role di sini (rules/00 §7).

## Golden tests
- `create_business` baru → 20 baris `accounts` (19 + 4-4030 sejak 0026) + 1 `app_settings`
  terbentuk; gagal seed = rollback penuh.
- Usaha A tidak melihat/mengakses apa pun milik usaha B (RLS, negatif test).
- Onboarding belum selesai → dashboard menampilkan wizard, bukan tabel kosong.

## DoD
Alur register→produk→demo selesai di HP (staging); RLS teruji; consent tampil;
`pnpm build` + test hijau; status AGENTS.md + LESSONS-LEARNED diperbarui.

## Urutan build
W1 (parsial: auth + usaha + seed) → diselesaikan W2 (wizard + demo) sebelum M3 final.
Dependensi: tidak ada. Prasyarat semua modul lain.
