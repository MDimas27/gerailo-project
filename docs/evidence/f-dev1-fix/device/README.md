# Device Verify — F-DEV1 FIX (HP e8c955c3, incognito + reload ×2) — 18 Des 2026

Verifikasi manual dibantu agent via **raw CDP 9223** atas permintaan founder (HP USB debug
aktif, Chrome incognito terbuka). Bukan verifikasi personal founder — sign-off founder
tetap diperlukan sebelum production gate T5.

## Metode & provenance

- HP Android `e8c955c3`, Android 10, Chrome **159.0.8154.107**; target CDP
  `http://127.0.0.1:9223` (`adb forward tcp:9223 localabstract:chrome_devtools_remote`;
  `/json/version` memuat `Android-Package: com.android.chrome`; **tanpa** `adb shell
  input`/`uiautomator`).
- Tab: **New Incognito tab** (`chrome-native://newtab/`, target id 257). Sesi fixture
  staging `TEST-UI-mxckjjl0` (owner JWT fixture; bukan akun founder) di-inject ke
  localStorage origin staging setelah navigasi ke `/mulai`.
- SW unregister + Cache Storage dibersihkan; navigasi `/reports/daily?b=…`, klik tab
  **Piutang & UMP**; lalu **reload ×2** (`Page.reload ignoreCache`, klik tab lagi tiap
  reload karena state tab reset).
- Lingkungan: `https://gerailo-staging.mdimas-jobs.workers.dev` · Bundle
  **`/assets/index-BE65o9jS.js`** (awal + reload 1 + reload 2).
- Nol tulis DB (read-only page + tab); data = fixture staging sintetis tanpa PII nyata.
- Raw hasil: `hasil-device-verifikasi.json` (8 checks: V0–V7). Screenshot:
  `CEK-HP-fdev1-piutang-ump.png`.

## Hasil (3 run: awal + reload-1 + reload-2)

| Check | Hasil | Detail |
|---|---|---|
| V0 incognito target | **PASS** | `New Incognito tab` · `com.android.chrome Chrome/159.0.8154.107` |
| V1 tab Piutang & UMP terbuka + item tampil | **PASS** | 77 item pada ketiga run |
| V2 console/log bersih + `order_items` 200 (0 HTTP 400) | **PASS** | console=0 exc=0 log=0; `order_items=[200,200]`; badResponses=0 pada ketiga run |
| V3 produk piutang tampil (bukan fallback `Order #`) | **PASS** | info=77/77, fallback=0; sample `Sambal Uji DP Diterima` |
| V4 total produk tampil benar | **PASS** | sample total `Rp50.000` (ketiga run) |
| V5 foto/fallback graceful | **PASS** | img=0, iconFallback=77 (produk real staging `foto_paths` kosong → ikon Package; foto diuji GS-F4 fixture Siti) |
| V6 reload ×2 stabil + bundle sama | **PASS** | `/assets/index-BE65o9jS.js` pada ketiga run |
| V7 screenshot tersimpan | **PASS** | `device/CEK-HP-fdev1-piutang-ump.png` |

## Catatan jujur

- Bukti foto tampil pada data real staging = 0 `<img>` karena produk order piutang
  `TEST-UI` memiliki `foto_paths` kosong; UI menampilkan ikon fallback Package (77/77)
  tanpa error. Bukti `<img>` naturalWidth=1 berasal dari fixture Siti GS-F4 (mock route
  schema-akurat) — dinyatakan konsisten di README/verify-manual.
- Target HP tetap tab incognito; tidak ada interaksi via `adb shell input`/`uiautomator`.
- Production gate T5 **belum** dijalankan — menunggu sign-off founder + **"ACC production T5"**.
