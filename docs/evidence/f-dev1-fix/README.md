# F-DEV1 FIX — Query `produkPiutang` `reports-daily.tsx` (Bug Fix Console 400)

Status: **PRODUKSI INTERNAL BETA** (tag `f-dev1-fix-production-v1` → `2a4c245`; T1–T5 selesai; Go-Publish gate Track D terpisah) · 18 Des 2026
Lingkungan: staging `https://gerailo-staging.mdimas-jobs.workers.dev`
Kontrak sesi: `plans/W4-F-DEV1-FIX.md` (ACC PREP + ACC PLAN 18 Des 2026)
Sifat: **bug fix UI read-only query** — hanya `apps/web/src/routes/reports-daily.tsx`
(query `produkPiutang`); nol migrasi/RPC/jurnal/RLS/Worker/enum/`money.ts`/shared/component/desain.

## Root cause & perbaikan

- **Root cause**: commit `1b65485` (G8h T3) memilih `order_items.nama_produk,subtotal`
  yang tidak ada di schema `order_items` (0003: `id, order_id, business_id, product_id,
  variant_id, qty, harga_satuan, created_at`) → PostgREST `42703` HTTP 400 (3× console)
  saat tab **Piutang & UMP** dibuka; info produk jatuh ke fallback `Order #…`.
- **Perbaikan (T2 `a5a9151`)**: `.select("order_id,product_id,qty,harga_satuan,products(nama,foto_paths),orders!inner(business_id)")`;
  `nama = (row.products?.nama ?? "").trim() || "Produk"`; foto `row.products?.foto_paths?.[0] ?? null`;
  subtotal `moneyMultiply(row.harga_satuan ?? "0", row.qty)` via `@gerailo/shared` (`money.ts`, BIGINT).

## Bukti

### RED baseline — `red-run/` (T1 `36fc4a1`, vs bundle staging pra-fix `index-C0Oasgmv.js`)
- `hasil-red.json` (5 hasil): GS-F0 PASS hash `index-C0Oasgmv.js`; **GS-F1 FAIL**
  `consoleErrors=3` (400); **GS-F2 FAIL** strip fallback `Order #ORD-20261218-001`;
  **GS-F3 FAIL** total `Rp140.000` vs `Rp225.000`; **GS-F4 FAIL** `img count=0`.
- Log `f-dev1-t1.log`, screenshot `BEFORE-piutang-ump.png`.

### GREEN — `green-run/` (T3, vs bundle staging pasca-fix `index-BE65o9jS.js`)
- `retest-results.json` (kanonik `stamp`/`shotDir`/`results[]`) **5/5 PASS**:
  - GS-F0 bundle hash cocok; GS-F1 `consoleErrors=0 orderItems400=0 requests=1` query
    valid 200; GS-F2 strip `"Sambal Uji Terima barang + bayar"`; GS-F3 total
    `"Rp225.000"` (75000×3 via `money.ts`); GS-F4 `imgA=1 natural=1` (`foto_paths[0]`)
    + produk tanpa foto `img=0` graceful.
- `hasil-green.json`, log `f-dev1-t3.log`, screenshot `AFTER-piutang-ump.png`.

### Verifikasi read-only real staging — `staging/real-staging-readonly.json`
- Tanpa intercept REST; sesi fresh; HP 390×844 + desktop 1366×900; bundle `index-BE65o9jS.js`.
- consoleErrors **0**, `order_items` status **200**, badResponses **0**, **77/77** item
  piutang menampilkan info produk (sample `Sambal Uji DP Diterima` / `Rp50.000`);
  imageCount 0 karena produk pada order piutang real staging memiliki `foto_paths` kosong
  (fallback ikon graceful — foto tampil diuji lewat fixture Siti GS-F4).

### Regresi — `staging/`
- `probe-guard-publik-m1x.mjs` **10/10 PASS**; `smoke-tahap-c-ringan.mjs` **18/18 PASS**
  (`staging/regresi-guard/`, `staging/regresi-ringan/`, log).

### Provenance — `staging/hasil-staging.json`
- T1 CI `50202282785` @ `36fc4a1` 4/4; T2 CI `50204303659` @ `a5a9151` 4/4.
- Bundle pra-fix `index-C0Oasgmv.js`; pasca-fix **`index-BE65o9jS.js`**.
- Worker staging **`ddb9c3b1-3268-41ad-9fea-d752ab113f83`**; rollback
  **`6f82221f-da0d-46bf-96a9-39de65140b66`** (CI T1 deploy).
- Gates: `pnpm lint` 0 error (9 warning pre-existing), typecheck, build, mojibake hijau;
  Vitest **548 (76 file)** · pgTAP **Files=32, Tests=942** tetap.
- T3 commit evidence/docs CI run dicatat di laporan akhir.

### Screenshots — `screenshots/`
- `f-dev1-piutang-ump-hp.png` (390×844) + `f-dev1-piutang-ump-desktop.png` (1366×900),
  tab Piutang & UMP staging real (fixture TEST-UI-*, tanpa PII nyata).

### Verify manual founder — `verify-manual-founder.md`
- Checklist HP incognito + reload ×2 terisi agent-assist (context baru viewport 390×844 + reload ×2 = PASS, `staging/verify-founder-agent.json`); verify founder HP fisik WAJIB sebelum production gate **T5** (terpisah, belum dilakukan).

## Review `/ecc-review` (T4)

- **Verdict MERGE** — `review.json` CEK1–CEK10, nol temuan blokir. Ruang lingkup final:
  `apps/web/src/routes/reports-daily.tsx` query fix (+5/-4), `tests/f-dev1-fix.spec.ts`,
  evidence, plan, `AGENTS.md`, `LESSONS-LEARNED.md`; nol area LOCKED tersentuh.
  Temuan non-blokir: penyesuaian import/signature `moneyMultiply` (F1), real staging
  `foto_paths` kosong fallback graceful (F2), Worker docs deploy versi baru bundle sama
  (F3), verify founder HP + T5 menunggu (F4).

## Catatan jujur

- Verifikasi T3 memakai mock route-intercept schema-akurat untuk fixture Siti (deterministik
  3×75.000=225.000) **ditambah** verifikasi read-only real staging (tanpa mock) untuk
  memastikan PostgREST nyata menerima query baru (0 HTTP 400; 77/77 produk tampil).
- Real staging fixture tidak memiliki foto produk pada order piutang; bukti foto tampil
  berasal dari fixture Siti GS-F4 (join `products(foto_paths)` + storage mock 1×1 PNG).
- **T5 PRODUKSI INTERNAL BETA 18 Des**: `production.yml` run `50262336847` @ `2a4c245` success (ACC founder "ACC PRODUCTION T5 GRANTED"; approval env production id `28735554315`); migrasi `Remote database is up to date` (nol migrasi); bundle production `index-tqXa-2p9.js` (beda hash staging `index-BE65o9jS.js` env build), Worker `366334ee-536b-4e4f-b110-9cdebb9462f0`, rollback `bb991aad-0760-4c42-addd-26967f9005a5`; health 200 2 domain; smoke produksi tab Piutang & UMP HP+desktop: 0 console/log error, `order_items` 200, 18/18 info produk; tag `f-dev1-fix-production-v1` dibuat SEBELUM docs penutup produksi (#75); evidence `produksi/`. **Go-Publish tetap gate Track D terpisah** (belum dilakukan).
