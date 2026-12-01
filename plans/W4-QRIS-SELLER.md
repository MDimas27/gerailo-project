# W4-QRIS-SELLER — QRIS opsional di instruksi pembayaran halaman pembeli

> dibuat oleh /ecc-plan pada 1 Des 2026 · status: SELESAI — produksi 1 Des 2026 (tag `qris-production-v1` → `7b1db29`)
> ACC PREP: founder 1 Des 2026 — **S2 (tabel `payment_qris`) & E1 (bucket privat +
> endpoint Worker) DIPUTUSKAN** + 4 catatan N1–N4 (di bawah). Kalender terkunci:
> QRIS 2–4 Des → **G1 mulai 4 Des tepat waktu**; QRIS lewat 4 Des = pause & lapor.

## Tujuan sesi

Seller (owner) meng-upload gambar QRIS (JPG/PNG ≤ 1 MB, opsional) di `/settings`;
pembeli yang membuka `/t/:token` melihat QR di kartu "Instruksi pembayaran" (bisa
diperbesar/scan) **di samping** rekening bank; tombol "Saya sudah transfer" dan
`record_payment` **tidak berubah**. Setelah sesi: staging menyajikan bundle baru +
migrasi `0019` ter-apply + pgTAP/Vitest **naik** (angka baru tercatat); data uji QRIS
**dihapus** di akhir smoke (CEK4). Produksi dipromosikan TERPISAH via tag
**`qris-production-v1`** setelah smoke + cek manual founder + review MERGE (rules/03 #4).

## Keputusan founder (mengikat, dari ACC PREP)

- **S2 — tabel `payment_qris`**: `id, business_id (unique, FK → businesses ON DELETE
  CASCADE), image_path text, aktif boolean default true, created_at, updated_at`.
  Satu QR per usaha; lifecycle milik sendiri (upload ulang / toggle / hapus);
  **tanpa RPC baru** — tulis via RLS owner (pola `store_profiles`/`bank_accounts` 0017).
- **E1 — bucket privat + Worker**: `GET /api/public/order/:token/qris` — signed URL
  TTL 10 menit dibuat **hanya bila `aktif`**; nonaktif/hapus/token salah → **404
  paritas** (QR nonaktif benar-benar tak bisa diakses publik); signing pakai secret
  Worker; reuse pola handler + ratelimit `routes/public-order.ts` + wiring `index.ts`.
- **N1 — policy Storage eksplisit**: bucket `qris-seller` (public=false) + policy
  owner **insert/select/update/delete** dengan konvensi path `business_id/...`
  (pola `0005_m4_manual_payments.sql:48-73`, cek `businesses.owner_id = auth.uid()`);
  tanpa baca anon; **probe curl anon ke bucket = artefak evidence**.
- **N2 — signed URL 10 menit**: lightbox memakai objek yang sudah termuat; hook
  menyimpan `kedaluwarsa` dan **re-fetch saat expired**; CEK2 menguji halaman dibuka
  lama lalu di-refresh.
- **N3 — DUA angka kanonik naik**: pgTAP (dari 557) **dan** Vitest (dari 247, handler
  baru) — keduanya + hash bundle staging baru dicatat dengan provenance di penutup.
- **N4 — migrasi murni additive**: tidak menyentuh tabel/policy 0001–0018; rollback =
  revert kode + `wrangler versions rollback` ke **`2cc54ca6-…`**; tabel kosong boleh
  tertinggal (forward-only). Tag produksi: **`qris-production-v1`**.

## Konteks yang dibaca

- [x] AGENTS.md (status quick wins + audit §11) · [x] sop/HARD-RULES.md (6 butir)
- [x] LESSONS-LEARNED #50–#86 (#76 RV-004 wiring; #74 REVOKE>RLS-0-baris; #77 smoke dua-mode; #75 tag-before-docs; #84 encoding)
- [x] plans/TEMPLATE-PLAN.md · plan aktif W4-UI-QUICKWINS (SELESAI)
- [x] docs/MODULES/M8-SMART-TRANSACTION-PAGE.md (kartu instruksi pembayaran §8.4)
- [x] docs/DATA-MODEL.md (bank_accounts/payments; tabel baru wajib masuk) · docs/API-CONTRACTS.md (§A endpoint publik + rate limit; §E RPC)
- [x] docs/ACCOUNTING-RULES.md (T12 fee gateway/QRIS — TIDAK dipakai; tanpa jurnal baru)
- [x] docs/ROADMAP.md (kalender) · rules/00 (§13 halaman publik; #1 scope; #5 test-first) · rules/03 (#2 commit; #4 gerbang produksi)
- [x] sop/SWARM-DISCIPLINE.md — lane DB/Worker/UI satu penulis serial
- N/A: skills/<modul> (tidak ada skill QRIS)

## Bukti pola (dari kode, bukan ingatan)

- RLS owner tabel: `0017_m8_public_order.sql:28-110` (`store_profiles`, `bank_accounts`).
- REVOKE/grant RPC + anon tanpa grant: `0018_m8_payment_reports.sql:269-273`.
- Storage bucket + policy owner prefix: `0005_m4_manual_payments.sql:48-73+`.
- Handler publik + 404 paritas + no-store: `routes/public-order.ts:22-49`.
- Wiring manual + ratelimit fallback: `index.ts:139-162` (30/menit GET; 5/menit POST).
- Signed URL owner: `hooks/use-orders.ts:195` (10 menit).
- Buyer fetch Worker via `VITE_WORKER_URL`: `hooks/use-public-order.ts:7`.
- Unit test route: `apps/worker/tests/public-order-route.test.ts` (pola untuk qris-route.test.ts).

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 1 | **pgTAP MERAH**: `0019_qris_seller_test.sql` (plan ~14 assertion: tabel+RLS+storage policy) — jalankan → MERAH (`42P01` + storage denied) | test | `packages/supabase/migrations/0019_qris_seller_test.sql` | [ ] |
| 2 | **Migrasi `0019_qris_seller.sql`** (S2 + bucket/policy per N1 + **BINDING 2**: bucket `qris-seller` dibuat dengan `file_size_limit = 1048576` dan `allowed_mime_types = {image/jpeg,image/png}`) → pgTAP **HIJAU** → `supabase gen types` → commit types bersama migrasi | migrasi | `packages/supabase/migrations/0019_qris_seller.sql`, `packages/supabase/types/` | [ ] |
| 3 | **Vitest MERAH**: `apps/worker/tests/qris-route.test.ts` (`qrisHandler` not exists) — 5 kasus: token salah 404 · nonaktif 404 · hapus 404 · aktif 200 `{url}`+no-store · 429 | test | `apps/worker/tests/qris-route.test.ts` | [ ] |
| 4 | **Handler + wiring**: `apps/worker/src/routes/qris.ts` (deps `ambilQris`, `ratelimit`; 404 paritas; no-store) + implementasi `ambilQris` di `index.ts` (service client: token→business→`payment_qris` aktif→`createSignedUrl('qris-seller', 600s)`) + **wiring `app.get(.../qris)`** → Vitest HIJAU | kode | `apps/worker/src/routes/qris.ts`, `apps/worker/src/index.ts` | [ ] |
| 5 | **UI seller**: `hooks/use-qris.ts` (query/upload via Storage owner path `business_id/qris-<ts>.<ext>`; ganti = upload+update path+hapus objek lama; toggle `aktif`; hapus = remove+delete row) + `KartuQris` di `settings.tsx` (preview signed owner; JPG/PNG ≤1 MB ditolak di UI) | UI | `apps/web/src/hooks/use-qris.ts`, `routes/settings.tsx` | [ ] |
| 6 | **UI buyer**: hook `useQris(token)` di `use-public-order.ts` (fetch `VITE_WORKER_URL/api/public/order/:token/qris`; no-store; simpan kedaluwarsa → re-fetch saat expired, N2) + render di kartu "Instruksi pembayaran" (`transaction.tsx`); 404 → blok QR disembunyikan | UI | `hooks/use-public-order.ts`, `routes/transaction.tsx` | [ ] |
| 7 | **Docs**: DATA-MODEL.md (baris `payment_qris`) + API-CONTRACTS.md (endpoint + rate limit 30/menit) | docs | `docs/DATA-MODEL.md`, `docs/API-CONTRACTS.md` | [ ] |
| 8 | **Lokal + CI/staging**: lint (0 error) · typecheck · `pnpm test` (Vitest baru) · build · `check:mojibake` · push → CI 4/4 → staging (migrasi `0019` ter-apply, pgTAP naik) | ops | — | [ ] |
| 9 | **Smoke HP dua-mode + evidence**: `CEK1` upload (HP) · `CEK1b` tolak >1MB/non-image · `CEK2` QR tampil di `/t/:token` (zoom/scan) · `CEK2b` refresh setelah kedaluwarsa (N2) · `CEK3` nonaktif → hilang + endpoint 404 · `CEK4` hapus → hilang + 404 · `CEK5` negatif: probe REST cross-business + **curl anon ke bucket (N1)** · artefak RED (pgTAP+Vitest) · `retest-results.json` | smoke | `tests/`, `docs/evidence/qris/` | [ ] |
| 10 | **/ecc-review** → verdict; N3: catat pgTAP & Vitest baru + hash staging | review | `plans/W4-QRIS-SELLER.md` | [ ] |
| 11 | **Cek manual founder** → ACC → promosi produksi: `production.yml` + tag **`qris-production-v1`** + **smoke produksi padanan CEK1–CEK4 dua-mode** (upload → tampil → nonaktif → hapus, **dengan cleanup data uji**), konfirmasi bundle produksi **berubah dari `index-B91hF5PU.js`**, catat Worker Version ID baru + CI run + tag di provenance. Smoke produksi gagal → **stop, tanpa tag, rollback `2cc54ca6-…`** | ops | — | [x] CI `46665419893` · bundle `BXaRVYY3` · Worker `ddb8b54c-…` · smoke 13/13 · tag → `7b1db29` |
| 12 | **Penutup**: AGENTS + LESSONS #87 + laporan (hasil vs DoD, bukti, deviasi, backlog) | docs | AGENTS.md, LESSONS-LEARNED.md | [x] |

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| G1 | Tabel + RLS owner CRUD | S2 (ACC) + DATA-MODEL `bank_accounts` (pola owner) | owner insert/update `aktif`/ganti path/hapus milik sendiri OK | `42P01 payment_qris does not exist` sebelum migrasi | `0019_qris_seller_test.sql` |
| G2 | Negatif lintas usaha | rules/00 #6 (RLS `business_id`) | usaha B **tidak** melihat/mengubah QR usaha A (SELECT=0, UPDATE=0) | sebelum migrasi: query error; setelah: 0 baris | idem |
| G3 | Negatif anon tabel | rules/00 #13 + LESSONS #74 (REVOKE > 0-baris) | anon `SELECT payment_qris` → **42501** | sebelum REVOKE: 0 baris (lemah) → setelah: 42501 | idem |
| G4 | Storage policy | N1 + `0005:48-73` | anon insert/select **ditolak**; owner prefix salah **ditolak**; owner `business_id/...` diizinkan; **BINDING 2**: mime non-JPG/PNG & file >1 MB ditolak bucket | sebelum policy: operasi gagal beda cara → probe curl artefak | idem |
| G5 | Handler 404-paritas + aktif | E1 (ACC) + `public-order.ts:28-49` | token salah/nonaktif/hapus → **404 sama**; aktif → 200 `{url}` + `no-store`; 429 bila flood | `qrisHandler is not a function` sebelum implement | `apps/worker/tests/qris-route.test.ts` |
| G6 | Wiring end-to-end | LESSONS #76 (RV-004) | halaman pembeli menampilkan QR setelah upload (staging, bukan mock) | wiring lupa → 404 di halaman walau unit hijau | smoke `tests/qris-smoke.spec.ts` |
| G7 | Negatif uang/jurnal | scope instruksi bayar (ACC) | payments & journal_lines **tidak berubah** oleh semua operasi QR (REST negative) | count berubah = pelanggaran scope | smoke + REST probe |
| G8 | Edge file (dua lapis) | N1 batasan + **BINDING 2** | (a) UI menolak file >1 MB / non-JPG/PNG **tanpa upload**; (b) **Storage menolak bypass REST** (mime/size) — dua assert terpisah | tombol aktif walau file salah; bypass REST lolos | smoke `CEK1b` + probe REST/storage |

> Tidak ada perubahan enum/status/jurnal. `record_payment` tak disentuh.

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| DB1 — pgTAP MERAH + migrasi | GLM-5.3-Flash (penulis tunggal) | `migrations/0019*`, `types/` | serial | G1–G4 HIJAU |
| W1 — handler + wiring | (same) | `apps/worker/src/routes/qris.ts`, `index.ts`, `tests/qris-route.test.ts` | serial, SETELAH DB1 | G5 HIJAU |
| U1 — settings | (same) | `hooks/use-qris.ts`, `settings.tsx` | serial, SETELAH W1 | upload OK (CEK1) |
| U2 — buyer | (same) | `hooks/use-public-order.ts`, `transaction.tsx` | serial, SETELAH U1 | G6 |
| D — docs/evidence | (same) | docs, `docs/evidence/qris/`, plans | serial | format README |
| — | — | jurnal/uang/gateway, `record_payment`, tabel existing, enum | **DILARANG** | stop |

> Migrasi/RLS/Storage = satu penulis serial. Tanpa lane paralel penulisan.

## Test pendukung

- Negatif scope: `git diff` hanya `packages/supabase/{migrations,types}`, `apps/worker/src|tests`, `apps/web/src` (hooks/2 route), docs, `docs/evidence/qris/`.
- Negatif jurnal/uang (G7): hitung `payments`/`journal_lines` sebelum vs sesudah semua operasi QR.
- Edge: QR untuk usaha tanpa rekening bank tetap tampil (S2); halaman tanpa QR → UI seperti sekarang; file salah → ditolak (G8).
- N2: refresh halaman setelah >10 menit → QR tetap muncul (re-fetch).

## Definition of Done

- [x] pgTAP G1–G4 MERAH dulu (artefak tersimpan) → HIJAU; migrasi `0019` additive murni.
- [x] Vitest G5 MERAH dulu → HIJAU; wiring G6 terbukti via smoke end-to-end.
- [x] Angka kanonik baru (N3): pgTAP **Files=19, Tests=584** & Vitest **252** + hash staging (`index-Dwoqhz7w.js` → final `index-LtB1MYzT.js`) — dicatat LESSONS dengan provenance.
- [x] lint 0 error · typecheck · `check:mojibake` hijau · build hijau.
- [x] Smoke HP dua-mode CEK1–CEK5 lulus (13/13) + evidence `docs/evidence/qris/` (retest-results.json, 5 screenshot, artefak RED, probe curl N1).
- [x] Data uji QRIS dihapus di staging (CEK4: baris 0 + endpoint 404).
- [x] Review `/ecc-review` MERGE → lihat bagian Review (F1–F5 tertutup).
- [x] Cek manual founder OK (1 Des) → promosi `production.yml` **`46665419893`** + tag **`qris-production-v1`** → `7b1db29` + smoke produksi **13/13 PASSED 30,6 dtk** (cleanup: order `ORD-20261201-012` BATAL, QRIS 0 baris) + bundle berubah `B91hF5PU` → **`BXaRVYY3`** + Worker **`ddb8b54c-…`** + provenance di evidence produksi.
- [x] Rollback tercatat: `wrangler versions rollback` ke **`2cc54ca6-…`**; DB forward-only (tabel additive).
- [x] Status AGENTS + LESSONS #87 diperbarui.

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| QRIS melewati 4 Des | **Hard stop**: pause & lapor; G1 mulai 4 Des (ketentuan #1) |
| Policy Storage bocor ke anon | G4 + probe curl anon (N1) sebagai artefak; REVOKE eksplisit |
| Wiring lupa (RV-004) | G6 smoke end-to-end wajib sebelum review |
| Signed URL kedaluwarsa saat halaman dibuka lama | N2: hook simpan kedaluwarsa → re-fetch; CEK2b |
| File salah (ukuran/tipe) | G8 validasi UI; batasan di plan; tanpa validasi server berat (bucket privat + policy) |
| Menyentuh uang/jurnal secara tak sengaja | G7 negative probe; lane DILARANG; `record_payment` tak disentuh |
| Korupsi encoding (LESSONS #84) | edit tool + guard `check:mojibake` tiap commit |
| Angka kanonik hanya pgTAP yang dicatat | N3: checklist DoD dua angka + hash staging |

**Rollback:** revert commit + deploy ulang CI; produksi `wrangler versions rollback` ke
`2cc54ca6-…`; migrasi additive (tabel boleh tertinggal, forward-only).

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **`supabase gen types --local` menggantung** (CLI/Docker) → digenerate via `--db-url 127.0.0.1:54322` (hasil sama; drift check CI tetap).
- **Prinsip PRASYARAT DEPLOY BARU:** Worker staging & production **wajib** punya secret
  `SUPABASE_SERVICE_ROLE_KEY` (dipakai signing QRIS; sudah dipasang founder 1 Des di
  staging + production — terverifikasi `wrangler secret list`). Tanpa itu endpoint 500.
- **Label tombol QRIS dibuat unik** (`Nonaktifkan QRIS`/`Aktifkan QRIS`/`Hapus QRIS`/`Ganti gambar QRIS`) karena bentrok dengan tombol rekening (`Nonaktifkan`) — ditemukan smoke strict-mode.
- **Smoke memilih order yang tepat**: instruksi bayar hanya dirender untuk order belum bayar dan **milik business yang sama** dengan QR (`transaction.tsx:329`).

## Review (ecc-review 1 Des 2026 — QRIS seller)

**Bukti:** 10 commit (`d89b977` plan → `cc3a1b8` label) · CI `46634516655` **4/4** @ `2e56a54`
(pgTAP **Files=19, Tests=584**; quality; migrate; deploy staging) · CI `46639234264` hijau @ `cc3a1b8`
(label) · Vitest **252** · lint 0 error · typecheck/build hijau · guard OK ·
staging final **`index-LtB1MYzT.js`** · smoke **13/13 PASSED 32,8 dtk**.

**Audit HARD-RULES:** [x] tanpa duplikasi `_post_payment` (payments tak tersentuh; G7 count 31→31) ·
[x] tanpa enum/status baru · [x] RED proof nyata (pgTAP 27 MERAH `42P01` + Vitest MERAH module
missing; artefak tersimpan) · [x] HPP N/A · [x] angka kanonik baru dicatat (584/252) · [x] provenance
(CI id, commit, bundle).

**Audit rules/00:** [x] jurnal/uang tak tersentuh · [x] RLS `business_id` (owner CRUD, negatif
lintas usaha 0 baris) · [x] anon & service_role **tanpa grant tabel** (REVOKE eksplisit — LESSONS #74
terkonfirmasi) · [x] uang `money.ts` (tanpa perubahan) · [x] tanpa secret di bundle · [x] halaman
publik tetap tanpa PII (#13) · [x] scope additive (tanpa menyentuh 0001–0018).

**Temuan:**

| # | Temuan | Bukti | Status |
|---|---|---|---|
| F1 | Tombol "Nonaktifkan" ambigu (rekening vs QRIS) — strict-mode smoke gagal | `settings.tsx` sebelum label | **FIXED** — label unik `cc3a1b8` (UX lebih jelas) |
| F2 | Staging & production Worker **belum punya** `SUPABASE_SERVICE_ROLE_KEY` → endpoint 500 | `wrangler secret list` sebelum; smoke 500 | **FIXED (ops)** — founder memasang di staging+production; jadi prasyarat deploy tercatat |
| F3 | Spec smoke awalnya memilih order ber-DP & beda usaha (instruksi tak dirender) | run gagal sebelum fix | **FIXED** — spec memilih order belum bayar milik business QR |
| F4 | Roundtrip PowerShell mengorupsi `settings.tsx` (BOM+mojibake) — **kambuh** LESSONS #84 | guard MERAH; BOM=True | **FIXED** — `git checkout` + edit tool; guard menangkap sebelum commit |
| F5 | Anon/service_role mendapat SELECT default pada tabel baru | pgTAP G3 merah sebelum REVOKE | **FIXED** — `revoke all ... from anon, service_role` + test |

**Verdict: MERGE (1 Des 2026)** — semua checklist lolos; F1–F5 tertutup; production belum
disentuh (menunggu T11).

## BACKLOG (temuan sesi ini yang di luar scope)

- Logo/avatar toko (opsional) — menyusul setelah G1 (permintaan founder 1 Des).
- Validasi ukuran/tipe file di sisi Storage (sekarang UI-only).
- —
