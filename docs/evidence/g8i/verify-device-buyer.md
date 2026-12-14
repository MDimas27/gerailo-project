# G8i — Verify Device Buyer `/t/:token` (14 Des 2026)

- **Device**: `e8c955c3` (23122PCD1G, Android 10, Chrome 158), USB debug terpasang.
- **Metode**: raw CDP `127.0.0.1:9223` (`adb forward tcp:9223 localabstract:chrome_devtools_remote`) + `am start -a VIEW`; **tanpa** `adb shell input`.
- **Lingkungan**: staging, bundle **`index-DBCTLfqT.js`** (CI `49334199755` @ `c10b41c`, Worker `72a185b4-…`).
- **Hasil ringkas**: **7/8 PASS**, 1 belum bisa (share WA — lihat CEK-B7). Detail mesin: `buyer-device-results.json`.

## CEK-B6 — temuan penting: cache PWA menyajikan bundle lama

Screenshot pertama (`after/katalog-hp-device.png`) memperlihatkan **ikon Material sebagai teks** (`ow_back`, `location_on`, `local_shipping`, `chat`, `link`, `fire_department`) dan literal `\u00b7` — yaitu bundle **lama** dari service worker, bukan regresi kode. Setelah unregister SW + hapus cache via CDP (`scripts/device-cdp-reload.mjs`), halaman menampilkan ikon **Lucide** dan teks `Buka · Respon Cepat…` dengan benar (`after/device-reload-viewport.png`). Konsekuensi: **setiap device test berikutnya wajib reload via CDP dulu**, jangan percaya tampilan pertama.

## CEK-B2 — masking

- API `GET /api/public/order/<token>` → `telepon_masked = "0812-****-0001"`.
- DOM halaman: `Penerima: 0812-****-0001` (bukti: `maskTerbukti: true`).
- Tidak ada nomor pembeli terbuka. Satu-satunya nomor terbuka di halaman (order bisnis lain) adalah **kontak toko**, bukan PII pembeli.

## CEK-B3/B4 — stepper & kurir

- Stepper 5 tahap: Pesanan dibuat → Pembayaran dikonfirmasi → Diproses → Dikirim → Selesai; label status mengikuti kondisi (`Menunggu pembayaran` / `Pembayaran dikonfirmasi`).
- Chip kurir `J&T` (computed `text-transform: uppercase`), resi `JP 123/456`, tautan `Lacak paket` ada.

## CEK-B5 — rotasi token

`rotate_share_token` (owner-only) dijalankan untuk `ORD-20261207-005`: token lama **404**, token baru **200** (`lulus: true`). Token lama mati.

## CEK-B7 — share WA di `/t/:token` = TIDAK TERSEDIA (data-state, pre-existing M8)

`get_public_order` menyusun payload dengan `jsonb_strip_nulls`; `kontak` hanya muncul bila `store_profiles.kontak` terisi. Bisnis uji yang ordernya dipakai tidak punya baris/kontak `store_profiles`, sehingga tombol `TombolWhatsApp` (transaction.tsx:468, di dalam `InstruksiBayar`) tidak pernah dirender. Ini **bukan** perubahan G8i (G8i hanya menyentuh katalog publik) dan **tidak dapat diperbaiki tanpa menyentuh RPC/store_profiles → cycle DB terpisah**.

**Bukti visual**: `after/buyer-hp-device-fullpage.png`, `after/buyer-hp-device-token-baru.png`, `after/buyer-hp-device-belum-bayar.png`.

**Ruling founder (15 Des 2026) — OPSI 1: TERIMA N/A, LANJUT TAG.** Alasan: (1) bukan regresi G8i — perilaku `get_public_order` + `jsonb_strip_nulls` + `store_profiles.kontak` = M8 pre-existing (produksi 1 Des); (2) data toko uji memang tanpa kontak; (3) CTA WA sudah ada di Katalog & Seller; (4) perbaikan = cycle DB terpisah (stop condition HARD-RULES §2). Dicatat sebagai temuan + **backlog M8**. Tag `g8i-production-v1` dibuat atas dasar ruling ini.

## PII

Token pembeli di-mask (`63ca…5219`), telepon pembeli masked; tidak ada nama/alamat/telepon pembeli nyata di evidence.
