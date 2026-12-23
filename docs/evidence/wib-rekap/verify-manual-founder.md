# Verifikasi Manual Founder — Track B Cycle B-1 (WIB Rekap Harian) di HP Staging

> **Status: TERISI — agent-assisted device verification 23 Des 2026 via raw CDP 9223,
> 15/15 PASS.** HP `e8c955c3` · Chrome/159.0.8154.112 (`com.android.chrome`) · tab
> **incognito** (id `288`) · sesi staging smoke disuntik agent-assisted (akun uji
> staging, bukan data pribadi; JWT/sesi tidak disimpan di evidence) · SW/cache
> dibersihkan + **reload ×2** · interaksi DOM via CDP (tanpa `adb shell input`/
> `uiautomator`). **Bukan verifikasi personal founder** — founder tetap meninjau &
> memutuskan ACC production.
> Staging bundle **`index-CFfQ0gfN.js`** · Worker staging
> `02820cfb-33a7-4868-8ebf-5e647246c3bc` (deploy docs-only T3; source sama) ·
> URL `https://gerailo-staging.mdimas-jobs.workers.dev/reports/daily`.
> Evidence: `docs/evidence/wib-rekap/device/hasil-device-verifikasi.json` + screenshot
> HP `device/CEK-D1-rekap-harian-top.png`,
> `device/CEK-D2-rekap-harian-tabel.png`, `device/CEK-D3-setelah-reload2.png`.
> Script: `scripts/device-verify-wib-rekap.mjs`.

Dasar: ACC PREP + ACC PLAN Cycle B-1 (`plans/W4-TRACK-B-DB.md` Q4: verify manual HP
WAJIB untuk perubahan tanggal Rekap Harian sebelum production gate); migrasi
`0038_wib_revoke.sql` (3 view berbasis WIB + REVOKE `bank_accounts`).

| # | Cek | Harapan | Hasil |
|---|---|---|---|
| V0 | Device CDP Android Chrome | `/json/version` `Android-Package` chrome | **[x] PASS** — `com.android.chrome` Chrome/159.0.8154.112 |
| V0b | Tab incognito | tab incognito ditemukan | **[x] PASS** — `id=288` (awal `New Incognito tab`; pasca-run berjudul `Gerailo`, host staging — target sama) |
| V1 | Bundle staging | `/assets/index-CFfQ0gfN.js` | **[x] PASS** — `bundle=/assets/index-CFfQ0gfN.js` |
| V2 | Panel Rekap Harian tampil | tab chip `rekap-harian` → panel "Tutup Kas Hari Ini" | **[x] PASS** — `len=812`, `Tutup Kas Hari Ini` ada |
| V2 | Label tanggal hari ini = WIB | label = `Rabu, 23 Desember 2026` (Asia/Jakarta) | **[x] PASS** — label tampil; `harap="Rabu, 23 Desember 2026" ada=true` |
| V2 | Kartu Tutup Kas `data-nilai` BIGINT | masuk/keluar/selisih numerik | **[x] PASS** — `masuk=0 keluar=0 selisih=0` (state data uji hari ini) |
| V3 | Tabel rekap bulanan tanggal valid | semua tanggal `YYYY-MM-DD` | **[x] PASS** — `baris=13 tanggal=13 sampel=2026-12-05,2026-12-06,2026-12-07` |
| V3 | Tanggal UI = REST `v_rekap_harian` WIB (bulan berjalan) | set tanggal identik | **[x] PASS** — REST 200 `baris_view=13 baris_ui=13`, sampel sama `2026-12-05,2026-12-06,2026-12-07` |
| V4 | Export CSV `rekap-harian` | 200 `text/csv`, header `tanggal,pendapatan,hpp,laba_kotor,kas_masuk,piutang,uang_muka,beban`, tanggal = view | **[x] PASS** — `status=200 header_ok=true baris=13 setara_view=true` |
| V5 | Reload ×2 incognito | bundle tetap + label WIB tetap | **[x] PASS** — reload 1 & 2: `bundle=/assets/index-CFfQ0gfN.js`, `label_wib=true` |
| V6 | Console errors | 0 | **[x] PASS** — `consoleErrors=0` |
| V6 | Page errors | 0 | **[x] PASS** — `pageErrors=0` |
| V6 | Bad responses | 0 | **[x] PASS** — `bad=0` |
| V7 | Catatan kejujuran WIB vs UTC | — | **[x]** dicek: waktu verifikasi `07:18Z` (= 14:18 WIB) — pada jam ini tanggal UTC = tanggal WIB, sehingga pembeda utama WIB tetap bukti pgTAP fixture timestamp tetap (`17:30Z` → tanggal WIB berikutnya); device membuktikan UI membaca view WIB (V2/V3/V4 + view = REST WIB) |

**Total: 15/15 assertion device PASS** (lihat `device/hasil-device-verifikasi.json`).

Catatan founder (opsional):

- ______________________________________________
- ______________________________________________

Setelah founder meninjau + **ACC PRODUCTION TRACK B-1**: dispatch `production.yml`
(migrasi `0038_wib_revoke.sql` ter-apply production) → smoke produksi read-only (Rekap
Harian WIB) → **tag `track-b1-production-v1` SEBELUM commit docs penutup produksi
(#75)**. Go-Publish (Track D) tetap gate terpisah.
