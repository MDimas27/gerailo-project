# Evidence Fase 7 Work Order (Jasa & Proyek) — dev/staging

> 19 Des 2026 · ACC Blueprint v2.9 (Opsi B Expand MVP Scope) · plan `plans/W4-WORK-ORDER.md`.
> **Status: PRODUKSI INTERNAL BETA 19 Des 2026 — tag `work-order-production-v1` → `87219c8`**
> (lihat `produksi/README.md`; CI produksi `50508135662`, migrasi 0034–0037 applied,
> bundle production `index-D5OXR_SS.js`, Worker `26e468df-a70a-44c3-bf16-b99562b544f4`,
> rollback `366334ee-536b-4e4f-b110-9cdebb9462f0`, smoke produksi read-only 10/10 PASS).
> Sebelumnya staging: REVIEW MERGE; Go-Publish tetap gate Track D terpisah.

## Ringkasan eksekusi (serial, 1 task 1 commit)

| Task | Commit | Isi | CI (4/4) |
|---|---|---|---|
| T0 | (ikut T1.1) | `plans/W4-WORK-ORDER.md` ACC GATE PLAN 19 Des 2026 | — |
| T1.1 | `f983919` | `0034_business_members` (enum `work_role`, tabel, backfill owner + trigger bisnis baru, guard `OWNER_TERAKHIR`, RLS) + types; pgTAP 32 assertion | `50422625056` |
| T2.1 | `a85ec84` | `0035_work_order_core` (enum + 4 tabel work, trigger nomor `WRK-`/token `wrk_`, RLS per role, bucket `work-order-photos` + 4 storage policy, RPC `create_work_order`/`assign_technician`/`rotate_work_share_token`) + zod shared + types; pgTAP 97 assertion | `50456169846` |
| T3.1 | `9a784b9` | `0036_work_order_field_ops` (`update_work_progress` atomic: progress_note, transisi non-jurnal, checklist, register foto before/progress/after, guard completed dikunci) + types; pgTAP 42 assertion | `50458152061` |
| T4.1 | `97aeb71` | `0037_work_order_jurnal` (`journal_entries.work_order_id`, `post_journal` 8-arg drop 7-arg, CHECK/whitelist Tj1–Tj5, `_journal_work_event` Tj1–Tj5, reversal `_work_reverse_entry` + `_work_reverse_completion`, RPC `submit_completion_proof`/`mark_completed`/`record_work_payment`/`get_public_work_order`, `create or replace update_work_progress` koreksi mundur) + types; pgTAP 81 assertion | `50465704455` |
| T5.1 | `eb567a6` | `work-order-wa.ts` 4 template WA (Dijadwalkan/Penawaran/Progres/Selesai; reminder BACKLOG) + export + Vitest 8 test | `50466227904` |
| T6.1 | `8dfcc78` | Playwright smoke `tests/work-order-smoke.spec.ts` (RED vs staging pra-UI) + red-run | `50466582519` |
| T6.2 | `3aad15c` | `work-order-presentation.ts`, `kompresi-foto.ts`, Worker `GET /api/public/work-order/:token` (`work-order.ts` + registrasi `index.ts` + `fetchPublicWorkOrder`/`signWorkPhoto`), hooks `use-work-orders.ts`; Vitest 18 test + Worker route test 8 test | `50467071019` |
| T6.3 | `949b9f6` | UI seller/teknisi: Mode Switcher `/orders`, `tab-work-orders.tsx`, `/work-orders/new`, `/work-orders/:id` (stepper, assign, checklist, foto kompresi, catatan, Ajukan Selesai, Tandai Selesai, catat bayar/biaya, koreksi mundur, panel keuangan owner-only, WA 4 tombol), route `main.tsx` | `50467669585` (rerun infra Docker 54324) |
| T6.4 | `eb98712` | Pelacakan publik `/t/wrk_…`: `public-token.tsx` resolver prefix, `work-order-tracking.tsx`, route `main.tsx` | `50468355949` |
| T6.5a | `f84318f` | Fix rate limit route Work Order (satu instance limiter modul, bukan per request) + stabilisasi smoke (keep-alive CEK15) | `50469014757` |
| T6.5 | commit penutup ini | evidence + docs sync + review MERGE | (dicatat laporan akhir) |

**Angka kanonik staging:** pgTAP **Files=36, Tests=1194** (baseline 32/942 + 0034–0037 252 assertion) · Vitest **597 passed (81 file)** (baseline 548/76; +23 zod T2.1, +8 WA T5.1, +18 T6.2) · Playwright `tests/work-order-smoke.spec.ts` **1 passed (48.4 dtk; 48/48 CEK lulus)** · gates `lint` 0 error (9 warning pre-existing), `typecheck`, `build`, `check:mojibake` hijau.

**Staging provenance:** bundle **`index-Z1Tx-mqm.js`** (T6.4; T6.5a tidak mengubah web), Worker staging **`ac0b946d-c191-406d-be61-94befacdc274`** (T6.5a), rollback **`b10a5d7f-6036-45d3-bc42-f0a938c4b78b`** (T6.4). Staging DB menerima migrasi 0034–0037 via CI `db-migrate-staging` (T4.1).

## Golden test (RED-first)

- pgTAP lokal `supabase db reset` + `db:test` (RED log sebelum migrasi → GREEN log):
  `red-run/T1.1-0034-red.log`, `T2.1-0035-red.log`, `T3.1-0036-red.log`, `T4.1-0037-red.log`;
  `green-run/T1.1-0034-green.log`, `T2.1-0035-green.log`, `T3.1-0036-green.log`, `T4.1-0037-green.log`.
- Vitest RED/GREEN: `red-run/T5.1-work-order-wa-red.log` → `green-run/T5.1-work-order-wa-green.log`;
  `red-run/T6.2-unit-red.log` → `green-run/T6.2-unit-green.log`.
- Playwright RED vs staging pra-UI (`index-UHCWVzxZ.js`): `red-run/T6.1-work-order-smoke-red.log`
  (CEK0 bundle cocok; CEK1 gagal — `mode-switcher` belum ada) + `red-run/retest-results.json`.
- Playwright GREEN final vs staging `index-Z1Tx-mqm.js`: `green-run/T6.5-work-order-smoke-green.log`
  + **`retest-results.json`** (48/48 lulus) + `screenshots/` HP 390×844 & desktop 1366×900
  (6 layar × 2 viewport): `01-orders-work-mode`, `02-work-order-new`,
  `03-work-order-detail-owner`, `04-work-order-detail-teknisi`, `05-work-order-detail-selesai`,
  `06-work-order-tracking`.

Cakupan CEK (smoke 48 assertion): CEK0 bundle=CI; CEK1–2 Mode Switcher (`Semua|Produk|Jasa & Proyek`),
mode Produk existing utuh, dashboard Jasa & Proyek `Jadwal Hari Ini`; CEK3–4 form buat work order
Siti smoke (total 500.000, material 150.000, fee 100.000, checklist awal 2 item) → detail, DB
`WRK-`/`wrk_`/survey; CEK5 WA penawaran; CEK6 assign teknisi → scheduled + WA dijadwalkan; CEK7 DP
100.000 → `dp_received`; CEK8 teknisi hanya melihat tugasnya (RLS UI), tanpa Keuangan/HPP/Laba Rugi,
mulai kerja → `in_progress`; CEK9 checklist toggle + kustom, catatan, unggah foto before/after
(kompresi WebP, signed display); CEK10 Ajukan Selesai → `proof_submitted`, status tetap `in_progress`,
teknisi tanpa aksi owner; CEK11 Owner Tandai Selesai → `completed`, serah terima (Ibu Ratna +
timestamp), panel keuangan owner `Rp500.000`, WA selesai `Rp400.000`, WA progres `1/3`; CEK12 pelunasan
400.000 → `paid`, biaya operasional 50.000 (Tj5, `Transport`) tanpa ubah status; CEK13 pelacakan publik
`/t/wrk_…` (4 tahap, checklist, foto signed ≥2, masking `0812-****-7890`, tanpa HPP/material/alamat/HP
penuh/keuangan internal) + Worker API 200 `no-store` + foto signed tanpa `storage_path` + 404 invalid +
rotasi token lama 404/baru 200; CEK14 zero console/page error; CEK15 rate limit 30/menit → 429
(satu koneksi keep-alive).

## Regresi (staging, bundle `index-Z1Tx-mqm.js`)

- `scripts/probe-guard-publik-m1x.mjs` **10/10 lulus** → `staging/regresi-guard/`
- `scripts/smoke-tahap-c-ringan.mjs` **18/18 lulus** → `staging/regresi-ringan-c/`
- `tests/katalog-pelacakan-smoke.spec.ts` **1 passed (14.9 dtk; 22/22 hasil)** → `staging/regresi-katalog-pelacakan/` + screenshot
- `tests/order-stitch-smoke.spec.ts` **1 passed (19.7 dtk; 15/15 hasil)** → `staging/regresi-order-stitch/`

## Catatan / deviasi jujur

1. **Brief T4.1 vs plan ACC**: brief menyebut `reopen_work_order`; plan yang di-ACC memakai
   `update_work_progress(completed→in_progress)` untuk koreksi mundur + reversal Tj2/Tj3. Implementasi
   mengikuti **plan ACC** (tidak menambah RPC di luar 8 RPC kontrak). `submit_completion_proof(p_work_order_id,
   p_received_by, p_biaya_tambahan)` dan `record_work_payment(p_work_order_id, p_tipe, p_jumlah, p_sumber,
   p_metode, p_beban_kode, p_keterangan)` sesuai plan.
2. **Test legacy disesuaikan**: `0010`, `0025`, `0026` mengikat signature `post_journal` 7-arg —
   diperbarui ke **8-arg** (drop 7-arg) sesuai keputusan teknis ACC #2; seluruh pemanggil 7-arg remaining
   tetap lolos via default `p_work_order_id = null` (regresi pgTAP penuh hijau).
3. **`public.expenses` tidak ada** di skema (beban via jurnal `catat_pengeluaran`); assertion RLS
   `expenses` pada test 0037 dihapus — tabel existing lain tetap diuji (`payments`, `accounts`, `products`,
   `journal_lines`).
4. **Rate limit**: route Work Order memakai satu instance limiter modul (per isolate). Uji ambang via
   Node `fetch` gagal karena koneksi tersebar antar isolate; dibuktikan dengan satu koneksi keep-alive
   (curl/agent) → 429 setelah 30. Route publik existing (`public-order`) masih membuat limiter per request
   (pola lama, di luar scope — tidak diubah; dicatat sebagai temuan LESSONS #148/backlog).
5. **Production/Track D** tidak disentuh sesi ini; production terakhir tetap F-DEV1 (`f-dev1-fix-production-v1`).
   Verify manual founder HP wajib sebelum gate production Work Order.

## Verifikasi Device HP (agent-assisted, 19 Des 2026)

- HP `e8c955c3` · Chrome/159.0.8154.107 (`com.android.chrome`) · tab incognito · raw CDP 9223 (tanpa
  `adb shell input`/uiautomator) · staging bundle `index-Z1Tx-mqm.js`.
- Script: `scripts/device-verify-work-order.mjs`; hasil **36/36 assertion PASS** →
  `device/hasil-device-verifikasi.json` + 10 screenshot `device/V*-hp.png`.
- Cakupan V0–V10: bundle, Mode Switcher, dashboard Jasa & Proyek, buat work order via form HP, assign +
  WA + DP, sesi teknisi (RLS UI, tanpa keuangan/HPP, checklist/catatan/2 foto, Ajukan Selesai), owner
  `Tandai Selesai` + serah terima + panel keuangan + WA selesai + jurnal `Tj1,Tj2,Tj3` seimbang,
  pelunasan + biaya Tj5, pelacakan publik `/t/wrk_…` (foto signed, masking, tanpa data internal), rotasi
  token (lama 404/baru 200), zero console/page/bad response.
- Checklist `verify-manual-founder.md` terisi; **bukan verifikasi personal founder** — ACC production
  tetap keputusan founder setelah meninjau evidence.

## Dokumen sinkron

`docs/API-CONTRACTS.md` (route + 8 RPC Work Order + `post_journal` 8-arg), `docs/DATA-MODEL.md`
(Fase 7 diterapkan 0034–0037), `docs/ACCOUNTING-RULES.md` (implementasi 0037 + catatan `v_pnl_bulan`),
`plans/W4-WORK-ORDER.md` (T6.5 `[x]`), `AGENTS.md`, `LESSONS-LEARNED.md` #148.
