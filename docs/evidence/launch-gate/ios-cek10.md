# CEK iOS + CEK10 — checklist founder-manual (Task ⑪, W4-LAUNCH-GATE)

> Jalankan **sebelum tag** `launch-gate-production-v1` (syarat pengikat ACC 6 Des).
> Tanpa kode baru. Hasil pass/fail dikirim ke agent → masuk `retest-results.json`
> + tabel gate pra-pilot. Fail fungsional berat = tunda tag + triage; kosmetik =
> catat, tag jalan. **Jangan menaruh PII** (telepon/alamat penuh) di bukti.

## A. iOS fisik (5 menit, Safari)

| # | Langkah | Pass jika |
|---|---|---|
| iOS1 | Safari → `https://app.gerailo.com/` | Terbuka, tanpa error |
| iOS2 | Share → **Add to Home Screen** → buka ikon gerailo | Standalone (tanpa address bar) |
| iOS3 | Salin teks pesanan WhatsApp → ikon gerailo → **Smart Paste** | Teks masuk, tombol satu-ketuk jalan |
| iOS4 | Konfirmasi draft → pesanan tersimpan | Draft/DIKONFIRMASI tampil |
| iOS5 | Buka `/settings` → kartu Langganan | Status tampil (Trial/Belum aktif) |
| iOS6 | PWA update: buka 2 tab + tunggu deploy bila ada | Toast “Muat ulang” hanya via tombol; TIDAK muncul saat pertama |
| iOS7 | Perhatikan error layar/reti koneksi | Screenshot bila ada → kirim ke agent |

Catat hasil: `iOS1–iOS7: pass/fail (catatan)`.

## B. CEK10 — onboarding akun baru (staging, dev-lokal Mailpit)

| # | Langkah | Pass jika |
|---|---|---|
| C10-1 | Buka `https://app.gerailo.com/mulai` (staging) | Landing 3 blok + tombol tampil |
| C10-2 | Klik “Mulai 14 hari” → `/auth/register` | Form + **checkbox consent + tautan legal** tampil |
| C10-3 | Isi nama usaha **TEST-…** + email → **tanpa** setuju → Kirim | **Ditolak**: “Wajib menyetujui…” |
| C10-4 | Setuju → Kirim → kode OTP | Email/Mailpit berisi **kode 6 digit** |
| C10-5 | Masukkan kode → onboarding 3 langkah | Produk pertama bisa dibuat |
| C10-6 | Selesaikan onboarding → buat order pertama (Smart Paste/manual) | Order DRAFT/DIKONFIRMASI tampil |
| C10-7 | Buka `/settings` → kartu **Langganan** | **Trial · s.d. +14 hari** (RPC `trial_start`) |
| C10-8 | Laporan ke agent: nilai konsent (timestamp) + nomor usaha | Agent verifikasi via service-role (mask) |

Catat hasil: `C10-1..C10-8: pass/fail (catatan)`.

## C. Ketentuan
- Nama usaha uji **wajib diawali `TEST-`** agar mudah dihapus via service-role.
- Jangan isi nomor/alamat asli (data uji).
- Screenshot dinamai `CEK-ios<n>-<slug>.png` / `CEK10-<n>-<slug>.png`.
