# RED Baseline 8 Suite Basi — T1 (18 Des 2026)

Lingkungan: staging `https://gerailo-staging.mdimas-jobs.workers.dev`
Bundle staging live terverifikasi HTTP T1: **`index-BE65o9jS.js`** (bukan hash produksi
`index-tqXa-2p9.js`).
Mode: `SMOKE_DESKTOP=1`, `--workers=1` serial, sesi staging fresh via
`node scripts/smoke-sesi.mjs --env .env.staging` (file sesi di temp, tidak masuk repo).
Fixture: staging `TEST-UI-*`; env lengkap (`SMOKE_SERVICE_ROLE`, `SMOKE_LOGO_PNG`,
`SMOKE_QRIS_PNG/TXT`, `SMOKE_TXT`, `SMOKE_STATE`, `SMOKE_SESSION_JSON`).
**Nol edit test/aplikasi di T1** — hanya plan `plans/W4-SUITE-BASI-REFRESH.md` + arsip red-run.

| Suite | Exit | Hasil sebelum gagal | Kegagalan nyata (assert pertama) | File |
|---|---|---|---|---|
| `order-stitch-smoke` | 1 | 7 check PASS (O1, O2a, O2b, O3, O3b, O2c, O7a) | **line 163** `getByText("Pesanan dikonfirmasi")` timeout 45 dtk — detail G8h memakai stepper D2 `"Alur pesanan"` | `order-stitch/red-run/` |
| `legal-smoke` | 1 | CEK1 privasi PASS, CEK2 syarat PASS | **line 105** `locator("footer")` timeout 30 dtk di `/toko/:slug` — footer dihapus G8i (OPSI i) | `legal/red-run/` |
| `ui-quickwins-smoke` | 1 | CEK0–CEK3 PASS (bundle/beranda/orders/products) | **line 130** exact `"Profil toko"` timeout 20 dtk — settings kini `"Profil usaha"` + `"Identitas toko"` | `ui-quickwins/red-run/` |
| `profil-smoke` | 1 | CEK0 bundle PASS | **line 141** `"Profil usaha & katalog"` timeout 30 dtk — settings terpisah dua seksi | `profil/red-run/` |
| `qris-smoke` | 1 | CEK0 bundle PASS | **line 113** `"QRIS tersimpan"` timeout 60 dtk — `input[type=file]` pertama menunjuk upload logo (seksi Profil usaha/Identitas toko), QRIS tidak terunggah | `qris/red-run/` |
| `launch-gate-smoke` | 1 | — (belum ada catat) | **line 57** heading `/Dari chat WhatsApp/` timeout 45 dtk — Landing v4 OPSI B punya hero baru | `launch-gate/red-run/` |
| `m8-sisa-smoke` | 1 | CEK0 bundle PASS; order uji dibuat (`3e5aa826…`, SIAP_DIKIRIM, permanen #99) | **line 172** exact `"Kirim pesanan"` timeout 30 dtk — detail G8h D3 berubah | `m8-sisa/red-run/` |
| `g8f2-sweep` | 1 | Tahap A PASS (1 test passed, 43.4 dtk; `hasil-red.json` 31 hasil parsial lulus) | **line 318** locator CTA katalog `div[class*='bg-surface-container-low'] a, ... button` timeout 30 dtk — kelas katalog G8i berubah | `g8f2-sweep/red-run/` |

Catatan: `ui-quickwins/red-run/CEK2-orders.png` fullPage 390×79.715 px (5,1 MB) tidak
diarsipkan (repo hygiene); CEK2 tetap tercatat PASS di `retest-results.json` + log.
`qris` baseline berpotensi mengunggah logo ke staging fixture
karena selector pertama; T6 akan scope selector + verifikasi/restore fixture. Jurnal/order
uji staging permanen #99 tidak dihapus. Tidak ada edit aplikasi/DB/SSoT.
