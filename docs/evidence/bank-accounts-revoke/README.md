# Evidence — Track B Cycle B-1: REVOKE `bank_accounts`

> Bagian dari Cycle B-1 (satu migrasi `0038_wib_revoke.sql` bersama WIB 3 view).
> Staging-only (23 Des 2026); production deploy/tag = gate terpisah.
> Evidence pasangan: `docs/evidence/wib-rekap/`.

## Isi

- `red-run/T1-0038-red.log` — pgTAP pra-migrasi (DB 0037): A15
  `has_table_privilege('anon',...,'SELECT')=true`, A16 `service_role=true`,
  A18/A19 `throws_ok` tidak melempar, A23 `authenticated` DELETE=true → **FAIL**
  (berkas sama dengan RED WIB; total 13/23 FAIL).
- `green-run/T1-0038-green.log` — pasca-migrasi **Files=37, Tests=1217 PASS**
  (A15-A19+A23 hijau; 0017 G6 anon → `throws_ok 42501`).
- `green-run/probe-staging-post.json` — probe anon REST staging live:
  `GET /rest/v1/bank_accounts` **401 kode 42501**; `GET /rest/v1/v_rekap_harian`
  **401 kode 42501**.
- `green-run/retest-results.json` — format kanonik turunan probe.
- `staging/hasil-staging.json` — provenance CI/bundle/Worker/rollback/migrasi.
- `retest-results.json` (root) — format kanonik gabungan.
- `review.json` — verdict MERGE CEK1-CEK10.

## Postur setelah 0038

`revoke all on public.bank_accounts from public, anon, service_role, authenticated;`
`grant select, insert, update on public.bank_accounts to authenticated;`
RLS owner 4 policy existing tidak disentuh; baca anon buyer tetap HANYA via RPC
SECURITY DEFINER `get_public_order` (dibuktikan A22 pgTAP + smoke CEK3 buyer API 200
+ katalog 200 + regresi guard 10/10).

## Catatan jujur

- Probe live pra-migrasi staging tidak tertangkap (migrasi 0038 ter-apply CI sebelum
  skrip probe selesai ditulis); RED pra-migrasi dibuktikan pgTAP lokal.
- Worker/klien aplikasi tidak memakai `bank_accounts` tanpa JWT — grep `apps/**`:
  hanya `apps/web` via supabase-js JWT owner (RLS). Temuan backlog terpisah:
  `tests/katalog-pelacakan-smoke.spec.ts:108-116` fixture memakai `service_role`.
