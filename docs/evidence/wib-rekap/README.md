# Evidence — Track B Cycle B-1: WIB 3 view + REVOKE `bank_accounts`

> Staging-only (23 Des 2026). Production deploy/tag = gate terpisah.
> Commit: T0 `22021d2` · T1 `f77f77e` · T2 `02ba80f` · T3 (evidence penutup).
> CI: `51251654229` (T1 4/4) · `51253189678` (T2 4/4). Staging bundle
> **`index-CFfQ0gfN.js`**, Worker `bd89d0cc-1af1-4588-9bd3-ca09e7cedcf6` (T1) /
> `d8afad56-12d4-4bb3-b853-123cc42dbc0e` (T2 source sama), rollback
> `de501585-27e4-46b1-af03-5628f0a4efbf`.

## Isi

- `red-run/T1-0038-red.log` — pgTAP pra-migrasi (DB 0037): **13/23 FAIL**
  (A1-A8 view UTC; A15-A16 anon/service_role SELECT=true; A18-A19 tidak melempar;
  A23 authenticated DELETE=true).
- `green-run/T1-0038-green.log` — pgTAP pasca-migrasi: **Files=37, Tests=1217 PASS**.
- `green-run/retest-results.json` — smoke staging `tests/wib-rekap-smoke.spec.ts`
  **6/6 PASS** (CEK0 bundle, CEK1 tab Rekap Harian + tabel, CEK2 export CSV
  `rekap-harian`, CEK3 buyer + katalog anon, CEK4 anon `bank_accounts` 401/42501,
  CEK5 console/page 0).
- `green-run/screenshots/` — `CEK1-rekap-harian-hp.png`,
  `CEK1-rekap-harian-desktop.png`, `CEK2-export-rekap-csv.png`.
- `staging/hasil-staging.json` — provenance CI/bundle/Worker/rollback/migrasi.
- `staging/ci-ringkas-t1.log` — ringkasan log CI tersanitasi (raw log gh run view
  TIDAK disimpan — memuat credential URL, LESSONS #118-6).
- `staging/regresi-guard*`, `staging/regresi-ringan*` — `probe-guard-publik-m1x`
  10/10, `smoke-tahap-c-ringan` 18/18.
- `retest-results.json` (root) — format kanonik gabungan.
- `review.json` — verdict MERGE CEK1-CEK10 + temuan non-blokir.
- `device/` — T4 verify device HP staging (agent-assisted raw CDP 9223 HP
  `e8c955c3` Chrome 159 incognito id `288`, SW/cache clear, reload ×2):
  `hasil-device-verifikasi.json` **15/15 PASS** + screenshot
  `CEK-D1-rekap-harian-top.png`, `CEK-D2-rekap-harian-tabel.png`,
  `CEK-D3-setelah-reload2.png`; checklist `verify-manual-founder.md` terisi
  (bukan verifikasi personal founder — sign-off founder terpisah).

## Catatan jujur

- Bukti pergeseran tanggal/bulan WIB = pgTAP 0038 dengan timestamp tetap
  (`post_journal` 2026-01-15 17:30Z dst.). Data staging tidak punya baris jurnal
  di rentang 17:00-24:00 UTC sehingga pergeseran tidak bisa direproduksi read-only
  di staging; yang diverifikasi live = konsumen view tetap sehat + anon ditolak.
- Probe live pra-migrasi staging tidak tertangkap (migrasi CI ter-apply lebih cepat
  dari penulisan skrip probe); RED pra-migrasi dibuktikan pgTAP lokal.
