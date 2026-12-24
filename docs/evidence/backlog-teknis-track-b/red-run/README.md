# RED-run — Item 1 (`tests/katalog-pelacakan-smoke.spec.ts:108-117`)

Tanggal: 24 Des 2026 · Target: staging `https://gerailo-staging.mdimas-jobs.workers.dev` · bundle `index-CFfQ0gfN.js` · pasca `0038_wib_revoke.sql` (ter-apply).

## Hasil jujur + deviasi ACC

Sesuai plan T1/BT-1, `katalog-pelacakan-smoke` (22 CEK) dijalankan **dengan kode lama `srHeaders()` sebelum edit**:
- `red.log` / `red.exit.txt`: **1 passed (22/22 CEK lolos)** — **RED tidak muncul di level suite**.
- Sebab: GET `bank_accounts` baris 108-110 mengembalikan objek error `{code:"42501"}`, tetapi baris 111 `if (Array.isArray(rek) && rek.length === 0)` **menelan error tanpa throw**; baris rekening BCA (uji) sudah ada di fixture staging sehingga **S12 tetap lolos**.
- Sesuai STOP condition plan T1, agent berhenti & lapor; founder memberi **ACC "probe REST langsung (Recommended)"** sebagai bentuk RED proof yang sah.

## RED proof yang disetujui ACC (`probe-bank-accounts.txt`)

Probe langsung ke URL persis baris 108-110 (`/rest/v1/bank_accounts?business_id=eq.<state.businessId>&select=id`):

| Header | Hasil |
|---|---|
| `srHeaders()` (kode lama baris 109/114) | **HTTP 403 `42501`** (object error) |
| `userHeaders()` (JWT owner, perbaikan) | **HTTP 200 `array(1)`** |
| anon (kontrol negatif) | **HTTP 401 `42501`** |

Kontrol terpisah: `service_role` `403/42501`, anon `401/42501` → `0038` terbukti aktif di staging.
Kredensial service_role, JWT, email asli, dan token **tidak dicetak** (sanitasi bersih: 0 kredensial/token/email uji).

## Berkas
- `red.log`, `red.exit.txt` — log Playwright UTF-8 kode lama (22/22, deviasi dijelaskan di atas)
- `probe-bank-accounts.txt` — RED proof REST langsung (ACC)
- `ev/smoke-results.json` + `ev/CEK*.png` — hasil 22 CEK kode lama (arsip deviasi)
