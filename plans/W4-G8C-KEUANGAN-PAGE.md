# W4-G8C-KEUANGAN-PAGE — Poles Halaman Keuangan ala Stitch (chips + Ringkasan Laba Rugi + Piutang/Catat Lunas + Ubah Kategori)

> dibuat 8 Des 2026 · status: **SELESAI — PRODUKSI 8 Des (tag
> `g8c-production-v1` → `ad42920`, review MERGE)** · cycle **MURNI UI**
> (nol migrasi/RPC baru; satu-satunya tulis = `record_payment` existing) · GATE
> PREP+PLAN **ACC founder 8 Des** · merge ≤ 14 Des (soak ≥2 hari; 19 Des =
> checkpoint stabilisasi).
>
> **Dijalankan di bawah Ruling L1/L2 (ACC founder 8 Des):** L1 = go-live produksi
> (sudah terjadi) → MVP blueprint kanonik + design Stitch aktif wajib tuntas,
> backlog = pekerjaan sekarang; L2 = launch promosi, gate = Track D bisnis +
> security; 19 Des = checkpoint stabilisasi, bukan tenggat L2; soak ≥2 hari tetap
> praktik wajib; konsep "paska-launch" DIHAPUS; konsep "pilot" DIHAPUS (DoD #11
> diamendemen). Freeze diamendemen: "scope = blueprint kanonik + desain aktif".
>
> **Koreksi sitasi CI (ACC 8 Des, #5/#101):** angka kanonik Vitest **393** = log
> CI penutup G8b **`47992909463` @ `c4ef63e`** (produksi **`47991604521`**) —
> sitasi `47972909463` di PREP G8c salah kutip (campuran run G8/G8b); pgTAP
> **708** dari log CI yang sama.
>
> **SSoT visual**: `design/stitch/keuangan_sederhana/code.html` (re-paritas T0 —
> project berubah 08 Des 05:28Z) · `catat_uang_keluar` unchanged (`222aae5f`) ·
> layar **`catat_uang_masuk`** (`f6f855fa` / 230.399 char) = **ARSIP baseline
> 0026, TIDAK disentuh G8c**. **SSoT fungsional**: blueprint v2.3 +
> `docs/API-CONTRACTS.md` (record_payment) + `rules/01` §10–11.

## 0. Keputusan pengikat PREP (ACC founder 8 Des — jawaban gate)

- **Q1a — Chips ikut desain**: `Bulan Ini` / `7 Hari Terakhir` / `Hari Ini` /
  `Pilih Tanggal` (bukan "7/30" — usulan founder dikoreksi oleh bacaan desain).
  Kartu P&L berlabel **"(Bulan Ini)"** dengan label bulan dinamis dari
  `v_pnl_bulan`.
- **Q1b — Rentang chips berlaku pada**: kartu Uang Masuk/Keluar + **Riwayat
  Kas**; kartu Ringkasan Laba Rugi ikut konsep **"Bulan Ini"** (month-based —
  row bulan berjalan, jujur); seksi **Piutang & UMP TIDAK ikut chips** (saldo
  live, bukan rentang waktu); **tab Rekap Harian tetap pemilih bulan existing**
  — tanpa filter baris via WIB→UTC (hindari baris tergeser); perbaikan WIB view
  = **Track B**.
- **Q1c — Konsistensi basis angka (wajib)**: kartu masuk/keluar untuk **semua**
  state chip dihitung dari `journal_lines` dengan **rentang WIB eksak** (pola
  beranda G2, `Date.UTC −7 jam`) — bukan campuran Σ `v_arus_kas` (view berbasis
  tanggal UTC, jebakan #92/#94). Implementasi G8b yang memakai Σ `v_arus_kas`
  **di-refactor** ke basis ini; CEK7 UI=REST tetap eksak (formula yang sama,
  **dideklarasikan di spec**).
- **Q2 — Data & safety**: satu-satunya tulis = `record_payment(order, PELUNASAN,
  sisa, kanal)` existing (T4 pelunasan via `_post_payment`; guard 22023 tampil
  eksplisit; auto-SELESAI hanya COD — **tidak diubah**). Rollback =
  `wrangler versions rollback` ke `f6f30d9e-e05d-4c7e-a6b0-179560716e9a` + revert
  UI. Paralel **PREP 0025 (docs-only) disetujui**; eksekusi DB tetap serial
  satu-penulis + gate masing-masing.
- **Q3 — Golden test**: (1) assert Catat Lunas = jurnal **T4 seimbang** via REST
  + piutang **1-1030 → 0** + **sisa 0** + status sesuai mesin kanonik (**non-COD
  tidak auto-SELESAI — jangan klaim; SELESAI hanya via `receive_order`/COD**);
  (2) fixture kanal **MANUAL** (#105 — `TRANSFER` = `KANAL_PEMBAYARAN_TIDAK_VALID`);
  order dimajukan (`confirm_order` + DP MANUAL); order DRAFT → CTA tidak muncul
  (bukan bug); (3) guard negatif wajib RED tersimpan:
  `PEMBAYARAN_MELEBIHI_TOTAL` (overpay) + `TRANSISI_TIDAK_VALID` (order DRAFT).
- **Q4 — Bukti**: `docs/evidence/g8c/` format kanonik sejak T0; checklist
  verify-manual-founder mencakup **alur Catat Lunas end-to-end di HP** (bukan
  hanya tampilan) + **W3 tautan WA** bila belum tuntas.
- **Q5 — Risiko/stop**: elemen butuh backend/kolom/view/akun baru → BERHENTI
  tanya founder; **larangan tambahan: jangan menyamakan "lunas" dengan
  "selesai"** (teks UI tidak mengklaim auto-SELESAI). Larangan berulang:
  roundtrip PowerShell (#84/#109 — edit tool saja), sentuh `post_journal`/
  `_post_payment`/`money.ts`/parser/worker/migrasi.
- **N1 (pengikat, ACC GATE PLAN 8 Des)** — CTA **"Catat Lunas" hanya pada baris
  PIUTANG** (sisa > 0). Baris **UMP (2-2010) tampil TANPA CTA** — UMP = liabilitas
  uang muka, bukan piutang; pelunasan DP sudah lewat alur order. Golden test
  WAJIB assert: baris UMP tidak punya tombol pelunasan.
- **N2 (pengikat, ACC GATE PLAN 8 Des)** — elemen desain **"Jatuh Tempo Hari
  Ini"** (`code.html:228`): audit T1 menentukan — bila bisa diturunkan dari
  kolom existing `orders.due_date` **tanpa kolom/logika baru** → boleh sebagai
  label/sort sederhana; bila butuh logika pengelompokan baru → **stop condition,
  tunda ke G8d**. Jangan mengarang jatuh tempo.
- **K1 (koreksi, ACC 8 Des — sumber aktual terverifikasi)** — `_post_payment`
  terakhir = **`0013_m4_cod_only_completion.sql`** (menimpa 0011): auto-SELESAI
  **hanya jenis COD**; pelunasan penuh non-COD saat DIKIRIM/SIAP_DIKIRIM →
  status **TETAP DIKIRIM** (tidak jadi DP_DITERIMA, tidak SELESAI). Jadi klaim
  API-CONTRACTS BENAR; assert CEK9 = jurnal **T4** seimbang + piutang 1-1030 →
  0 + sisa 0 + status **DIKIRIM** (empiris staging); koreksi yang diperlukan =
  **referensi HARD-RULES §1** (`0011:303` → 0013) dicatat T11 + LESSONS #111.
- **Catatan transisi DRAFT (fakta kode, bukan asumsi)** — `_post_payment`
  0011:350 menolak hanya `SELESAI`/`BATAL`; **DRAFT tidak ditolak** (hazard).
  Karena G8c nol migrasi: UI tidak menampilkan CTA untuk order tanpa piutang
  (DRAFT piutang 0), dan probe REST DRAFT **dicatat sebagai hazard + BACKLOG**
  (perbaikan guard = cycle migrasi terpisah) — **tidak ditulis assert palsu**
  `TRANSISI_TIDAK_VALID` yang tidak sesuai kode.

## 1. Tujuan sesi

Halaman **Keuangan** (`/reports/daily`) lengkap sesuai desain aktif dalam batas
scope ACC: baris **Quick Period Chips** (Bulan Ini / 7 Hari Terakhir / Hari Ini /
Pilih Tanggal — native date input) menggerakkan kartu **Uang Masuk/Uang Keluar**
(Σ `journal_lines` kas/bank rentang **WIB eksak** + count) dan **Riwayat Kas
Terbaru** (5 item dalam rentang; label N1); kartu **Ringkasan Laba Rugi
(Bulan Ini)** dari `v_pnl_bulan` (pendapatan/HPP/beban/laba kotor + laba bersih
= laba kotor − beban, label "mengacu SAK EMKM"); seksi **Piutang & UMP** (saldo
live dari `v_piutang_ump`: total piutang + total UMP + daftar item nomor/status/
sisa) dengan CTA **"Catat Lunas"** per item berpiutang → `record_payment(…,
"PELUNASAN", piutang, "MANUAL")` → pesan sukses + guard galat eksplisit; modal
G8b dapat affordance **"Ubah Kategori"** (chips ringkas ↔ daftar 7 chip).
Angka jurnal/pgTAP **tidak berubah** (708); Vitest 393→393+N; jurnal uji tetap
permanen di bisnis TEST (#99).

**Kondisi staging setelah sesi**: bundel baru di staging; 4 item jalan di
desktop & HP; tanpa elemen DROPPED (guard absensi 4 pola); CI hijau; evidence
`docs/evidence/g8c/` terisi sejak T0; order uji pelunasan tersimpan permanen
sebagai bukti (pola #99).

## 2. Konteks yang dibaca

[x] AGENTS.md (status + Ruling L1/L2)  [x] sop/HARD-RULES.md (#1–#6)
[x] LESSONS #50–#110 (khusus #92/#94, #99, #101–#103, #105, #107–#110)
[x] plans/W4-G8B-KEUANGAN-ALASTITCH.md (SELESAI — basis modal/kartu/riwayat)
[x] docs/MODULES/M7-REPORTS.md + skills/m7-reports/SKILL.md
[x] docs/ACCOUNTING-RULES.md (T1/T4, COA) + rules/01 (§1 posting, §4 reversi,
§8 BIGINT, §10 views, **§11 label "mengacu SAK EMKM"**) + rules/00 (§2 jurnal,
§7 uang, §13/§14)
[x] docs/API-CONTRACTS.md (record_payment: DP T1 / **pelunasan T4**; guard
overpay/transisi; auto-SELESAI hanya COD)
[x] docs/UI-UX.md §2–3 (token, navigasi; chips/tabs/bottom-sheet komponen)
[x] docs/STITCH-DESIGN.md (divergensi mengikat)
[x] migrasi: `0011:303–392` (`_post_payment` T1/T4 + `TRANSISI_TIDAK_VALID`
351/355 + overpay 369), `0011:421` (`record_payment` — signature 0005:368),
`0005:214` (`confirm_order` — DRAFT→DIKONFIRMASI, guard 22023), `0006:1–120`
(`create_manual_order` — items {product_id, qty, harga_satuan}, nomor/share_token
server), `0015:8–34` (`v_pnl_bulan`), `0015:57–95` (`v_piutang_ump`)
[x] kode: `apps/web/src/lib/beranda.ts` (`tanggalWib`, `rentangHariWib` —
`Date.UTC −7 jam`) + `beranda.test.ts` (pola test web), `hooks/use-reports.ts`
(usePnlBulan/useArusKas/useRiwayatKas/useHitungKasBulan/usePiutangUmp),
`routes/reports-daily.tsx` (G8b), `orders-new.tsx:203` (`create_manual_order`)
[x] mikrocopy desain (ekstrak keuangan_sederhana: chips, P&L, Piutang & UMP,
riwayat)

## 3. Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Commit | Selesai |
|---|---|---|---|---|---|
| 0 | **Re-paritas** `keuangan_sederhana` + arsip metrik `catat_uang_keluar` (`222aae5f`) + **`catat_uang_masuk` (`f6f855fa`/230.399 — baseline 0026)** via MCP Stitch (`get_screen`+`download_file`; FNV-1a UTF-16 + lenTeks, UNIT eksplisit); bila `keuangan_sederhana` berubah → refresh in-place (#104); **konfirmasi layar masuk HANYA diarsip (tidak dibangun)** | test/docs | `docs/evidence/g8c/re-paritas.json` + plan | `g8c: T0` | [x] |
| 1 | **Audit klasifikasi** elemen sisa (chips, P&L, Piutang+Catat Lunas, Ubah Kategori, **"Jatuh Tempo Hari Ini" → N2: turunkan dari `orders.due_date` label/sort saja atau stop→G8d**, Tagih via WA→DROPPED/backlog, hero saldo→0027, Catat Masuk→0026) + **BEFORE capture** desktop+HP + evidence kanonik mulai | docs | `docs/evidence/g8c/` (klasifikasi + before/) | `g8c: T1` | [x] |
| 2 | **Smoke spec RED dulu**: perbarui `tests/g8-smoke.spec.ts` — CEK0 bundle · **selector seksi baru belum ada → GAGAL (RED)** · guard absensi **4 pola** (Saldo: Rp / Total Saldo / Catat Masuk / modal masuk) · **CEK7 diganti** — kartu masuk/keluar = Σ `journal_lines` kas/bank rentang WIB (formula sama di REST, dideklarasikan) · CEK P&L/Piutang/Catat Lunas/chips/Ubah Kategori · assert semantik g8b tetap (CEK1 modal diperbarui ringkas↔expand) | test | `tests/g8-smoke.spec.ts`, `docs/evidence/g8c/red-smoke.txt` | `g8c: T2` | [x] |
| 3 | **Vitest RED dulu** (`rentangChipsWib is not exported`): `apps/web/src/lib/beranda.ts` — `rentangChipsWib(jenis, sekarang)` → `{mulai, selesai}`: `HARI_INI` = [00:00 WIB, +24h), `7_HARI` = mulai −6 hari, `BULAN_INI` = tanggal 1 bulan WIB (Date.UTC −7 jam), `PILIH_TANGGAL` = harian tanggal terpilih; lintas tahun Des→Jan; jam 20:00 UTC = 03:00 WIB besok | kode | `apps/web/src/lib/beranda.ts` + `.test.ts`, `docs/evidence/g8c/red-vitest.txt` | `g8c: T3` | [x] |
| 4 | **Chips + refactor basis kartu/riwayat**: UI chips (4; `Pilih Tanggal` = input date native — pola N2); `hooks/use-reports.ts`: `useKasRentangWib(businessId, rentang)` (Σ masuk/keluar + count dari `journal_lines` kas/bank rentang WIB — read-only) menggantikan basis Σ `v_arus_kas` untuk KARTU; `useRiwayatKas` + count di-refactor ikut rentang; view `v_arus_kas` tetap untuk halaman Arus Kas (tidak disentuh) | UI | `apps/web/src/routes/reports-daily.tsx`, `apps/web/src/hooks/use-reports.ts` | `g8c: T4` | [x] |
| 5 | **Kartu P&L + seksi Piutang & UMP + Catat Lunas**: kartu Ringkasan Laba Rugi (Bulan Ini) dari `usePnlBulan` (label bulan dinamis; "mengacu SAK EMKM"; laba bersih = laba_kotor − beban); seksi Piutang & UMP (total piutang/UMP = Σ `v_piutang_ump`; item nomor+badge status+sisa; **N1: CTA Catat Lunas HANYA baris piutang sisa > 0 — baris UMP tanpa CTA**); CTA **Catat Lunas** → `record_payment(order_id, "PELUNASAN", piutang, "MANUAL")` (BIGINT cast #76) + invalidate piutang-ump/orders + pesan sukses + **galat guard eksplisit** (TRANSISI_TIDAK_VALID/PEMBAYARAN_MELEBIHI_TOTAL); konfirmasi sebelum kirim (satu tap konfirmasi kecil); **tanpa Tagih via WA**; **N2: label "Jatuh Tempo Hari Ini" hanya bila T1 menyatakan derivable dari `orders.due_date` (label/sort) — tanpa pengelompokan baru** | UI | `apps/web/src/routes/reports-daily.tsx` | `g8c: T5` | [x] |
| 6 | **Affordance "Ubah Kategori"** (pure UI): modal G8b — default **ringkas** (chip aktif + link "Ubah Kategori") → klik → daftar penuh **7 chip** → pilih → tutup (kembali ringkas); tanpa perubahan data/mutation | UI | `apps/web/src/routes/reports-daily.tsx` | `g8c: T6` | [x] |
| 7 | lint + typecheck + test + build + `check:mojibake`; CI staging hijau (catat bundle) | ops | — | (T6) | [x] |
| 8 | **Smoke staging**: `g8-smoke` (updated) PASS + regresi `beranda` + `m8-t10` **sekuenrial `--workers=1`** (#103); fixture-write suite sekuenrial | ops | — | (T8) | [x] |
| 9 | **Evidence tutup + AFTER**: `retest-results.json` kanonik + AFTER capture desktop+HP + `verify-manual-founder.md` (checklist **termasuk alur Catat Lunas end-to-end di HP** + W3 tautan WA) | docs | `docs/evidence/g8c/` | `g8c: T9` | [x] |
| 10 | **ACC produksi** → `production.yml` + approval → smoke produksi **dua-mode** (#96/#97) → **tag `g8c-production-v1` SEBELUM docs (#75)** → rollback = `wrangler versions rollback` ke `f6f30d9e-…` | ops | — | `g8c: T10` | [x] |
| 11 | **Review + laporan**: `/ecc-review` (CEK1–CEK10; locked-area grep = kosong) + `review.json` + **LESSONS #111** + ROADMAP L2 status + AGENTS + plan SELESAI | docs | AGENTS, LESSONS, ROADMAP, plans | `g8c: T11` | [x] |

> Plan file ini dikommit bersama T0 (satu task satu commit) SETELAH GATE PLAN ACC.

## 4. Golden test matrix (ditetapkan di fase PLAN)

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| 1 | Smoke RED — seksi baru ada | desain `keuangan_sederhana/code.html` (chips, P&L, Piutang & UMP) + modal `catat_uang_keluar` ("Ubah Kategori") | 4 chip periode ada (`data-chip-periode`); kartu P&L ada (`data-kartu='pnl'`); seksi Piutang ada (`data-piutang-item`); link "Ubah Kategori" di modal | run `g8-smoke` di bundle sebelum T4–T6 → `TimeoutError` (tersimpan `red-smoke.txt`) | `tests/g8-smoke.spec.ts` |
| 2 | Guard absensi 4 pola | kutipan code.html (RED-arsip #103): `Saldo: Rp4.250.000` (catat:130/143); `Total Saldo Operasional Tercatat` (keuangan:59); `Catat Masuk` (keuangan:152); modal masuk = TIDAK ADA di app (elemen baru 0026) | di `/reports/daily` + modal terbuka: 4 pola `getByText` = 0; tanpa elemen mati (CTA masuk tidak dibuat) | arsip kutipan + panel G8b juga bersih (tidak false-positive) | `tests/g8-smoke.spec.ts` |
| 3 | Vitest RED — `rentangChipsWib` | aturan WIB: `lib/beranda.ts` `rentangHariWib` + jebakan #92/#94 (view UTC) | HARI_INI=[00:00 WIB,+24h); 7_HARI=mulai −6 hari; BULAN_INI=tanggal 1 bulan WIB (Date.UTC −7 jam); PILIH_TANGGAL=harian tanggal itu; lintas tahun Des→Jan; jam 20:00 UTC = 03:00 WIB besok | `rentangChipsWib is not exported` (tersimpan `red-vitest.txt`) | `apps/web/src/lib/beranda.test.ts` |
| 4 | CEK P&L (Bulan Ini) | `0015:8–34` (v_pnl_bulan: pendapatan 4-4010/4020, hpp 5-5010, beban 6-%, laba_kotor) + rules/01 §11 | angka UI `data-nilai` = REST `v_pnl_bulan` row bulan WIB berjalan **eksak** (4 angka + laba bersih); label "(Bulan Ini)" + bulan dinamis; footer "mengacu SAK EMKM"; TANPA kata "mematuhi" | CEK4 gagal di bundle lama (kartu belum ada) — bersama #1 | `tests/g8-smoke.spec.ts` |
| 5 | CEK masuk/keluar semua chip | **basis journal_lines rentang WIB** (Q1c; pola `rentangHariWib`); formula dideklarasikan di spec | untuk tiap state chip (Bulan Ini → Hari Ini → 7 Hari → Pilih Tanggal): UI `data-nilai` masuk/keluar + count = REST `journal_lines?accounts!inner(kode)&accounts.kode=in.(1-1010,1-1020)&tanggal=gte.<mulai>&lt=<selesai>` eksak; chip aktif ter-highlight | bersama #1 + RED perubahan basis (angka G8b lama ≠ formula baru — deviasi diakui §8) | `tests/g8-smoke.spec.ts` |
| 6 | CEK Riwayat ikut chips | G8b N1 + Q1b | item = 5 terbaru **dalam rentang chip**; label N1 regex (Pesanan/Pengeluaran/Reversi pengeluaran/Jurnal kas); filter chips 3; "Lihat Semua"→cashflow | bersama #1 | `tests/g8-smoke.spec.ts` |
| 7 | CEK Piutang & UMP (saldo live) | `0015:57–95` (v_piutang_ump: 1-1030 vs 2-2010) + **TIDAK ikut chips** (Q1b) | total piutang + total UMP UI = REST Σ eksak; item: nomor, badge status, sisa; **N1: CTA Catat Lunas HANYA baris piutang sisa > 0 — baris UMP tidak punya tombol pelunasan**; angka tidak berubah saat chip berganti | bersama #1 | `tests/g8-smoke.spec.ts` |
| 7b | CEK "Jatuh Tempo Hari Ini" (N2, kondisional) | `orders.due_date` (0003) — label/sort saja, TANPA pengelompokan baru | JIKA T1 menyatakan derivable: label tampil hanya bila `due_date` hari ini (WIB) dan nilainya dari kolom nyata (tanpa karangan); JIKA tidak: elemen TIDAK dibuat dan tercatat di klasifikasi T1 (tunda G8d) — smoke tidak menuntut elemen | bersama #1; bila stop → tidak ada assert elemen | `tests/g8-smoke.spec.ts` |
| 8 | CEK Catat Lunas end-to-end (TULIS) | `0006` (`create_manual_order` items {product_id,qty,harga_satuan}) + `0005:214` (`confirm_order`) + `0009` (`mark_ready`) + `0012:1` (`ship_order` → DIKIRIM + **T2 piutang**) + `0013` (`_post_payment`: pelunasan DIKIRIM → **T4**, non-COD status **TETAP DIKIRIM**) + #105 (kanal **MANUAL**) | fixture: `record_stock_move` MASUK → `create_manual_order` (dp 0) → `confirm_order` → `mark_ready` → `ship_order` → **CTA Catat Lunas** (nominal = sisa) → konfirmasi → sukses → REST: jurnal **T4** 2 baris seimbang (kas 1-1010 debit / piutang 1-1030 kredit) jumlah = sisa; **piutang 1-1030 → 0**; **sisa 0**; status **DIKIRIM** (0013 — COD-only completion; SELESAI hanya COD/`receive_order`); UI item hilang | CEK8 gagal sebelum wiring (CTA belum ada — bersama #1) | `tests/g8-smoke.spec.ts` |
| 9 | Guard negatif Catat Lunas (RED) | `0011:317–370` (kanal/jumlah/transisi guard 22023) + #105 + fakta DRAFT | overpay (sisa>0) → `PEMBAYARAN_MELEBIHI_TOTAL`; kanal `TRANSFER` → `KANAL_PEMBAYARAN_TIDAK_VALID`; **DRAFT**: UI CTA tidak muncul (piutang 0) + probe REST dicatat = hazard (0011 tidak menolak DRAFT) → BACKLOG, tanpa assert palsu; galat UI eksplisit untuk kegagalan yang mungkin (overpay) | **probe tersimpan**: REST call payload ilegal SEBELUM guard UI ada (red run) | `tests/g8-smoke.spec.ts` |
| 10 | CEK Ubah Kategori (modal) | desain `catat_uang_keluar` (chips + link) + keputusan G8b (7 chip) | default ringkas: chip aktif + link "Ubah Kategori" → klik → **7 chip** `[data-chip-kategori]` → pilih Ongkir (6-6010) → collapse + label berubah; absensi 6 pola modal tetap; CEK2 jurnal T9 chip → tetap seimbang | bersama #1 (link belum ada) | `tests/g8-smoke.spec.ts` |
| 11 | Regresi | bundle staging/produksi; bisnis TEST fixture | `beranda-smoke` + `m8-t10` PASS (sekuenrial `--workers=1`); jurnal pengeluaran/pelunasan tidak mengganggu beranda/settings | suite existing hijau; gagal = blokir | `tests/beranda-smoke.spec.ts`, `tests/m8-t10-smoke.spec.ts` |
| 12 | Kanonik CI | HARD-RULES #5 + #101 (angka dari log CI yang benar) | pgTAP **`Files=24, Tests=708` tetap** (nol DB) + Vitest **393+N** dari log CI + `check:mojibake` hijau | guard CI permanen | CI |

**Test pendukung (negatif/edge)**: `Pilih Tanggal` lampau → rentang harian
tanggal itu (CEK5 negatif; angka masuk/keluar hari itu); item piutang 0 tanpa
CTA; klik CTA dua kali tidak mungkin setelah lunas (hilang); pesan galat RPC
tampil utuh (bukan "Aksi gagal"); fixture order via `create_manual_order`
(TANPA INSERT manual orders); order uji TIDAK dihapus (pola #99); negatif RLS:
REST `v_piutang_ump`/`journal_lines` dengan JWT bisnis TEST hanya data TEST.

## 5. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Suci — UI halaman (satu penulis) | model utama | `apps/web/src/routes/reports-daily.tsx` | serial | T2 RED tersimpan; T3 hijau |
| Aman — lib/waktu | model utama | `apps/web/src/lib/beranda.ts` (+`.test.ts`) | serial per file | Vitest RED dulu |
| Aman — hooks | model utama | `apps/web/src/hooks/use-reports.ts` | serial per file | lib hijau; query read-only |
| Aman — smoke/evidence | model utama | `tests/g8-smoke.spec.ts`, `docs/evidence/g8c/` | paralel dengan docs | spec RED sejak T2 |
| Dokumentasi | model utama | `plans/…`, `docs/ROADMAP.md`, AGENTS/LESSONS | paralel | — |
| **NOL lane** | — | `packages/supabase/migrations/*`, RPC baru, `post_journal`, `_post_payment`, parser, `money.ts`, worker, `vite.config.ts`, `auth.tsx`, `main.tsx`, AppShell/routing, status machine orders/payments/journal | — | dilarang |

> Nol migrasi → tanpa `gen types`; tanpa perubahan `packages/supabase/types/db.ts`.
> `record_payment` DIPANGGIL dari klien (seperti M4) — TIDAK disalin/dimodifikasi.

## 6. Definition of Done

- [ ] pgTAP **`Files=24, Tests=708` tetap** hijau (bukti nol-DB dari log CI)
- [ ] Vitest **393+N** hijau (N riil dari log CI; dicatat LESSONS #111 — #5)
- [ ] RED terbukti: smoke seksi baru (`red-smoke.txt`) + Vitest export (`red-vitest.txt`) tersimpan; guard negatif Catat Lunas (overpay/DRAFT) tersimpan
- [ ] Guard absensi 4 pola di smoke; tanpa elemen mati
- [ ] Smoke staging: g8-smoke (semua CEK termasuk Catat Lunas end-to-end) + beranda + m8-t10 hijau (`--workers=1`, unit dtk dicatat)
- [ ] Smoke produksi dua-mode pasca-tag (#96/#97; unit dtk dicatat)
- [ ] Verify manual founder ≤24 jam (checklist termasuk **Catat Lunas end-to-end di HP** + W3 tautan WA)
- [ ] `/ecc-review` MERGE (locked-area grep = kosong; RPC/jurnal tidak berubah)
- [ ] Evidence `docs/evidence/g8c/` kanonik: re-paritas (+arsip masuk), klasifikasi, RED, smoke staging+produksi, BEFORE/AFTER, `verify-manual-founder.md`, `review.json`
- [ ] ROADMAP L2 status + LESSONS **#111** + AGENTS status
- [ ] Tag `g8c-production-v1` SEBELUM docs (#75); merge ≤ 14 Des (soak ≥2 hari)

## 7. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Catat Lunas = tulis pertama di Keuangan (salah transisi/overpay) | HANYA `record_payment` existing; nominal = sisa dari view (server menghitung); guard galat eksplisit + smoke negatif (overpay/DRAFT/TRANSFER); konfirmasi sebelum kirim; **lunas ≠ selesai** (tanpa klaim auto-SELESAI) |
| Fixture order gagal/salah state | `create_manual_order` → `confirm_order` → DP MANUAL (#105); produk bisnis TEST diambil via REST (bila kosong → buat produk uji via RPC M2); **tanpa INSERT manual** |
| Basis refactor kartu mengubah angka G8b (bisa dianggap regresi) | Putusan ACC Q1c — dinyatakan §8; CEK7 formula baru dideklarasikan di spec; `v_arus_kas` tidak disentuh (halaman Arus Kas tetap) |
| Chips mempengaruhi rekap/P&L salah batas | P&L = Bulan Ini (month-based); Rekap = pemilih bulan existing; Piutang = saldo live — masing-masing diuji eksak terhadap REST masing-masing |
| Modal ringkas mengubah CEK1 G8b | Update spec di T2 (RED diperbarui); assert absensi 6 pola tetap |
| Pilih Tanggal salah zona | input date native + `rentangChipsWib` golden (WIB eksak; lintas tahun) |
| Flake CI infra #79/#107 | rerun `--failed`; log UTF-16 → UTF-8 via node |
| Roundtrip PowerShell #84/#109 | edit tool saja; cek mojibake baris `+` sebelum commit |
| Sesi membengkak | inti wajib = T4+T5 (chips/P&L/Piutang+Catat Lunas) + T6 kecil; T9/T10 tidak dipotong; bila membengkak → deklarasikan §8 dan minta arah founder |

**Rollback**: `wrangler versions rollback` ke **`f6f30d9e-e05d-4c7e-a6b0-179560716e9a`**
(versi produksi G8b) + revert UI commit(s); DB/jurnal tak tersentuh (forward-only,
tanpa migrasi); pembayaran yang sudah dicatat **tetap** (immutable — pelunasan
nyata justru bagus; order uji tetap sebagai bukti). Tag menunjuk SHA yang
ter-deploy.

**Timeline**: tanpa tanggal (Rule Refresh + L1/L2); merge ≤ 14 Des (soak ≥2
hari); 19 Des = checkpoint stabilisasi.

## 8. Deviasi dari plan (diisi saat berjalan, dengan alasan)

- (pra-isi, **sadar — ACC Q1c**) Refactor basis angka kartu masuk/keluar dari
  Σ `v_arus_kas` (G8b) ke `journal_lines` rentang **WIB eksak** — perubahan
  perilaku yang disengaja; angka default "Bulan Ini" **bisa berbeda** dari G8b
  (baris tanggal UTC vs rentang WIB) — **bukan regresi**; deklarasikan di
  evidence + spec CEK7.
- (pra-isi, **sadar**) CEK1 modal G8b berubah: count `[data-chip-kategori]` = 7
  HANYA saat "Ubah Kategori" dibuka; default ringkas = 1 — spec diperbarui di T2
  (RED diperbarui) sebelum implementasi T6.
- (pra-isi) "Tagih via WA" / "Kirim Pengingat" pada item piutang TIDAK dibuat
  (keputusan pemilih pesanan = 0026); bukan guard absensi (bukan pola
  terlarang), hanya di luar scope.
- (pra-isi) Kartu P&L tetap "(Bulan Ini)" walau chip lain aktif (month-based,
  ACC Q1b) — angka tetap dari `v_pnl_bulan` row bulan WIB berjalan.
- (pra-isi, **N2**) "Jatuh Tempo Hari Ini" **hanya** bila derivable dari
  `orders.due_date` (label/sort sederhana); bila butuh logika pengelompokan
  baru → TIDAK dibuat, tercatat di klasifikasi T1 + tunda **G8d**.
- (pra-isi, **K1 — terverifikasi empiris**) `_post_payment` terakhir = `0013`
  (COD-only completion): pelunasan penuh non-COD saat DIKIRIM → status **tetap
  DIKIRIM**; assert CEK9 mengikuti (T4 + piutang 0 + sisa 0 + DIKIRIM);
  API-CONTRACTS benar; koreksi referensi HARD-RULES §1 (0011→0013) di T11.
- (pra-isi, **fakta DRAFT**) `_post_payment` tidak menolak DRAFT → hazard
  dicatat + probe di smoke; guard UI = CTA hanya saat piutang > 0; perbaikan
  guard DB = BACKLOG migrasi terpisah.

## 9. Hasil produksi (T10, 8 Des)

- Tag **`g8c-production-v1` → `ad42920`** (SEBELUM docs, #75).
- CI `48006515079` (quality + deploy-production + approval) — **nol migrasi**;
  bundle `index-BaIUwJFI.js`; Worker `af062d05-c9a1-4f57-b9f4-760fe11f863b`;
  rollback `f6f30d9e-e05d-4c7e-a6b0-179560716e9a`.
- Smoke produksi (bisnis TEST): **g8c PASS 16,8 dtk** CEK0–CEK10 — chips
  555.000/255.000 (count 8/7), hari 75.000/75.000, tgl 15.000; P&L
  330.000/0/15.000/330.000 + laba bersih 315.000; piutang/UMP 115.000/60.000;
  Catat Lunas T4 50.000 + piutang 0 + status DIKIRIM; guard overpay/kanal;
  DRAFT hazard tercatat · beranda 6,5 dtk · m8-t10 14,4 dtk.
- Staging: PASS 24,2 dtk (bulan 1.167.000/540.000; P&L 860.000/…/371.666) +
  regresi 7,0/16,5; bundle `index-PzZMVymB.js`.
- Angka kanonik: **pgTAP `Files=24, Tests=708` TETAP** · **Vitest `393→400`**
  (+7; LESSONS #111).

## 10. Review (/ecc-review, 8 Des) — verdict: **MERGE**

Bukti: `docs/evidence/g8c/review.json` (CEK1–CEK10, 10 pass, 4 temuan
non-blokir). Locked-area **nol**; `record_payment` DIPANGGIL (bukan disalin);
jurnal/RLS utuh; secret-scan bersih; RED terbukti (smoke + Vitest); N1/N2
teruji; guard absensi 4 pola 0 bocor staging+produksi; tag sebelum docs (#75).

Temuan: F1 HARD-RULES §1 menunjuk 0011 (usang) → **0013** (dikoreksi T11);
F2 PGRST108 `!inner` di select → `accounts(kode)` + filter klien;
F3 strict-mode `exact` + settle async (`expect.poll`); F4 **hazard** DRAFT
diterima `_post_payment` 0013 → guard = migrasi cycle terpisah (BACKLOG).

## 11. BACKLOG (temuan sesi ini yang di luar scope)

- **0026 (cycle berikutnya)**: layar "Catat Uang Masuk" (`f6f855fa`/230.399 —
  arsip re-paritas T0) + putusan founder yang TERCATAT (eksekusi di 0026):
  pelunasan = pemilih pesanan → `record_payment`; "Tambah Modal" = kejadian T13
  → 3-3010; "Lain-lain" = akun baru 4-4030 + edit `v_pnl_bulan`; **SSoT v2.4**.
- **0027**: view saldo per akun (hero "Total Saldo Operasional Tercatat" +
  "Saldo: Rp…" kartu sumber + kalimat dampak).
- **0028**: bukti struk/foto pengeluaran (bucket privat + RLS + signed URL).
- **Track B**: REVOKE `bank_accounts` (celah #89); perbaikan `v_rekap_harian`/
  `v_arus_kas` ke WIB (forward-only); kuota AI display (RPC); gateway langganan
  (ADR-6); template OTP custom produksi; R2 backup.
- **Catatan/keterangan pengeluaran** = **0025** (kolom `journal_entries.keterangan`
  + param `post_journal`) — PREP boleh disusun paralel (docs-only), eksekusi DB
  serial + gate masing-masing.
- Tombol "Batalkan pengeluaran" UI (RPC reversi sudah ada) — kandidat G8c sisa
  bila diminta.
- **Hazard guard transisi `_post_payment`** (temuan T2 G8c): DRAFT tidak
  ditolak (hanya SELESAI/BATAL) → `record_payment` bisa memposting T1 pada order
  DRAFT; perbaikan = migrasi guard (cycle terpisah), **bukan G8c**.
- **Koreksi docs** (T11): referensi `sop/HARD-RULES.md` §1 "`_post_payment` terakhir
  di 0011:303" **usang** — sumber aktual `0013_m4_cod_only_completion.sql`
  (COD-only completion). `docs/API-CONTRACTS.md` sudah benar (tidak diubah).
