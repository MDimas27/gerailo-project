# Device Verify (HP e8c955c3, incognito) - Fase 0 Landing v4 `/mulai` - 17 Des 2026

Bukti verifikasi checklist `../verify-manual-founder.md` V1–V10 dijalankan **agent via
raw CDP** atas permintaan founder (HP USB debug aktif, Chrome incognito terbuka).
**Bukan verifikasi personal founder** - sign-off founder tetap diperlukan.

## Metode & provenance

- HP Android `e8c955c3`, Chrome 158, target CDP `http://127.0.0.1:9223`
  (`adb forward tcp:9223 localabstract:chrome_devtools_remote`; `/json/version` memuat
  `Android-Package: com.android.chrome`; **tanpa** `adb shell input`/`uiautomator`).
- Tab: **New Incognito tab** (`chrome-native://newtab/`), `/mulai` publik statis **tanpa
  sesi/localStorage**; SW unregister + Cache Storage dibersihkan; navigasi cache-buster;
  lalu **reload ×2** (`Page.reload ignoreCache`, DOM siap).
- Lingkungan: `https://gerailo-staging.mdimas-jobs.workers.dev/mulai`.
- Bundle live terverifikasi: **`/assets/index-CcGlTUST.js`** (source `51de6ba`; CSS
  `index-DFnnFN9W.css`; Worker staging `3738fa6b-2218-498c-924f-f8c60898d9be`). Riwayat
  GREEN staging: `index-IfMZQ1T_.js` (T2 `87c8eff`; DOM/copy identik setelah refactor
  `landing-konten.ts`).
- Raw hasil: `hasil-device.json` - **11 checks (V0 + V1–V10): 11 PASS / 0 FAIL**.
- Screenshot device HP (viewport; `innerWidth=406`, `scrollWidth=406`, nol overflow):
  `CEK-HP1-header-hero.png`, `CEK-HP3-akar-masalah.png`, `CEK-HP4-sebelum-sesudah.png`,
  `CEK-HP5-pilar-solusi.png`, `CEK-HP6-kredibilitas.png`, `CEK-HP7-trust.png`,
  `CEK-HP8-harga.png`, `CEK-HP9-footer.png`.

## Ringkasan hasil

- V0 bundle `index-CcGlTUST.js` cocok + incognito reload ×2 siap.
- V1 header sticky, brand `/mulai`, 4 anchor, `Masuk` → `/auth/login`, CTA header
  `Mulai Gratis` → `/auth/register` terlihat di HP.
- V2 hero H1 exact, subteks "chat WhatsApp", trust "Pembayaran langsung ke rekeningmu",
  CTA hero `/auth/register`, klik `Lihat Perubahannya` → hash `#sebelum-sesudah`.
- V3 3 kartu akar masalah; V4 4 baris sebelum/sesudah + 2 badge `Segera hadir` pada klaim
  Work Mode; V5 3 pilar + badge `Segera hadir` + Lucide `data-icon`=30, Material=`0/0`,
  ligatur=0.
- V6 kredibilitas/contoh perhitungan statis Rp450.000/Rp260.000/Rp190.000; V7 trust 3
  "Contoh Alur" anonim tanpa nama lama/foto progres di trust.
- V8 `#harga` OPSI B: tanpa angka terlarang, badge `Segera hadir`, Starter CTA
  `/auth/register`, Pro CTA `BUTTON aria-disabled=true` non-link.
- V9 CTA akhir `/auth/register`, catatan data contoh, footer `/privasi` `/syarat` +
  `2026 Gerailo`, dead link 0; klik CTA header → `/auth/register`; `/daftar` →
  `/auth/register`; kembali `/mulai`.
- V10 guard klaim terlarang=0; token computed sesuai (`h1 rgb(18,28,38)` 36px/800, CTA
  `rgb(15,118,110)`/putih/48px, main `rgb(247,248,250)`, hero putih, sub
  `rgb(102,112,133)`, border card `rgb(230,233,237)`); REST/RPC=0; exceptions=0;
  consoleError=0; logError=0.

Data = copy statis sintetis (Dapur Contoh; tanpa PII nyata). Tidak ada tulis DB.
