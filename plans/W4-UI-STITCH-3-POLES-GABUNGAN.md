# W4-UI-STITCH-3-POLES-GABUNGAN — Poles delta katalog+pelacakan (sisa) + poles gabungan beranda/produk_stok/pengaturan

> dibuat 7 Des 2026 · status: **SELESAI — PRODUKSI 7 Des (tag
> `ui-stitch-3-production-v1` → `eb8044e`)** · cycle gabungan
> (putusan Rule Refresh: "kalau delta kecil, gabungkan ke satu cycle") · SSoT visual =
> project aktif `9722280792257201400` (re-baseline in-place 7 Des, delta-map
> `docs/evidence/ui-stitch-rebaseline/`) · SSoT fungsional = blueprint v2.2 ·
> **murni presentasi, nol DB, tanpa dependensi baru** · freeze fitur berlaku (bugfix/poles saja).

## 1. Tujuan sesi

Memoles sisa delta 5 layar seller inti + menuntaskan sisa delta 2 layar publik
terhadap **desain Stitch terbaru** (hasil re-baseline):

- Layar gabungan (4 route): `home.tsx` (Beranda) · `products.tsx` + `product-form.tsx`
  (Produk & Stok) · `settings.tsx` (Pengaturan) · `reports-daily.tsx` (Keuangan →
  `keuangan_sederhana`) — sesuai urutan ruling UI-STITCH (beranda → produk_stok →
  pengaturan).
- Layar publik sisa delta: `katalog-toko.tsx` + `transaction.tsx` (audit delta ulang
  vs desain baru; poles kecil yang masih beda; guard S5/S6/S7/S16 **makna tidak boleh
  berubah**).

**Kondisi staging setelah sesi**: 6 layar + sisa 2 layar publik tampil sesuai desain
baru (minus elemen terlarang: rating/ETA/badge tanpa sumber data), smoke regressing
semua hijau (order-stitch 15 CEK + G2 beranda + katalog 22 CEK + S1–S20 + 4 suite
m8), **nol DB**, Vitest **372 tetap**, pgTAP **678 tetap**, bundle baru terdeploy CI.

## 2. Konteks yang dibaca

[x] AGENTS.md (Rule Refresh + status)  [x] sop/HARD-RULES.md  [x] LESSONS #50–#104
[x] docs/STITCH-DESIGN.md (project aktif + divergensi)  [x]
docs/evidence/ui-stitch-rebaseline/delta-map.json  [x] plans/TEMPLATE-PLAN.md  [x]
sop/SWARM-DISCIPLINE.md  [x] docs/UI-UX.md §4 (beranda/produk/pengaturan)  [x]
rules/00 §12–§14  [x] skills (ecc-core)  [ ] DATA-MODEL/API-CONTRACTS/ACCOUNTING —
n/a (nol DB/RPC).

## 3. Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 1 | **Audit delta per layar (read-only)**: `code.html` desain baru vs impl per layar (home, products, product-form, settings, reports-daily, orders/orders-detail/keuangan bila relevan, katalog-toko, transaction); klasifikasi POLES/GAP/FITUR-BARU/TOLAK; tabel delta ke plan §8 + evidence; BEFORE capture desktop+HP (skrip `capture-katalog-pelacakan.mjs` diperluas jadi `capture-stitch-screens.mjs` parametris) | riset/evidence | `plans/...` §8, `docs/evidence/ui-stitch-3/before/` | [x] |
| 2 | **Poles Beranda** (`home.tsx`): layout sesuai `beranda_operasional/code.html` baru (header app baru: nama usaha + chip "Buka" boleh — data dari businesses/pengaturan; **tanpa** badge notifikasi berangka); kartu hero gradasi (pengecualian §2); Perlu Ditangani/Aktivitas tetap (logika `beranda.ts` tidak berubah) | UI | `apps/web/src/routes/home.tsx` | [x] |
| 3 | **Poles Produk & Stok** (`products.tsx` + `product-form.tsx`): layout daftar + form sesuai `produk_stok/code.html`; tanpa perubahan RPC | UI | `apps/web/src/routes/products.tsx`, `product-form.tsx` | [x] |
| 4 | **Poles Pengaturan** (`settings.tsx`): sesi/menyusun ulang seksi tanpa memindahkan data; label tidak berubah (smoke m8-t10/katalog CEK1 tergantung) | UI | `apps/web/src/routes/settings.tsx` | [x] |
| 5 | **Poles Keuangan** (`reports-daily.tsx`): komposisi kartu sesuai `keuangan_sederhana/code.html`; angka dari view existing (nol query baru) | UI | `apps/web/src/routes/reports-daily.tsx` | [x] |
| 6 | **Poles sisa delta katalog+pelacakan** (dari tabel §8; guard S5/S6/S7/S16 makna tetap) | UI | `katalog-toko.tsx`, `transaction.tsx` | [x] |
| 7 | `pnpm lint` + typecheck + `test` (**372 tetap**) + `build` + `check:mojibake`; commit → CI staging hijau | ops | — | [x] |
| 8 | **Smoke regresi lengkap vs staging**: order-stitch 15 CEK + G2 beranda smoke + katalog 22 CEK + S1–S20 + 4 suite m8 (sekuenrial `--workers=1` bila menulis fixture) + smoke baru bila layar keuangan/beranda butuh (opsional, guard absensi) | test | `tests/*` | [x] |
| 9 | Evidence + docs: `retest-results.json` kanonik (#101) + BEFORE/AFTER + verify-manual-founder checklist | docs | `docs/evidence/ui-stitch-3/` | [x] |
| 10 | **ACC promosi produksi** (lapor ringkas dulu) → `production.yml` + approval → smoke produksi regresi ringkas → **tag SEBELUM docs (#75)** → laporan/AGENTS/LESSONS | ops/docs | — | [x] |

**Cut order**: kalau waktu kurang → drop Poles Keuangan (5) → Poles Pengaturan (4)
duluan; layar publik katalog+pelacakan sisa (6) diprioritaskan di atas semua karena
pendaratan pembeli pilot.

## 4. Golden test matrix (ditetapkan di fase PLAN)

> Putusan mengikuti Rule Refresh Q3: **Vitest 372 tetap — tanpa unit baru** kecuali
> poles memunculkan helper logic baru → berhenti, tanya founder. Guard = smoke
> regresi (pola Modul 1/2); RED probe desain = arsip kutipan (bukti bahaya).

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof | File |
|---|---|---|---|---|---|
| 1 | Regresi order-stitch | LESSONS #99 + smoke existing | 15/15 CEK tetap hijau | n/a — regresi | `tests/order-stitch-smoke.spec.ts` |
| 2 | Regresi beranda | docs G2 (#94) + smoke existing | smoke beranda tetap hijau; kartu hero tanpa klaim karangan | n/a — regresi | smoke beranda existing |
| 3 | Regresi katalog 22 CEK + S1–S20 | Slice B + putusan B/C | katalog + pelacakan tetap hijau; guard S5/S6/S7/S16 makna tetap (tanpa angka stok/rating/keranjang/ETA) | n/a — regresi (basis: `red-desain-probe.txt` UI-STITCH-2 + delta-map) | `tests/katalog-smoke.spec.ts`, `tests/katalog-pelacakan-smoke.spec.ts` |
| 4 | Regresi m8 ×4 | LESSONS #74–#83 | 4 suite hijau (sekuenrial `--workers=1` — LESSONS #103) | n/a — regresi | `tests/m8-*.spec.ts` |
| 5 | Guard absensi badge notifikasi (baru, opsional) | STITCH-DESIGN divergensi re-baseline ("badge angka = karangan") | beranda TIDAK memuat badge angka notifikasi; kutipan desain diarsip | probe desain (kutipan code.html beranda) | smoke beranda existing diperluas |
| 6 | Mojibake guard | LESSONS #84/#87/#90 + #101 | `check:mojibake` hijau; evidence kanonik format README | guard permanen CI (RED historis #86) | CI quality |

**Test pendukung**: nol DB → tidak ada test negatif RLS baru; boundary yang tetap
dijaga: masking PII (S15), no-store (S10a/S20), teks WA (S8/S17) tidak berubah.

## 5. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Suci — docs keputusan + smoke | model utama | `AGENTS.md`, `docs/ROADMAP.md`, `tests/*` (hanya penebalan guard), evidence JSON | serial | CI hijau |
| Aman — UI poles | model utama | `home.tsx`, `products.tsx`, `product-form.tsx`, `settings.tsx`, `reports-daily.tsx`, `katalog-toko.tsx`, `transaction.tsx` | serial per layar (1 penulis) | Task 1 audit dulu; CI |
| Aman — evidence/capture | model utama | `docs/evidence/ui-stitch-3/`, `scripts/capture-stitch-screens.mjs` | paralel | — |

**Nol lane**: migrasi/RPC/jurnal/RLS/logika uang. G8/G6 → **TIDAK dibuka** (verifikasi
7 Des: COA BEBAN + template T9 ada di engine `post_journal`, tetapi BELUM ada
RPC/endpoint/UI pengeluaran → catat ROADMAP pascalaunch per syarat founder).

## 6. Definition of Done

- [ ] pgTAP **`Files=23, Tests=678` tetap** (dari log CI) · Vitest **372 tetap** (atau dijelaskan di LESSONS bila berubah)
- [ ] lint/typecheck/build/mojibake hijau; delta KB bundle dicatat; nol dependensi baru
- [ ] Smoke regresi lengkap hijau staging + produksi (pasca-ACC); guard S5/S6/S7/S16 di kedua domain
- [ ] Verify manual HP founder ≤24 jam (checklist 2 layar + 4 layar seller)
- [ ] `/ecc-review` + `/ecc-laporan`; evidence kanonik + provenance (CI, bundle, Worker ID, rollback `b204f5e5-…`, tag #75)
- [ ] Status AGENTS + LESSONS diperbarui (angka kanonik dari log CI)

## 7. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Desain baru berubah signifikan (delta besar tak terduga di audit Task 1) | klasifikasi per elemen; elemen GAP-LOGIC/FITUR-BARU = stop condition, tanya founder |
| Label UI berubah merusak smoke legacy (pola m8-t10 drift) | **label/tokopria teks yang dites smoke TIDAK diubah** (Identitas toko, Rekening pembayaran, CTA WA, lane) — hanya layout/sekitar |
| Race paralel fixture (#103) | suite fixture-writer jalan sekuenrial `--workers=1` |
| WAF/HP smoke (#96/#97) | dua-mode + bukti lintas jalur + cek founder incognito |
| Mojibake roundtrip (#84/#87/#90) | edit/write tool + node check sebelum commit |
| Soak rule | merge ke main setelah 14 Des tanpa soak ≥2 hari = paska-launch — target merge cycle ini **sebelum 14 Des** |

**Rollback**: revert commit UI; bila sudah produksi → `wrangler versions rollback` ke
`b204f5e5-…` (baseline Modul 2); nol DB.

## 8. Deviasi dari plan (diisi saat berjalan, dengan alasan)

- (runtime Task 1, 7 Des) **Audit delta**: delta tiap layar KECIL (header/pulse/kartu/
  tab) — layar sudah dekat desain dari cycle sebelumnya. Elemen desain baru yang
  TIDAK diimplementasi (di luar scope/karangan): chip "Jadwal Jasa" + order kerja
  (Work Mode §5.2 backlog), "Catat Kas" (G8 paska-launch), badge notifikasi berangka
  (tanpa sumber data), menu mode operasional di Pengaturan (Work Mode = backlog),
  quick +/- stok di kartu produk (butuh alur stok baru = GAP-logic backlog).
- (runtime Task 5) Tab laporan = navigasi link ke 4 route existing (nol query baru;
  saldo/ringkasan laba di desain butuh query baru → tidak diambil).
- (runtime Task 6) Katalog+pelacakan: impl sudah selaras desain baru (nol perubahan);
  guard S5/S6/S7/S16 dipertahankan.
- (runtime) Test label smoke aman: "Identitas toko", "Rekening pembayaran", CTA WA,
  4 lane, "Penjualan Hari Ini" tidak diubah.

## 9. Hasil produksi (Task 10, 7 Des)

- Tag `ui-stitch-3-production-v1` → `eb8044e` (SEBELUM docs, #75).
- CI `47750960667` (quality + deploy-production + approval); bundle
  `index-s7Yt-j16.js`; Worker `9403355a-fd09-45de-9957-126e8fa4cc66`; rollback
  `b204f5e5-…`; migrasi "up to date" (nol DB).
- Smoke produksi: **S1–S20 PASS 15,4 dtk** · katalog 22 CEK PASS 17,4 dtk ·
  beranda PASS 5,9 dtk · order-stitch **15/15 PASS 15,2 dtk**.
- Temuan produksi: order-stitch O7c gagal 2× karena **fixture produksi DRAFT**
  (seller detail menampilkan CTA konfirmasi, bukan stepper) — bukan regresi kode;
  fixture dimajukan via RPC `confirm_order` + `record_payment` DP (kanal
  `MANUAL` — `TRANSFER` tidak valid, 22023) → PASS. Pelajaran: suite yang bergantung
  status order wajib diberi fixture status yang sesuai (catat LESSONS #105).
- Open item: verify manual HP founder ≤24 jam (checklist `docs/evidence/ui-stitch-3/verify-manual-founder.md`).

## 10. BACKLOG (di luar scope)

- **G8 Catat uang keluar (+G6 dampak)**: verifikasi 7 Des = engine `post_journal`
  mendukung T9 + COA BEBAN live, tetapi BELUM ada RPC/endpoint/UI → **paska-launch**,
  cycle ber-DB butuh ACC terpisah (putusan founder Rule Refresh item 5). Butuh desain
  `catat_uang_keluar/code.html` (unchanged, tersedia).
- Keranjang (kandidat amendemen v2.3 — TERKUNCI), search/chips, Estimasi Tiba (C).
- Work Mode ×4 / Onboarding Cepat / Landing v4 / Rating (backlog C — ROADMAP).
- Lanjutan: pengaturan_usaha desain baru (submenu/identitas) bila delta besar → cycle
  terpisah.

## Timeline

Tanpa tanggal (Rule Refresh) — eksekusi penuh setelah ACC; merge ke `main`
sebelum 14 Des agar lolos soak ≥2 hari sebelum launch 19 Des.

## Review (/ecc-review, 7 Des 2026) — verdict: **MERGE**

Bukti lengkap: `docs/evidence/ui-stitch-3/review.json` (CEK1–CEK12, 12 pass, 4
temuan non-blokir). Ruang lingkup = diff sesi `9dc7c6d..5d28063` (19 commit:
UI-STITCH-2 penuh + Rule Refresh/re-baseline + UI-STITCH-3 penuh) — audit
HARD-RULES + rules/00 + domain. Angka kanonik dari log CI `47752077768`:
pgTAP `Files=23, Tests=678` · Vitest 57 files/**372 passed** · lint/typecheck/build
hijau; nol DB → nol deviasi angka.

Temuan (semua non-blokir): **F1** proses — T1–T7 impl ter-bundel satu commit
`bcf7f2e` (dan T4+T5 UI-STITCH-2 di `8060f9d`); isi lengkap (audit §8 + BEFORE)
& CI hijau; catatan: cycle berikutnya kembali satu-task-satu-commit. **F2** —
guard absensi badge (matrix #5, opsional) tidak diambil; smoke beranda existing
+ BEFORE/AFTER cukup. **F3** operasional — fixture produksi DRAFT membuat O7c
gagal 2×, ditangani via RPC existing (confirm_order + record_payment DP kanal
MANUAL) → PASS (LESSONS #105); bukan regresi kode. **F4** dok — heading "## 9"
dobel diperbaiki (§10. BACKLOG).

Locked-area: nol berkas migrations/worker/money.ts/lib/vite.config/wrangler/.env
(grep terbukti); secret-scan skrip + evidence = bersih; tag SEBELUM docs dua-duanya
(#75); produksi `ui-stitch-3-production-v1` → `eb8044e` sah; merge produksi 7 Des
= sebelum 14 Des, lolos soak ≥2 hari sebelum launch 19 Des.
