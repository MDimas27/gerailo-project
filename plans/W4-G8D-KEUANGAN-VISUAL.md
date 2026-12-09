# W4-G8D-KEUANGAN-VISUAL — Poles Visual Halaman Keuangan ala Stitch (C1–C8)

> dibuat 9 Des 2026 · status: **SELESAI — PRODUKSI 9 Des (tag
> `g8d-production-v1` → `7dc3bf8`, review MERGE)** · cycle **MURNI UI**
> (nol migrasi/RPC/RLS/enum) · GATE PREP+PLAN **ACC founder 9 Des (C1–C8,
> N1–N3)** · label commit `g8d: T<n>` · tag `g8d-production-v1` SEBELUM docs
> (#75) · merge ≤ 14 Des.
>
> **Dijalankan di bawah Ruling L1/L2 (ACC founder 8 Des)** — backlog = pekerjaan
> sekarang; 19 Des = checkpoint stabilisasi; soak ≥2 hari.
>
> **Kejujuran yang wajib (ACC founder)**: setelah G8d halaman **belum 100%
> desain** — tepat **2 elemen menunggu DB**: hero "Total Saldo Operasional
> Tercatat" (**0027**) dan CTA "Catat Masuk"/modal masuk (**0026**). Target
> fidelity G8d = **"semua kecuali 2 elemen itu"**; **G8e kecil** menutup
> keduanya setelah 0026+0027. Diteruskan ke checklist verify founder supaya
> tidak kecewa.

## 0. Keputusan pengikat PREP (ACC founder 9 Des)

- **C1 Header ala desain**: "Laporan & Keuangan" + subtitle "Jurnal otomatis ·
  Laba rugi, arus kas, piutang & UMP" di `/reports/daily` (via prop
  `LaporanShell` — 3 laporan lain tidak berubah).
- **C2 Kartu item Piutang ala desain**: avatar inisial + nama pelanggan +
  nomor + **badge status manusiawi** (mapping teks Indonesia dari enum
  **kanonik** — bukan enum baru: DRAFT→"Draf", DIKONFIRMASI→"Dikonfirmasi",
  DP_DITERIMA→"DP diterima", SIAP_DIKIRIM→"Siap dikirim", DIKIRIM→"Dikirim",
  SELESAI→"Selesai", BATAL→"Batal") + **2 kolom** "DP/Sudah dibayar + Sisa
  tagihan" + label jatuh tempo (N2 tetap).
- **C3 Ikon arah bulat** (↓ hijau / ↑ merah) pada kartu Uang Masuk/Keluar +
  ikon bulat item Riwayat Kas.
- **C4 Chip "Laba Kotor X%"** di kartu P&L — persen = `laba_kotor ÷
  pendapatan` (data turunan; **BigInt tanpa `Number()`**; 1 desimal; tampil
  **bila pendapatan > 0** — tanpa karangan).
- **C6 Riwayat Kas kaya**: avatar **ikon arah** + **chip akun** ("Kas Tunai"/
  "Bank / e-wallet" dari `accounts.kode` — **jangan memetakan kategori
  pengeluaran dari keterangan** karena keterangan = teks bebas; keterangan
  menjadi **teks utama item** bila ada) + **waktu relatif** ("Hari Ini ·
  08:30" / "Kemarin · 08:30" / "DD MMM").
- **C7 Seksi "Tagihan Pelanggan" ala desain**: header + **badge "N Belum
  Lunas"** + **total sisa (eksak)** + tombol **"Tagih via WA"** per item
  piutang (sisa > 0) + **"Kirim Pengingat WA"** **hanya bila `due_date` ada**
  (v-6) — **link `wa.me` dengan template dari data nyata**, tanpa backend;
  **N1 tetap** (baris UMP tanpa tombol pelunasan).
- **C8 Pembersihan IA**: baris tab lama → **tautan ringkas per seksi**
  ("Lihat detail" → laporan terkait); **pemilih bulan + tabel rekap → seksi
  collapsible "Rekap Harian"** di bawah; aksi unduh/cetak → **footer card ala
  desain** ("Butuh rekap pembukuan bulanan?" + Unduh CSV + Cetak/PDF — fungsi
  existing); **skip banner/sidebar desktop** (AppShell dipertahankan).
- **Q2 Data & safety**: nol DB; **satu-satunya "query baru" = TIDAK ADA** —
  agregat badge/total dihitung dari data `usePiutangUmp` yang sudah dimuat
  (eksak); rollback `wrangler versions rollback` ke `6299817d-…` + revert UI.
- **Q3 Golden**: RED selector untuk semua elemen C1–C8 + helper baru (formatter
  waktu relatif, format persen 1 desimal, mapping status, template WA) = Vitest
  RED dulu; **CEK angka UI=REST eksak tetap** (badge N/total/`data-nilai`);
  guard absensi 4 pola bertahan; regresi `--workers=1`.
- **Q4 Bukti**: **AFTER wajib screenshot device HP incognito + refresh ×2**
  (pola #91) **dan dibandingkan berdampingan dengan render desain** (satu kolom
  gambar di evidence) supaya keluhan "masih sama" tidak berulang karena cache.
- **Q5 Risiko**: (v) **C7 WA memuat nama/telepon pelanggan → mask PII di
  evidence** (rules/00 §13 — smoke-results jangan memuat href/nomor penuh);
  (vi) **"Kirim Pengingat WA" hanya bila `due_date` ada** — tanpa karangan.
- **DROPPED tetap (guard absensi)**: hero Total Saldo (0027), CTA "Catat
  Masuk" (0026), "Saldo: Rp", bukti struk (0028), kalimat dampak.
- **N1 (pengikat, ACC GATE PLAN 9 Des) — navigasi 4 laporan wajib selamat**:
  tabs lama dihapus, tapi itu satu-satunya jalur mobile ke
  `/reports/cashflow|pnl|receivables|daily` → setiap kartu/section wajib punya
  **tautan "Lihat detail"** ke rute laporan masing-masing + **asert smoke: 4
  rute tetap terjangkau** dari halaman baru.
- **N2 (pengikat) — spec lama diperbarui RED dulu, bukan dihapus diam-diam**:
  semua assert existing yang menyentuh elemen berubah/hilang (judul "Rekap
  harian", baris tabs, baris piutang polos) diperbarui **bersamaan T2** (pola
  #103/#111 — strict mode exact); **daftar perubahan spec = bagian bukti RED**.
- **N3 (pengikat) — edge helper wajib diuji**: (a) `formatPersenLabaKotor`
  dengan `pendapatan = 0` → **null** (chip disembunyikan — bukan NaN/0%);
  (b) `waktuRelatifWib` di **batas tengah malam WIB** (UTC 16:59 vs 17:00 →
  "Kemarin"/"Hari Ini" ikut **kalender WIB**, keluarga #92/#94).
- Larangan berulang: roundtrip PowerShell (#84/#109), `money.ts`/parser/worker
  terkunci, deploy manual, CI satu juri.

## 1. Tujuan sesi

Halaman **Keuangan** (`/reports/daily`) tampil memenuhi desain aktif
`keuangan_sederhana` dalam batas data yang ADA: header "Laporan & Keuangan",
kartu item Piutang ber-avatar/badge/WA, Riwayat Kas ber-avatar+chip+waktu
relatif, chip % laba kotor, seksi collapsible "Rekap Harian", footer card
unduh — plus **dua jujur**: hero saldo & Catat Masuk menunggu DB (G8e).
Angka/fitur G8b/G8c/0025 **tidak berubah** (pgTAP `Files=25, Tests=738` tetap;
Vitest `409→409+N`).

**Kondisi staging setelah sesi**: bundel baru ter-deploy; visual sesuai
render desain (kecuali 2 elemen DB); smoke hijau; evidence berisi
**perbandingan berdampingan** render desain vs device HP incognito.

## 2. Konteks yang dibaca

[x] AGENTS.md (status 0025 + Ruling L1/L2)  [x] sop/HARD-RULES.md (#1–#6)
[x] LESSONS #50–#112 (khusus #91 PWA, #100 preview, #103 label spec,
#107/#110/#111)  [x] plans/W4-G8B/G8C/G8-0025 (kontrak + hazard)
[x] docs/MODULES/M7-REPORTS.md + skills/m7-reports/SKILL.md
[x] docs/ACCOUNTING-RULES.md (label SAK EMKM §11) + rules/00 (§7 uang,
§13 PII publik — WA seller-side; mask di evidence) + rules/01 §10–11
[x] docs/DATA-MODEL.md + API-CONTRACTS (read-only; tanpa perubahan)
[x] docs/STITCH-DESIGN.md + **`design/stitch/keuangan_sederhana/code.html`**
(2068/`480866a1` — UNCHANGED) + render `prep-keuangan-lanjutan/prep-visual/`
[x] kode: `reports-daily.tsx`, `hooks/use-reports.ts`, `components/
laporan-shell.tsx` (judul/deskripsi prop; aksi header), `lib/beranda.ts`
(tanggalWib/rentang), shared `katalog-wa.ts` (**`tautanWaKatalog` — normalisasi
0→62 reuse; tanpa duplikasi**), `wa-update.ts` (pola template), `money.ts`
(formatRupiah — wrapper %)

## 3. Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Commit | Selesai |
|---|---|---|---|---|---|
| 0 | **Paritas + evidence base**: verifikasi `keuangan_sederhana` UNCHANGED (480866a1 — sudah T0 G8c/G8d-prep); **salin** render desain (390+desktop) + BEFORE ke `docs/evidence/g8d/` + **plan commit** | docs | `docs/evidence/g8d/` + plan | `g8d: T0` | [ ] |
| 1 | **Vitest RED dulu** (`is not exported`): `packages/shared/src/tagihan-wa.ts` — `templateTagihWa`/`templatePengingatWa`/`tautanWaPelanggan` (reuse normalisasi `tautanWaKatalog`); `apps/web/src/lib/keuangan-ui.ts` — ① `waktuRelatifWib` ② `formatPersenLabaKotor` (BigInt, N3: pendapatan ≤0 → null) ③ `labelStatusPesanan` (7 enum → teks Indonesia) | kode | `packages/shared/src/tagihan-wa.ts` (+`.test.ts`), `apps/web/src/lib/keuangan-ui.ts` (+`.test.ts`), `docs/evidence/g8d/red-vitest.txt` | `g8d: T1` | [x] |
| 2 | **Smoke spec RED dulu**: perbarui `tests/g8-smoke.spec.ts` — RED selector C1–C8 (judul "Laporan & Keuangan" + subtitle; `[data-piutang-kartu]` avatar/badge/kolom; tombol WA `[data-wa='tagih'/'pengingat']` berupa `<a href>`; ikon arah `[data-arah]`; chip `[data-nilai='laba_persen']`; Riwayat `[data-waktu-relatif]`/chip akun; collapsible `[data-seksi='rekap-harian']`; footer `[data-footer='unduh']`) + **judul lama "Rekap harian" tidak ada lagi** + absensi 4 pola tetap + **mask PII**: detail smoke TIDAK memuat nomor WA/href/telepon | test | `tests/g8-smoke.spec.ts`, `docs/evidence/g8d/red-smoke.txt`, `spec-changes.md` | `g8d: T2` | [x] |
| 3 | **Implement UI C1–C8** (murni presentasi, data existing): C1 header via prop; C2 kartu item (avatar inisial dari `customer_nama` (null → "•"), badge mapping, 2 kolom, CTA WA `<a>` + Catat Lunas tetap); C3 ikon arah; C4 chip % (helper); C6 riwayat kaya (avatar arah, chip akun, waktu relatif, teks utama = keterangan bila ada); C7 badge "N Belum Lunas" + total sisa + tombol WA per item (Pengingat hanya bila due); C8 collapsible "Rekap Harian" (pemilih bulan + tabel) + footer card unduh/cetak + **hapus baris tab lama** + tautan "Lihat detail" per seksi | UI | `apps/web/src/routes/reports-daily.tsx`, `apps/web/src/components/laporan-shell.tsx` (prop `aksiHeader` opsional default true), `apps/web/src/hooks/use-reports.ts` (tambah `due_date` per item — read-only `orders`) | `g8d: T3` | [x] |
| 4 | lint + typecheck + test + build + `check:mojibake`; CI staging hijau (catat bundle + pgTAP **25/738 tetap** dari log) | ops | — | (T3) | [x] |
| 5 | **Smoke staging**: g8-smoke PASS + regresi `beranda` + `m8-t10` **sekuenrial `--workers=1`** | ops | — | (T5) | [x] |
| 6 | **Evidence tutup + perbandingan**: `retest-results.json` kanonik; **AFTER device HP incognito + refresh ×2** + AFTER desktop; **kolom gambar berdampingan** (render desain vs device); `verify-manual-founder.md` (termasuk langkah cache + **sisa 2 elemen DB → G8e** jujur) | docs | `docs/evidence/g8d/` | `g8d: T6` | [x] |
| 7 | **ACC produksi** → `production.yml` + approval → smoke produksi dua-mode (#96/#97) → **tag `g8d-production-v1` SEBELUM docs (#75)** → rollback `wrangler versions rollback` ke `6299817d-…` + revert UI | ops | — | `g8d: T7` | [x] |
| 8 | **Review + laporan**: `/ecc-review` CEK1–CEK10 + `review.json` + **LESSONS #113** + ROADMAP L2 (G8d selesai; **G8e = hero saldo + Catat Masuk setelah 0026/0027**) + AGENTS + plan SELESAI | docs | AGENTS, LESSONS, ROADMAP, plans | `g8d: T8` | [x] |

> Plan file ini dikommit bersama T0 SETELAH GATE PLAN ACC.

## 4. Golden test matrix (ditetapkan di fase PLAN)

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| 1 | Vitest — `waktuRelatifWib` | desain riwayat ("11:45", "Kemarin", "08:30") + aturan WIB (`rentangHariWib`) | Hari Ini → "Hari Ini · HH:MM"; Kemarin → "Kemarin · HH:MM"; lain → "DD MMM · HH:MM"; 20:00Z = 03:00 WIB besok (lintas hari) | `is not exported` (MERAH `red-vitest.txt`) | `packages/shared/src/lib-keuangan-ui.test.ts` |
| 2 | Vitest — `formatPersenLabaKotor` | desain "Laba Kotor 37,5%" | 1 desimal ("37,5%"); pendapatan 0 → `""` (tanpa tampil); **BigInt tanpa Number()** (36000/96000 → "37,5%") | `is not exported` | sama |
| 3 | Vitest — `labelStatusPesanan` | enum kanonik `0003:19` + mapping ACC | 7 enum → teks Indonesia; **tanpa enum/status baru** (fungsi murni) | `is not exported` | sama |
| 3b | Vitest — edge N3 | `92/#94` keluarga + `0020` pola | (a) `formatPersenLabaKotor(x, 0n)` → **null** (bukan NaN/"0%"); (b) `waktuRelatifWib("…T16:59:00Z", now 16:59Z)` → **"Kemarin"**; `(…T17:00:00Z)` → **"Hari Ini"** (kalender WIB) | MERAH bersama #1–#3 | sama |
| 4 | Vitest — tagihan WA | desain ("Tagih via WA"/"Kirim Pengingat") + normalisasi `tautanWaKatalog` (#108) | template memuat **nomor order + sisa (formatRupiah)**; Pengingat memuat jatuh tempo; `tautanWaPelanggan("0812…")` → wa.me 62; telepon <8 digit → null | `is not exported` | `packages/shared/src/tagihan-wa.test.ts` |
| 5 | Smoke RED — C1–C8 ada | desain `code.html` + **Lurusan 2/Kejujuran** | selector `[data-piutang-kartu]` (avatar+badge+kolom), `[data-wa='tagih']` `<a>`, `[data-nilai='laba_persen']`, `[data-waktu-relatif]`, `[data-seksi='rekap-harian']`, `[data-footer='unduh']`, judul "Laporan & Keuangan" | run di bundle pra-g8d → `TimeoutError` (tersimpan `red-smoke.txt`) | `tests/g8-smoke.spec.ts` |
| 6 | Smoke — judul lama hilang | C8 IA | teks "Rekap harian" sebagai judul TIDAK ada (header baru); tab baris lama hilang; tanpa elemen mati | bersama #5 | `tests/g8-smoke.spec.ts` |
| 7 | Smoke — absensi 4 pola tetap | guard DROPPED ACC | `Saldo: Rp` / `Total Saldo` / `Catat Masuk` / `Catat Uang Masuk` = 0 | arsip kutipan (pola #103) | sama |
| 8 | Smoke — angka eksak tetap | G8b/G8c/0025 kanonik | badge "N Belum Lunas" + total sisa = REST Σ `v_piutang_ump`; `laba_persen` = helper dari angka REST; semua `data-nilai` eksak tetap (CEK7/7b/8) | regresi: gagal bila tidak sama | sama |
| 9 | Smoke — WA nyata + mask PII | rules/00 §13 (mask evidence) | `<a data-wa='tagih'>` href **berawal `https://wa.me/62`** + memuat nomor order; **detail/log TIDAK memuat nomor telepon/href penuh** (mask) | bersama #5 | sama |
| 10 | Smoke — Pengingat kondisional | **v-6 ACC** | item dengan `due_date` → tombol Pengingat ada; item tanpa due → **tanpa tombol Pengingat** (tanpa karangan) | bersama #5 | sama |
| 11 | Regresi smoke + navigasi N1 | bundle staging/produksi | `beranda` + `m8-t10` PASS; **4 rute laporan tetap terjangkau dari halaman baru** (tautan "Lihat detail" per section mengarah `/reports/cashflow|pnl|receivables` + daily) | suite existing; gagal = blokir | `tests/*.spec.ts` |
| 12 | Kanonik CI | HARD-RULES #5 + #101 | pgTAP **`Files=25, Tests=738` tetap** (nol DB) + Vitest **409+N** dari log CI; `check:mojibake` | guard CI permanen | CI |

**Test pendukung (negatif/edge)**: nama pelanggan NULL → avatar "•" + nomor
order (tanpa karangan); `customer_telepon` tidak valid → tombol WA nonaktif
(null helper); item UMP (piutang 0) tetap tanpa Catat Lunas (N1) dan **tanpa
WA tagih** (hanya untuk piutang > 0); negatif RLS tetap dari CEK8/9 G8c; order
uji TIDAK dihapus (pola #99).

## 5. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Aman — shared/helper | model utama | `packages/shared/src/tagihan-wa.ts`, `lib-keuangan-ui.ts` (+`.test.ts`), `index.ts` ekspor | serial per file | Vitest RED dulu |
| Suci — UI halaman (satu penulis) | model utama | `apps/web/src/routes/reports-daily.tsx`, `components/laporan-shell.tsx`, `hooks/use-reports.ts` | serial | T1 hijau; T2 RED tersimpan |
| Aman — smoke/evidence | model utama | `tests/g8-smoke.spec.ts`, `docs/evidence/g8d/` | paralel dengan docs | spec RED sejak T2 |
| Dokumentasi | model utama | `plans/…`, AGENTS/LESSONS, ROADMAP | paralel | — |
| **NOL lane** | — | migrasi/RPC/jurnal/RLS, `money.ts`, parser, worker, `vite.config.ts`, `auth.tsx`, `main.tsx`, enum | — | dilarang |

## 6. Definition of Done

- [ ] pgTAP **`Files=25, Tests=738` tetap** hijau (nol DB; dari log CI)
- [ ] Vitest **409+N** hijau (dari log CI; dicatat LESSONS #113)
- [ ] RED terbukti tersimpan (smoke C1–C8 + Vitest helper)
- [ ] Guard absensi 4 pola bertahan; **tanpa elemen mati**; badge N/total/`data-nilai` eksak = REST
- [ ] Smoke staging g8 + regresi beranda/m8-t10 hijau (`--workers=1`)
- [ ] Smoke produksi dua-mode pasca-tag (#96/#97)
- [ ] **Verify founder ≤24 jam: device HP incognito + refresh ×2 + perbandingan berdampingan** dengan render desain; sisa 2 elemen DB (G8e) dinyatakan jujur
- [ ] `/ecc-review` MERGE (area terlarang grep nol)
- [ ] Evidence `docs/evidence/g8d/` kanonik + provenance (CI, bundle, Worker ID, tag `g8d-production-v1` sebelum docs, rollback)
- [ ] ROADMAP L2 status + LESSONS **#113** + AGENTS

## 7. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Device cache PWA membuat "masih sama" berulang (#91) | **AFTER wajib incognito + refresh ×2** + perbandingan berdampingan; toast update; checklist founder |
| Judul/label lama dipakai smoke (perubahan C1/C8) | Update spec di T2 (RED diperbarui) sebelum implement |
| % laba kotor karangan/bulat salah | helper BigInt murni + 1 desimal + sembunyi bila pendapatan ≤ 0 |
| PII di evidence (WA nomor/nama) | smoke-results TIDAK memuat href/telepon; hanya flag WA; mask nama (aturan §13) |
| Nama pelanggan NULL | avatar "•" + nomor order; tanpa karangan |
| Pengingat tanpa jatuh tempo | tombol Pengingat hanya bila due ada (v-6) |
| Merusak CEK G8b/G8c/0025 | angka `data-nilai` & selector inti dipertahankan; regresi penuh |
| Flake CI | rerun `--failed` (#79/#107) |
| Mojibake roundtrip | edit tool saja; cek baris `+` (#84/#109) |

**Rollback**: `wrangler versions rollback` ke
`6299817d-9acf-4bb0-bb48-f6ba94de8cf2` (0025) + revert UI commit(s); DB tak
tersentuh; tag menunjuk SHA ter-deploy.

**Timeline**: tanpa tanggal (L1/L2); merge ≤ 14 Des (soak); 19 Des =
checkpoint.

## 8. Deviasi dari plan (diisi saat berjalan, dengan alasan)

- (pra-isi, **sadar**) Usulan C6 founder "kategori pengeluaran dari keterangan"
  TIDAK ditiru — keterangan = teks bebas; chip hanya akun (Kas Tunai/Bank);
  keterangan menjadi teks utama item. Tanpa karangan.
- (pra-isi, **sadar**) Judul "Rekap harian" → "Laporan & Keuangan" = perubahan
  teks yang diuji smoke → spec diperbarui di T2 (RED diperbarui) sebelum T3.
- (pra-isi, **sadar**) Kejujuran: **2 elemen menunggu DB** (hero saldo 0027,
  Catat Masuk 0026) → **G8e kecil** setelah 0026/0027; halaman belum 100%
  desain sampai itu.
- (pra-isi) C7 tanpa tautan buyer (`/t/`) - `v_piutang_ump` tidak memuat token;
  template tagihan/pengingat = teks manual (tanpa link karangan).
- (pra-isi, **sadar**) Path helper deviasi kecil: `waktuRelatifWib`/
  `formatPersenLabaKotor`/`labelStatusPesanan` di **`apps/web/src/lib/
  keuangan-ui.ts`** (bukan `packages/shared`) — keluarga kalender WIB
  (`tanggalWib`) dan mapping UI ada di apps/web; menaruhnya di shared berarti
  **duplikasi `tanggalWib`**. `tagihan-wa.ts` tetap shared (butuh
  `formatRupiah` + `tautanWaKatalog`). Dinyatakan agar review tidak salah
  temuan.

## 9. Hasil produksi (T7, 9 Des)

- Tag **`g8d-production-v1` → `7dc3bf8`** (SEBELUM docs, #75).
- CI `48195636254` (quality + deploy-production + approval); **nol migrasi**;
  bundle `index-C8l7_BCJ.js`; Worker `5be3bd15-8792-4c9c-adaa-a4dc83fadef2`;
  rollback `6299817d-9acf-4bb0-bb48-f6ba94de8cf2`.
- Smoke produksi: **g8d PASS 22,4 dtk** CEK0–CEK11 — judul ala desain, catatan
  + counter, chips 726.000/315.000 eksak, P&L 530.000/30.000/25.000/500.000 +
  **persen 94,3%** (helper BigInt), riwayat kaya, kartu piutang badge
  "Dikirim" + WA, Catat Lunas T4 50.000 + status DIKIRIM, **guard DRAFT
  DITOLAK**, navigasi N1 3 rute + collapsible + footer · beranda 9,5 ·
  m8-t10 18,4.
- Staging: PASS 18,2 dtk + regresi 6,5/14,8; bundle `index-DIClaTmp.js`
  (CI `48194533907`).
- Angka kanonik: **pgTAP `Files=25, Tests=738` TETAP** · **Vitest `409→416`**
  (+7; LESSONS #113).
- **Jujur**: sisa **2 elemen menunggu DB** (hero saldo → 0027; Catat Masuk →
  0026) — ditutup **G8e** setelah itu.

## 10. Review (/ecc-review, 9 Des) — verdict: **MERGE**

Bukti: `docs/evidence/g8d/review.json` (CEK1–CEK10, 10 pass, 3 temuan
non-blokir). Area terlarang **nol**; **N1** navigasi 4 laporan selamat
(CEK11); **N2** spec lama diperbarui RED (spec-changes.md); **N3** edge helper
teruji (persen null; batas tengah malam WIB); mask PII (tanpa href/telepon di
log); tag sebelum docs (#75).

Temuan: F1 harapan persen spec pertama float → replikasi helper BigInt;
F2 chip akun = nama COA ("Kas") — spec regex diperluas (tanpa karangan);
F3 helper WIB/status di `apps/web/src/lib/keuangan-ui.ts` (deviasi path —
hindari duplikasi `tanggalWib`).
**F4 (9 Des — verify founder, incognito)**: "halaman masih beda dari Stitch" —
valid: (1) kartu putih semua (desain punya kartu berwarna/hero teal),
(2) indikator header toko (Buka/notif/avatar) tidak ada di laporan,
(3) CTA "Catat Masuk" belum ada. Server terverifikasi menyajikan bundle
terbaru → bukan cache. Penjelasan: (1)&(2) = **delta warna/shell belum
dipoles → kandidat G8f kecil**; (3) = keputusan sebelumnya — **Catat Masuk
= FITUR-BARU (backend T13/akun 4-4030) → dijadwalkan 0026**; pilihan urutan
diajukan ke founder.

## 11. BACKLOG (temuan sesi ini yang di luar scope)

- **G8e** (setelah 0026+0027): hero "Total Saldo Operasional Tercatat" (view
  saldo) + CTA "Catat Masuk"/modal masuk (T13/4-4030/SSoT v2.4 — 0026) +
  kalimat dampak saldo.
- Deskripsi item pada kartu tagihan ("Gamis Silk Floral • Total Rp380.000")
  = butuh agregat `order_items` (read-only tambahan) — **backlog** (jangan
  karangan).
- Banner sidebar desktop ala desain — AppShell dipertahankan (scope skip ACC).
- **0026 → 0027 → 0028** (urutan ACC 8 Des); Track B (REVOKE `bank_accounts`,
  view WIB, kuota AI RPC, gateway, OTP custom, R2).
