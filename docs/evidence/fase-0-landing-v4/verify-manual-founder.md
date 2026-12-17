# Verify Manual Founder - Fase 0 Landing v4 (`/mulai`) -> SEBELUM production gate T5

> **Status: VERIFY DEVICE (AGENT-ASSISTED VIA RAW CDP) SELESAI 17 DES — V1–V10 OK;
> SIGN-OFF + "ACC production T5" FOUNDER DIBERIKAN 17 DES 2026 — PRODUKSI INTERNAL BETA
> (tag `fase-0-landing-v4-production-v1` → `7a24461`, `production.yml` run `49990474525`,
> bundle production `index-DgH3E2DH.js`, Worker `bb991aad-0760-4c42-addd-26967f9005a5`,
> rollback `e337ef79-69ce-41c2-a22e-853665203b36`; evidence `produksi/`).**
>
> **Metode verify device 17 Des:** founder menghubungkan HP USB debug (`e8c955c3`) dan
> membuka Chrome incognito; agent menjalankan checklist via raw CDP 9223 (tanpa
> `adb shell input`/`uiautomator`) pada tab **New Incognito tab**, `/mulai` publik statis
> tanpa sesi, SW/cache dibersihkan, **reload ×2 ignoreCache**. **Bukan verifikasi personal
> founder** - sign-off founder tetap diperlukan.
> Evidence device: `device/README.md`, `device/hasil-device.json`,
> `device/CEK-HP*.png`.
>
> **Staging yang diverifikasi:** https://gerailo-staging.mdimas-jobs.workers.dev/mulai
> - Bundle live **`index-CcGlTUST.js`** (source `51de6ba`, CI `49980384724` 4/4; CSS `index-DFnnFN9W.css`; Worker staging `3738fa6b-2218-498c-924f-f8c60898d9be`).
> - Riwayat GREEN: `index-IfMZQ1T_.js` (T2 `87c8eff`, CI `49975493745` 4/4) - DOM/copy identik; T3 refactor `landing-konten.ts`.
> - **Wajib: incognito + reload ×2** (bypass SW/cache PWA - LESSONS #91/#113/#124).

## Checklist HP (incognito + reload ×2) - hasil device 17 Des 2026

| # | Cek | Halaman | Harapan | OK |
|---|---|---|---|---|
| V1 | Header sticky + nav anchor + CTA | `/mulai` desktop + HP | Header sticky; nav anchor `#akar-masalah` `#sebelum-sesudah` `#pilar-solusi` `#harga`; `Masuk` → `/auth/login`; CTA **`Mulai Gratis`** → `/auth/register` (terlihat di HP) | [x] sticky; brand `/mulai`; 4 anchor ada; masuk `/auth/login`; CTA `/auth/register` "Mulai Gratis" visible HP |
| V2 | Hero | `/mulai` | H1 "Mulai & Besarkan Usaha Tanpa Takut Salah Hitung, Tanpa Terlihat Kecil."; badge trust **"Pembayaran langsung ke rekeningmu"**; CTA `Mulai Gratis Sekarang` → `/auth/register`; `Lihat Perubahannya` scroll ke `#sebelum-sesudah` | [x] H1 exact; sub "chat WhatsApp"; trust "Tanpa rumus Excel" + "Pembayaran langsung ke rekeningmu"; CTA `/auth/register`; klik `Lihat Perubahannya` → hash `#sebelum-sesudah` |
| V3 | Akar masalah | `/mulai` | Heading 3 hal + 3 kartu: HPP/Uang Tercampur, Pembeli Ragu "Kurang Resmi", Operasional Keteteran & Tagihan Terlupa | [x] 3 kartu + heading exact |
| V4 | Sebelum vs sesudah | `/mulai` | 4 baris perbandingan; klaim Work Mode (`foto progres`/bukti serah terima) berbadge **"Segera hadir"**; nol klaim terlarang | [x] 4 sebelum + 4 sesudah; 2 badge `Segera hadir`; heading exact |
| V5 | 3 pilar + ikon | `/mulai` | 3 kartu pilar; Pilar 3 berbadge **"Segera hadir"**; semua ikon Lucide (bukan teks/ikon rusak); nol Material Symbols | [x] 3 kartu; 2 badge Segera hadir; Material=`0/0`; Lucide `data-icon`=30; ligatur=0 |
| V6 | Kredibilitas | `/mulai` | "Satu Order Masuk → Dua Dampak Sekaligus Otomatis"; label "Contoh perhitungan"; contoh statis Rp450.000 / Rp260.000 / +Rp190.000; mockup "Dapur Contoh" (tanpa data/query nyata) | [x] heading + "Contoh perhitungan" + Rp450.000/Rp260.000/Rp190.000 ada; nol query (REST/RPC=0) |
| V7 | Trust "Contoh Alur" | `/mulai` | 3 kartu anonim **Contoh Alur**; TIDAK ada nama testimoni lama (Bu Rena/Hendra/Nadia) maupun angka "hemat 2 jam"; tanpa klaim `foto progres` di section trust | [x] 3 kartu; label "Contoh Alur"=3; nama lama=false; `foto progres` di trust=false |
| V8 | Paket `#harga` OPSI B | `/mulai` | Heading `Mulai Gratis untuk Usaha Pertama Anda`; kartu **Starter • Untuk Memulai** + badge `Segera hadir` + CTA `Mulai Gratis` → `/auth/register`; kartu Pro + badge `Segera hadir`, CTA **disabled** `Pro — Segera hadir`; **tanpa angka** Rp49k/Rp39k/Rp468k/30 order/10 item/14 hari | [x] heading exact; 2 badge harga; banned angka di `#harga`=0; starter CTA `/auth/register`; CTA Pro `BUTTON aria-disabled=true` non-link; badge `Segera hadir` |
| V9 | CTA akhir + footer legal + `/daftar` | `/mulai`, `/daftar` | `Buat Toko Pertama Anda` → `/auth/register`; catatan `Bisa langsung coba dengan data contoh`; footer `/privasi` `/syarat` + © 2026 Gerailo; `/daftar` redirect ke `/auth/register`; nol dead link | [x] CTA `/auth/register` + catatan; footer privasi/syarat ada + 2026 Gerailo; dead=0; klik CTA → `/auth/register`; `/daftar` → `/auth/register`; kembali `/mulai` |
| V10 | Cache/PWA + console | `/mulai` incognito + reload ×2 | Bundle live terpasang (view-source); halaman berubah sesuai v4 (bukan landing lama "Mulai 14 hari"); console bersih; tanpa error halaman | [x] bundle `/assets/index-CcGlTUST.js` cocok; reload 2× siap; klaim terlarang=0; H1 `rgb(18,28,38)` 36px/800; CTA `rgb(15,118,110)`/putih/48px; bg `rgb(247,248,250)`/hero putih; sub `rgb(102,112,133)`; border `rgb(230,233,237)`; overflow vw=sw=406; REST/RPC=0; exceptions=0; console=0; log=0 |

**Bukti otomatis pendukung (staging, sudah lulus):**
- RED: `red-run/` - 41 assertion = 9 PASS-baseline / 32 FAIL vs bundle `index-D0FRvC0C.js` (GS-L0 hash cocok; screenshot BEFORE desktop+HP).
- GREEN: `green-run/hasil-green.json` - **41/41 lulus, 0 FAIL** vs `index-IfMZQ1T_.js`; console/page/API error 0.
- Regresi: `g8f2-sweep-tahap-c` 27/27; `m1-auth-smoke` 73/73; `probe-guard-publik-m1x` 10/10; `smoke-tahap-c-ringan` 18/18.
- Konten: `landing-konten.test.ts` 3 test lulus; Vitest **548 (76 file)** tetap; pgTAP **Files=32, Tests=942** tetap.
- Review MERGE: `review.json` (CEK1-CEK10; detail + temuan non-blokir F1-F4).
- Screenshot BEFORE/AFTER desktop+HP: `screenshots/`; screenshot device HP: `device/CEK-HP*.png`; raw device: `device/hasil-device.json` (11 checks = V0 + V1–V10, **11/11 PASS**).

**Sign-off founder (setelah selesai):**
- [x] Semua V1-V10 di atas OK (device agent-assist 11/11 + aset brand 6/6; founder ACC 17 Des 2026)
- [x] **"ACC production T5"** diberikan eksplisit 17 Des 2026 -> `production.yml` run `49990474525` @ `7a24461` success; health 200; smoke produksi **41/41 PASS**; tag `fase-0-landing-v4-production-v1` dibuat **SEBELUM** commit docs penutup produksi (#75); evidence `produksi/`.

**Rollback target produksi:** Worker Version ID saat ini
`e337ef79-69ce-41c2-a22e-853665203b36` (bundle produksi `index-Bqrg6CRn.js`, GAP Visual Kritis
3 route, 17 Des 2026). T5 = **nol migrasi DB** (rollback Worker via `wrangler versions rollback`).
Go-Publish tetap gate Track D terpisah.

## Addendum T4b — aset brand (catatan founder 17 Des 2026)

- Logo prepared `/icons/icon-192.png` kini dipakai di header + footer `/mulai`
  (menggantikan 2 ikon Lucide `storefront`; Lucide data-icon tersisa **28**, Material 0).
- Favicon prepared 64/32/192 + apple-touch + startup link dengan cache-bust
  `?v=20261217`; aset public terverifikasi sesuai desain (`branding/splash.png`
  byte-identik Stitch).
- Splash PWA: overlay `#pwa-splash` (background `/branding/splash.png?v=20261217`)
  muncul di `display-mode: standalone`/`fullscreen`/`navigator.standalone`, tersembunyi
  di browser normal; diuji via class `pwa-standalone` pada device HP.
- Bukti: `aset-brand/green-run/hasil-green.json` **41/41 PASS** vs bundle staging
  `index-C0Oasgmv.js` (CI `49988083684` @ `7dd9c03` 4/4; Worker staging
  `8df90db2-bcbe-40bd-8997-70344083ee6c`); `aset-brand/device/hasil-device-aset.json`
  **6/6 PASS** HP `e8c955c3` (screenshot `CEK-HP-logo-header.png`,
  `CEK-HP-splash-standalone.png`); detail `aset-brand/README.md`.
- **SIGN-OFF founder + "ACC production T5" tetap ditunggu** sebelum `production.yml` +
  tag `fase-0-landing-v4-production-v1`.
