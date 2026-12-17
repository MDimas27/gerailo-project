# VERIFY MANUAL FOUNDER — LANE AMAN REFRESH SMOKE KATALOG (test-only) · DESKTOP VIEWPORT

> **Status: TERISI (agent-assist, 17 Des 2026) — desktop Chromium viewport 390×844
> (`SMOKE_DESKTOP=1`) + screenshot desktop 1366×900.** Lane ini **test-only** (nol
> perubahan aplikasi/DB); verifikasi manual founder di HP fisik bersifat **opsional**
> (kontrak ACC Q4: staging + CI 4/4 + review MERGE). Semua checklist di bawah
> diturunkan dari run final T5 (`green-run/retest-results.json` 86/86) + screenshot
> `screenshots/` (data fixture `TEST-UI-*`, tanpa PII nyata).

## Lingkungan
- Staging: `https://gerailo-staging.mdimas-jobs.workers.dev`
- Bundle staging live: **`index-C0Oasgmv.js`** (bukan hash produksi `index-DgH3E2DH.js`)
- Sesi: fresh via `scripts/smoke-sesi.mjs --env .env.staging`; fixture `TEST-UI-*`;
  `SMOKE_DESKTOP=1`; `--workers=1`.

## Checklist Katalog Publik (`/toko/:slug`) — `tests/katalog-smoke.spec.ts` + `katalog-pelacakan-smoke.spec.ts`
- [x] CEK3: `h1` = **"Katalog Produk"**; nama toko tampil di header (`h2`); trust section
      **"Kenapa Berbelanja di ..."**; sticky CTA **"Chat Toko via WA"**; footer lama
      "Katalog diterbitkan melalui Gerailo." **tidak ada** (OPSI i — dihapus G8i).
- [x] CEK3b: galeri foto buyer — `Lihat foto`, `Foto berikutnya`, indikator `2/N`.
- [x] S3: layout **1 kolom vertikal** HP (lebar kartu 358px; desain aktif 15 Des).
- [x] S4: harga promo `Rp8.000` + harga lama `line-through`.
- [x] S5: tanpa angka stok (regex angka stok tidak muncul).
- [x] S6: tanpa rating/"terjual N" (guard token boundary; banner "14.00" bukan rating).
- [x] S7: tanpa keranjang (`Item dipilih` tidak ada).
- [x] S8/CEK5: CTA **"Pesan via WA"** → `wa.me`; teks `Pesanan dari katalog`,
      `Produk`, `Qty: 1`, `Sumber:` `/toko/<slug>` (format `katalog-wa.ts` tetap).
- [x] CEK6: anon REST `products` 401, `store_profiles` 401; RPC `get_public_catalog`
      200; payload tanpa HPP/stok_min. CEK4/7/9: produk nonaktif tidak tampil; 404
      parity; `katalog_aktif=false` 404. CEK8: og + escape input hostil.
- [x] CEK10/CEK1/CEK2: settings Katalog publik + QR/Unduh PNG; form produk "Katalog
      publik (M9)" + unggah foto + toggle tampil tersimpan; CEK11 payments unchanged +
      restore data; CEK12 mode perangkat.

## Checklist Pelacakan Buyer (`/t/:token`) — `tests/katalog-pelacakan-smoke.spec.ts`
- [x] S11: "Status terkini" + 5 label stepper (`Pesanan dibuat`, `Menunggu pembayaran`,
      `Diproses`, `Dikirim`, `Selesai`).
- [x] S12: kartu rekening BCA `777888999` (uji) + Salin nomor → "Tersalin".
- [x] S13/S14: panel DP & kartu Pengiriman kondisional (tidak tampil tanpa data; tidak
      ada kurir/resi karangan).
- [x] S15: masking PII (telepon/alamat pembeli tidak tampil).
- [x] S16: tanpa "Estimasi"/"Tiba di Alamat".
- [x] S17: CTA "Tanya / konfirmasi ke toko via WhatsApp" ada; S18 badge "Aman · tanpa
      login" + footer "Halaman transaksi diterbitkan melalui Gerailo."; S19 tombol
      "Cetak / Simpan PDF"; S20 API order `no-store`.

## Checklist Keuangan (`/reports/daily`) — `tests/g8-smoke.spec.ts` (seluruh suite)
- [x] CEK0–CEK7: bundle, judul "Laporan & Keuangan", modal Catat Keluar, chips periode
      WIB, P&L `v_pnl_bulan`, riwayat kas; CEK8: Piutang & UMP (`data-g8h="p3-badge"` →
      "Jatuh Tempo Hari Ini", Tagih WA `data-g8h="p4-tagih"` 1 piutang / 0 UMP,
      pengingat `data-wa="pengingat"`, Catat Lunas 0 UMP / 1 piutang).
- [x] CEK9–CEK18: Catat Lunas T4, guard overpay/kanal/DRAFT, navigasi 4 laporan,
      modal Catat Masuk T13/T14, pemilih pesanan, guard `catat_pemasukan`, label riwayat.
- [x] CEK19–CEK26: hero saldo + mata, Saldo modal, Dampak Saldo, bukti 0028 + lightbox/
      hapus, CEK26 absensi halaman publik (tanpa Bukti bocor).
- [x] CEK27–CEK37: computed-style design system, 4 tab Keuangan, Piutang & UMP,
      bottom-sheet riwayat, Rekap Harian (Seimbang absen), CSV P&L, urutan CTA.

## Bukti
- `screenshots/` — HP 390×844 + desktop 1366×900: `katalog-smoke-{hp,desktop}.png`,
  `g8-smoke-{hp,desktop}.png`, `katalog-pelacakan-{hp,desktop}.png` (PII masked;
  fixture TEST-UI-*).
- `green-run/retest-results.json` 86/86 + log per spec; `red-run/` baseline T1;
  `staging/hasil-staging.json` (CI 50093568672 @ f5adcf1, bundle `index-C0Oasgmv.js`,
  Worker `090baf01-d914-4689-bbe3-a841db515616`, rollback `45ce6a96-8537-4acf-9234-07cf521c34e3`).

## Sign-off founder
- **Agent-assist (17 Des 2026): checklist desktop viewport 390×844 = PASS via run
  final T5 86/86 + 6 screenshot + regresi guard 10/10 & ringan 18/18.**
- **Founder manual (opsional — lane test-only):** belum ditandatangani; tidak memblokir
  staging/review MERGE. Production deploy/tag TIDAK dilakukan (Go-Publish gate Track D
  terpisah).
