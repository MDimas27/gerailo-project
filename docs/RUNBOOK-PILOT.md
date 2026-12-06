# RUNBOOK PILOT — gate malam 16 Des 2026 (pilot 17 Des, launch 19 Des)

> Dokumen operasional founder/ops. Bukan kode. Setiap butir wajib hijau sebelum
> pilot; gagal = tunda pilot via changelog, JANGAN geser launch diam-diam.

## A. Onboarding seller pilot (WAJIB, per akun)

1. **Isi slug katalog** — Pengaturan → **Katalog publik** → isi slug (huruf kecil,
   angka, tanda hubung) → **Simpan slug**. *Baris `store_profiles` lama punya
   `slug = NULL` (backfill 0020 hanya baris baru); tanpa langkah ini katalog 404.*
2. **Aktifkan katalog** — tombol "Aktifkan katalog" di blok yang sama (status
   "aktif"; jika "mati (404)" pembeli tidak bisa membuka).
3. **Identitas toko** — nama toko tampil, kontak/nomor WhatsApp, alamat singkat,
   deskripsi, logo (JPG/PNG/WebP ≤1 MB).
4. **Produk** — centang **"Tampilkan di katalog"**, unggah 1–3 foto, isi
   kategori/deskripsi/harga promo bila ada.
5. **Uji tautan** — tombol **Preview** → halaman `/toko/{slug}` tampil; klik foto
   (galeri), tombol "Pesan via WhatsApp" → teks terisi; coba tempel ke Smart Paste.
6. **Bagikan** — Share WhatsApp / Salin link / unduh QR untuk kemasan/status WA.
7. **Aktivasi langganan (admin)** — login admin → `/admin/billing` → pilih usaha →
   status Trial/Aktif + durasi hari (kohort pilot: Trial 14) → **Aktifkan / perpanjang**.
   Status tampil di Pengaturan seller; fitur tetap bisa dipakai (soft, tanpa blokir).
   Admin ditambahkan lewat `app_admins` (lihat `docs/ENV-SETUP.md`).

## B. Gate teknikal malam 16 Des

> **Domain produksi resmi: `https://app.gerailo.com`** (custom domain Cloudflare,
> WAF founder 4 Des; **HTTP/3 Off** 5 Des). `workers.dev` tetap hidup = jalur rollback
> (tidak bisa atur HTTP/3 → jangan dipakai pilot). Build produksi **same-origin**
> (path `/api/*` relatif; `worker-url.ts`) — jangan set `VITE_WORKER_URL` untuk build.
> **Manual founder (sekali)**: Supabase Dashboard → Authentication → URL
> Configuration → Site URL `https://app.gerailo.com` + Redirect URLs
> `https://app.gerailo.com/**`.
> **Perangkat lama**: `alt-svc h3` di-cache Chrome ≤24 jam; jika HP masih gagal
> subpath, Chrome → Settings → Privacy → Clear browsing data → *Cached images and
> files* (jangan hapus login), atau incognito. User baru tidak terpengaruh.

- [ ] Smoke HP produksi hijau **pasca-WAF** (`tests/katalog-smoke.spec.ts` +
      baseline G1/profil) — mode CDP HP asli.
- [ ] Uji iOS fisik (Safari → Add to Home Screen → standalone → Smart Paste).
- [ ] CEK10 onboarding akun baru (dev-lokal Mailpit / akun pilot).
- [ ] `pwa-update` live: toast "Versi baru tersedia — Muat ulang" muncul saat ada
      deploy baru; reload hanya via tombol.
- [ ] `VITE_POSTHOG_KEY` hidup (staging+produksi) → event `katalog_view`/`wa_click`
      nyata terverifikasi (bukan no-op).
- [ ] `/privasi` + `/syarat` live (bukan placeholder).
- [x] Backup harian + restore pernah berhasil — **staging: workflow backup.yml harian 02:00 WIB + restore test otomatis PASSED** (run 47057393793, dump 211 KB, businesses=4/orders=49/journal 137, tidak_seimbang=0). **Produksi: dump harian otomatis PASSED** (run 47058378898, environment backup tanpa reviewer, dump 200.308 B); restore test produksi = prosedur manual di docs/ENV-SETUP.md. Sentry belum aktif (SDK+DSN menunggu ACC).
- [ ] Rollback terdokumentasi: Worker produksi baseline `9b12c8f4…` (Slice B);
      DB forward-only; tag terakhir `katalog-production-v1` → `927bcf0`.

## B2. Pembayaran STARTER — fallback manual (DoD #6; slice launch)

> Jalur resmi saat launch: **transfer manual** ke rekening/QRIS milik Gerailo
> (bukan QRIS seller — itu untuk pembeli). Gateway otomatis (ADR-6) pasca-launch.
> Fitur TIDAK diblokir saat trial habis (soft).

1. Admin & seller pilot sepakati paket STARTER (trial 14 hari → AKTIF).
2. Seller transfer → kirim bukti (screenshot) ke kanal WA admin.
3. Admin buka `https://app.gerailo.com/admin/billing` → cari usaha seller →
   status **AKTIF** + durasi (30/90/365) + catatan (tanggal transfer) → **Aktifkan /
   perpanjang**.
4. Status seller berubah di `/settings` (kartu Langganan) — soft, tanpa blokir.
5. Arsipkan bukti di catatan admin (bukan di evidence repo).

## C. Runbook hari-H

1. Seller baru: ikuti bagian A sebelum membagikan link ke pembeli.
2. Kendala umum: katalog 404 → cek slug & toggle aktif; foto tidak tampil → cek
   "Tampilkan di katalog" produk; update tidak muncul → tunggu toast / reload.
3. Insiden: catat waktu + langkah + bukti (screenshot), eskalasi ke founder;
   rollback Worker bila perlu (`wrangler versions rollback`).

## D. Backlog terkait (jangan buka Slice B)

- Auto-slug dari nama toko via migrasi forward-only **bila** langkah A1 terbukti
  mengganjal di lapangan.
- Pisah chunk buyer vs seller + aset ber-hash `immutable` (perf).
