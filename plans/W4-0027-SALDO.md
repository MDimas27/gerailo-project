# W4-0027 — Saldo Operasional (view `v_saldo_akun` + hero teal + Saldo cards + Dampak)

> dibuat 9 Des 2026 · status: **SELESAI — PRODUKSI 9 Des (tag
> `0027-production-v1` → `0531560`, review MERGE)** · cycle **BER-DB minimal**
> (migrasi `0027` = view SAJA additive ter-apply) · GATE PREP **ACC founder
> 9 Des (N1–N3)** + GATE PLAN **ACC founder 9 Des (toggle-semua, nama COA,
> koreksi urutan RED)** · label commit `0027: T<n>` · tag
> `0027-production-v1` SEBELUM docs (#75) · merge ≤ 14 Des.

## 0. Ruling GATE PREP yang mengikat (ACC founder 9 Des)

- **Q1–Q5 ACC**: scope hero + Saldo cards + Dampak; "Bukti Transfer"/"Bukti
  Struk" tetap **0028**; ikon mata state-lokal; migrasi view saja; rollback =
  drop view (nol data); RED `42P02` → HIJAU eksak dari fixture **termasuk
  entri T13/T14/T4/T9 + reversi** (saldo = net debit−kredit); lintas usaha 0;
  grants; regresi penuh `Files=27`; Vitest RED helper; smoke RED + absensi
  diperbarui eksplisit.
- **N1 — Saldo bisa NEGATIF**: kas minus = keadaan nyata; `uang-ringkas`
  melempar error pada negatif (#99-3). Helper saldo 0027 **wajib menangani
  negatif** (tampil jujur `-Rp12.000`) tanpa melempar; Vitest kasus negatif;
  `money.ts` TIDAK disentuh — logika minus di helper baru.
- **N2 — Baris Dampak tampil bila nominal > 0**: nominal kosong/0 → dampak
  disembunyikan; recompute BigInt eksak saat nominal/sumber berubah.
- **N3 — Cakupan toggle mata diputuskan di PLAN** → **keputusan plan
  (usulan ACC)**: cakupan = **SEMUA angka saldo** (hero, pill breakdown,
  "Saldo: Rp" di kedua modal, baris Dampak) — fitur privasi konsisten saat
  layar dilihat orang lain; **state tersembunyi menampilkan `Rp ••••`**
  (mikrocopy minimal, dinyatakan di §8) dan atribut `data-nilai`/`data-saldo`
  **dihapus dari DOM** saat tersembunyi (angka tidak terbaca); klik lagi →
  kembali eksak. Ikon tetap `visibility` (desain tak punya `visibility_off`).

## 1. Tujuan sesi

Setelah sesi: `/reports/daily` punya **hero teal "Total Saldo Operasional
Tercatat"** (posisi per desain — setelah chips periode, sebelum kartu
Masuk/Keluar) yang angkanya **Σ saldo Kas+Bank dari view baru
`v_saldo_akun`** (BigInt eksak vs REST), 2 pill breakdown per akun, **ikon
mata toggle semua angka saldo**, caption "Berdasarkan transaksi tercatat di
aplikasi."; kedua modal (keluar & masuk) punya **"Saldo: Rp…" per akun** dan
**baris "Dampak Saldo Otomatis"** (menjadi = saldo akun terpilih ± nominal,
live); guard absensi diperbarui; staging & produksi hijau dengan angka
kanonik **pgTAP Files=27** + Vitest ≥454; tag `0027-production-v1` sebelum
docs; penutup: **bandingkan AFTER-vs-desain berdampingan → putusan G8e**
(delta nyata?) — janji "sisa 2 elemen" lunas.

**DROPPED tetap**: "Bukti Transfer / Catatan Kas" + foto → **0028** (stop
condition); tab "Arus Kas/Laba Rugi/…" desain TIDAK dikembalikan (keputusan
G8d N1); nominal contoh desain = instance data (angka nyata dari REST).

## 2. Konteks yang dibaca

- [x] AGENTS.md · [x] sop/HARD-RULES.md · [x] LESSONS #91 #99-3 #104 #107
  #110 #112 #113 #114 · [x] rules/00 + rules/01 + rules/03
- [x] docs/DATA-MODEL.md (views security_invoker) · docs/API-CONTRACTS.md
  (§B/§C) · docs/ACCOUNTING-RULES.md (COA kas/bank; saldo = net)
- [x] paket referensi: `0015` (pola view `security_invoker` + grants) ·
  `0026` (test fixture T13/T14/pelunasan) · `0010/0011` (journal_lines net)
- [x] UI: `reports-daily.tsx` (modal keluar & masuk 0025/0026 — titik sisip
  "Saldo: Rp" + Dampak) · `use-reports.ts` (pola hook view)
- [x] desain: `docs/evidence/0027/prep-visual/` (paritas 3 layar UNCHANGED +
  mikrocopy eksak + render HP/desktop + analisis posisi hero)

## 3. Task berurutan (urutan beku — satu penulis, serial)

| # | Task | Jenis | File utama | Label commit | Selesai |
|---|---|---|---|---|---|
| 0 | **STEP 0** paritas 3 layar + mikrocopy eksak + render + analisis posisi (SELESAI `9e43cab`) | riset+evidence | `docs/evidence/0027/prep-visual/*` | `0027: T0` | [x] |
| 1 | **Migrasi `0027_saldo_akun.sql`** — view `v_saldo_akun` (security_invoker, additive, detail §4) + `supabase gen types` (via cmd, UTF-8) + DATA-MODEL + API-CONTRACTS (commit sama — #98) | migrasi | `packages/supabase/migrations/0027_saldo_akun.sql` · `packages/supabase/types/db.ts` · `docs/DATA-MODEL.md` · `docs/API-CONTRACTS.md` | `0027: T1` | [x] |
| 2 | **pgTAP RED dulu** — `0027_saldo_akun_test.sql` dijalankan SEBELUM migrasi lokal (bukti RED `42P02`/has_view tersimpan) → apply → HIJAU + **regresi penuh `Files=27`** | test | `packages/supabase/tests/0027_saldo_akun_test.sql` | `0027: T2` | [x] |
| 3 | **Vitest RED dulu** — `packages/shared/src/saldo.ts`: `parseSaldo` (BigInt, **negatif aman** — N1), `formatSaldoTeks` ("Rp…"/"-Rp…"), `totalSaldo` (Σ), `dampakSaldo` (saldo ± jumlah; N2) + test RED tersimpan → implement → HIJAU | test+kode | `packages/shared/src/saldo.ts` · `saldo.test.ts` · `index.ts` | `0027: T3` | [x] |
| 4 | **Wiring UI** — hook `useSaldoAkun` + `HeroSaldo` (setelah chips; pill; mata; caption) + state `sembunyiSaldo` (parent, pure UI) + "Saldo: Rp…" & **baris Dampak** di kedua modal (detail §6) | UI | `apps/web/src/hooks/use-reports.ts` · `apps/web/src/routes/reports-daily.tsx` | `0027: T4` | [x] |
| 4b | **KOREKSI URUTAN (anti RED-overtake #114-4, ACC GATE PLAN)**: tulis + jalankan smoke spec CEK19–CEK22 **MERAH vs bundle 0026 yang masih live di staging — SEBELUM T4 di-push** (bukti = log run + hash bundle pra-deploy; bila mekanisme statik dipakai, dinyatakan eksplisit) | test | `tests/g8-smoke.spec.ts` · `docs/evidence/0027/red-smoke.txt` | `0027: T4b` | [x] |
| 5 | **Push T4 → CI staging** (deploy bundle 0027) → smoke staging PASS + regresi (`--workers=1`: beranda, m8-t10, g8) → evidence BEFORE/AFTER + berdampingan | UI+ops | `apps/web/src/routes/reports-daily.tsx` · `use-reports.ts` · `docs/evidence/0027/` | `0027: T5` | [x] |
| 6 | **ACC produksi** → `production.yml` + approval → view ter-apply → smoke produksi + regresi → **tag `0027-production-v1` SEBELUM docs (#75)** → rollback target Worker `daaca750-…` (0026) | ops | — | `0027: T6` | [x] |
| 7 | **Review + laporan**: `/ecc-review` CEK1–CEK10 + `review.json` + **LESSONS #115** + ROADMAP + AGENTS + plan SELESAI + **putusan G8e** (bandingkan AFTER vs desain; delta nyata?) | docs | AGENTS · LESSONS · ROADMAP · plan | `0027: T7` | [x] |

## 4. Migrasi `0027` (detail — view saja, additive)

```sql
create or replace view public.v_saldo_akun
with (security_invoker = true)
as
select
  a.business_id,
  a.kode as akun_kode,
  a.nama as akun_nama,
  coalesce(sum(jl.debit - jl.kredit), 0)::bigint as saldo
from public.accounts a
left join public.journal_lines jl
  on jl.account_id = a.id and jl.business_id = a.business_id
where a.kode in ('1-1010', '1-1020')
group by a.business_id, a.kode, a.nama;

revoke all on public.v_saldo_akun from public, anon;
grant select on public.v_saldo_akun to authenticated, service_role;
```

- **Karakter**: setiap usaha TETAP punya 2 baris (left join; saldo 0 bila
  belum ada baris jurnal) — UI tidak perlu handle missing.
- **Saldo = net debit−kredit** → reversi otomatis terhitung (ruling Q3);
  T13 (modal) ikut masuk saldo Kas — konsisten N4 0026 (kartu = arus kas
  termasuk financing; caption hero menjelaskan).
- **Grants persis pola 0015** (revoke public/anon + grant
  authenticated/service_role).
- **Rollback**: `drop view` — view tanpa data; nol entri jurnal/kolom baru.
- **TIDAK disentuh**: `post_journal`/`_post_payment`/`money.ts`/worker/
  `vite.config.ts`/`auth.tsx`/`main.tsx`/enum/tabel.

## 5. Golden test matrix (ditetapkan di fase PLAN)

Fixture pgTAP (dari docs/rules — bukan kode): 2 usaha (JWT pola 0025/0026);
usaha A diisi via RPC existing: `catat_pengeluaran` 25.000 KAS (T9),
`catat_pemasukan` 65.000 KAS (T14-4-4010), 70.000 BANK (T14-4-4030),
100.000 KAS (T13-3-3010), `record_payment` DP 20.000 (T1), pengeluaran
10.000 KAS lalu **reversi** (saldo balik). Expected: **Kas = 120.000,
Bank = 70.000** (negatif diuji Vitest — N1). RED proof = jalankan test
SEBELUM migrasi lokal (`supabase db reset` ke 0026), log tersimpan.

| # | Test | Fixture | Assert | RED proof (sebelum migrasi) | File |
|---|---|---|---|---|---|
| 1 | View ada + invoker | — | `has_view` + `pg_get_viewdef`/reloptions memuat `security_invoker=true` | `has_view` gagal (42P01/42P02) | 0027 test |
| 2 | Grants view | — | authenticated SELECT=true; anon=false; service_role=true; public revoke | — | 0027 test |
| 3 | Saldo eksak Kas | fixture A | baris 1-1010 saldo = **120.000** (T9 −25.000, T14 +65.000, T13 +100.000, DP −20.000; reversi 0 net) | `42883`/`42P02` — query view gagal | 0027 test |
| 4 | Saldo eksak Bank | fixture A | baris 1-1020 = **70.000** | idem | 0027 test |
| 5 | akun_nama = nama COA | fixture A | "Kas"/"Bank / e-wallet" (join accounts) | idem | 0027 test |
| 6 | Usaha B saldo 0 | usaha B | 2 baris (seeded) saldo = 0 (left join) | idem | 0027 test |
| 7 | RLS lintas usaha | usaha B | usaha B melihat **0** baris milik A | — | 0027 test |
| 8 | Reversi otomatis | T9 10.000 + reversi | saldo Kas tetap 120.000 (net) | idem | 0027 test |
| 9 | Regresi penuh | 27 file | `Files=27, Tests=775+N` tanpa regresi | — | CI db-tests |

**Vitest (T3)** — RED dulu (module not found): `parseSaldo` ("12000",
"12.000", "−"/"-" negatif → BigInt, tanpa lempar); `formatSaldoTeks`
(120000→"Rp120.000"; −12000→**"-Rp12.000"** — N1); `totalSaldo` (Σ BigInt
2 baris; tanpa Number()); `dampakSaldo` (keluar: saldo−jumlah; masuk:
saldo+jumlah; BigInt eksak; negatif hasil diterima). Target **446 → ≥454**.

## 6. Wiring UI (T4)

- **Hook** `useSaldoAkun(businessId)` — `v_saldo_akun` select
  `akun_kode,akun_nama,saldo`; parse via `parseSaldo` (negatif aman).
- **State** `sembunyiSaldo` di `ReportsDailyPage` (pure UI) — pass ke hero +
  kedua modal.
- **`HeroSaldo`** (setelah grid chips, sebelum grid kartu masuk/keluar):
  `bg-primary text-on-primary rounded-card p-4` — label ikon
  `account_balance_wallet` + "Total Saldo Operasional Tercatat"; tombol bulat
  ikon `visibility` (toggle); nominal `formatSaldoTeks(totalSaldo)`; **2
  pill** (titik berwarna + nama akun + `formatSaldoTeks(saldo)`); caption
  info "Berdasarkan transaksi tercatat di aplikasi." — atribut
  `data-hero-saldo`, `data-nilai` (total), `data-pill-saldo` per akun.
- **Kedua modal** (`ModalCatatKeluar`/`ModalCatatMasuk`): kartu sumber dapat
  baris **"Saldo: Rp…"** (`data-saldo` per akun; tersembunyi → `Rp ••••` +
  attr dihapus) + **baris "Dampak Saldo Otomatis"** (ikon `savings`/`trending_up`)
  — kalimat eksak desain; angka = `formatSaldoTeks(dampakSaldo(saldoAkun,
  jumlah, arah))`; **tampil HANYA bila jumlah > 0** (N2); nama akun = COA
  terpilih (Kas/Bank / e-wallet — tanpa karangan).
- **Mata** mengubah: hero nominal + pill + "Saldo: Rp" + Dampak (N3 —
  SEMUA angka saldo); label/struktur lain tetap.

## 7. Definition of Done

- [ ] pgTAP **Files=27, Tests=775+N** (regresi penuh) — angka dari log CI
- [ ] Vitest ≥454 — angka dari log CI
- [ ] RED terbukti: pgTAP log + Vitest log + smoke log pertama tersimpan
- [ ] Smoke staging PASS (CEK19–CEK22 + absensi) + regresi `--workers=1`
      (beranda + m8-t10 + g8) + smoke produksi PASS
- [ ] Verify manual founder ≤24 jam (incognito + refresh ×2 — #91/#113):
      hero eksak, toggle mata SEMUA angka saldo, Saldo di 2 modal, Dampak
      live ±, negatif tidak muncul error
- [ ] `/ecc-review` MERGE; area terlarang NOL
- [ ] Evidence `docs/evidence/0027/` kanonik (prep-visual, RED, smoke,
      before-after + berdampingan, verify, review.json)
- [ ] Tag `0027-production-v1` → commit ter-deploy SEBELUM docs (#75);
      provenance CI/bundle/Worker/rollback
- [ ] DATA-MODEL + API-CONTRACTS commit sama migrasi (#98); LESSONS #115;
      ROADMAP; AGENTS; **putusan G8e tertulis** (delta nyata?) — merge ≤14 Des

## 8. Keputusan mikrocopy baru (usulan ACC GATE PLAN)

- State tersembunyi mata: teks **`Rp ••••`** (tanpa angka; atribut data
  dihapus) — satu-satunya string UI baru; ikon tetap `visibility`.
- Nama akun di pill/baris = **nama COA** ("Kas" / "Bank / e-wallet") — pola
  F2 G8d (desain "BCA Operasional/Kas Tunai" = instance data).

## 9. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Saldo negatif melempar error (#99-3) | helper baru `parseSaldo/formatSaldoTeks` negatif aman (N1); Vitest kasus negatif; money.ts tidak disentuh |
| Dampak tampil aneh saat nominal kosong (N2) | tampil HANYA bila jumlah > 0; recompute per render (BigInt) |
| Toggle tidak konsisten (N3) | cakupan SEMUA angka saldo; satu state di parent; smoke uji hero + 1 modal |
| Grants view salah | persis pola 0015 + assertions pgTAP |
| Angka tidak eksak | `data-nilai`/`data-saldo` bigint eksak vs REST (pola CEK7); saldo = net (reversi otomatis) |
| Absensi salah hapus/pasang | perubahan eksplisit + spec-changes.md (pola #113-4) |
| Mojibake entity `&amp;` | edit tool saja (#84/#109); kutip dari file saat implement |
| Flake infra CI (#107) | rerun `--failed`, bukan kode |
| Rollback | drop view (nol data); Worker rollback ke `daaca750-…` |

## 10. Deviasi dari plan (dinyatakan saat berjalan)

- **Aritmetika fixture pgTAP salah awal**: DP dihitung −20.000; faktanya **DP = uang masuk → T1 debit Kas +20.000** → saldo Kas 160.000 (bukan 120.000) — tertangkap pgTAP, komentar diperbaiki.
- **Cek security_invoker** memakai `'security_invoker=true' = any(reloptions)` (format aktual), bukan `'true'` polos.
- **2 blok dampak tertukar antar-modal** (tanggal+galat block indentasi identik — edit tool match komponen lain) → tertangkap `tsc` → tukar + helper `saldoUntuk/namaAkunUntuk` dipindah ke scope modal masing-masing.
- **CEK19 pertama gagal**: CSS `uppercase` mengubah `innerText` → assert `toLowerCase` (teks sumber tetap eksak desain).
- **N1 koreksi urutan dijalankan penuh**: smoke RED (CEK19–22) dijalankan terhadap bundle pra-0027 `index-CfPJIPje.js` **SEBELUM T4 di-push** — bukan RED-overtake.

## 11. Hasil produksi (T6, 9 Des)

- Tag **`0027-production-v1` → `0531560`** (SEBELUM docs, #75).
- CI `48236595419` (workflow_dispatch + approval founder); **migrasi `0027`
  ter-apply produksi** (view saja); bundle `index-C0uhw415.js`; Worker
  `094b8666-c259-445a-be98-24f5d1845a37`; rollback `daaca750-…` (0026).
- Smoke produksi: **g8 27/27 PASS 25,9 dtk** — hero data-nilai = Σ REST
  1.151.000 (kas 1.046.000 + bank 105.000), 2 pill eksak, mata, Saldo 2
  modal, Dampak ± eksak · beranda + m8-t10 **2/2 16,9 dtk** · health OK.
- Angka kanonik: **pgTAP `Files=27, Tests=791`** (775+16) · **Vitest `455`**
  (446+9; dari log CI).

## 12. Review (/ecc-review, 9 Des) — verdict: **MERGE**

Bukti: `docs/evidence/0027/review.json` (CEK1–CEK10, 10 pass, 5 temuan
non-blokir). Area terlarang **nol**; N1–N3 + keputusan GATE PLAN ditegakkan;
tag sebelum docs; mask PII; soak ≤14 Des.

Temuan: F1 aritmetika DP (tertangkap pgTAP) · F2 format reloptions ·
F3 uppercase innerText (spec) · F4 blok dampak tertukar (tsc menangkap) ·
F5 env smoke lupa sekali (rerun).

## 13. PUTUSAN G8E (tertulis — dijanjikan di penutup 0027)

Perbandingan AFTER (`after/keuangan-hp.png`) vs render desain
(`perbandingan-render-desain-hp.png`) berdampingan: semua elemen desain
yang bisa dibangun **sudah live** — hero (label/ikon/nominal/pill/caption/mata
— posisi persis), kartu masuk/keluar, P&L, tagihan, riwayat kaya, rekap
collapsible, footer, CTA 2. Delta tersisa = **bukan elemen hilang**:
(a) label hero dirender UPPERCASE oleh CSS desain sendiri; (b) nama pill =
nama COA (desain = instance data); (c) tab "Arus Kas/…" desain sengaja tidak
dikembalikan (keputusan G8d N1); (d) warna kartu berbeda P&L cell/pastel →
kandidat **G8f** (poles warna, murni UI).

**G8e: TIDAK DIBUKA** — janji "sisa 2 elemen" LUNAS (Catat Masuk=0026,
hero=0027). G8e hanya dibuka bila founder menemukan delta nyata saat verify
manual. Berikutnya: **0028** (bukti transfer) → checkpoint 19 Des + go/no-go
promosi (Track D).

## 14. BACKLOG (temuan sesi ini di luar scope — tanpa ACC tidak dibuka)

- Bukti Transfer / struk + foto → **0028**; checkpoint 19 Des + go/no-go
  promosi (Track D); tombol batalkan pemasukan/pengeluaran (reversi UI);
  penyelarasan rekap harian vs P&L untuk 4-4030; histori saldo per tanggal
  (jika perlu — bukan scope view sederhana).
