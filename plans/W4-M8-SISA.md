# W4-M8-SISA — Tutup 3 Item P1 M8 (kuitansi PDF, resi tracking, template WA)

> dibuat oleh /ecc-plan pada 30 Nov 2026 · status: DRAFT
> Dasar: ACC Gate PREP founder (buyer-only print, 8 kurir + alias eksak, 7 status +
> menunggu konfirmasi + fallback, baseUrl param, money.ts, staging-first).

## Tujuan sesi

Setelah sesi: staging berisi **M8 P1 lengkap** — halaman buyer `/t/:token` punya
tombol **Cetak / Simpan PDF** (kuitansi, satu sumber data) dan **resi DIKIRIM menjadi
tautan lacak** sesuai kurir; seller memakai **satu template WhatsApp per status** dari
`packages/shared` (termasuk "Menunggu konfirmasi" dan tautan resi). Zat: fungsi murni
+ UI + CSS cetak. **Tanpa DB.** Produksi/tag = ACC terpisah; `M8 [x]` hanya setelah
produksi.

## Konteks yang dibaca

- [x] AGENTS.md (sisa M8) · [x] docs/MODULES/M8-SMART-TRANSACTION-PAGE.md (§alur, mapping status, aturan P1)
- [x] plans/W4-M8-SMART-TRANSACTION.md (backlog:176-177) · [x] rules/00 §13 · [x] rules/03
- [x] sop/HARD-RULES.md · [x] LESSONS #40/#46/#74/#77
- [x] `apps/web/src/routes/transaction.tsx` (:311-314 resi teks) · `orders-detail.tsx` (:303-328 template inline) · `index.css` (@media print) · `laporan-shell.tsx` (pola print M7)
- [x] `packages/shared` (exports subpath; `money.ts`; `buyer-status.ts`)
- N/A: DATA-MODEL/API-CONTRACTS/ACCOUNTING-RULES (tidak menyentuh DB/jurnal); rules/01–02 (tidak menyentuh jurnal/parser)

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 1 | **kurir.ts + golden test RED→HIJAU**: 8 kurir, alias resmi eksak case-insensitive, trim, `encodeURIComponent`, tak dikenal → `null`; exports `./kurir` | shared | `packages/shared/src/kurir.ts`, `kurir.test.ts`, `package.json` | [x] |
| 2 | **wa-update.ts + golden test RED→HIJAU**: 7 status + "Menunggu konfirmasi" + fallback generik; `baseUrl` parameter; uang via `money.ts`; selalu memuat `/t/:token`; DIKIRIM memuat tautan lacak bila mapping ada; tanpa PII/rekening; exports `./wa-update` | shared | `packages/shared/src/wa-update.ts`, `wa-update.test.ts`, `package.json` | [x] |
| 3 | **UI buyer**: tombol "Cetak / Simpan PDF" (`window.print`, kelas `no-print`) + print CSS kuitansi (header toko/order, tabel item, pembayaran, footer "Diterbitkan melalui Gerailo"); resi → `<a>` bila `tautanLacak` ada, selain itu teks biasa | UI | `apps/web/src/routes/transaction.tsx`, `apps/web/src/index.css` | [x] |
| 4 | **UI seller**: ganti `templateShareWa` inline → `templateUpdateWa(order, baseUrl)`; read model `use-orders` menambah `adaLaporanPending` (embed `payment_reports(status)` via PostgREST, RLS owner; **tanpa migrasi**); tombol WA memakai template status + pending | UI | `apps/web/src/routes/orders-detail.tsx`, `apps/web/src/hooks/use-orders.ts` | [x] |
| 5 | **Smoke dua-mode + evidence + docs**: `tests/m8-sisa-smoke.spec.ts`; `docs/evidence/m8/sisa/`; update module M8 + AGENTS + LESSONS #79; catat **Vitest 213→baru**, **pgTAP tetap 557**, **bundle staging lama→baru** | ops/docs | `tests/`, `docs/evidence/m8/sisa/`, docs | [x] |

Prefix commit: `M8: <task>`. Golden test + implementasi di commit yang sama per modul
(test ditulis & dibuktikan MERAH **lokal** dulu — HARD-RULES #3 — baru implement;
commit RED terpisah akan membuat CI merah dan dilarang).

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| K1 | Alias 8 kurir | ACC founder: jne, J&T/J&T Express/jnt, sicepat, anteraja, pos indonesia, ninja xpress, shopee express/spx, lion parcel/lionparcel (case-insensitive) | `tautanLacak(alias, "JP123")` → URL kurir yang benar | Modul belum ada → `Cannot find module './kurir'` | `kurir.test.ts` |
| K2 | Trim + spasi | `" JNE "`, `"  sicepat"` | tetap dikenali | idem | `kurir.test.ts` |
| K3 | Salah ketik BUKAN alias | `"anteroja"`, `"j n e"` | `null` (tanpa fuzzy) | idem | `kurir.test.ts` |
| K4 | Resi di-encode | resi `"JP 123/456"` | URL memuat `encodeURIComponent(resi)` = `JP%20123%2F456` | idem | `kurir.test.ts` |
| K5 | Resi kosong/whitespace | `""`, `"   "` | `null` | idem | `kurir.test.ts` |
| K6 | URL tanpa PII lain | resi `"JP123"` | URL hanya memuat resi; tidak ada telepon/alamat/HPP | idem | `kurir.test.ts` |
| W1 | 7 status + pending | M8 doc §Mapping status: DRAFT, DIKONFIRMASI (belum/sudah bayar), DP_DITERIMA, SIAP_DIKIRIM, DIKIRIM, SELESAI, BATAL, `adaLaporanPending` | teks sesuai status; selalu memuat `${baseUrl}/t/${token}` | Modul belum ada → RED | `wa-update.test.ts` |
| W2 | Uang via money.ts | DP_DITERIMA sisa `65000n` | teks memuat `"Rp65.000"` (format), **bukan** `"65000"` mentah | idem | `wa-update.test.ts` |
| W3 | Resi jadi tautan | DIKIRIM J&T `"JP123"` | teks memuat URL lacak J&T | idem | `wa-update.test.ts` |
| W4 | Kurir tak dikenal | DIKIRIM `"Kurir Lokal"` | teks tetap memuat nama kurir + resi, **tanpa** URL lacak | idem | `wa-update.test.ts` |
| W5 | Fallback status tak dikenal | status `"XYZ"` (cast) | teks generik dengan link; tidak kosong/error | idem | `wa-update.test.ts` |
| W6 | Tanpa PII/rekening | semua template | tidak memuat telepon (`0813…`), alamat, nomor rekening, HPP | idem | `wa-update.test.ts` |
| W7 | baseUrl parameter | `baseUrl="https://gerailo-staging…"` vs produksi | link mengikuti parameter (tanpa hardcode) | idem | `wa-update.test.ts` |
| S1 | Print kuitansi | buyer DIKIRIM | tombol Cetak tampil (screen); `emulateMedia('print')` → screenshot + `page.pdf()` > 10 KB | tombol belum ada → gagal | `tests/m8-sisa-smoke.spec.ts` |
| S2 | Resi link buyer | buyer DIKIRIM J&T `"JP 123/456"` | `<a>` href memuat URL lacak + resi ter-encode | href tidak ada → gagal | idem |
| S3 | WA seller per status | seller `/orders/:id` DIKIRIM | href `api.whatsapp.com/send?text=` memuat `/t/:token` + URL lacak | template lama tanpa lacak → gagal | idem |
| S4 | Tanpa PII di WA | teks WA semua status | tidak memuat telepon/alamat/rekening | regex gagal bila bocor | idem |

> Fixture diturunkan dari dokumen (M8 doc, ACC founder, rules/00 §13), bukan kode.
> Test pendukung: typecheck `packages/shared` + `apps/web` (kontrak tipe template);
> regresi `buyer-status.test.ts` tetap hijau.

### Test pendukung

- Negatif PII: K6/W6/S4 di atas (telepon/alamat/rekening/HPP tidak pernah muncul).
- Edge: resi sangat panjang/karakter unicode → tetap ter-encode; `baseUrl` dengan trailing slash tidak menggandakan `/`.

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| L1 shared murni | DeepSeek (deviasi routing — lihat bawah) | `packages/shared/src/{kurir,wa-update}.ts` + test + `package.json` | serial | CI hijau |
| L2 UI buyer | DeepSeek | `apps/web/src/routes/transaction.tsx`, `index.css` | serial setelah L1 | CI hijau |
| L3 UI seller/read model | DeepSeek | `orders-detail.tsx`, `use-orders.ts` | serial setelah L2 | CI hijau |
| L4 smoke/evidence/docs | DeepSeek | `tests/m8-sisa-smoke.spec.ts`, `docs/evidence/m8/sisa/`, docs | serial terakhir | CI hijau |

Larangan: migrasi/RPC/RLS/jurnal (`packages/supabase/**`), parser, secrets, deploy
manual. Satu penulis serial (tanpa subagent).
**Deviasi routing:** AGENTS memetakan golden test ke GLM dan implementasi ke DeepSeek;
sesi ini dijalankan satu agent (DeepSeek) — test-first tetap dipatuhi. Mohon ACC di
gate (pola sama dengan sesi M7/SSoT yang sudah di-ACC).

## Definition of Done

- [ ] Vitest hijau dengan **angka baru** dicatat (213 → N); **pgTAP tetap `Files=18, Tests=557`**
- [x] Bukti RED per modul: `Cannot find module './kurir.js'` dan `'./wa-update.js'` (dicatat di laporan + LESSONS #79)
- [x] lint 0 error + typecheck + build hijau; CI per push: `46387041297`, `46387502916`, `46387974949`, `46388378091` (flake rerun) = 4/4
- [ ] Smoke dua-mode PASSED (desktop utama; CDP HP bila tersedia) — S1–S4 + regresi chip status
- [ ] Evidence `docs/evidence/m8/sisa/`: `retest-results.json` (hash bundle lama→baru, Vitest lama→baru, pgTAP), screenshot print-emulated, `kuitansi.pdf`, teks WA
- [x] Docs: module M8 (Status P1 sisa), AGENTS (M8 menunggu promosi), LESSONS #79
- [ ] **Tanpa produksi/tag** — promosi = ACC terpisah; M8 `[x]` hanya setelah produksi

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| URL lacak kurir berubah / tak mendukung deep-link GET | Mapping di SATU file `kurir.ts`; verifikasi 1× saat smoke; kurir gagal verifikasi → resi teks biasa + catat backlog |
| Template WA bocor PII / rekening | W6/S4 test negatif; pending template hanya mengarahkan ke `/t/:token` |
| Print CSS mengganggu tampilan layar | Aturan scoped `@media print` + kelas `no-print` (pola M7); S1 cek layar + print |
| SW/cache menyajikan bundle lama saat verifikasi | Bersihkan SW/cache dulu (#40); assert bundle via `SMOKE_EXPECT_BUNDLE` |
| Chrome HP diblok WAF ke staging | Mode desktop `SMOKE_DESKTOP=1` + `SMOKE_SESSION_JSON` (pola #77) |
| Embed `payment_reports` gagal (relasi PostgREST) | Fallback query terpisah `payment_reports?status=eq.DILAPORKAN` di hook (RLS owner); tanpa migrasi |
| CI merah | Stop condition: fix 1×; merah 2× berturut → berhenti & lapor |

**Rollback:** `git revert` per commit; tidak ada perubahan DB; deploy produksi tidak dilakukan.

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **JNE → `null` (teks biasa) + backlog** — verifikasi HTTP 30 Nov 2026: `jne.co.id/tracking?awb=` 404 (tanpa deep-link GET). Sesuai stop condition kontrak; 7 kurir lain HTTP 200 (Ninja `tracking_number`, SiCepat 307→200).
- **CI `46388378091` (commit D) gagal `db-tests` karena flake infra** — port 54322 in use di runner; `quality`/`db-migrate`/`deploy-staging` sukses; rerun `--failed` 1× → hijau (bukan kode).
- **Smoke dijalankan mode desktop** (`SMOKE_DESKTOP=1`) walau HP tersedia — `page.pdf()` tidak didukung via CDP; sesi staging diekstrak dari Chrome HP yang kini bisa menjangkau staging. Bukti screenshot print + PDF lengkap.
- Vitest **213→228** (15 test baru); pgTAP **557** tidak berubah; bundle `index-37yR0Fr3.js` → `index-C8IGge1v.js`; smoke PASSED 17,8 dtk (CEK0–CEK4); order uji `ORD-20261130-001` (DIKIRIM) dipertahankan sebagai bukti.

## BACKLOG (temuan sesi ini yang di luar scope)

- Print kuitansi sisi seller `/orders/:id` (ACC PREP: buyer-only).
- Kurir tanpa deep-link GET yang lolos → tautan halaman tracking saja.
- Setelah produksi M8 penuh: micro-commit docs menyinkronkan status M8 di SSoT §8 (bukan sesi ini).
- Eksisting tidak dibuka: sisa M1, hardening W4, cancel order yatim `ORD-20261129-004..006`.

## Review (ecc-review 1 Des 2026 — target M8 + UX daftar pesanan)

**Bukti:** 10 commit `390a0b4..fc8e33c` (1 task 1 commit) · pgTAP **557** (tetap) · Vitest **247** · lint 0 error · build hijau · bundle `index-DQ4QnsDW.js` · smoke HP penuh (order baru via UI) + sisa 22,0 dtk + p1 20,8 dtk · tanpa deploy produksi/tag.

**Audit HARD-RULES:** core posting tunggal ✓ (tanpa logika uang baru; RPC lama) · tanpa enum/status baru ✓ · RED proof verbatim tercatat (`Cannot find module './kurir.js'`/`'./wa-update.js'`; `tahapanBuyer`/`templateKonfirmasiBayar`/`templateKonfirmasiPesanan`/`cocokCari` not a function) ✓ · HPP N/A ✓ · angka kanonik dicatat ✓ · provenance CI+bundle per push ✓.

**Audit rules/00:** jurnal tak disentuh ✓ · tanpa query tanpa `business_id` ✓ · uang hanya `money.ts` (`Number(` di kurir/wa-update = 0) ✓ · tanpa secret ✓ · scope sesuai permintaan founder ✓ · rules/03 ✓.

**Temuan:**

| # | Temuan | Bukti | Status |
|---|---|---|---|
| F1 | `tests/m8-sisa-smoke.spec.ts` diubah (CEK0d: kirim via FORM UI) di `517ae65` tetapi **belum dijalankan ulang** — bukti jalur UI-ship belum ada | riwayat eksekusi | wajib re-run di `index-DQ4QnsDW.js` |
| F2 | CI `fc8e33c` merah 2× di `deploy-staging` — gangguan API Cloudflare ("malformed response"/"upstream connect error"); `quality`+`db-tests` sukses; docs-only, tanpa dampak fungsional | run `46535798042` | retry sampai hijau |
| F3 | `docs/UI-UX.md` §8 belum mencerminkan alur baru (satu-ketukan, stepper, share sheet) | docs | backlog (non-blocking) |

**Verdict: FIX (ringan, non-kode)** — F1 + F2 sebelum MERGE penuh & ACC promosi produksi. Tidak ada temuan kode; tidak ada revert.

**Hasil eksekusi perbaikan (1 Des 2026):**

- **F1 ✓** — re-run `tests/m8-sisa-smoke.spec.ts` di staging bundle `index-DQ4QnsDW.js`: **PASSED 12,0 dtk**, CEK0–CEK4 + **CEK0d kirim via FORM UI (J&T, resi `JP 123/456`)**; kuitansi PDF 140 KB; `docs/evidence/m8/sisa-v2/retest-results.json` diperbarui.
- **F2 ✓** — CI `46539265007` **success** @ `24eda09` (deploy-staging pulih; gangguan Cloudflare usai). Run `46535798042` (fc8e33c) tetap tercatat failure 2× — infra, sudah disusul run hijau di atasnya.

**Verdict akhir: MERGE (1 Des 2026)** — semua checklist lolos, test hijau, bukti lengkap; siap ACC promosi produksi (`production.yml` + tag `m8-production-v3`) setelah cek manual founder (print native, share sheet, satu-ketukan). F3 (docs UI-UX §8) = backlog.

**Cek manual founder (1 Des 2026): OK** — print native (Simpan PDF), share sheet asli, dan tombol "Saya sudah transfer" → WhatsApp berjalan sesuai. Evidence penutup: `docs/evidence/m8/closing/` (format README: `stamp`, `shotDir`, `results[]`).

## Promosi Produksi v3 (1 Des 2026) — [x]

- **Deploy:** `production.yml` run **`46551476286`** @ `main`/`77204b1` — quality + deploy-production **success** (approval environment founder). DB `supabase db push`: "Remote database is up to date" (tanpa migrasi baru; terakhir `0018`).
- **Provenance:** Worker `gerailo-production` Version **`33c5bc96-9fa6-488b-892b-dc24ed03b8a3`** · bundle **`index-liqlkr5K.js`** (922.319 byte; hash produksi berbeda dari staging `index-DQ4QnsDW.js` karena env `VITE_*`) · health `{"status":"ok","service":"gerailo-worker"}`.
- **Assert string kunci bundle live:** `Saya sudah transfer`, `Bagikan update`, `Kirim pesanan`, `Cari nomor pesanan, nama, atau telepon`, `Tahap saat ini` — semua ADA (bukti bundle baru benar tersaji, bukan `index-CWiyMheW.js`).
- **Smoke produksi (desktop dua-mode; sesi owner diekstrak dari HP `e8c955c3` via raw CDP 9223):** `m8-smoke` **PASSED 16,4 dtk** · `m8-p1` **14,4 dtk** · `m8-t10` **15,9 dtk** · `m8-sisa` **14,8 dtk**. Evidence `docs/evidence/m8/production/v3/` (+ provenance `retest-results.json` format README).
- **Dua kegagalan awal (bukan bug produk):** (a) `getByRole("button", { name: "Aktifkan" })` cocok substring "Nonaktifkan" → spec melewati klik (fix spec `exact: true`); (b) stok produk smoke habis akibat 5× pengiriman → `STOK_TIDAK_CUKUP` (fix data: MASUK 20).
- **Bersih-bersih:** order uji pra-kirim `ORD-20261201-001/005/006/007/008` → BATAL (`cancel_order`); yang sudah lewat proses (`002`/`010` DIKIRIM, `003` SELESAI) dipertahankan sebagai data smoke (ACC founder). Identitas toko & rekening dikembalikan; stok smoke ditop-up.
- **Tag:** **`m8-production-v3` → `77204b1`** dibuat & di-push **sebelum** commit docs penutup (pola #75/#71). Rollback target: Worker `397c1279-77b2-464b-b874-c7e45f227f47` (DB forward-only).

## Review (ecc-review 1 Des 2026 — promosi produksi M8 v3)

**Bukti:** 2 commit sesi (`54f3cb5` spec smoke fix · `f6506b9` docs/evidence; 1 task 1 commit) · tag `m8-production-v3` → `77204b1` · CI produksi `46551476286` 4/4 · CI penutup `46555434618` **success** @ `f6506b9` (4/4: db-tests, quality, db-migrate-staging, deploy-staging) · pgTAP **557** (CI db-tests, tetap — tanpa DB) · Vitest **247** (CI quality `pnpm test`) · lint **0 error** (1 warning lama) · typecheck + build hijau (CI quality) · bundle produksi `index-liqlkr5K.js`, Worker `33c5bc96-9fa6-488b-892b-dc24ed03b8a3`, health OK.

**Audit HARD-RULES:**

- [x] **Core posting tunggal** — tanpa RPC/logika uang baru; data uji hanya lewat RPC yang ada (`cancel_order`, `record_stock_move`, `create_manual_order`, `record_payment`, `confirm_order`, `mark_ready`, `ship_order`, `receive_order`, `rotate_share_token`).
- [x] **Tanpa enum/status baru** — hanya perbaikan teks aksi Playwright; enum DB tak tersentuh.
- [x] **Guard + bukti MERAH** — tanpa guard baru sesi ini; kegagalan smoke terbukti & tercatat (STOK_TIDAK_CUKUP; strict-mode) dengan fix + re-run hijau.
- [x] **HPP snapshot** — `record_stock_move` MASUK pakai `p_unit_price` eksplisit (bukan harga produk terkini); produk uji saja.
- [x] **Angka pgTAP kanonik** — **557** dipertahankan (CI `46555434618` db-tests hijau); selisih = 0.
- [x] **Provenance deploy** — CI run id, commit, bundle, Worker Version ID, tag: lengkap di `docs/evidence/m8/production/v3/retest-results.json` + AGENTS + LESSONS #83 + plan.

**Audit rules/00 + domain:**

- [x] Jurnal immutable — tidak ada UPDATE/DELETE `journal_*`; uang tetap hanya `record_payment` (dibuktikan test negatif P1: payments 0 / jurnal 0).
- [x] RLS/business_id — semua query REST filter `business_id`; identitas toko & rekening dikembalikan (state akhir diverifikasi REST).
- [x] Uang BIGINT — tanpa perubahan money path; tanpa `Number()` baru.
- [x] Secret — CI quality guard (grep bundle) hijau; tanpa env baru.
- [x] Scope — promosi + docs + fix spec smoke; tanpa fitur baru.
- [x] rules/03 — deploy hanya via CI; tag sebelum docs; produksi dari `main`.

**Temuan:**

| # | Temuan | Bukti | Status |
|---|---|---|---|
| F1 | **Korupsi encoding di-introduksi sendiri** oleh agent: roundtrip PowerShell (`Get-Content`/`Set-Content`) menulis BOM + mojibake ke `tests/m8-t10-smoke.spec.ts` (14 baris) dan `plans/W4-M8-SISA.md` (55 baris) — CI tetap hijau (BOM tidak mengubah logika), tapi konten rusak | diff `54f3cb5`/`f6506b9` vs `77204b1` | **✓ FIXED**: restore dari `77204b1` → re-apply 3 perubahan `exact: true` + bagian Promosi via edit UTF-8-safe; mojibake 0, BOM 0, diff minimal; `m8-t10` re-run **PASSED 16,0 dtk** |
| F2 | Teks `catatan` di `retest-results.json` spec (`p1`/`sisa`) dan kunci `"staging"` di JSON smoke menyebut "staging" padahal run ini produksi — salah label lokasi, bukan salah data | `docs/evidence/m8/production/v3/*` | Minor (cosmetic, evidence tetap dilengkapi provenance `lingkungan` di file utama) → BACKLOG ketika spec berikutnya disentuh |
| F3 | Sesi ini mengubah data produksi (cancel 5 order uji pra-kirim, top-up stok produk uji +20) — dilakukan via RPC, di-ACC founder, tercatat di evidence + plan | `retest-results.json` CEK-BERSIH | Terdokumentasi (bukan pelanggaran) |

**Verdict akhir: MERGE (1 Des 2026)** — F1 tertutup dengan restore + re-bukti; F2 minor backlog; tidak ada revert.


