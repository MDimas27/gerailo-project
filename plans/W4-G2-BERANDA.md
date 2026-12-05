# W4-G2-BERANDA — Beranda seller mengikuti Stitch `beranda_operasional`

> dibuat 3 Des 2026 · status: **PLAN (ACC scope 5/5 founder 3 Des) — EKSEKUSI
> DI BRANCH `feat/g2-beranda`** · ceiling ≤16 Des · main tetap murni untuk
> produksi ① legal; merge branch setelah tag ①. Lane 1 penulis (all-GLM ACC).
> Nol migrasi, nol RPC, nol route baru. Tag pola #75 `g2-beranda-production-v1`.

## 1. Tujuan sesi + kondisi staging setelah sesi

Beranda seller sesuai `design/stitch/beranda_operasional/code.html`: hero
sapaan, pulse hari ini, aksi cepat, "Perlu Ditangani Segera", "Aktivitas
Terkini"; ringkasan bulanan existing dikompres (fungsi tidak hilang). Setelah
sesi (pasca-merge + CI staging): staging menampilkan Beranda baru, semua smoke
hijau (Beranda 5 CEK + G1 18 + katalog 22), Vitest 321 → 337.

## 2. Task berurutan (urutan beku)

| # | Task | File utama | Status |
|---|---|---|---|
| ① | PLAN + golden matrix + RED unit (modul belum ada) | `plans/W4-G2-BERANDA.md`, `apps/web/src/lib/beranda.test.ts` | [ ] |
| ② | RED smoke Beranda terhadap staging baseline (beranda lama) | `tests/beranda-smoke.spec.ts` | [ ] |
| ③ | Implement modul murni `beranda.ts` (bucket, WIB, neto, aktivitas) | `apps/web/src/lib/beranda.ts` | [ ] |
| ④ | Implement hook `usePendapatanHariIni` (query journal_lines WIB) | `apps/web/src/hooks/use-reports.ts` | [ ] |
| ⑤ | Wiring UI `home.tsx` (hero/pulse/aksi/perlu ditangani/aktivitas + kompres ringkasan) | `apps/web/src/routes/home.tsx` | [ ] |
| ⑥ | HIJAU unit + typecheck/lint/build/mojibake (Vitest 338, semua hijau) | — | [x] |
| ⑦ | Commit di branch → CI branch/PR (quality+db-tests) | — | [x] |
| ⑧ | Merge `feat/g2-beranda` → main (SETELAH tag ①) → CI staging → smoke staging 5+18+22 | — | [ ] |
| ⑨ | ACC founder promosi → `production.yml` → smoke produksi → **tag `g2-beranda-production-v1`** sebelum docs | — | [ ] |
| ⑩ | Evidence `docs/evidence/g2-beranda/` + AGENTS/LESSONS/ROADMAP + laporan | — | [ ] |

## 3. Golden test matrix (DIBEKUKAN — angka target)

Target: Vitest **322 → 338** (+16 unit; basis 322 = 321 + guard nomor WA legal di Task ①) · smoke **+5 CEK Beranda** · regresi
G1 **18 CEK** + katalog **22 CEK** hijau.

Definisi bucket KANONIK (dibekukan, diuji persis):
- **Pesanan Masuk (hari ini)** = count order non-BATAL dengan `created_at`
  bertanggal **WIB** = hari ini WIB.
- **Tunggu Bayar** = Σ max(total − sudah_dibayar, 0) untuk order status aktif
  (DRAFT, DIKONFIRMASI, DP_DITERIMA, SIAP_DIKIRIM, DIKIRIM); SELESAI/BATAL
  dikecualikan; kelebihan bayar (sisa < 0) dihitung 0.
- **Perlu Kirim** = count order **lunas** (sudah_dibayar ≥ total) dengan status
  **DIKONFIRMASI atau DP_DITERIMA** (belum ditandai SIAP_DIKIRIM). Termasuk
  `sudah_dibayar > total` (lebih bayar). Status mengikuti mesin kanonik.
- **Perlu Ditangani** (maks 3 tampil; total dihitung): prioritas ① DRAFT (perlu
  konfirmasi) ② `adaLaporanPending` (bukti bayar DILAPORKAN perlu konfirmasi)
  ③ DP_DITERIMA & sisa > 0 (tunggu pelunasan) ④ lunas & status DIKONFIRMASI/
  DP_DITERIMA (tandai siap kirim). Satu order = satu kartu (prioritas teratas).
- **Aktivitas Terkini** (maks 5) = gabungan order baru (`created_at`) dan
  pembayaran (`payments.created_at`), urut terbaru.
- **Penjualan Hari Ini** = Σ (kredit − debit) akun `4-4010`/`4-4020` pada
  `journal_lines` dalam **rentang hari WIB** — rumus identik `v_rekap_harian`
  (satu sumber rumus; uji neto reversi).

**Temuan wajib dicatat:** `v_rekap_harian` mengelompokkan `jl.tanggal::date`
atas `timestamptz` dengan timezone sesi (UTC di Supabase) → "tanggal" view =
tanggal **UTC**, tidak bisa memenuhi "hari ini WIB" eksak untuk transaksi
00:00–07:00 WIB. Tanpa migrasi (ACC ②), implementasi hari-ini memakai query
`journal_lines` dengan batas WIB eksak + rumus akun yang sama dengan view.
Backlog: perbaiki view ke WIB via migrasi forward-only (bukan scope ②).

| Test | Fixture | Assert | RED proof (cara) | File |
|---|---|---|---|---|
| T1 `tanggalWib` beda hari | `2026-12-03T17:30:00Z` | `"2026-12-04"` (00:30 WIB) | modul belum ada | `beranda.test.ts` |
| T2 `tanggalWib` batas | `2026-12-03T16:59:00Z` | `"2026-12-03"` (23:59 WIB) | modul belum ada | sama |
| T3 pesanan masuk WIB | order `created_at 2026-12-03T17:30:00Z`, sekarang `2026-12-04T02:00:00Z` | count=1 | modul belum ada | sama |
| T4 pesanan masuk abaikan BATAL | 1 DRAFT hari ini + 1 BATAL hari ini | count=1 | modul belum ada | sama |
| T5 tunggu bayar | DRAFT total 100rb (0 bayar) + DP_DITERIMA total 200rb (dp 50rb) | 250.000 | modul belum ada | sama |
| T6 tunggu bayar abaikan selesai/batal | SELESAI 100rb sisa 60rb? (selesai harus 0) + BATAL | 0 | modul belum ada | sama |
| T7 tunggu bayar lunas→0 | DIKONFIRMASI total 100rb dibayar 100rb | 0 | modul belum ada | sama |
| T8 perlu kirim == total | DIKONFIRMASI 100rb/100rb | count=1 | modul belum ada | sama |
| T9 perlu kirim > total (lebih bayar) | DP_DITERIMA 100rb/120rb | count=1 | modul belum ada | sama |
| T10 perlu kirim negatif | SIAP_DIKIRIM lunas; DRAFT belum lunas | count=0 | modul belum ada | sama |
| T11 perlu ditangani prioritas+maks | 5 order (DRAFT, laporan, DP sisa, lunas, IDLE) | maks 3 tampil, total=4, prioritas urut | modul belum ada | sama |
| T12 aktivitas terkini gabung+maks | 6 event order+payment campur | 5 terbaru, urut desc | modul belum ada | sama |
| T13 pendapatan neto akun | baris 4-4010 kredit 100rb, 4-4020 kredit 50rb, 5-5010 debit 40rb | 150.000 | modul belum ada | sama |
| T14 pendapatan reversi neto | entri 100rb + reversi −40rb hari sama | 60.000 | modul belum ada | sama |
| T15 rentang hari WIB | now `2026-12-04T10:00:00Z` | mulai `2026-12-03T17:00:00Z`, selesai `2026-12-04T17:00:00Z` | modul belum ada | sama |
| T16 empty state | 0 order | semua 0, `perluDitangani=[]` | modul belum ada | sama |

Smoke `tests/beranda-smoke.spec.ts` (+5 CEK, desktop default / CDP HP via env):

| CEK | Assert | RED proof |
|---|---|---|
| CEK1 hero | teks "Halo," + nama usaha tampil | staging baseline: tanpa hero |
| CEK2 pulse | "Penjualan Hari Ini", "Pesanan Masuk", "Tunggu Bayar", "Perlu Kirim" | staging baseline: tidak ada |
| CEK3 aksi cepat | Smart Paste → `/paste`; Order Manual → `/orders/new`; Cek Stok → `/stock`; TANPA "Catat Kas" | staging baseline: tidak ada |
| CEK4 perlu ditangani | section tampil (kartu ATAU empty state "Tidak ada yang perlu ditangani") + "Lihat semua" → `/orders` bila ada | staging baseline: tidak ada |
| CEK5 aktivitas + ringkasan | "Aktivitas Terkini" + kartu ringkasan bulanan tetap ada + 4 link laporan | staging baseline: tidak ada |

## 4. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Implementasi | 1 penulis (all-GLM ACC) | `lib/beranda.ts`, `lib/beranda.test.ts`, `hooks/use-reports.ts`, `routes/home.tsx`, `tests/beranda-smoke.spec.ts`, `plans/W4-G2-BERANDA.md`, evidence | serial | golden matrix beku |
| Docs | sama | AGENTS/LESSONS/ROADMAP setelah produksi | serial | tag-before-docs #75 |

Tanpa migrasi/RPC/RLS/jurnal-logic → tidak ada penulis DB; angka pembukuan tetap
dari query jurnal (tidak ada penulisan).

## 5. DoD

- [ ] RED unit (modul belum ada) + RED smoke (staging baseline) terbukti.
- [ ] HIJAU: Vitest **337**, typecheck/lint/build/mojibake hijau.
- [ ] Smoke staging 5 CEK Beranda + regresi G1 18 + katalog 22 hijau.
- [ ] CI staging hijau → ACC founder → produksi → smoke → **tag
      `g2-beranda-production-v1` sebelum docs** (pola #75).
- [ ] Evidence `docs/evidence/g2-beranda/` + provenance (bundle, Worker ID,
      rollback) + AGENTS/LESSONS/ROADMAP + LESSONS #92 (store_profiles PK).
- [ ] "Perlu Ditangani" & aktivitas memakai query existing (tanpa fetch tak
      terbatas; limit di query orders yang sudah ada).

## 6. Risiko + mitigasi + rollback

| Risiko | Mitigasi |
|---|---|
| Drift angka hari ini vs laporan (view UTC) | Rumus akun identik view + golden neto reversi; backlog migrasi view WIB |
| Perf: fetch orders penuh untuk beranda | `useOrders` existing (satu query, cache TanStack); tanpa query baru berlebih |
| Ringkasan bulanan hilang | Tetap dirender (kartu kecil) + diuji CEK5 |
| Regresi G1/katalog | Smoke 18 + 22 dijalankan pra-merge & pasca-deploy |
| Rollback | Tag produksi sebelumnya (`legal-pdp-production-v1` / Worker baseline); G2 tanpa migrasi → rollback murni deploy |

## 7. BACKLOG (di luar scope)

- Migrasi forward-only: `v_rekap_harian` berbasis tanggal WIB (`at time zone
  'Asia/Jakarta'`) — perbaikan akar timezone laporan.
- Kolom nama pemilik/usaha untuk sapaan personal (M1 backlog).
- Layar "Catat Kas" (G8) — TOLAK di G2, tetap backlog.
- G3 header konsisten pasca-launch.

## Review penutup (5 Des 2026) — verdict MERGE

- DoD terbukti: task `[x]`, golden test hijau, smoke staging+produksi, evidence.
- Deviasi dicatat: tag/penutup docs dibuat setelah deploy pada fix domain (#75
  dicatat di REVIEW F1); batas Cloudflare pada navigasi HP = lingkungan (ACC
  founder 5 Des), bukan blocker.
- Bukti: `docs/evidence/` terkait + `docs/evidence/domain-app-gerailo/retest-results.json`;
  kanonik pgTAP **Files=22, Tests=658**, Vitest **349**.
