# VERIFY MANUAL FOUNDER — F-DEV1 FIX (tab Piutang & UMP) · HP incognito + reload ×2

> **Status: checklist tersedia; agent-assist desktop viewport 390×844 = PASS via GREEN
> spec + verifikasi read-only staging. Verify manual founder di HP fisik (incognito +
> reload ×2) WAJIB sebelum production gate T5 (belum dilakukan pada T3).**
> Lingkungan: staging `https://gerailo-staging.mdimas-jobs.workers.dev` ·
> Bundle: **`index-BE65o9jS.js`** (pasca-fix) · Fixture `TEST-UI-*` (tanpa PII nyata).

## Persiapan
1. Buka staging di Chrome HP (incognito), login/test session pemilik bisnis `TEST-UI-*`.
2. Buka `/reports/daily` → tab **Piutang & UMP** (chip `[data-tab-chip="piutang-ump"]`).
3. Muat ulang halaman **2×** (reload ×2) — pastikan bundle tetap `index-BE65o9jS.js`
   dan tab tidak memunculkan error.

## Checklist

- [ ] **V1** Tab Piutang & UMP terbuka; kartu ringkasan Piutang/UMP dan daftar item tampil.
- [ ] **V2** DevTools Console **bersih** — tidak ada `Failed to load resource` 400 /
      `column order_items.nama_produk does not exist`; Network `/rest/v1/order_items`
      status **200** (bukan 400).
- [ ] **V3** Kartu item piutang menampilkan **nama produk** (mis. `Sambal Uji`), **bukan**
      fallback `Order #ORD-…`.
- [ ] **V4** Total produk tampil benar (subtotal `qty × harga_satuan` via `money.ts`;
      fixture Siti 3×75.000 = `Rp225.000`; staging real sample `Sambal Uji / Rp50.000`).
- [ ] **V5** Foto produk tampil bila `products.foto_paths[0]` ada (uji fixture Siti:
      `img` naturalWidth 1); produk tanpa foto/`products` null → fallback ikon rapi tanpa
      broken image/console error.
- [ ] **V6** Tidak ada regresi area lain (tab Arus Kas/Laba Rugi/Rekap Harian tetap normal;
      halaman publik/katalog tidak terganggu).
- [ ] **V7** Reload ×2 di incognito tetap bersih (bundle `index-BE65o9jS.js`, console 0).

## Hasil agent-assist (18 Des 2026 — T3)

- **GREEN spec fixture Siti** `tests/f-dev1-fix.spec.ts` vs `index-BE65o9jS.js`:
  **5/5 PASS** (GS-F0–GS-F4) — console 400 = 0, produk `Sambal Uji`, total `Rp225.000`,
  foto `naturalWidth=1`, null graceful.
- **Real staging read-only** (`staging/real-staging-readonly.json`, HP 390×844 + desktop
  1366×900): consoleErrors **0**, `order_items` **200**, badResponses **0**, **77/77**
  item piutang menampilkan info produk (sample `Sambal Uji DP Diterima` / `Rp50.000`),
  imageCount 0 karena `foto_paths` produk order real staging kosong (fallback graceful).
- **Regresi**: `probe-guard-publik-m1x` **10/10**, `smoke-tahap-c-ringan` **18/18**.
- **Screenshot**: `screenshots/f-dev1-piutang-ump-hp.png`,
  `screenshots/f-dev1-piutang-ump-desktop.png` (TEST-UI_* fixture; PII masked/tanpa PII nyata).

## Sign-off founder (sebelum T5)

- [ ] Semua V1–V7 OK di HP fisik (incognito + reload ×2) — **MENUNGGU FOUNDER (sebelum
      production gate T5)**.
- [ ] **"ACC production T5"** diberikan eksplisit setelah verify → `production.yml` →
      smoke produksi → tag `f-dev1-fix-production-v1` SEBELUM docs penutup produksi (#75).
- Catatan: T5 production **tidak dilakukan** sebelum ACC eksplisit; Go-Publish gate Track D
  terpisah.
