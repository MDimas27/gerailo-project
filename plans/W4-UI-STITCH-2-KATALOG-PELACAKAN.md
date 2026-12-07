# W4-UI-STITCH-2-KATALOG-PELACAKAN — Cycle poles Modul 2 (katalog publik + pelacakan pembeli)

> dibuat 7 Des 2026 · status: **SELESAI — PRODUKSI 7 Des (tag
> `ui-stitch-katalog-pelacakan-production-v1` → `3d09ea2`)** · cycle UI-STITCH Modul 2
> (urutan ACC founder: katalog+pelacakan → beranda → produk_stok → pengaturan) ·
> freeze fitur aktif sampai launch 19 Des — **poles presentasi saja, nol logika baru**.
> 3 putusan gate PREP (7 Des, mengikat): ① keranjang ringan = **B backlog**;
> ② "Estimasi Tiba" = **FITUR-BARU → C, dihilangkan dari poles**; ③ Task 0 restorasi
> LESSONS #99 (docs-only, task pertama) + LESSONS #102.

## 1. Tujuan sesi

Memoles 2 layar publik buyer yang SUDAH live produksi agar sesuai komposisi visual
Stitch — tanpa mengubah data, API, DB, atau alur beli:

- `design/stitch/katalog_produk_publik/{code.html,screen.png}` → `katalog-toko.tsx`
  (`/toko/:slug`, M9 §9, UI-UX §9) — **prioritas** (layar pendaratan pembeli pilot).
- `design/stitch/pelacakan_pesanan_pembeli/{code.html,screen.png}` → `transaction.tsx`
  (`/t/:token`, M8 §8, UI-UX §8).

**Kondisi staging setelah sesi**: kedua halaman buyer tampil sesuai Stitch (minus
elemen terlarang: keranjang B, Estimasi Tiba C, rating, angka stok), bundle baru
terdeploy via CI, suite smoke baru S1–S20 hijau + regresi katalog 22 CEK + 4 suite
m8 hijau, DB/API **nol perubahan**, pgTAP **678 tetap** + Vitest **372 tetap**.

## 2. Konteks yang dibaca

[x] AGENTS.md (status + ruling cycle)  [x] sop/HARD-RULES.md  [x] LESSONS-LEARNED
#50–#101  [x] docs/ROADMAP.md (backlog + urutan)  [x] plans/TEMPLATE-PLAN.md
[x] sop/SWARM-DISCIPLINE.md  [x] skills/m9-catalog/SKILL.md  [x]
skills/m8-transaction/SKILL.md  [x] docs/MODULES/M9-DIGITAL-CATALOG.md  [x]
docs/MODULES/M8-SMART-TRANSACTION-PAGE.md  [x] docs/UI-UX.md §8/§9/§10  [x]
docs/STITCH-DESIGN.md (divergensi mengikat)  [x] rules/00 §12–§14  [x]
docs/evidence/README.md (format kanonik #101)
[ ] docs/DATA-MODEL.md + API-CONTRACTS.md — **tidak dibaca penuh: nol DB/RPC**;
kontrak publik yang di-smoke (`get_public_catalog`, `get_public_order`) sudah
tercakup di docs/MODULES M8/M9 + smoke existing yang dijadikan regresi.
[ ] docs/ACCOUNTING-RULES.md — n/a (tidak menyentuh jurnal/uang-logika).

## 3. Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 0 | **Restorasi LESSONS #99** (8 sub-pelajaran cycle order — sumber: REVIEW.md sesi Modul 1 + status AGENTS + teks lama tertangkap di sesi) + **LESSONS #102** ("entri LESSONS append-only — sebelum commit, grep nomor entri sebelumnya masih utuh") + verifikasi: grep `#99` & `#100` keduanya ada, referensi AGENTS resolve. Commit docs-only, tanpa tag, CI main hijau | docs | `LESSONS-LEARNED.md` | [x] |
| 1 | **Audit delta (read-only)**: bedah `code.html` Stitch vs 2 route impl; klasifikasi tiap delta = POLES / GAP / FITUR-BARU; catat di plan §9 + evidence; **BEFORE capture** desktop+HP; **RED probe desain**: regex "Estimasi"/rating/angka stok/keranjang terhadap `code.html` Stitch → match terbukti (elemen ada di desain, dilarang di impl) | riset/evidence | `plans/...` §9, `docs/evidence/ui-stitch-katalog-pelacakan/before/`, `red-estimasi-probe.txt` | [x] |
| 2 | **Poles katalog** (`katalog-toko.tsx`): layout header toko (logo/fallback inisial, nama, deskripsi), grid 2 kolom HP, chip status TANPA angka, harga promo dicoret (tabular via `money.ts` — format saja), galeri/footer/spacing/typography §2; **tanpa** keranjang/rating/logika baru; CTA WA + teks existing TIDAK diubah (jalur beli = jalur pilot) | UI | `apps/web/src/routes/katalog-toko.tsx` | [x] |
| 3 | **Poles pelacakan** (`transaction.tsx`): stepper 5 tahap `tahapanBuyer`, kartu rekening + salin/toast, panel DP, kartu pengiriman (kurir/resi), masking, CTA WA, footer/badge; **tanpa "Estimasi Tiba"**; tanpa logika baru | UI | `apps/web/src/routes/transaction.tsx` | [x] |
| 4 | `pnpm lint` + `typecheck` + `test` (**372 tetap**) + `build` (catat delta KB, nol dependensi baru) + `check:mojibake`; commit → push → **CI staging hijau** | ops | — | [x] |
| 5 | **Smoke baru** `tests/katalog-pelacakan-smoke.spec.ts` S1–S20 (tabel §4) HIJAU vs staging (data uji TEST saja) + **regresi**: katalog 22 CEK + 4 suite m8 + format teks WA single-item tidak berubah; flake → re-run 1×, catat, jangan rombak selector | test/ops | `tests/katalog-pelacakan-smoke.spec.ts` | [x] |
| 6 | **Evidence + docs**: `retest-results.json` format kanonik README (`stamp`/`shotDir`/`results[]` — LESSONS #101) sejak task pertama; AFTER capture; **ROADMAP**: entri backlog keranjang (B) + rancangan golden test lengkap (tambah/hapus, total BIGINT via money.ts tanpa `Number()`, format 1 teks WA kompatibel M3, boundary chip Habis) agar implementasi paska-launch RED-first | docs | `docs/evidence/ui-stitch-katalog-pelacakan/`, `docs/ROADMAP.md` | [x] |
| 7 | **ACC promosi produksi** → `gh workflow run production.yml --ref main` + approval founder → smoke produksi (suite baru + regresi ringkas) — bila WAF menahan HP: dua-mode desktop + bukti lintas jalur + cek manual founder incognito | ops | — | [x] |
| 8 | **Tag `ui-stitch-katalog-pelacakan-production-v1` SEBELUM docs** (#75) → `/ecc-review` → `/ecc-laporan` (AGENTS/LESSONS/REVIEW/ROADMAP, plan SELESAI) | docs | `plans/...`, AGENTS, REVIEW | [x] |

**Cut order (putusan gate)**: kalau waktu kurang → **drop Task 3 (poles pelacakan)
duluan**; katalog = layar pendaratan pembeli pilot, prioritas. Timeline: eksekusi
9–12 Des, buffer 13–15, hard drop 16 Des.

## 4. Golden test matrix (ditetapkan di fase PLAN)

> Putusan gate Q3: **Vitest 372 tetap, tanpa unit baru** — semua guard di bawah =
> smoke guard regresi (pola Modul 1), TANPA RED unit test. RED proof berbentuk
> **probe desain**: regex dijalankan terhadap `design/stitch/*/code.html` yang
> memuat elemen terlarang → match terbukti sebelum guard dipasang (bukti guard
> logic benar), + screenshot BEFORE. Jika poles memunculkan helper logic yang
> benar-benar baru → **berhenti, ajukan ke founder** (putusan gate).

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| 1 | S-P6 guard "Estimasi" | `design/stitch/pelacakan_pesanan_pembeli/code.html:72–78` ("Estimasi Tiba di Alamat") + putusan gate C | body `/t/:token` TIDAK mengandung `Estimasi` / tanggal karangan | probe regex ke `code.html` → **match** (elemen ada di desain, dilarang di impl) → `red-estimasi-probe.txt` | `tests/katalog-pelacakan-smoke.spec.ts` |
| 2 | S-K4 guard angka stok | rules/00 §14 + docs/MODULES/M9 ("TANPA angka stok") + STITCH-DESIGN divergensi | grid `/toko/:slug` TIDAK mengandung `/\d+\s*(pcs|unit|buah)/` | probe regex ke `code.html` katalog Stitch (desain memuat angka stok) → match | idem |
| 3 | S-K5 guard rating | STITCH-DESIGN ("Rating TOLAK") + UI-UX §9.2 | `/toko/:slug` TIDAK mengandung pola rating/`terjual \d+` | grep `code.html` + impl lama saat Task 1; hasil jujur dicatat (bila desain juga tanpa rating → RED proof = klaim divergensi terverifikasi grep) | idem |
| 4 | S-K6 guard keranjang | putusan gate B + `code.html:285–391` (`cartItemSummary`) | `/toko/:slug` TIDAK mengandung `Item dipilih` | probe regex ke `code.html` → match (cart ada di desain, putusan B) | idem |
| 5 | S-K7 regresi teks WA single-item | UI-UX §9.2 (teks terstruktur produk/varian) + katalog smoke CEK5 | href `wa.me` memuat format teks sama (regex kanonik) — **jalur beli existing tidak berubah** | n/a — regresi (suite baru + 22 CEK existing tetap hijau) | idem + `tests/katalog-smoke.spec.ts` |
| 6 | S-P5 regresi masking PII | rules/00 §13 | `/t/:token` tanpa telepon penuh/alamat penuh (regex `08\d{7,}` dkk.) | n/a — regresi (m8 suites existing) | idem + `tests/m8-*.spec.ts` |
| 7 | S-P1 regresi stepper | LESSONS #80 (`tahapanBuyer` 5 tahap) | stepper render sesuai status order uji | n/a — regresi | idem |
| 8 | S-P10/S-K10 regresi no-store + og | rules/00 §13/§14 + Slice B | `/t/*`,`/toko/*` no-store; og:image 200 | n/a — regresi | idem |

**Test pendukung**: negatif RLS n/a di cycle ini (nol DB) — tapi CEK6 existing
(anon 401/403, tanpa HPP) + CEK9 (`katalog_aktif=false` → 404) + CEK7 (404 parity)
tetap dijalankan sebagai regresi. Edge yang dijaga: produk nonaktif tak tampil
(CEK4), sisa DP/jatuh tempo tampil hanya bila ada (P3 kondisional), kartu "Lacak
paket" hanya bila kurir+resi terisi (#80).

### 4b. Enumerasi suite baru S1–S20 (kondisi ACC PREP: tabel CEK eksplisit per layar)

Berkas baru `tests/katalog-pelacakan-smoke.spec.ts` — **terpisah, tidak fork/timpa
22 CEK katalog existing**; keduanya dijalankan. Data uji = business/order TEST saja.

**Layar katalog `/toko/:slug` (S1–S10):**

| CEK | Assert | Jenis |
|---|---|---|
| S1 | bundle staging = hash CI (`SMOKE_EXPECT_BUNDLE`) | regresi |
| S2 | header toko: logo/fallback inisial + nama + deskripsi | poles |
| S3 | grid 2 kolom HP + foto lazy (screenshot) | poles |
| S4 | harga promo: harga lama dicoret + nominal tabular benar (format `money.ts`) | poles |
| S5 | grid TANPA angka stok (`/\d+\s*(pcs|unit|buah)/` ditolak) | guard |
| S6 | TANPA rating / "terjual N" | guard |
| S7 | TANPA keranjang ("Item dipilih") — putusan B | guard |
| S8 | tombol "Pesan via WhatsApp" + teks WA single-item tidak berubah (regex kanonik) | regresi jalur beli |
| S9 | footer "Katalog diterbitkan melalui Gerailo." + kontak | regresi |
| S10 | header no-store + og:image 200 (preview WA tidak rusak) | regresi |

**Layar pelacakan `/t/:token` (S11–S20):**

| CEK | Assert | Jenis |
|---|---|---|
| S11 | stepper 5 tahap `tahapanBuyer` sesuai status order uji | regresi #80 |
| S12 | kartu rekening + tombol salin + toast | poles |
| S13 | panel DP (total/DP dibayar/sisa/jatuh tempo) hanya bila ada sisa | kondisional |
| S14 | kartu pengiriman kurir+resi (link tracking) bila terisi; "Lacak paket" hanya bila resi | regresi #80 |
| S15 | masking PII: tanpa telepon penuh/alamat penuh (regex) | guard |
| S16 | TANPA "Estimasi"/tanggal karangan — putusan C | guard |
| S17 | CTA WA "Konfirmasi via WhatsApp" + teks template tidak berubah | regresi |
| S18 | footer + badge "aman · tanpa login" | poles |
| S19 | tombol cetak/PDF masih ada | regresi P1 sisa |
| S20 | no-store `/t/*` (token = capability, tidak boleh cache) | regresi rules/00 §13 |

Catatan eksekusi (klarifikasi ACC PLAN): RED probe desain = **arsip kutipan bukti**
dari `code.html` Stitch (nomor baris "Estimasi Tiba", angka stok, rating, bottom bar
keranjang) di `docs/evidence/ui-stitch-katalog-pelacakan/red-desain-probe.txt` —
bukan test yang gagal (Q3: Vitest 372 tetap). SW cache = prosedur verifikasi
(hard refresh/incognito), **bukan perubahan kode SW** (logika baru = stop condition).
Tag Task 8 = `ui-stitch-katalog-pelacakan-production-v1`; bila poles pelacakan
ter-cut → menyusut `ui-stitch-katalog-production-v1`. Checklist verify manual HP
founder 2 layar masuk evidence (pola `verify-manual-founder.md` Modul 1).

## 5. Lane & kepemilikan berkas

> Sesi single-agent; lane tetap dideklarasikan (SWARM-DISCIPLINE). Migrasi/RPC/
> jurnal/RLS/logika uang: **tidak ada lane-nya di cycle ini** (nol DB — putusan gate Q2).

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Suci — docs keputusan + smoke baru | model utama | `LESSONS-LEARNED.md`, `AGENTS.md`, `docs/ROADMAP.md`, `tests/katalog-pelacakan-smoke.spec.ts` | serial | CI hijau per task |
| Aman — UI poles | model utama | `katalog-toko.tsx` (Task 2) lalu `transaction.tsx` (Task 3) | serial (2 berkas terpisah; boleh paralel bila ada worker kedua) | Task 1 audit dulu; CI |
| Aman — evidence/capture | model utama | `docs/evidence/ui-stitch-katalog-pelacakan/`, `scripts/capture-*.mjs` (adaptasi dari `scripts/capture-order-screens.mjs`) | paralel dengan UI | — |

Klausul Q2: bila poles ternyata butuh kolom data → **hanya SELECT read-only pada
tabel yang SUDAH di-join** (`products`, `store_profiles`, `customers`, `bank_accounts`,
`payment_qris`); selain itu berhenti + ajukan ke founder.

## 6. Definition of Done

- [ ] pgTAP **`Files=23, Tests=678` tetap** (nol DB; dibaca dari log CI, LESSONS #101) · Vitest **372 tetap** (tanpa unit baru — putusan gate)
- [ ] `pnpm lint` 0 error + `typecheck` + `build` + `check:mojibake` hijau; delta ukuran bundle dicatat (nol dependensi baru)
- [ ] Smoke: suite baru S1–S20 hijau **staging** + **produksi** (pasca-ACC) + regresi katalog 22 CEK + 4 suite m8 + format teks WA tidak berubah
- [ ] Verify manual HP founder ≤24 jam (katalog → WA → Smart Paste; buka link `/t/:token`) → evidence
- [ ] Review MERGE (rules 00–03 + HARD-RULES); `/ecc-review` + `/ecc-laporan`
- [ ] Evidence `docs/evidence/ui-stitch-katalog-pelacakan/` format kanonik (#101) + mask PII (data uji TEST saja) + provenance lengkap (CI run, commit, bundle `index-*.js`, Worker Version ID, rollback, tag)
- [ ] Tag `ui-stitch-katalog-pelacakan-production-v1` SEBELUM docs (#75); status AGENTS + LESSONS diperbarui; Task 0 terverifikasi (#99 + #100 utuh, referensi AGENTS resolve)

## 7. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Bocor PII di evidence (halaman publik ber-token) | hanya data uji `TEST-UI`; mask telepon/rekening; guard regex S-P5 (gate Q4a) |
| WAF/HP smoke gagal (#96/#97) | smoke dua-mode (desktop + CDP HP), jeda antar-suite, bukti lintas jalur, cek manual founder incognito |
| Flake 22 CEK existing | re-run 1×, catat di evidence, **jangan rombak selector** saat freeze (gate Q5) |
| SW cache lama menyajikan bundle lama (#96) | unregister SW + clear Cache Storage sebelum smoke (#40) |
| Sesi expired tengah run (#77/#92) | refresh sesi + `SMOKE_SESSION_JSON` fresh sebelum run |
| Mojibake/BOM (#84/#87/#90 — kambuh 3×) | edit/write tool saja; node check BOM+pola sebelum commit; evidence format kanonik #101 sejak awal |
| Scope creep dari elemen Stitch | **stop condition**: elemen butuh backend/enum/FITUR-BARU = berhenti, tanya founder |
| Beban JS katalog naik (gate Q5 ii) | nol dependensi baru; catat delta KB bundle; naik >5% → laporkan ke founder |
| Menyentuh CTA "Tanya via WA" salah (gate Q5 i) | teks/href WA existing TIDAK diubah; hanya layout sekitar; guard S-K7 |
| Menggeser launch 19 Des | cut order pelacakan duluan; buffer 13–15; hard drop 16 Des |

**Rollback**: nol DB → revert commit UI (git revert); bila sudah di produksi →
`wrangler versions rollback` ke baseline brand `b346d007-9637-43aa-acfd-56ecc273aa82`;
DB forward-only n/a.

## 8. Deviasi dari plan (diisi saat berjalan, dengan alasan)

- (pra-isi, putusan gate 7 Des) Keranjang ringan katalog = **B backlog** — logika baru
  melanggar freeze; "BOLEH Fase 1" di dokumen desain tidak menaikkan freeze founder;
  pilot tidak bergantung padanya; rancangan golden test disimpan di ROADMAP (Task 6).
- (pra-isi) "Estimasi Tiba" = **FITUR-BARU → C** — tidak ada sumber data ETA (fabrikasi
  = pelanggaran prinsip yang sama dgn larangan % karangan); dihilangkan dari poles;
  guard smoke S-P6; backlog butuh keputusan sumber data.
- (pra-isi) Task 0 restorasi #99 docs-only + LESSONS #102 (append-only).
- (runtime) **Grid 2 kolom dipertahankan** (UI-UX §9.2) meski Stitch katalog memakai
  list 1 kolom — docs fungsional menang; komposisi kartu (strip chip+CTA) diadopsi.
- (runtime) **og:image kondisional**: fixture tanpa logo/foto → lingkup hanya
  og:type/title/description/url. S10b menguji preview WA (title+url); og:image
  otomatis ada bila store punya logo/foto (perilaku Slice B, tidak diubah).
- (runtime) Fixture staging diperkaya **setelah** capture BEFORE (kontak + rekening +
  deskripsi) agar S2/S8/S12 bisa diuji; BEFORE tetap jujur menampilkan fallback
  "Hubungi toko". Dicatat di `retest-results.json` (`catatan_fixture`).
- (runtime) **m8-t10-smoke drift** (pre-existing): spec memakai label lama
  "Profil toko"/"Simpan profil toko" yang diganti Slice A (`9b4c92e`, 2 Des) menjadi
  "Identitas toko"/"Simpan identitas toko". settings.tsx TIDAK disentuh cycle ini
  (diff kosong) — **spec-only fix** 5+2 label; suite m8-t10 kembali hijau 16,6 dtk.
  Rekening fixture dikonsolidasi satu baris `777888999` (strict-mode dua tombol).
- (runtime) S13/S14 = asersi **kondisional** (DRAFT tanpa DP/pengiriman: panel DP &
  kartu pengiriman TIDAK tampil — tidak ada data karangan); jalur positif DP+resi
  tetap diuji regresi m8 (m8-smoke/m8-p1/m8-sisa).
- (produksi, Task 7) 4 suite m8 dijalankan **paralel** (default workers) → race
  fixture antar-suite (t10 mengubah `store_profiles.nama_toko` saat m8-smoke
  assert) — **bukan bug app**; m8-smoke re-run sekuenzial `--workers=1` PASS.
  Pelajaran: suite yang menulis fixture = jalan sekuenrial. Nama toko TEST
  dipulihkan via PATCH owner.

## 10. Hasil produksi (Task 7–8, 7 Des)

- Tag `ui-stitch-katalog-pelacakan-production-v1` → `3d09ea2` (SEBELUM docs, #75).
- CI `47738367076` (quality + deploy-production + approval founder); bundle
  `index-CjgeRekk.js`; Worker `b204f5e5-9d0e-4133-9c9f-8b3e45b5f578`; rollback
  `b346d007-…`; migrasi "up to date" (nol DB).
- Smoke produksi (`docs/evidence/ui-stitch-katalog-pelacakan/produksi/`):
  **S1–S20 PASS 10,2 dtk** (S1b bundle = CI) · katalog 22 CEK PASS 17,9 dtk ·
  m8 PASS 10,7 dtk · m8-p1/m8-sisa/m8-t10 PASS (paralel). Guard S5/S6/S7/S16
  terbukti di domain produksi.
- Open item: verify manual HP founder ≤24 jam (checklist tersedia).

## 9. BACKLOG (di luar scope)

- **B**: keranjang ringan katalog (rancangan golden test tersimpan di ROADMAP —
  implementasi paska-launch RED-first).
- **C**: "Estimasi Tiba" pelacakan (butuh keputusan sumber data: input manual seller
  vs API kurir; kemungkinan migrasi) — antre paska-launch.
- Carry-over: splash iOS matrix; ikon dark/tinted iOS 18; export vektor MCP;
  iOS homescreen 1a founder-manual (open item terpisah, tidak memblokir Modul 2);
  F2/F3 quickwins; perf bundle chunking.

## Review (/ecc-review, 7 Des 2026) — verdict: **MERGE** (direview bersama sesi)

Audit penuh sesi (UI-STITCH-2 + re-baseline + UI-STITCH-3) ada di
`plans/W4-UI-STITCH-3-POLES-GABUNGAN.md` § Review + `docs/evidence/ui-stitch-3/review.json`
(CEK1–CEK12). Relevan Modul 2: guard S5/S6/S7/S16 terbukti makna tetap di kedua
cycle (S-suite PASS staging + produksi); fix m8-t10 = spec-only (drift label ke
label UI aktual "Identitas toko", invarian utuh); produksi `3d09ea2` sah
(tag SEBELUM docs #75); temuan non-blokir F1 (T4+T5 bundel satu commit `8060f9d`).

