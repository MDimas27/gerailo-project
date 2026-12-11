# W4-G8H-FIDELITY — Poles Fidelity Part-Level 3 Halaman (G8h)

> `plans/W4-G8H-FIDELITY.md` · dibuat oleh `/ecc-plan` pada 11 Des 2026 · status:
> **GATE PLAN: ACC (founder + arsitek 11 Des, 5 pengikat) — DIKUNCI, EKSEKUSI DIMULAI** ·
> GATE PREP **ACC founder 11 Des** (dengan koreksi N1 + 6 pengikat eksekusi) ·
> label commit `g8h: T<n>` · **biaya: 8 commit** (T1 · T2a · T2b · T3 · T4 · T5 ·
> T6 · T7) · **nol DB/RPC/migrasi**.

## Tujuan sesi

Membawa **3 halaman yang sudah lolos sweep token G8f-2** (Detail Order &
Pembayaran, Tab Piutang & UMP, Tab Rekap Harian) dari "token benar" menjadi
**struktur/part yang setara desain Stitch** — 18 part eksak (D1–D9, P1–P5,
R1–R4), murni UI/kelas + helper tampilan + unit test. Setelah sesi: staging
memuat 3 halaman dengan kartu/panel/chip/badge/CTA/stepper/modal sesuai desain,
seluruh angka tetap dari data nyata (tanpa fabrikasi), masking `/t/`, kuitansi
print, guard admin, dan rules §13–§14 **tidak tersentuh**; pgTAP `879` tetap,
Vitest `491+N`, regresi penuh hijau, produksi ter-tag `g8h-production-v1` ≤14 Des
agar soak ≥2 hari sebelum checkpoint 19 Des.

## Konteks yang dibaca (PREP 11 Des 2026)

- [x] AGENTS.md (PROSES WAJIB ECC; ruling UI-STITCH GAP=A; RULE-REFRESH; rails)
- [x] `sop/HARD-RULES.md` (§3 RED probe, §5 angka kanonik, §6 provenance — sesi PREP)
- [x] `LESSONS-LEARNED.md` #50–#120 (kunci: **#119-1** `text-text-secondary`;
      **#120** `/t/` zona sensitif; #114-4 RED-overtake; #115-1; #117-4 kebab-case
      + oklab; #117-6 batas shared; #84/#109 edit tool)
- [x] `docs/STITCH-DESIGN.md` (project aktif `9722280792257201400`; ikon = Lucide,
      Material Symbols = backlog G8g)
- [x] `docs/UI-UX.md` §8.3 stepper buyer + §9; `docs/ROADMAP.md` (ROADMAP L2)
- [x] `docs/MODULES/M4-ORDERS-PAYMENTS.md` (status machine; `record_payment`
      `(p_order_id, p_jenis, p_jumlah, p_kanal, p_bukti_path?, p_biaya_gateway?)`;
      DRAFT ditolak `TRANSISI_TIDAK_VALID`) · `M7-REPORTS.md` (`v_piutang_ump`)
- [x] `docs/API-CONTRACTS.md` (`record_payment`, `confirm_order`, `mark_ready`,
      `ship_order`, `receive_order`, `cancel_order`, `v_piutang_ump`)
- [x] `plans/TEMPLATE-PLAN.md` · `sop/SWARM-DISCIPLINE.md` ·
      `plans/W4-G8F2-SWEEP.md` (pola RED/GATE/evidence) ·
      `docs/evidence/g8f2/review.json` (format review CEK1–CEK10)
- [x] **STEP 0 G8h** — paritas + render + BEFORE: lihat bagian N1 di bawah.

## Koreksi N1 (WAJIB dikutip jujur di plan/evidence)

Klaim "desain beku/tidak berubah" **TIDAK akurat**. `get_project` project
`9722280792257201400` updateTime bergerak **`2026-12-09T23:25:02Z` →
`2026-12-11T06:52:11.364487Z`** (project diedit sejak 0029/Tahap A). **Yang
terbukti:** 3 file acuan yang dipakai cycle ini **IDENTIK** remote↔lokal
(FNV-1a UTF-16, EOL-normalized):

| Layar | rawLen | rawHash | teksLen | teksHash | baris |
|---|---|---|---|---|---|
| `detail_order_pembayaran` | 314463 | `29c30c9f` | 2085 | `37953d97` | 529 |
| `tab_piutang_ump` | 229733 | `6a54a38c` | 1144 | `bf65ef4f` | 191 |
| `tab_rekap_harian` | 227190 | `64c0c517` | 984 | `03fae5c9` | 171 |

Kalimat kanonik yang dipakai: **"updateTime berubah 11 Des; 3 file acuan yang
dipakai identik; layar lain tidak diverifikasi — tidak dipakai cycle ini."**
Dilarang menulis "desain tidak berubah" sebagai fakta.

## Keputusan GATE PREP (ACC founder 11 Des — mengikat)

1. **T2 dipecah**: `g8h: T2a (D1–D5)` + `g8h: T2b (D6–D9)`, review ringan
   antar-commit, rollback granular. Total 8 commit.
2. **D9 ref transfer DIBUANG**: dropdown kanal existing + ringkasan sisa; ref →
   **backlog C**. D9 tetap bottom-sheet dengan form `record_payment` existing.
3. **P2 count chip dipertahankan** di 4 chip (informasi nyata; helper sudah
   ada) — penyimpangan desain didokumentasikan di AFTER + review.
4. **R3 "N pengeluaran"**: helper di `lib/rekap-harian.ts` + unit test RED dulu;
   label **"N order • N pengeluaran"** — kata "selesai" dibuang (tak ada sumber
   tanggal selesai).
5. **D1/D2 meta**: "Pesanan via WhatsApp" **dibuang** (tak ada kolom sumber);
   "Langkah X dari 5" dari stepper kanonik; jam hanya dari `created_at` /
   pembayaran nyata, sisanya "—".
6. **Pengikat eksekusi (6 GATE PREP + 5 pengikat arsitek = mengikat)**:
   - D3 pay-pill = **pemilih jenis** (DP/Pelunasan/COD) yang mengisi form
     `record_payment`; status pembayaran = **label**, bukan tombol. `KANAL_OPSI`,
     RPC, enum tidak disentuh. Pill hanya mengisi state `formBayar.jenis`; reuse
     `pembayaranEfektif` (tanpa duplikasi aturan mode).
   - D8 sticky bar **bersyarat** `sisa > 0n && status ∉ {BATAL, SELESAI}` +
     `no-print`; GS tambahan: sticky **ABSEN** pada order lunas/batal/selesai
     dan pada print.
   - D6/D7 menyentuh area cetak → `no-print` wajib dipertahankan; bukti =
     kuitansi print hijau di regresi, bukan asumsi.
   - Golden GS15+ computed RED **sebelum push** + CEK0 throw (#114-4); smoke
     order-stitch + m8 (masking utuh) + katalog 22 CEK + regresi 11 suite
     `--workers=1`; fixture piutang = **`ORD-20261211-006` sisa Rp65.000**
     (sudah ada; fallback RPC nyata pola #105).
   - **Review G8h WAJIB** di penutup (CEK1–CEK10) sebelum AGENTS/LESSONS;
     SSoT changelog v2.7 tetap Tahap C.
   - Evidence berdampingan AFTER vs render desain per halaman (pola G8d) +
     delta-map 18 part + `verify-manual-founder.md` fokus 3 halaman.
   - **(arsitek-1)** "Lanjut ke: <tahap>" wajib RPC kontekstual existing —
     `confirm_order` / `mark_ready` / `ship_order` / `receive_order` sesuai
     status + guard yang sudah ada (`bisaSiap`, `bisaKirim`, `bisaTerima`).
     **DILARANG** membuat `advanceOrderStep()` generik yang memilih RPC sendiri.
   - **(arsitek-2)** Daftar 4 tahap D3 ber-lock murni UI turunan status existing
     (`langkahOperasional` U2) — tidak ada state/kolom baru; lock/highlight visual.
   - **(arsitek-3)** D9 bottom-sheet: `z-[60]` (bottom-nav z-50, G8b), tutup
     backdrop/Escape, validasi `recordPaymentSchema` tidak berubah, argumen
     `record_payment` tidak berubah, ref transfer DIBUANG.
   - **(arsitek-5)** GS30 diperluas: absen teks terlarang (GAJIAN, #TRX,
     Divalidasi, Diverifikasi, Loyal, "Koreksi ke tahap") + absen label status
     karangan ("Dikemas" / "Belum Bayar" sebagai tombol transaksi) + masking
     `/t/` utuh (regresi m8).

### Keputusan A1–A5 (ACC founder + arsitek 11 Des — dikunci)

- **A1 — P3 baris "produk • Total" (ACC + penyempurnaan)**: pakai snapshot
  `order_items.nama_produk` yang **sudah ada** (dipakai orders-detail) — JANGAN
  embed `products(nama)` kecuali snapshot null; `orders.total` untuk Total; query
  SELECT read-only `order_items?select=order_id,nama_produk&order_id=in.(…)`
  (scope `business_id` wajib #118-3). Fallback "Total Rp…" saja bila kosong.
- **A2 — D3 kurir (ACC)**: tetap `Input` + `<datalist>` 8 saran dari konstanta
  di kurir/shared yang sudah ada (J&T, SiCepat, AnterAja, POS Indonesia, Ninja
  Xpress, Shopee Express, Lion Parcel, JNE); teks bebas tetap (JNE tanpa
  deep-link); validasi `completeOrderSchema` tak berubah; `kurir.ts` tidak
  disentuh.
- **A3 — D3 pay-pill (ACC)**: 3 pill jenis (DP/Pelunasan/COD); "Belum Bayar"/
  "Lunas" = **label status**. Wajib reuse `pembayaranEfektif` (jangan duplikasi
  aturan `modeCod`/`modePelunasan`); pill hanya mengisi state `formBayar.jenis`.
- **A4 — D2 label stepper (ACC)**: label tetap kanonik (`stepperSellerDetail`/
  `tahapanBuyer`); ikon/garis/progress/posisi dari desain. Label desain
  ("Dikemas" dll.) TIDAK menjadi status baru; penyimpangan dicatat di AFTER.
- **A5 — R1 order chip (ACC)**: "N Order" = `hariIni.order` (count `created_at`,
  sumber existing) — bukan "order selesai"; kata "selesai" tidak dipakai.

## Delta-map 18 part (desain → kini → aksi)

| Part | Desain (baris `code.html`) | Kini | Aksi | Commit |
|---|---|---|---|---|
| **D1** Header ringkas | 12–34: kartu `rounded-xl shadow-sm` + blob, `#nomor` currency-display, tombol salin, pill `bg-amber-50 text-status-warning` + pulse, ikon jam + meta | `<h1>` polos + 2 Badge + teks | bangun kartu header; salin nomor (pola "Tersalin ✓"); pill status dari `ringkasOrder`; meta = waktu WIB + metode; tanpa "via WhatsApp" | T2a |
| **D2** Stepper | 36–88: 5 step ber-ikon, garis progres, jam/step, badge "Langkah X dari 5" amber | `ol` dot numerik + "N/5 selesai" | restyle `ol` (semantik tetap) + ikon Lucide + badge; jam dari data nyata, sisanya "—" | T2a |
| **D3** Kelola Status | 90–186: pay-pill 4 + label status, 4 baris tahap (aktif/lock), chip "Step X/4", select kurir + resi, CTA Lanjut, Batal, Koreksi* | tersebar di 5 kartu | panel baru: 3 pill jenis (A3) + label status + 4 tahap `langkahOperasional` + kurir input+datalist (A2) + resi + advance (`aksi` existing) + Batal (`cancel_order`); catatan & koreksi* **DITOLAK** | T2a |
| **D4** Pelanggan | 188–237: avatar 44, WA emerald, Telepon, ikon lokasi, alamat + salin, baris kurir + ongkir | avatar 40, WA/Telepon, alamat + salin | naikkan avatar, WA `bg-emerald-50 text-status-success`, blok alamat `bg-background` + ikon, baris kurir+ongkir; alias/Loyal/order-ke* **DITOLAK** | T2a |
| **D5** Item pesanan | 239–283: header "(N produk)" + badge "Stok Berkurang Otomatis", foto 64, chip varian, qty, harga, "Sisa stok", divider | foto 56, "nama × qty", harga/item + sisa stok | foto 64, header count, badge stok, chip varian (dari `varian` teks order item bila ada), divider | T2a |
| **D6** Rincian & Audit | 284–360: billing lines (subtotal/ongkir/total), audit trail, sub-tombol | rincian menempel di Item; riwayat kartu terpisah | konsolidasi "Rincian Finansial & Audit" + audit bergaya (tanpa `#TRX`/Diverifikasi/Divalidasi*); sub-tombol "Salin Link Pembeli"/"Bagikan Ringkasan WA" (fungsi existing) | T2b |
| **D7** Callout piutang | 336–348: `bg-amber-50`, ikon warning, angka `headline-sm` | `border-status-warning/40 bg-status-warning/10`, `text-lg` | amber-50 + ikon + skala; `no-print` | T2b |
| **D8** Sticky action | 361–375: bar bawah, Tagih WA `secondary-container`, Catat Lunas `primary-container` | tombol inline | bar sticky **bersyarat** (pengikat 2), posisi di atas bottom-nav (z < 50), `no-print`; label "Catat Lunas Rp…" (`formatRupiahRingkas`) | T2b |
| **D9** Modal pelunasan | 376–424: bottom-sheet, sisa, badge "Pelunasan Akhir", radio metode*, ref*, Batal/Konfirmasi | form inline | bottom-sheet `role="dialog"`, panel sisa, badge, form existing (jenis/kanal/nominal/bukti); **ref DIBUANG**; radio "Transfer/Tunai" → dropdown kanal; simpan lewat `catatBayar` yang sama | T2b |
| **P1** Kartu ringkas | 22–33: `border-l-4` amber/primary, angka `text-xl` | kartu polos, `text-lg` | border-l-4 + warna angka + label count | T3 |
| **P2** Chip filter | 35–40: pill, aktif `bg-primary-container text-on-primary`, nonaktif surface+border | chip aktif `bg-primary` | pill + warna desain; **count 4 chip dipertahankan** (keputusan 3) | T3 |
| **P3** Kartu item | 44–136: avatar `w-10` 2 huruf, `#nomor`, badge kondisi (DP Masuk/Jatuh Tempo/Tempo N), baris produk • Total, strip info `p-2.5 bg-surface-container-low`, CTA | avatar 1 huruf, tanpa produk, grid 2 sel | helper `badgeKondisiPiutang` + unit test; avatar 2 huruf; baris produk (A1) + total; strip info 2 sisi | T3 |
| **P4** CTA | 63–72/94–103: Tagih filled teal ber-ikon, Catat `bg-surface-container text-primary`, `min-h-[42px]` | tanpa ikon | ikon Lucide + warna + tinggi 42px; Pengingat WA hanya bila due | T3 |
| **P5** Info box | 138–143: `bg-secondary-container/40` + ikon info | tanpa ikon | ikon + alpha 40 (assert oklab) | T3 |
| **R1** Tutup Kas | 22–64: label uppercase, tanggal `headline-sm`, chip "N Order", 3 sel (Selisih tinted), metode `border-t` di kartu, CTA `min-h-[44px]` ber-ikon | label normal, grid 2 kolom, CTA kartu terpisah | satukan metode + CTA ke kartu; 3 kolom; label uppercase; chip order | T4 |
| **R2** Header riwayat | 66–70: `headline-sm` + "7 hari terakhir" | ada, skala kecil | skala heading | T4 |
| **R3** Kartu hari | 73–144: tanggal bold, sub-baris "N order • N pengeluaran", grid 3 kolom label/strong `border-t`; badge Seimbang **tetap hapus** | tanggal + "N order", span inline | helper `pengeluaran` + unit test; sub-baris; grid label/strong; badge tetap absen | T4 |
| **R4** Tabel + footer | **tidak digambarkan desain** | collapsible + unduh/cetak | **tetap** (tidak diubah visual); dinyatakan jujur | T4 |

> Header + tab switcher 4 tab = `LaporanShell` (**tidak disentuh**; N4 G8f-2).
> Ikon = padanan Lucide (G8g backlog). `no-print` dipertahankan di D6/D7/D8/D9.

## Task berurutan (urutan beku — 8 commit)

> Satu task satu commit `g8h: T<n>`. Setiap commit: `pnpm lint + typecheck +
> build + check:mojibake` hijau. Commit test Playwright tidak masuk CI unit
> (vitest hanya `{apps,packages}/**/*.test.ts`), sehingga T1 aman di-commit.
> **Unit test RED dibuktikan dengan log run SEBELUM implementasi** (commit
> test+impl bersama agar CI tetap hijau — pola yang sama dengan UI-STITCH-1).

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| T1 | **RED fidelity** — `tests/g8h-fidelity.spec.ts` (GS15–GS30, CEK0 bundle pra-sweep, guard teks terlarang) + `scripts/capture-g8h-after.mjs` + jalankan RED vs bundle staging pra-sweep (SEBELUM T2a di-push) + arsip `docs/evidence/g8h/red-run/` + catat baseline hash bundle | test | `tests/g8h-fidelity.spec.ts` · `scripts/capture-g8h-after.mjs` · `docs/evidence/g8h/red-run/` | [ ] |
| T2a | **Detail Order D1–D5** — header kartu + salin nomor; stepper desain; panel Kelola Status (3 pill jenis + label status + 4 tahap `langkahOperasional` ber-lock + kurir datalist + resi + advance **RPC kontekstual existing** `confirm_order/mark_ready/ship_order/receive_order` sesuai guard — DILARANG advance generik + Batal `cancel_order`); kartu pelanggan/alamat/ongkir; item (foto 64 + chip varian + badge stok + header count) | UI | `apps/web/src/routes/orders-detail.tsx` · `apps/web/src/lib/order-presentation.ts` (tambah `langkahOperasional`, TANPA ubah fungsi existing) · `apps/web/src/lib/order-presentation.test.ts` (U2) | [ ] |
| T2b | **Detail Order D6–D9** — konsolidasi Rincian Finansial & Audit + audit trail; callout piutang amber; sticky bar bersyarat; modal pelunasan bottom-sheet (form existing; ref DIBUANG); sub-tombol link/WA; `no-print` | UI | `apps/web/src/routes/orders-detail.tsx` | [ ] |
| T2b | **Detail Order D6–D9** — konsolidasi Rincian Finansial & Audit + audit trail; callout piutang amber; sticky bar bersyarat; modal pelunasan bottom-sheet (form existing; ref DIBUANG); sub-tombol link/WA; `no-print` | UI | `apps/web/src/routes/orders-detail.tsx` | [ ] |
| T3 | **Piutang P1–P5** — kartu border-l-4, chip pill (count tetap), kartu item (avatar 2 huruf + badge kondisi + produk/Total + strip info), CTA ber-ikon 42px, info box ber-ikon; helper `badgeKondisiPiutang` + U1 (RED sebelum implementasi); wiring props produk (A1) dari `reports-daily.tsx` | UI+lib | `apps/web/src/routes/tab-piutang-ump.tsx` · `apps/web/src/lib/piutang-filter.ts` (+test) · `apps/web/src/routes/reports-daily.tsx` (prop wiring) | [ ] |
| T4 | **Rekap R1–R4** — Tutup Kas (uppercase, chip order, 3 kolom, metode+CTA di kartu), header riwayat, kartu hari (sub-baris order•pengeluaran, grid label/strong `border-t`), tabel bulanan + footer tetap; helper `pengeluaran` + U3 (RED sebelum implementasi) | UI+lib | `apps/web/src/routes/tab-rekap-harian.tsx` · `apps/web/src/lib/rekap-harian.ts` (+test) | [ ] |
| T5 | **Staging + regresi** — deploy staging hijau; smoke `g8h-fidelity` HIJAU (GS15–GS30) + `order-stitch-smoke` diperbarui (label/nodes sahaja, O-guard tidak dilemahkan) + m8 (masking utuh) + katalog 22 CEK + **regresi 11 suite `--workers=1`** + kuitansi print (`page.pdf`) + CEK26 + capture AFTER vs render desain (hp+desktop, 3 halaman) + `hasil-staging.json` | ops | `docs/evidence/g8h/staging/` · `after/` · `hasil.json` | [ ] |
| T6 | **Produksi** — dispatch `Production` → **approval founder** → health + smoke produksi (3 halaman) + regresi → **tag `g8h-production-v1` SEBELUM docs (#75)** | ops | tag · `docs/evidence/g8h/produksi/` | [ ] |
| T7 | **Review + docs penutup** — `/ecc-review` (CEK1–CEK10, `review.json`) + AFTER berdampingan + `delta-map.json` + `verify-manual-founder.md` + AGENTS status + LESSONS + plan deviasi; **SSoT v2.7 tetap Tahap C** | docs | `docs/evidence/g8h/` · AGENTS · LESSONS · plan | [ ] |

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

Semua computed = Playwright `getComputedStyle` (kebab-case), nilai dari
`design/stitch/*/code.html` yang **paritas 3/3 identik**; alpha → prefix `oklab`
(#117-4); teks → `toLowerCase` (#115-5); entity `&amp;` dicari sebagai `&`.
RED = dijalankan vs bundle staging **pra-sweep** sebelum T2a di-push; CEK0
meng-throw bila hash bundle ≠ baseline (anti RED-overtake #114-4).

| # | Test | Fixture (sumber desain) | Assert | RED proof | File |
|---|---|---|---|---|---|
| GS15 | D1 header pill | `detail_order_pembayaran:12-34` | pill `backgroundColor=rgb(255,251,235)` (amber-50), `color=rgb(217,119,6)`; kartu `rgb(255,255,255)`; tombol salin ada | RED vs bundle pra-sweep: struktur/pill belum ada → FAIL | `tests/g8h-fidelity.spec.ts` |
| GS16 | D2 stepper | `:36-88` | dot selesai `rgb(15,118,110)` + teks putih; dot aktif `rgb(245,158,11)`; badge `rgb(255,251,235)`/`rgb(217,119,6)`; `ol` tetap ada | RED: dot/label lama beda → FAIL | sama |
| GS17 | D3 pay-pill + advance | `:90-186` | pill aktif `borderColor=rgb(15,118,110)` + `color=rgb(0,92,85)`; baris tahap aktif `background` prefix `oklab` alpha `0.5`; CTA `backgroundColor=rgb(15,118,110)` + `color=rgb(255,255,255)` | RED: panel belum ada → FAIL | sama |
| GS18 | D4 pelanggan | `:188-237` | avatar `width=44px` + `rgb(189,236,226)`/`rgb(65,108,101)`; WA `rgb(236,253,245)`/`rgb(21,128,61)`; blok alamat `rgb(247,248,250)` | RED: 40px/warna lama → FAIL | sama |
| GS19 | D5 item | `:239-283` | foto `64×64`; chip varian `rgb(228,239,253)`/`rgb(62,73,71)`; badge stok `rgb(236,253,245)`/`rgb(21,128,61)` | RED: 56px/tanpa chip → FAIL | sama |
| GS20 | D6 rincian+audit | `:284-360` | kontainer audit `rgb(237,244,255)`; nilai total `rgb(15,118,110)`; teks terlarang absen (`GAJIAN`, `#TRX-`, `Divalidasi oleh`, `Diverifikasi`) | RED: audit belum berkontainer/teks lama → FAIL | sama |
| GS21 | D7 callout piutang | `:336-348` | `backgroundColor=rgb(255,251,235)`; angka `rgb(217,119,6)`; ikon warning ada | RED: `bg-status-warning/10` → FAIL | sama |
| GS22 | D8 sticky bar | `:361-375` | bar `position=fixed|sticky`; Tagih `rgb(189,236,226)`/`rgb(65,108,101)`; Catat `rgb(15,118,110)`/putih; **hidden** saat `sisa=0`/BATAL | RED: tombol inline → FAIL | sama |
| GS23 | D9 modal | `:376-424` | sheet `borderTopLeftRadius=16px`; panel sisa `rgb(237,244,255)`; badge `rgb(254,243,199)`/`rgb(217,119,6)`; teks "No. Referensi" **absen** | RED: form inline → FAIL | sama |
| GS24 | P1 kartu ringkas | `tab_piutang_ump:22-33` | `borderLeftWidth=4px`; Piutang `borderLeftColor=rgb(217,119,6)`/angka sama; UMP `rgb(0,92,85)`; kartu putih | RED: tanpa border-l-4 → FAIL | sama |
| GS25 | P2 chip filter | `:35-40` | aktif `rgb(15,118,110)`/putih + radius >1000; nonaktif `rgb(255,255,255)`/`rgb(62,73,71)`/`border rgb(230,233,237)`; count tampil | RED: aktif `bg-primary` → FAIL | sama |
| GS26 | P3 item + P4 CTA | `:44-136` | avatar `40px` `rgb(189,236,226)`/`rgb(0,92,85)`; badge DP `rgb(254,243,199)`/`rgb(217,119,6)`; strip info `rgb(237,244,255)` + padding `10px`; CTA Tagih `rgb(15,118,110)` + `minHeight=42px`; Catat `rgb(228,239,253)`/`rgb(0,92,85)` | RED: 36px/badge/CTA lama → FAIL | sama |
| GS27 | P5 info box | `:138-143` | `background` prefix `oklab` alpha `0.4`; ikon `color=rgb(0,92,85)` | RED: tanpa ikon/alpha → FAIL | sama |
| GS28 | R1 Tutup Kas | `tab_rekap_harian:22-64` | label `textTransform=uppercase` + `rgb(0,92,85)`; chip order `rgb(189,236,226)`/`rgb(0,92,85)`; sel selisih prefix `oklab` `0.45`; CTA `rgb(15,118,110)` + `minHeight=44px` | RED: label normal/CTA terpisah → FAIL | sama |
| GS29 | R3 kartu hari | `:73-144` | sub-baris cocok `/order.*pengeluaran/`; Masuk `rgb(21,128,61)`; Keluar `rgb(220,38,38)`; `borderTopColor=rgb(230,233,237)`; teks "Seimbang" **absen** | RED: tanpa pengeluaran/border → FAIL | sama |
| GS30 | Guard kejujuran lintas halaman | keputusan PREP + rules 00 §13–§14 | teks terlarang absen di 3 halaman: `GAJIAN`, `#TRX-`, `Divalidasi oleh`, `Diverifikasi`, `Loyal`, `Order ke-`, `Catatan tahap ini`, `Koreksi ke tahap sebelumnya`, `Pesanan via WhatsApp`; absen label karangan sebagai tombol transaksi ("Dikemas", "Belum Bayar" bukan label status nyata); masking `/t/` tidak berubah (regresi m8) | RED: sebagian teks muncul di bundle lama? (bila tidak, tetap guard regresi) | sama |
| GS31 | Sticky D8 bersyarat | pengikat arsitek-4 | bar sticky **ABSEN** saat `sisa == 0n` / status BATAL / SELESAI; juga **ABSEN** di mode print (`page.emulateMedia print` / `no-print`) | RED: bar belum ada (awal) / atau muncul di kondisi lunas → FAIL | sama |

**Unit test matrix (Vitest — RED sebelum implementasi, commit bersama impl):**

| # | Test | Fixture (docs) | Assert | RED proof | File |
|---|---|---|---|---|---|
| U1 | `badgeKondisiPiutang` | desain P3 (`DP Masuk`/`Jatuh Tempo`/`Tempo 3 Hari`) + `due_date` M4 | due lewat → `{Jatuh Tempo, danger}`; due hari ini (WIB) → `{Jatuh Tempo Hari Ini, danger}`; due N hari → `{Tempo N Hari, neutral}`; tanpa due + UMP>0 → `{DP Masuk, warning}`; tanpa due + COD → `{COD, neutral}`; tanpa nama → fallback aman | `Cannot find module` / fungsi belum ada → FAIL | `apps/web/src/lib/piutang-filter.test.ts` |
| U2 | `langkahOperasional` | M4 status machine (docs) | DRAFT/DIKONFIRMASI → 1; DP_DITERIMA/SIAP_DIKIRIM → 2; DIKIRIM → 3; SELESAI → 4; BATAL → `null` (tanpa mengarang langkah; turunan status existing, bukan state baru) | fungsi belum ada → FAIL | `apps/web/src/lib/order-presentation.test.ts` |
| U3 | `pengeluaran` per hari | R3 label + helper 0029 | 2 baris `kredit>debit` Kas → `pengeluaran=2`; baris non-Kas/embed null diabaikan; reversi (masuk) tidak dihitung pengeluaran; tanpa baris → 0 | `pengeluaran` undefined ≠ 2 → FAIL | `apps/web/src/lib/rekap-harian.test.ts` |

**Test pendukung (regresi, bukan RED baru):**
`tests/order-stitch-smoke.spec.ts` (O1–O10 + O3b + O5b/O7c — update hanya
node/label yang sah menurut desain; O8 guard "order ke-"/"Pelanggan Tetap" dan
O10 guard FITUR-BARU **tidak dilemahkan**), `m8-smoke` (masking utuh),
`katalog-smoke` (22 CEK), `beranda`, `pengaturan`, `m8-t10`, `m8-p1`,
`m8-sisa`, `g8` (42 CEK), `legal`, `billing`, `ui-quickwins` — semua
`--workers=1`; kuitansi print (`page.pdf`); CEK26 publik.

## Lane & kepemilikan berkas

Satu penulis (serial) — pola G8f-1/0029. Lane Suci dieksekusi lebih dulu,
Lane Aman menyusul setelah commit.

| Lane | Agent (routing AGENTS) | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Suci — RED test | GLM 5.3 Flash | `tests/g8h-fidelity.spec.ts` · `scripts/capture-g8h-*.mjs` | serial (SEBELUM T2a push) | red-run tersimpan + CEK0 |
| Suci — implementasi | DeepSeek 4.1 Flash | `orders-detail.tsx` · `tab-piutang-ump.tsx` · `tab-rekap-harian.tsx` · `reports-daily.tsx` (prop saja) · `lib/piutang-filter*` · `lib/rekap-harian*` · `lib/order-presentation*` · `tests/order-stitch-smoke.spec.ts` | SERIAL T2a → T2b → T3 → T4 | lint/typecheck/build/mojibake + unit hijau |
| Aman — smoke/evidence | DeepSeek 4.1 Flash | `docs/evidence/g8h/**` | setelah commit Suci | smoke staging/produksi |
| Aman — docs penutup | DeepSeek 4.1 Flash | AGENTS · LESSONS · plan deviasi · review.json | setelah tag T6 (#75) | review MERGE |

**TERLARANG (nol sentuhan)**: migrasi/RPC/jurnal/RLS/enum · `packages/supabase/**`
· `apps/worker/**` · `packages/shared/src/money.ts` · `packages/shared/src/kurir.ts`
· parser · `vite.config.ts` · `index.html` · `wrangler` · `.github/**` ·
`components/ui/*` (Badge/Button/Card) · `LaporanShell` · `main.tsx`/routing ·
halaman publik `/t/` & `/toko/` · guard admin. `money.ts` hanya dipakai.

## Definition of Done

- [ ] **pgTAP `Files=29, Tests=879` tetap** (nol DB/migrasi) — angka dari log CI.
- [ ] **Vitest `491+N`** — U1–U3; N final dari log CI (perkiraan +12–14);
      RED dibuktikan sebelum implementasi (log `red-run/unit.txt`).
- [ ] **GS15–GS30 MERAH dulu** vs bundle pra-sweep (CEK0 throw) → HIJAU di
      staging; produksi rerun; `hasil-staging.json` + `hasil-produksi.json`.
- [ ] `order-stitch-smoke` + `m8` (masking utuh) + `katalog` 22 CEK + regresi 11
      suite `--workers=1` + kuitansi print + CEK26 hijau (staging & produksi).
- [ ] 3 halaman: 0 teks terlarang (GS30); `no-print` utuh (print PDF bersih).
- [ ] Evidence `docs/evidence/g8h/` kanonik: `prep-visual/` (6) · `before/` (6)
      · `red-run/` · `staging/after/` (6+ BEFORE berdampingan render desain) ·
      `delta-map.json` · `produksi/` · `review.json` · `verify-manual-founder.md`.
- [ ] Verify manual founder ≤24 jam (incognito + refresh ×2) — checklist V1–V8
      fokus 3 halaman.
- [ ] Review MERGE (CEK1–CEK10; `git diff --name-only` area terlarang = nol).
- [ ] Tag `g8h-production-v1` **SEBELUM docs (#75)**; provenance lengkap (CI run,
      bundle hash, Worker Version ID, rollback version); soak ≥2 hari ≤14 Des.
- [ ] AGENTS status + LESSONS diperbarui; SSoT v2.7 **tetap Tahap C**.

## Risiko & mitigasi + rollback

| Risiko | Mitigasi |
|---|---|
| Restruktur D3 merusak locator smoke (O7 `ol`, "Periksa & konfirmasi", "Tagih via WA") | pertahankan teks/semantik kunci; update spec hanya bila node sah berubah; O8/O10 guard tidak dilemahkan |
| Sticky D8 menutupi bottom-nav AppShell (z-50) | posisi `fixed` dengan `bottom` di atas nav + `z-40`, `no-print`; uji 390×844 + desktop |
| Pay-pill disalahgunakan sebagai eksekusi transaksi | pill hanya set `formBayar.jenis`; eksekusi tetap tombol simpan → `record_payment`; status = label |
| Modal D9 mengubah alur uang | form/nominal/validasi `recordPaymentSchema` SAMA; `catatBayar` tidak diubah; DRAFT tetap ditolak server |
| RED-overtake (#114-4) | T1 dijalankan sebelum T2a push; CEK0 hash bundle; cache-buster |
| `no-print` hilang saat restruktur D6/D7/D8 | kuitansi print di regresi T5/T6 (bukti, bukan asumsi) |
| Helper badge/pengeluaran salah hitung | unit RED eksak (WIB boundary, non-Kas, reversi) |
| Teks desain terlarang ikut terbawa | GS30 guard + review CEK7 |
| Mojibake/quoting (#84/#109) | edit tool saja; `check:mojibake` |
| Rollback | `git revert` commit T2a/T2b/T3/T4 (granular) + redeploy CI; nol DB; produksi = rollback Worker version |

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- —

## BACKLOG (di luar scope — tanpa ACC tidak dibuka)

- **D9 catatan / No. Referensi transfer** → butuh kolom `payments`/RPC baru (stop
  condition) — backlog C.
- **Loyal / Order ke-N / alias pelanggan / Divalidasi oleh / #TRX / Promo
  GAJIAN / chip Diverifikasi / catatan tahap / koreksi tahap** = FITUR-BARU
  (desain memuat, blueprint tidak) — backlog C.
- Ikon Material Symbols → Lucide (G8g).
- Label stepper desain (Dibuat/DP Masuk/Pelunasan/Kemas/Kirim) = status baru →
  butuh ADR/enum; TIDAK ditambahkan.
- Nama bank pada penerimaan per metode (`payments` tak menyimpan bank) — #115-9.
- SSoT changelog v2.7 + hapus 7 token lama = Tahap C G8f-2 (pasca-checkpoint).

---

**Ringkasan GATE PLAN**: 8 commit (T1 RED · T2a D1–D5 · T2b D6–D9 · T3 P1–P5 ·
T4 R1–R4 · T5 staging+regresi · T6 produksi+tag · T7 review+docs);
golden **16 computed (GS15–GS30) + 3 unit (U1–U3) + smoke order-stitch**;
lane = 1 penulis serial (Suci lalu Aman); nol DB/migrasi; target ≤14 Des.

**GATE PLAN: MENUNGGU ACC**

Berhenti — tidak menulis kode/migrasi sebelum ACC founder atas rencana ini
(termasuk A1–A5). Bila founder meminta perubahan, plan diperbarui lalu minta
ACC ulang.
