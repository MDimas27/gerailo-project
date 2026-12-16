# Evidence W4-0033 — Onboarding Cepat 3 Jenis Usaha

## Provenance

- **Plan**: `plans/W4-0033-ONBOARDING-JENIS.md` — ACC founder 16 Des 2026 (perbaikan final: default `campur` / "Keduanya" mengikuti Stitch SSoT visual).
- **Commit 1** `5866fc3` — `fix(onboarding): T2+T3 migrasi 0033 + RPC wire + shared schema`
  - CI **`49714447560`** @ `5866fc3` — **4/4 SUCCESS** (quality, db-tests, db-migrate-staging, deploy-staging)
  - pgTAP **Files=32, Tests=942** (db-tests) · Vitest **548 passed (76 file)** (quality)
  - Migrasi `0033_onboarding_jenis.sql` ter-apply staging (`Finished supabase db push.`)
  - Bundle staging `index-BxD_-B0L.js`; Worker staging `6c2c7200-df7b-4154-8b9c-d2b23abe0061`
- **Commit 2** `d3ed97f` — `fix(onboarding): T1 UI 3 radio + T4 smoke + update existing smoke`
  - CI **`49716620037`** @ `d3ed97f` — **4/4 SUCCESS** (quality, db-tests, db-migrate-staging, deploy-staging)
  - pgTAP **Files=32, Tests=942** · Vitest **548 passed (76 file)**
  - Bundle staging **`index-B8T-8Ngx.js`**; Worker staging **`a55255da-25cf-4f7a-868a-932a00999ae6`**
- **Produksi**: TIDAK ADA (staging saja; menunggu perintah + approval founder; soak M1 Extended & P1 `W4-0032-STATUS-TOKO` tetap berjalan).

## RED-first

- **`red-run/pgtap-local-probe.txt`** (+ `pgtap-local-probe.sql`): transaksi `ROLLBACK` ke DB staging sebelum migrasi 0033 — `create_business('Probe RED 0033','ngawur','TRANSFER')` **DITERIMA** (`businesses.jenis='ngawur'`), artinya assertion pgTAP PT8 (`throws_ok 22023`) akan MERAH sebelum whitelist 0033 terpasang. Pre-check whitelist `campur` di function = belum ada.
- **`red-run/smoke-run.txt`**: `tests/onboarding-jenis-smoke.spec.ts` dijalankan terhadap bundle staging pra-UI **`index-BxD_-B0L.js`** (GS0 bundle cocok) → FAIL: radio `mode-jasa`/`mode-campur` count=0, badge Populer absen, default submit mengirim `p_jenis="produk"`, klik radio tidak ada.

## GREEN staging (bundle `index-B8T-8Ngx.js`)

- `smoke/hasil.json` + `hasil-assertions.ndjson`: `tests/onboarding-jenis-smoke.spec.ts` **30/30 assertion PASS** (5 test, 21.4 dtk, `--workers=1`) — GS-F1 3 radio+ikon+badge, GS-F2 default Keduanya selected + pindah state visual, GS-F3 payload `p_jenis` default `campur`/pilihan `produk`/`jasa`, GS-F4 mapping nilai enum DB (DB truth via pgTAP 0033 PT3/PT5/PT6).
- `regresi-m1-extended/hasil.json`: `tests/m1-extended-smoke.spec.ts` (updated GS-E4/E6) **88/88 PASS** (16 test, 48.1 dtk).
- `regresi-m1-auth/hasil.json`: `tests/m1-auth-smoke.spec.ts` **73/73 PASS** (11 test, 28.1 dtk).
- `regresi-script-auth-extended/`: `scripts/smoke-auth-extended.mjs` **30/30 PASS** — `retest-results.json` verdict PASS.
- `regresi-guard-publik/hasil.json`: `scripts/probe-guard-publik-m1x.mjs` **10/10 PASS**.

## Device test HP (16 Des 2026, permintaan founder)

- Metode: USB debug `e8c955c3` (Android Chrome `158.0.8127.125`), `adb forward tcp:9223 localabstract:chrome_devtools_remote` + `adb reverse tcp:5173 tcp:5173`, **raw CDP tanpa `adb shell input`/uiautomator**; SW/cache dibersihkan; akun uji sementara 0 bisnis (password grant) + sesi localStorage; staging ditulis lalu dibersihkan (akun dihapus, `businesses` 9→9); device ditinggalkan di `/auth/login`.
- Hasil (`device/device-results.json`): **16/16 PASS** — login akun 0 bisnis → `/onboarding-cepat`; 3 radio + ikon + badge Populer; default Keduanya selected + klik pindah state; submit default `campur` → Beranda; DB `businesses.jenis='campur'`, `onboarding_step=1`, `onboarding_selesai=true`; `store_profiles` tersimpan (query **authenticated owner** — `service_role` sengaja dicabut 0020, 42501); Pengaturan menampilkan `campur`; akun berbisnis `/onboarding-cepat` → `/` (Beranda).
- Screenshot: `device/CEK-D1-onboarding-3-jenis.png`, `device/CEK-D2-beranda-setelah-submit.png`, `device/CEK-D3-pengaturan-jenis.png`.

## Catatan jujur

- GS-F4 di smoke memverifikasi pilihan UI → `p_jenis` yang dikirim; **kebenaran penyimpanan DB** `businesses.jenis = p_jenis` diverifikasi di pgTAP CI (`0033_onboarding_jenis_test.sql` PT3/PT5/PT6 + legacy PT7 + invalid PT8–PT10 + anon PT11 + update grant PT12 + RLS negatif PT13) — smoke tidak menulis data staging.
- `red-run/smoke` sempat menulis `hasil.json` kosong karena runner Playwright mengosongkan state assertion setelah test abort; bukti RED kanonik = transcript **`red-run/smoke-run.txt`** (berisi seluruh PASS/FAIL aktual).
- `types/db.ts` tidak berubah (signature 3-arg `create_business` sama; CI `Check generated types drift` hijau).
- Worker staging Version ID berubah karena deploy wrangler meskipun source Worker tidak disentuh (`6c2c7200-…` → `a55255da-…`); dicatat sebagai perilaku wrangler, bukan klaim source berubah.
- Verifikasi manual founder 5 menit terwakili oleh device test otomatis 16/16 (permintaan founder 16 Des); verify manual founder terpisah tetap opsional sebelum produksi.
