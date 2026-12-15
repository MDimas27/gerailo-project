# Catatan Regresi CEK6 — M1 Extended E11 (15 Des 2026)

## Ringkasan

- **Guard halaman publik saat ini = HIJAU** lewat probe read-only `scripts/probe-guard-publik-m1x.mjs`:
  **10/10 assertion PASS** (`docs/evidence/m1/extended/regresi-guard/{hasil.json,hasil-assertions.ndjson}`)
  terhadap bundle staging `index-DPBp0YpP.js`:
  - anon `products` → 401; anon `journal_bukti` → 401;
  - `/toko/:slug` (katalog aktif ber-produk): h1 "Katalog Produk" render; **tanpa** keranjang, angka stok,
    rating/Estimasi Tiba/HPP, Bukti;
  - `/t/:token` (order ber-token): masking telepon `****` tampil; **tanpa** Bukti.
- **`tests/katalog-smoke.spec.ts` (22 CEK) dan `tests/g8-smoke.spec.ts` (memuat CEK26) TIDAK dapat
  dijalankan hijau — spec BASI sejak redesign G8h (11–12 Des), SEBELUM sesi M1 Extended (15 Des).**
  Ini **bukan regresi M1 Extended**.

## Bukti basi (pra-existing, di luar diff sesi)

1. **katalog-smoke CEK3** (run tanpa modifikasi vs staging `index-DPBp0YpP.js`):
   - `Error: expect(locator).toContainText(expected) failed`
   - `Locator: getByRole('heading', { level: 1 })` — `Expected substring: "Warung Smoke M8"`, `Received string: "Katalog Produk"`.
   - Penyebab: redesign katalog G8h (`2c3e3ce` M1 K1 Fixed Header, 12 Des) mengganti halaman `/toko/:slug` —
     h1 = "Katalog Produk", nama toko di kartu profil/sticky bar, footer lama diganti trust section
     "Kenapa Berbelanja di ...?" (`apps/web/src/routes/katalog-toko.tsx:58`). Spec terakhir diubah `cbfb328`
     (3 Des) — sebelum G8h. CTA produk juga kini "Pesan via WA"/"Hubungi toko" (bukan "Pesan via WhatsApp").
2. **g8-smoke CEK8** (run tanpa modifikasi):
   - `TimeoutError: locator.innerText: Timeout 15000ms exceeded`
   - menunggu `[data-piutang-item]` … `[data-badge-status]`; G8h (`52dea97`, 11 Des) mengganti badge piutang
     menjadi `data-g8h="p3-badge"` (`apps/web/src/routes/tab-piutang-ump.tsx:195`).

**Tidak ada berkas terkait yang disentuh M1 Extended**:

```
git diff --name-only 8d0eadb..HEAD -- apps/web/src/routes/katalog-toko.tsx \
  apps/web/src/routes/tab-piutang-ump.tsx tests/katalog-smoke.spec.ts tests/g8-smoke.spec.ts
→ (kosong)
```

## Tindakan

- Atas instruksi founder, E11 `docs-only`: **tidak** menulis ulang suite regresi modul lain di sesi ini.
- Guard publik nyata diverifikasi lewat probe read-only 10/10 (di atas) — menguji perilaku yang dituju CEK6
  (katalog tanpa keranjang/angka stok/rating/HPP/Estimasi/Bukti; `/t/:token` masking + tanpa Bukti; anon
  `journal_bukti` 401).
- **Backlog (temuan F2/F3 review)**: refresh `tests/katalog-smoke.spec.ts` & `tests/g8-smoke.spec.ts`
  ke selector/teks desain G8h+G8i dalam cycle test-maintenance terpisah (bukan blocker M1 Extended).
