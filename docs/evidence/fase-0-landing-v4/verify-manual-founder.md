# Verify Manual Founder - Fase 0 Landing v4 (`/mulai`) -> SEBELUM production gate T5

> **Status: MENUNGGU VERIFY FOUNDER.** Production deploy (`production.yml`) dan tag
> `fase-0-landing-v4-production-v1` **DILARANG** sebelum founder menyelesaikan checklist ini
> dan memberikan **"ACC production T5"** (pola #75).
>
> **Staging:** https://gerailo-staging.mdimas-jobs.workers.dev/mulai
> - Riwayat terverifikasi GREEN: bundle **`index-IfMZQ1T_.js`** (CI `49975493745` @ `87c8eff`,
>   CSS `index-DFnnFN9W.css`, Worker `46124fd6-915c-47c2-ad07-ed02d4f77977`).
> - Commit penutup T3 memindahkan konten ke `lib/landing-konten.ts` (output DOM/copy identik;
>   build lokal T3 41/41). **Cek bundle live via view-source** setelah CI T3 selesai; catat hash
>   aktual di laporan produksi.
> - **Wajib: incognito + reload ×2** (bypass SW/cache PWA - LESSONS #91/#113/#124).

## Checklist HP (incognito + reload ×2)

| # | Cek | Halaman | Harapan | OK |
|---|---|---|---|---|
| V1 | Header sticky + nav anchor + CTA | `/mulai` desktop + HP | Header sticky; nav anchor `#akar-masalah` `#sebelum-sesudah` `#pilar-solusi` `#harga`; `Masuk` → `/auth/login`; CTA **`Mulai Gratis`** → `/auth/register` (terlihat di HP 390px) | [ ] |
| V2 | Hero | `/mulai` | H1 "Mulai & Besarkan Usaha Tanpa Takut Salah Hitung, Tanpa Terlihat Kecil."; badge trust **"Pembayaran langsung ke rekeningmu"**; CTA `Mulai Gratis Sekarang` → `/auth/register`; `Lihat Perubahannya` scroll ke `#sebelum-sesudah` | [ ] |
| V3 | Akar masalah | `/mulai` | Heading 3 hal + 3 kartu: HPP/Uang Tercampur, Pembeli Ragu "Kurang Resmi", Operasional Keteteran & Tagihan Terlupa | [ ] |
| V4 | Sebelum vs sesudah | `/mulai` | 4 baris perbandingan; klaim Work Mode (`foto progres`/bukti serah terima) berbadge **"Segera hadir"**; nol klaim terlarang | [ ] |
| V5 | 3 pilar + ikon | `/mulai` | 3 kartu pilar; Pilar 3 berbadge **"Segera hadir"**; semua ikon Lucide (bukan teks/ikon rusak); nol Material Symbols | [ ] |
| V6 | Kredibilitas | `/mulai` | "Satu Order Masuk → Dua Dampak Sekaligus Otomatis"; label "Contoh perhitungan"; contoh statis Rp450.000 / Rp260.000 / +Rp190.000; mockup "Dapur Contoh" (tanpa data/query nyata) | [ ] |
| V7 | Trust "Contoh Alur" | `/mulai` | 3 kartu anonim **Contoh Alur**; TIDAK ada nama testimoni lama (Bu Rena/Hendra/Nadia) maupun angka "hemat 2 jam"; tanpa klaim `foto progres` di section trust | [ ] |
| V8 | Paket #harga OPSI B | `/mulai` | Heading `Mulai Gratis untuk Usaha Pertama Anda`; kartu **Starter • Untuk Memulai** + badge `Segera hadir` + CTA `Mulai Gratis` → `/auth/register`; kartu Pro + badge `Segera hadir`, CTA **disabled** `Pro — Segera hadir`; **tanpa angka** Rp49k/Rp39k/Rp468k/30 order/10 item/14 hari | [ ] |
| V9 | CTA akhir + footer legal + `/daftar` | `/mulai`, `/daftar` | `Buat Toko Pertama Anda` → `/auth/register`; catatan `Bisa langsung coba dengan data contoh`; footer `/privasi` `/syarat` + © 2026 Gerailo; `/daftar` redirect ke `/auth/register`; nol dead link | [ ] |
| V10 | Cache/PWA + console | `/mulai` incognito + reload ×2 | Bundle live terpasang (view-source); halaman berubah sesuai v4 (bukan landing lama "Mulai 14 hari"); console bersih; tanpa error halaman | [ ] |

**Bukti otomatis pendukung (staging, sudah lulus):**
- RED: `red-run/` — 41 assertion = 9 PASS-baseline / 32 FAIL vs bundle `index-D0FRvC0C.js` (GS-L0 hash cocok; screenshot BEFORE desktop+HP).
- GREEN: `green-run/hasil-green.json` — **41/41 lulus, 0 FAIL** vs `index-IfMZQ1T_.js`; console/page/API error 0.
- Regresi: `g8f2-sweep-tahap-c` 27/27; `m1-auth-smoke` 73/73; `probe-guard-publik-m1x` 10/10; `smoke-tahap-c-ringan` 18/18.
- Konten: `landing-konten.test.ts` 3 test lulus; Vitest **548 (76 file)** tetap; pgTAP **Files=32, Tests=942** tetap.
- Review MERGE: `review.json` (CEK1-CEK10; detail + temuan non-blokir F1-F4).
- Screenshot BEFORE/AFTER desktop+HP: `screenshots/`.

**Sign-off founder (setelah selesai):**
- [ ] Semua V1-V10 di atas OK (catat catatan/keluhan bila ada)
- [ ] **"ACC production T5"** diberikan eksplisit -> agent dispatch `production.yml`
      (environment production, approval founder) + health + smoke produksi `/mulai`
      + tag `fase-0-landing-v4-production-v1` **SEBELUM** commit docs penutup produksi (#75).

**Rollback target produksi:** Worker Version ID saat ini
`e337ef79-69ce-41c2-a22e-853665203b36` (bundle produksi `index-Bqrg6CRn.js`, GAP Visual Kritis
3 route, 17 Des 2026). T5 = **nol migrasi DB** (rollback Worker via `wrangler versions rollback`).
Go-Publish tetap gate Track D terpisah.
