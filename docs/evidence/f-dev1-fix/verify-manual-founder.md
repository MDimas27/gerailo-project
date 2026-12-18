# VERIFY MANUAL FOUNDER — F-DEV1 FIX (tab Piutang & UMP) · incognito + reload ×2

> **Status (18 Des 2026): checklist terisi — agent-assist incognito context baru
> viewport 390×844 + reload ×2 = PASS (3 run identik, `staging/verify-founder-agent.json`),
> ditambah real staging read-only HP+desktop, GREEN spec 5/5, dan **device verify HP fisik
> `e8c955c3` (raw CDP 9223, tab incognito, reload ×2) = V0–V7 PASS**
> (`device/hasil-device-verifikasi.json`). Sign-off founder personal + "ACC production T5"
> tetap ditunggu sebelum production gate T5 (belum dilakukan).**
> Lingkungan: staging `https://gerailo-staging.mdimas-jobs.workers.dev` ·
> Bundle: **`index-BE65o9jS.js`** (pasca-fix) · Fixture `TEST-UI-*` (tanpa PII nyata).

## Persiapan
1. Buka staging di Chrome HP (incognito), login/test session pemilik bisnis `TEST-UI-*`.
2. Buka `/reports/daily` → tab **Piutang & UMP** (chip `[data-tab-chip="piutang-ump"]`).
3. Muat ulang halaman **2×** (reload ×2) — pastikan bundle tetap `index-BE65o9jS.js`
   dan tab tidak memunculkan error.

## Checklist

- [x] **V1** Tab Piutang & UMP terbuka; kartu ringkasan Piutang/UMP dan daftar item tampil
      (77 item staging).
- [x] **V2** DevTools Console **bersih** — tidak ada `Failed to load resource` 400 /
      `column order_items.nama_produk does not exist`; Network `/rest/v1/order_items`
      status **200** (bukan 400) — 3 run incognito + reload ×2: consoleErrors 0,
      order_items [200].
- [x] **V3** Kartu item piutang menampilkan **nama produk** (mis. `Sambal Uji`), **bukan**
      fallback `Order #ORD-…` — 77/77 item menampilkan info produk.
- [x] **V4** Total produk tampil benar (subtotal `qty × harga_satuan` via `money.ts`;
      fixture Siti 3×75.000 = `Rp225.000`; staging real sample `Sambal Uji / Rp50.000`).
- [x] **V5** Foto produk tampil bila `products.foto_paths[0]` ada (uji fixture Siti:
      `img` naturalWidth 1); produk tanpa foto/`products` null → fallback ikon rapi tanpa
      broken image/console error (real staging `foto_paths` kosong → fallback graceful).
- [x] **V6** Tidak ada regresi area lain (regresi probe guard 10/10 + smoke ringan 18/18;
      halaman publik/katalog utuh).
- [x] **V7** Reload ×2 di incognito tetap bersih (bundle `index-BE65o9jS.js`, console 0,
      order_items [200], 77/77 info produk — `staging/verify-founder-agent.json`).

## Hasil agent-assist (18 Des 2026 — T3/T4)

- **GREEN spec fixture Siti** `tests/f-dev1-fix.spec.ts` vs `index-BE65o9jS.js`:
  **5/5 PASS** (GS-F0–GS-F4) — console 400 = 0, produk `Sambal Uji`, total `Rp225.000`,
  foto `naturalWidth=1`, null graceful.
- **Real staging read-only** (`staging/real-staging-readonly.json`, HP 390×844 + desktop
  1366×900): consoleErrors **0**, `order_items` **200**, badResponses **0**, **77/77**
  item piutang menampilkan info produk (sample `Sambal Uji DP Diterima` / `Rp50.000`),
  imageCount 0 karena `foto_paths` produk order real staging kosong (fallback graceful).
- **Inspeksi incognito + reload ×2** (`staging/verify-founder-agent.json`, context baru
  viewport 390×844, SW blocked): 3 run (awal + reload-1 + reload-2) identik — bundle
  `index-BE65o9jS.js`, consoleErrors 0, order_items [200], badResponses 0, 77/77 info
  produk; screenshot `screenshots/f-dev1-founder-check-reload2-hp.png`.
- **Regresi**: `probe-guard-publik-m1x` **10/10**, `smoke-tahap-c-ringan` **18/18**.
- **Device HP `e8c955c3`** (raw CDP 9223, incognito, reload ×2): **V0–V7 PASS** —
  `device/hasil-device-verifikasi.json`, `device/CEK-HP-fdev1-piutang-ump.png`; 0 console
  error/0 HTTP 400, 77/77 info produk, sample `Sambal Uji DP Diterima` / `Rp50.000`,
  bundle `index-BE65o9jS.js` di ketiga run.
- **Screenshot**: `screenshots/f-dev1-piutang-ump-hp.png`,
  `screenshots/f-dev1-piutang-ump-desktop.png`, `f-dev1-founder-check-reload2-hp.png`
  (fixture TEST-UI-*, tanpa PII nyata).

## Hasil device HP fisik `e8c955c3` (18 Des 2026 — atas permintaan founder)

- **Metode**: raw CDP `127.0.0.1:9223` (`adb forward tcp:9223 localabstract:chrome_devtools_remote`;
  `/json/version` → `Android-Package: com.android.chrome`, Chrome `159.0.8154.107`); tab
  **New Incognito tab** (target 257); sesi fixture `TEST-UI-mxckjjl0` di-inject ke
  localStorage origin staging; SW + Cache Storage dibersihkan; tanpa `adb shell input`/
  `uiautomator`; nol tulis DB. Detail: `device/README.md`.
- **V0–V7 PASS (3 run: awal + reload-1 + reload-2 ignoreCache)** —
  `device/hasil-device-verifikasi.json`:
  - V0 incognito target ✓; V1 tab Piutang & UMP + 77 item ✓;
  - **V2 console=0, exceptions=0, log=0, `order_items`=[200,200], badResponses=0**
    pada ketiga run (0 HTTP 400);
  - V3 produk piutang **77/77** info produk, fallback=0, sample `Sambal Uji DP Diterima`;
  - V4 total sample **`Rp50.000`**; V5 img=0 + iconFallback=77 (fallback graceful karena
    `foto_paths` real staging kosong; foto diuji GS-F4 fixture Siti); V6 reload ×2 stabil
    bundle `/assets/index-BE65o9jS.js`; V7 screenshot `device/CEK-HP-fdev1-piutang-ump.png`.

## Sign-off founder (sebelum T5)

- [ ] Semua V1–V7 OK di HP fisik (incognito + reload ×2) — **device verify agent-assist
      18 Des PASS (V0–V7); menunggu sign-off personal founder + ACC eksplisit**.
- [ ] **"ACC production T5"** diberikan eksplisit setelah verify → `production.yml` →
      smoke produksi → tag `f-dev1-fix-production-v1` SEBELUM docs penutup produksi (#75).
- Catatan: T5 production **tidak dilakukan** sebelum ACC eksplisit; Go-Publish gate Track D
  terpisah.
