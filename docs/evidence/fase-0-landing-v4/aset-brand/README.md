# Addendum T4b - Aset Brand `/mulai` + Favicon + Splash PWA (catatan founder 17 Des 2026)

Catatan founder pasca-verify device: landing `/mulai` belum memakai **logo** yang
disiapkan, **favicon**, dan **splashscreen saat PWA** (`design/stitch/logo _splash_screen_icon_favicon`).
Addendum ini menutup delta tersebut tanpa `vite.config.ts`/`main.tsx`/`@theme`/shared.

## Temuan awal (jujur)

- Aset public **sudah ada & sesuai desain**: `branding/splash.png` byte-identik
  `logo_splash_screen_gerailo/screen.png` (sha256 `8dee11378244`); favicon 64/32 &
  ikon 192/512/apple-touch adalah turunan aset brand (favicon 64 diverifikasi visual
  sama; `icon-192.png` dipakai Auth/Onboarding sebagai "Logo Gerailo").
- Gap nyata di `/mulai`: header/footer memakai ikon Lucide `storefront` (bukan logo
  prepared) dan **belum ada overlay splash** saat PWA standalone; `apple-touch-startup-image`
  lama tetap inert (matrix B ruling sebelumnya). Favicon link sudah ada tetapi diberi
  cache-bust + link 192 agar browser tidak memakai cache lama.

## RED-first addendum (vs staging live pra-fix `index-CcGlTUST.js`)

- `red-run/hasil-red.json`: **41 assertion = 39 PASS / 2 FAIL** vs `index-CcGlTUST.js`
  - FAIL **GS-L1a**: logo header `<img>` tidak ada (`logo=/natural=0`)
  - FAIL **GS-L14a**: `#pwa-splash` tidak ada; favicon sudah true/true/true (jujur)
- Screenshot `red-run/RED-ASET-mulai-*.png`; log `red-run/playwright-red.log`.

## Implementasi (commit `7dd9c03` — `landing-v4: T4b aset brand`)

- `apps/web/src/routes/mulai.tsx`: header & footer memakai
  `<img src="/icons/icon-192.png" alt="Logo Gerailo">`; Lucide `storefront` (2 ikon)
  dihapus → Lucide data-icon tersisa **28** (>=18; nol Material).
- `apps/web/src/lib/landing-konten.ts`: `MEREK.logoSrc="/icons/icon-192.png"`,
  `MEREK.logoAlt="Logo Gerailo"`; tipe ikon `storefront` dihapus.
- `apps/web/index.html`:
  - favicon link 64/32 + `192x192` icon + `apple-touch-icon` + `apple-touch-startup-image`
    dengan cache-bust `?v=20261217`;
  - overlay `#pwa-splash` (hidden normal; tampil saat `display-mode: standalone`/
    `fullscreen` atau `navigator.standalone`) memakai background `/branding/splash.png?v=20261217`;
    inline script menambah `pwa-standalone` / `pwa-siap` (hide setelah `load` + 2×rAF,
    fallback 8 dtk). Tanpa ubah `vite.config.ts`/`main.tsx`.
- `tests/landing-v4.spec.ts`: GS-L1a assert logo `<img>` naturalWidth>0; GS-L14a assert
  favicon 64/32/apple + splash normal `none` + standalone tampil + background splash
  (tetap 41 assertion).

## Verifikasi

- **Lokal (T4b code)**: `pnpm lint` 0 error (9 warning pre-existing), typecheck, build,
  check:mojibake, `pnpm test` **548 (76 file)** hijau; preview lokal `index-CO9fxbzu.js`
  → Playwright **41/41 PASS**.
- **CI staging T4b** `49988083684` @ `7dd9c03` **4/4 hijau** (quality, db-tests,
  db-migrate-staging, deploy-staging); bundle staging **`index-C0Oasgmv.js`**,
  CSS `index-DFnnFN9W.css`, Worker staging **`8df90db2-bcbe-40bd-8997-70344083ee6c`**,
  rollback `3738fa6b-2218-498c-924f-f8c60898d9be` (T3).
- **GREEN staging** `green-run/hasil-green.json`: **41/41 PASS, 0 FAIL** vs
  `index-C0Oasgmv.js` (18.6s; console errors 0, page errors 0, REST/RPC 0);
  GS-L1a `logo=/icons/icon-192.png/natural=192`; GS-L14a favicon true/true/true,
  splash normal `none`, standalone `block`, background `/branding/splash.png?v=...`.
  Screenshot `green-run/GREEN-ASET-mulai-{desktop,hp}.png`.
- **Device HP `e8c955c3` (incognito, raw CDP 9223, reload ×2)** pada bundle live
  `index-C0Oasgmv.js` — `device/hasil-device-aset.json` **6/6 PASS**:
  - V0 bundle cocok + reload ×2;
  - V1 logo `icon-192.png` header (natural 192, 36px) + footer;
  - V2 favicon link 64/32/192 + apple-touch + startup prepared;
  - V3 splash overlay exists, normal `none`, standalone `block`, background
    `/branding/splash.png?v=20261217`;
  - V4 Lucide 28, Material 0;
  - V5 overflow 406/406, exceptions 0, console 0, log 0; asset request favicon terlihat.
  - Screenshot: `device/CEK-HP-logo-header.png`, `device/CEK-HP-splash-standalone.png`
    (splash disimulasikan dengan class `pwa-standalone` karena tab incognito bukan
    installed PWA — dinyatakan jujur).
- **Catatan**: angka kanonik tetap Vitest **548 (76 file)**; pgTAP **32/942**;
  tidak ada tag/deploy produksi; production gate T5 tetap menunggu SIGN-OFF + ACC founder.
