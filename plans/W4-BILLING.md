# W4-BILLING — PREP Task ④ (baseline aktivasi manual kohort launch)

> dibuat 3 Des 2026 · status: **PREP — MENUNGGU ACC FOUNDER** (scope billing =
> keputusan founder; baseline = aktivasi manual, otomatisasi belakangan) ·
> ceiling ≤16 Des · lane serial ①→④.

## Ringkasan pemahaman (PREP)

- Blueprint §12: SaaS Free/Pro/Business (hipotesis); **paket eksekusi rilis
  publik saat ini = STARTER** (MVP publik + kuota AI; "billing QRIS/link dengan
  fallback transfer manual terdokumentasi"). ADR-6: gateway (Midtrans/Xendit)
  hanya untuk tagihan langganan seller→Gerailo — bukan dana buyer.
- Skema saat ini: `businesses.plan` ('FREE'|'STARTER', default FREE) +
  `kuota_ai_terpakai`; komentar migrasi 0002: "plan hanya lewat
  service_role/billing". **Belum ada** tabel langganan/trial/riwayat status.
- DoD launch #5 (trial 14 hari dari landing tanpa kartu) & #6 (STARTER via
  QRIS/link **atau fallback manual terdokumentasi**). Landing & gateway belum
  ada; pilot 17 Des → baseline manual yang auditable adalah jalur realistis.
- Instruksi founder (3 Des): "Baseline rekomendasi PREP: aktivasi manual kohort
  launch (admin yang mengaktifkan seller), otomatisasi belakangan."

## Scope usulan (baseline launch, kecil & auditable)

1. **Migrasi forward-only** tabel `subscriptions`: `business_id` (FK),
   `paket` (STARTER), `status` (TRIAL|AKTIF|SELESAI|DIBATALKAN), `mulai`,
   `berakhir`, `dibuat_oleh` (uuid auth), catatan; RLS SELECT owner; **tanpa**
   UPDATE/DELETE dari klien.
2. **RPC admin** `admin_aktifkan_langganan(business_id, durasi_hari, catatan)`
   — guard email admin (pola `ADMIN_EMAILS` secret yang sudah ada di Worker,
   atau RPC cek `auth.jwt()->>'email'` dengan daftar admin di tabel
   `app_admins`/settings). Satu writer, serial, tercatat `dibuat_oleh`.
3. **UI admin minimal** `/admin/billing`: daftar usaha + status langganan +
   form aktifkan/perpanjang (durasi hari) — tanpa gateway, tanpa invoice.
4. **Trial 14 hari**: (opsi A) otomatis saat onboarding akun baru — RPC di
   alur onboarding; (opsi B) admin yang mengaktifkan kohort pilot dengan
   durasi 14 hari. Baseline = **B** (manual), sesuai instruksi founder.
5. **Tanpa pemblokiran fitur** saat trial habis pada launch (soft status +
   pengingat), penagihan manual; gate keras = pasca-launch.
6. Dokumen `/syarat` menyebut status pilot konsisten (sudah ada; tambah
   paragraf langganan bila ACC).

## Uji minimal yang direncanakan (dibekukan setelah ACC PREP)

- pgTAP: RLS SELECT owner-only; RPC admin ditolak non-admin; satu baris aktif
  per business (constraint/unique partial); riwayat tidak bisa UPDATE/DELETE.
- Vitest: formatter status langganan (hari tersisa, label) + guard admin UI.
- Smoke: admin aktifkan → owner melihat status; non-admin 403.

## Pertanyaan gate (mohon ACC)

1. Scope 1–4 di atas (tabel+RPC admin+UI admin minimal, **tanpa** gateway &
   invoice) — setuju untuk launch?
2. Trial 14 hari = **opsi B** (admin mengaktifkan kohort pilot) — atau wajib
   opsi A (otomatis saat onboarding)?
3. Tanpa pemblokiran fitur saat trial habis (soft) — setuju?
4. Sumber daftar admin: tabel `app_admins` (migrasi) **atau** env
   `ADMIN_EMAILS` (pola Worker yang sudah ada) — pilih satu?
5. Midtrans/Xendit tetap ditunda pasca-launch (ADR-6), pembayaran manual
   terdokumentasi — setuju?
