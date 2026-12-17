# Produksi - GAP Visual Kritis (3 route) - 17 Des 2026

Status: **PRODUKSI INTERNAL BETA** (tag `gap-visual-kritis-production-v1`). Go-Publish tetap
gate Track D terpisah (UI-FIRST BETA).

## Tag & provenance

- Tag annotated **`gap-visual-kritis-production-v1`** -> commit **`3671460`** (tag object
  `53821d5551ce96f4f2ac2a829637139efbb6cce4`), dibuat **SEBELUM** commit docs penutup
  produksi (#75), sudah di-push ke origin.
- Workflow `production.yml` run **`49950730321`** @ `3671460` (main): quality success +
  deploy-production success; approval environment `production` id `28735554315` via API
  `pending_deployments` JSON integer (#129), ACC founder Opsi 2 17 Des 2026.
- Migrasi DB: **`Remote database is up to date`** (nol migrasi pada cycle ini; 3 route
  hanya kelas/copy/JSX + test/evidence/docs).
- Bundle production: **`index-Bqrg6CRn.js`** (CSS `index-qmJz9jJZ.css`). Hash beda dari
  staging `index-D0FRvC0C.js` karena env build (pola #56/#134); source aplikasi sama
  (`3671460` = app source `3f42087` + docs device verify).
- Worker production: **`e337ef79-69ce-41c2-a22e-853665203b36`**.
- Rollback target: **`6ade1e37-8f55-4859-9c1c-9f06a9609afd`** (bundle production
  `index-CW0VtQ-J.js`, G8f-2 Tahap C + audit Fase 2, 16 Des 2026).
- Health: `https://gerailo-production.mdimas-jobs.workers.dev/api/health` **200 ok**;
  `https://app.gerailo.com/api/health` **200 ok** (`{"status":"ok","service":"gerailo-worker"}`).
- HTML kedua domain menyajikan `/assets/index-Bqrg6CRn.js` + `/assets/index-qmJz9jJZ.css`.
- Angka kanonik tetap (tidak berubah cycle ini): pgTAP `Files=32, Tests=942`; Vitest `548`
  (76 file).

## Smoke produksi area terdampak - 5/5 PASS

Metode: Playwright Chromium, viewport HP 390x844, terhadap production live; sesi fixture
production `TEST-UI-mxcohejx` (owner dari `scripts/smoke-sesi.mjs --env .env.production`),
**read-only (nol tulis DB)**. Raw: `hasil-produksi.json`. Screenshot:
`CEK1-orders-detail-desktop.png`, `CEK2-piutang-ump-desktop.png`, `CEK3-rekap-harian-desktop.png`.

| CEK | Area | Hasil |
|---|---|---|
| CEK0 | Bundle | `/assets/index-Bqrg6CRn.js` cocok |
| CEK1 | `/orders/1e722229-beba-4b98-8205-52bd6946b993` (ORD-20261211-006, DIKIRIM) | h1 `#ORD-20261211-006` color `rgb(18, 28, 38)`; pill "Menunggu Pelunasan" color `rgb(217, 119, 6)`; callout piutang ada (`Rp65.000`); sticky bar + Tagih WA + Catat Lunas token sesuai; 0 copy `?` rusak |
| CEK2 | `/reports/daily` tab Piutang & UMP | piutang `Rp345.000` color `rgb(217, 119, 6)`; UMP `Rp151.000` color `rgb(0, 92, 85)`; `borderLeftWidth=4px`; chip aktif bg `rgb(15, 118, 110)`; chip nonaktif bg `rgb(255, 255, 255)` color `rgb(62, 73, 71)`; 18 item; badge tone valid (neutral/warning, bg design-eksak); aksi Tagih WA/Catat Lunas + beginner note token sesuai |
| CEK3 | `/reports/daily` tab Rekap Harian | hero/label `rgb(0, 92, 85)`; chip bg `rgb(189, 236, 226)` 12px; masuk `rgb(21, 128, 61)` 12px; keluar `rgb(220, 38, 38)` 12px; riwayat hari `rounded-xl bg-surface p-4 shadow-sm`; r3 `rgb(21, 128, 61)`/`rgb(220, 38, 38)`/`rgb(18, 28, 38)`; badge "Seimbang" `count=0` |
| CEK4 | Console/pageerror | pageErrors `0`; failed response/console hanya **2x known F-DEV1 pra-ada** (`400 /rest/v1/order_items`); unknown `0` |

**Catatan jujur CEK3**: pada saat smoke produksi (17 Des siang WIB) fixture read-only
tidak memiliki penerimaan/payments hari ini, sehingga **metode pembayaran & CTA WA
(conditional pada hari ber-penerimaan) tidak dirender** - state kosong apa adanya.
Kedua elemen conditional sudah terverifikasi di staging device HP `e8c955c3`
(`../device/CEK-D9-rekap-harian-full.png`): metode `Transfer Rp330.000` kelas polos,
CTA `bg rgb(15, 118, 110)` minHeight `44px`. Tidak ada tulis DB untuk memaksa state.

## Keputusan founder & catatan F-DEV1

- 17 Des 2026 founder memberi **"KEPUTUSAN FOUNDER: OPSI 2 — ACC PRODUCTION T7 DENGAN
  CATATAN F-DEV1"**: F-DEV1 pre-existing (`reports-daily.tsx:107-111` query
  `order_items.nama_produk/subtotal` -> PostgREST 42703) di luar scope Q1, bukan regresi
  cycle ini; V1-V9 device OK; V10 guard/badge/cache OK; tetap BACKLOG perbaikan terpisah
  RED-first. Detail: `../device/temuan-F-DEV1-console-400.md`.
- Verify manual checklist (agent-assisted device HP `e8c955c3`, incognito + reload x2):
  `../verify-manual-founder.md` + `../device/README.md`.

## Riwayat cycle

- Commit staging: T1 `a719016` -> T2 `ecc971d` -> T3 `b1c4fc8` -> T4 `ff1ad38` ->
  T4b `3005739` (fix GS-V10 wrapper) -> T5-T6 `3f42087` (GREEN 39/39 + evidence + review
  MERGE) -> verify device `3671460` -> docs penutup produksi (commit setelah tag ini).
- Go-Publish = gate Track D terpisah (belum dilakukan).
