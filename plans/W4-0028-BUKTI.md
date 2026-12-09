# W4-0028 — Bukti Transfer / Struk (journal_bukti)

> W4-0028-BUKTI.md · dibuat oleh /ecc-plan pada 9 Des 2026 · status: **SELESAI
> — PRODUKSI 9 Des (tag `0028-production-v1` → `2f685d0`, review MERGE)** ·
> GATE PREP **ACC founder 9 Des (Q1–Q5)** · GATE PLAN **ACC founder 9 Des
> (N1–N3, di bawah)** · label commit
> `0028: T<n>` · tag `0028-production-v1` SEBELUM docs (#75) · merge ≤ 14 Des ·
> **19 Des = checkpoint Track D (go/no-go promosi)**.

## Catatan pengikat GATE PLAN (ACC founder 9 Des — mengikat, masuk T3/T4)
> **N1** — nama file storage = `{business_id}/{entry_id}/{uuid}.{ext}`; nama
> asli dari user TIDAK pernah tersimpan (nama file struk sering memuat PII);
> **N2** — alur hapus/ganti bukti di-smoke (✕ → delete object + baris
> owner-only; ganti = hapus-lama + upload-baru, unique per entry menegakkan;
> setelah hapus → chip hilang + object 404); **N3** — signed URL TTL 10 menit
> + re-fetch saat kedaluwarsa (pola QRIS) — lightbox tidak menampilkan broken
> image. Klarifikasi "tanpa RPC baru" = lampiran via INSERT tabel dengan RLS
> owner (operasi sederhana tanpa atomisitas multi-tabel); signature
> `catat_pengeluaran`/`catat_pemasukan` tidak berubah (return entry_id dipakai
> untuk path).

## Tujuan sesi

Menutup **elemen desain terakhir yang butuh DB**: seksi unggah bukti di kedua
modal keuangan — **"Bukti Struk / Nota Belanja"** (Catat Uang Keluar) dan
**"Bukti Transfer / Catatan Kas"** (Catat Uang Masuk) — plus chip **"Bukti
terlampir"** di item Riwayat Kas → lightbox. DB baru = bucket privat
**`bukti-transaksi`** (1 MB, jpeg/png/webp) + tabel **`journal_bukti`** (unik
per entry, FK RESTRICT ke `journal_entries`) + RLS owner + REVOKE eksplisit
(#74/#89). Bukti = lampiran **mutable di tabel terpisah** — jurnal
`journal_entries`/`journal_lines` tetap immutable 100% utuh. Tanpa RPC baru,
tanpa endpoint Worker baru (Q5: signed URL client-side `createSignedUrl`, JWT
owner, TTL 10 mnt, pola QRIS; **bila policy memblokir client-side → STOP, tanya
founder**). Staging setelah selesai: kedua modal punya seksi bukti eksak desain
(kosong → tombol penuh; terisi → grid 2 kolom tombol + preview-card pola
keluar), chip riwayat + lightbox hidup, guard tipe/ukuran di klien **dan**
config bucket, pgTAP `Files=28`, Vitest +7, smoke CEK0–CEK26 hijau di staging
+ produksi.

## Konteks yang dibaca

[x] AGENTS.md (PROSES WAJIB + status) [x] sop/HARD-RULES.md (§1–§6)
[x] LESSONS-LEARNED #50–#115 [x] rules/00-iron-rules.md (§13–§14)
[x] docs/DATA-MODEL.md [x] docs/API-CONTRACTS.md [x] docs/ACCOUNTING-RULES.md
[x] plans/W4-0026-UANG-MASUK.md + W4-0027-SALDO.md (pola cycle ber-DB)
[x] packages/supabase/migrations/0019_qris_seller.sql (pola bucket+policy) +
0020_profil_usaha.sql (pola webp + REVOKE default privileges) +
0025/0026 (pola RPC & test)
[x] tests/0019_qris_seller_test.sql (pola pgTAP bucket)
[x] docs/MODULES/M8-SMART-TRANSACTION-PAGE.md (jaga halaman buyer publik) —
guard absensi bukti.
[x] apps/web/src/hooks/use-qris.ts + use-orders.ts (pola createSignedUrl) +
kartu-upload-gambar.tsx (komponen reusable) + use-reports.ts (riwayat punya
`entry_id` — baris 338) + reports-daily.tsx (lokasi seksi & riwayat).

**Fakta kunci dari PREP** (bukti `docs/evidence/0028/prep-visual/`):
- Paritas 3/3 IDENTIK (`c4ff77e1`/`222aae5f`/`f6f855fa`; teks `480866a1`/
  `2faa69f1`/`105f937f`) — desain beku.
- Posisi seksi di kedua modal: **Tanggal & Waktu → BUKTI → Dampak Saldo
  Otomatis → Simpan** (dom-analisis-bukti.json: seksi top 858/809, Dampak top
  1014/915 — seksi selalu SEBELUM Dampak).
- Mikrocopy eksak: keluar "Bukti Struk / Nota Belanja" + "Opsional" +
  "Foto Nota Baru" + "Kamera / Galeri" + "Terlampir" + `aria-label="Hapus
  Nota"`; masuk "Bukti Transfer / Catatan Kas" + "Opsional" +
  "Lampirkan Foto Bukti Transfer".
- `catat_pengeluaran` (0025) & `catat_pemasukan` (0026) **returns uuid** =
  entry_id → alur Simpan→upload→lampir TIDAK mengubah RPC.
- `useRiwayatKas` mengembalikan `entry_id` per baris → chip bukti cukup join
  tabel baru via TanStack Query (tanpa RPC).
- Temukan infrastruktur existing: `payments.bukti_path` + bucket
  `bukti-pembayaran` (0005) = domain **pembayaran order**; bukti jurnal kas
  (T9/T13/T14, `order_id = NULL`) tidak punya baris payments → tabel baru
  terjustifikasi (ACC GATE PREP Q2).

## Keputusan GATE PREP (ACC founder 9 Des — mengikat)

1. **Q1 Scope**: seksi bukti di 2 modal + chip riwayat + lightbox saja.
   **Preview-card modal masuk ikut pola modal keluar** (thumbnail + nama file +
   "Terlampir" + ukuran + ✕) — desain hanya menggambar state kosong;
   konsistensi UX menang, **deviasi mikro dinyatakan §8**.
2. **Q2 Data**: bucket **BARU** `bukti-transaksi` (domain beda dari
   `bukti-pembayaran`; policy surface bersih). Rollback: drop tabel/policy —
   file orphan di bucket = **diterima** (forward-only). DATA-MODEL menyatakan
   **eksplisit**: imutabilitas HANYA `journal_entries`/`journal_lines`;
   `journal_bukti` = lampiran yang boleh diubah/hapus.
3. **Q3 Golden** + 3 tambahan: (a) penamaan path wajib
   `bukti-transaksi/{business_id}/{entry_id}/{file}` — policy 4 arah cek folder
   pertama = business_id milik `auth.uid()` (pola 0019) + **CHECK tabel**
   menegakkan `split_part(path,1)=business_id` dan `split_part(path,2)=entry_id`;
   (b) **file_size_limit 1 MB di config bucket** (pgTAP assert) — bukan hanya
   validator klien; (c) **asert guard absensi halaman publik tetap** (bukti
   tidak pernah muncul di halaman buyer/katalog).
4. **Q4 Bukti**: fixture gambar = **SINTETIS** (gambar polos buatan — bukan
   foto struk asli) → mask PII trivial.
5. **Q5 Risiko**: signed URL **client-side** (JWT owner, TTL 10 mnt, pola
   QRIS/use-qris). Bila policy ternyata memblokir client-side → **STOP, tanya
   founder** (dilarang membuat endpoint Worker publik diam-diam untuk aset
   privat).
6. **Tambahan non-blokir**: salin `docs/evidence/0026/prep-visual/
   catat_uang_masuk/code.html` in-place ke `design/stitch/catat_uang_masuk/`
   di T0 (konsistensi struktur SSoT semua layar) — satu commit kecil.

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 0 | STEP 0 (SUDAH selesai di PREP: get_project + paritas 3/3 + mikrocopy + render/analisis → `prep-visual/`) + **salin aset masuk in-place** ke `design/stitch/catat_uang_masuk/code.html` | riset+evidence | `docs/evidence/0028/prep-visual/*` · `design/stitch/catat_uang_masuk/code.html` | [x] |
| 1 | **Migrasi `0028_bukti_transaksi.sql`** (bucket + tabel + RLS + CHECK + REVOKE; §3) + `supabase gen types --local --workdir packages` + DATA-MODEL (tabel+bucket+imutabilitas eksplisit) + API-CONTRACTS (tanpa endpoint/RPC baru — catat keputusan) — **commit bersama** (#98) | migrasi | `packages/supabase/migrations/0028_bukti_transaksi.sql` · `packages/supabase/types/db.ts` · `docs/DATA-MODEL.md` · `docs/API-CONTRACTS.md` | [x] |
| 2 | **pgTAP RED dulu** — file test `0028_bukti_transaksi_test.sql` (matrix §4) DITULIS & DIJALANKAN sebelum migrasi lokal → RED tersimpan (`docs/evidence/0028/red-pgtap.txt`) → terapkan migrasi → HIJAU → **regresi penuh** `Files=28` | test | `packages/supabase/tests/0028_bukti_transaksi_test.sql` | [x] |
| 3 | **Vitest RED dulu** — helper shared `bukti.ts` (validator tipe/ukuran ≤1 MB + penyusun path **N1: {business_id}/{entry_id}/{uuid}.{ext} — nama asli TIDAK tersimpan** + sanitasi untuk ekstensi/validasi) | test+kode | `packages/shared/src/bukti.ts` · `packages/shared/src/index.ts` · `packages/shared/src/bukti.test.ts` (atau pola test existing) | [x] |
| 3b | **Smoke RED anti-overtake (#115-1)** — CEK23–CEK26 DITULIS & DIJALANKAN **SEBELUM T4 di-push** vs bundle pra-0028 yang live (bukti CEK0 + log run) → 4 FAIL (elemen belum ada) + sisanya PASS | test | `tests/g8-smoke.spec.ts` · `docs/evidence/0028/red-run/` | [x] |
| 4 | **Wiring UI** — hook `use-bukti.ts` (query bukti per entry, upload, hapus, signedUrl) + seksi bukti di **kedua modal** + chip riwayat + lightbox + guard tipe/ukuran + **ganti POLA_TERLARANG bukti** di spec | UI | `apps/web/src/hooks/use-bukti.ts` · `apps/web/src/routes/reports-daily.tsx` · `tests/g8-smoke.spec.ts` | [x] |
| 5 | **Smoke staging** CEK0–CEK26 PASS + regresi `--workers=1` (beranda/m8-t10) + BEFORE/AFTER + evidence kanonik | ops | `docs/evidence/0028/staging/` | [x] |
| 6 | **Produksi** — `gh workflow run Production --ref main` → ACC founder → view/migrasi 0028 ter-apply → smoke produksi penuh → **tag `0028-production-v1` SEBELUM docs** | ops | tag + evidence `docs/evidence/0028/produksi/` | [x] |
| 7 | **Review + laporan** — `/ecc-review` CEK1–CEK10 (jq retest kanonik) + LESSONS #116 + AGENTS + ROADMAP + plan SELESAI + verify-manual-founder | docs | `docs/evidence/0028/review.json` · `LESSONS-LEARNED.md` · `AGENTS.md` · `docs/ROADMAP.md` | [x] |

## Desain migrasi 0028 (detail — sumber: ACC GATE PREP + pola 0019/0020)

```sql
-- 1. Bucket privat (pola 0019 + webp dari 0020; Q3b: limit di CONFIG bucket)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bukti-transaksi','bukti-transaksi', false, 1048576,
        array['image/jpeg','image/png','image/webp']::text[])
on conflict (id) do nothing;

-- 2. Tabel lampiran (mutable; JURNAL TIDAK disentuh)
create table public.journal_bukti (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  entry_id uuid not null unique
    references public.journal_entries (id) on delete restrict, -- unik per entry; RESTRICT
  bukti_path text not null check (char_length(btrim(bukti_path)) between 1 and 300),
  dibuat_pada timestamptz not null default now(),
  -- Q3a: path wajib {business_id}/{entry_id}/{file}
  constraint bukti_path_pemilik check (
    split_part(bukti_path, '/', 1) = business_id::text
    and split_part(bukti_path, '/', 2) = entry_id::text
  )
);

-- 3. RLS owner (pola 0019) + grants (authenticated saja; REVOKE anon/service_role — #74)
alter table public.journal_bukti enable row level security;
create policy journal_bukti_select_own ... using (business_id in (
  select b.id from public.businesses b where b.owner_id = auth.uid()));
-- insert (with check) / update / delete — 4 policy sama pola
grant select, insert, update, delete on public.journal_bukti to authenticated;
revoke all on public.journal_bukti from anon, service_role;

-- 4. Policy Storage 4 arah di storage.objects (bucket_id='bukti-transaksi',
--    folder pertama = business_id milik auth.uid() — pola 0019 persis)
```

- **TIDAK ADA**: RPC baru, kolom baru di `journal_entries` (immutable), enum
  baru, endpoint Worker, perubahan `post_journal`/`_post_payment`.
- Entri jurnal dibuat oleh RPC existing (`catat_pengeluaran`/`catat_pemasukan`
  — returns uuid) — **signature tidak berubah**.
- Upload/hapus/ganti = supabase-js Storage + insert/delete `journal_bukti`
  (RLS owner). Ganti = delete object + delete baris + upload baru.
- Rollback: `drop table public.journal_bukti` + drop policy storage (orphan
  bucket diterima) — forward-only.

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

### pgTAP `0028_bukti_transaksi_test.sql` (fixture pola 0019: biz_a/biz_b + JWT)

Fixture gambar **SINTETIS** (Q4): PNG 1×1 polos base64 tetap di test — BUKAN
foto struk asli. Entri jurnal fixture = via RPC existing (T9
`catat_pengeluaran` → biz_a; T14 `catat_pemasukan` → biz_a; satu entri biz_b)
— uang tetap dari RPC nyata (pola 0026/0027), journal tidak di-INSERT langsung.

| # | Test | Fixture (sumber dok) | Assert | RED proof | File |
|---|---|---|---|---|---|
| P1 | Tabel ada | ACC Q2 (tabel baru) | `has_table('journal_bukti', 'public')` | `42P01 relation "journal_bukti" does not exist` (stash migrasi + db reset) | test 0028 |
| P2 | Kolom eksak | §3 | columns_are ⊇ {id, business_id, entry_id, bukti_path, dibuat_pada} | 42P01 | test 0028 |
| P3 | FK RESTRICT | ACC Q2 (RESTRICT) | `has_column`+`fk` entry_id→journal_entries ON DELETE RESTRICT; **throws saat delete entry ber-bukti** (23503) | 42P01 | test 0028 |
| P4 | Unik per entry | brief ("unik per entry") | `has_index` unique entry_id; insert 2× entry sama → throws (23505) | 42P01 | test 0028 |
| P5 | CHECK path | ACC Q3a | path `b_id_lain/…` atau `b_id/salah/…` → throws (23514) | 42P01 | test 0028 |
| P6 | RLS owner | rules/00 §5 | owner A lihat 2 buktinya; owner B 0 baris (lintas usaha ditolak); insert baris business B oleh A → throws | 42P01 | test 0028 |
| P7 | Anon tidak bisa | #74 | anon select = 0 baris; anon insert → throws 42501; `has_table_privilege(anon/service_role)` = false | 42P01 | test 0028 |
| P8 | Bucket config | ACC Q3b + pola 0019 | `public=false`; `file_size_limit=1048576`; mime `@>` {jpeg,png,webp} | bucket tidak ada → NULL ≠ false (is false gagal) | test 0028 |
| P9 | 4 policy storage | ACC Q3a | count pg_policies `bukti_transaksi%` = 4 | 0 ≠ 4 | test 0028 |
| P10 | Storage RLS | pola 0019 §5 | anon insert objek → 42501; owner A path folder b_id B → 42501; owner A path sendiri lives_ok; anon count = 0 | policy absen → insert anon BERHASIL (lives gagal) / 0 ≠ 4 | test 0028 |
| P11 | Jurnal tetap immutable | HARD-RULES #1 + ACC Q2 | hapus baris bukti → entry tetap ada; update journal_entries TIDAK tersentuh; regresi test immutable #15–16 hijau | 42P01 | test 0028 |
| P12 | Grants authenticated | pola 0019:60 | has_table_privilege authenticated (4 aksi) = true | 42P01 | test 0028 |

Regresi penuh: `supabase test db --db-url 127.0.0.1 --workdir packages` →
**Files=27→28, Tests=791→±810** (angka eksak dicatat dari log, HARD-RULES §5).

### Vitest `bukti.ts` (RED dulu — modul absen `Cannot find module`)

| # | Test | Fixture | Assert | RED proof | File |
|---|---|---|---|---|---|
| V1 | Ukuran ≤1 MB | 1.048.576 B | ok=true | Cannot find module | shared/bukti.test.ts |
| V2 | Ukuran >1 MB | 1.048.577 B | ok=false + pesan eksak "Maksimal 1 MB" | Cannot find module | idem |
| V3 | Tipe diizinkan | image/jpeg, image/png, image/webp | ok | idem | idem |
| V4 | Tipe ditolak | image/gif, application/pdf | ok=false "Format harus JPG, PNG, atau WEBP" | idem | idem |
| V5 | Path builder **N1** | b_id + entry_id + nama | `"{b}/{entry}/{uuid}.{ext}"` — **nama asli TIDAK pernah tersimpan** (uuid dari crypto); sanitasi dipakai untuk validasi EKSTENSI saja (jpeg/png/webp dari nama & mime) | idem | idem |
| V6 | Nama kosong | '' | throws | idem | idem |
| V7 | Konstanta | MAKS_BUKTI | === 1_048_576 (persis config bucket Q3b) | idem | idem |

Target: **Vitest 455→462** (+7). `money.ts` NOL sentuhan (#99-3).

### Smoke CEK23–CEK26 (RED dulu #115-1; POLA_TERLARANG bukti dilepas)

| # | Test | Fixture | Assert | RED proof | File |
|---|---|---|---|---|---|
| C23 | Seksi keluar + alur simpan+upload | gambar sintetis PNG via `setInputFiles` | label eksak "Bukti Struk / Nota Belanja" + "Opsional" + tombol "Foto Nota Baru"; simpan → chip riwayat "Bukti terlampir"; **N2: klik ✕ preview → chip hilang + object 404 (delete object + baris, owner-only)** | seksi `data-bukti-keluar` absen di bundle pra-0028 → FAIL | g8-smoke |
| C24 | Signed URL + lightbox | baris C23 | klik chip → lightbox `data-bukti-lightbox` + `<img>` signed URL fetch HTTP 200 + `content-type: image/*` + **N3: TTL 10 mnt + re-fetch saat kedaluwarsa (pola QRIS) — lightbox tidak menampilkan broken image** | elemen absen → FAIL | g8-smoke |
| C25 | Seksi masuk + preview-card | gambar sintetis | label eksak "Bukti Transfer / Catatan Kas" + "Lampirkan Foto Bukti Transfer"; setelah upload → preview (thumbnail + "Terlampir" + ✕) — **pola keluar (ACC Q1)**; chip riwayat ikut | seksi absen → FAIL | g8-smoke |
| C26 | Negatif + absensi | file >1 MB + file .gif | pesan jujur ditolak (TIDAK tersimpan bukti, entry TIDAK dibuat); bukti TIDAK muncul di `/t/*` dan `/toko/*` (guard absensi ACC Q3c) | validator absen → file besar lolos → FAIL | g8-smoke |

Semua smoke: env lengkap per call (`PWA_BASE_URL/SMOKE_SUPABASE_URL/
SMOKE_ANON_KEY/SMOKE_EXPECT_BUNDLE/SMOKE_EVIDENCE/SMOKE_DESKTOP/
SMOKE_SESSION_JSON`); **mask PII** — tanpa href WA/nomor telepon; **gambar
fixture = sintetis** (Q4); data uji = bisnis **TEST-.** (#99-6).

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| DB (migrasi+RLS+pgTAP+types) | GLM 5.3 Flash (penulis tunggal) | migrasi 0028, test 0028, types, DATA-MODEL, API-CONTRACTS | **SERIAL** | CI db-tests hijau |
| Shared helper | GLM 5.3 Flash | `packages/shared/src/bukti.ts` + test + index | serial (setelah T2) | Vitest hijau |
| Smoke RED | GLM 5.3 Flash | `tests/g8-smoke.spec.ts` (CEK23–26 + lepas 2 pola) | serial (setelah T3, sebelum T4) | log run tersimpan |
| UI | GLM 5.3 Flash | `use-bukti.ts`, `reports-daily.tsx` | serial (setelah smoke RED) | CI quality |
| Evidence/docs | GLM 5.3 Flash | `docs/evidence/0028/*`, plan, LESSONS, AGENTS, ROADMAP | paralel-aman | review |

Satu penulis untuk semua lane (seri tunggal sesi ini) — SWARM-DISCIPLINE
tetap dipatuhi: DB serial, tidak ada lane paralel yang menyentuh area sama.

## Test pendukung

- **Negatif RLS**: user B (owner biz_b) select/insert/delete bukti biz_a → 0
  baris / throws 42501 (pgTAP P6) + smoke C26 lintas usaha via REST (anon key
  user B → 0 baris).
- **Edge**: (1) file >1 MB ditolak klien **dan** bucket (Q3b); (2) path folder
  salah ditolak CHECK (P5) + policy storage (P10); (3) entry ber-bukti tidak
  bisa dihapus (RESTRICT — jurnal immutable); (4) gagal upload → entry tetap
  sah + pesan jujur (C26; CEK negatif UI); (5) jurnal tidak di-INSERT langsung
  di fixture — semua via RPC (pola 0026).

## Definition of Done

- [ ] pgTAP **Files=28, Tests=±810** (regresi penuh; angka eksak dari log CI —
      HARD-RULES §5) + RED `42P01` tersimpan.
- [ ] Vitest **462** (455+7) + RED modul-absen tersimpan.
- [ ] Smoke **CEK0–CEK26** PASS staging + produksi (CEK0 verifikasi bundle) +
      regresi `--workers=1` beranda/m8-t10 PASS.
- [ ] Golden test terbukti MERAH dulu (pgTAP + Vitest + smoke RED vs bundle
      pra-0028 — #115-1; bukti di `docs/evidence/0028/red-*`).
- [ ] RLS teruji lintas usaha (user B 0 baris; anon 0/42501).
- [ ] Bukti TIDAK muncul di halaman publik (CEK26).
- [ ] Verify manual founder ≤24 jam (incognito + refresh ×2) — checklist
      V1–V12 di `docs/evidence/0028/verify-manual-founder.md`.
- [ ] Review MERGE (CEK1–CEK10; area terlarang nol — `git diff --name-only`
      pola eksplisit #101).
- [ ] Evidence `docs/evidence/0028/` kanonik sejak task pertama (#101) +
      provenance (CI run, bundle hash, Worker Version ID, rollback, tag).
- [ ] Status AGENTS.md + LESSONS-LEARNED #116 + ROADMAP diperbarui; merge ≤14
      Des; checkpoint 19 Des = status Track D founder.

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Policy storage memblokir client-side signed URL/upload (Q5) | Cek awal T4 dengan 1 percobaan; bila gagal → **STOP, tanya founder** (dilarang endpoint Worker diam-diam) |
| RED-overtake (CI auto-deploy memasang bundle baru sebelum RED) | Smoke RED dijalankan SEBELUM T4 di-push vs bundle pra-0028 + CEK0 hash (#115-1) |
| PII foto struk | bucket privat + signed URL 10 mnt owner + fixture sintetis (Q4) + mask evidence + CEK26 absensi halaman publik |
| Entry tersimpan tapi upload gagal (jaringan/kuota) | alur dua-fase + pesan jujur "tersimpan, bukti gagal diunggah" + entry tetap sah + CEK negatif |
| Aset jurnal tersentuh tak sengaja | migrasi murni create-new; `git diff --name-only` cek area terlarang; pgTAP P11 immutable + regresi #15–16 |
| 2 blok seksi bukti tertukar antar-modal (indentasi identik, #115-4) | oldString edit-tool pakai konteks unik lintas-komponen; tsc + CEK label eksak kedua modal |
| Migrasi gagal di produksi (bucket insert conflict) | `on conflict (id) do nothing` + pola 0019 sudah terbukti ter-apply produksi |

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **pgTAP FK RESTRICT**: assert awal = throws 23503; faktanya klien tanpa grant
  DELETE `journal_entries` → **42501** (immutable total, HARD-RULES #1) —
  diperbaiki: assert katalog `confdeltype='r'` (RESTRICT deklaratif) + throws
  42501 dengan label jujur; plan(28)→plan(30) (bad-plan, kelebihan hitung).
- **Vitest +8 bukan +7**: edge file kosong (0 B) ikut dites — non-blokir.
- **Smoke assert diperbaiki 3×** (semua fungsi UI sudah benar): label
  toLowerCase (#115-5 CSS uppercase), toast regex ("& bukti tersimpan"),
  verifikasi object hilang via **POST /object/sign** (GET signed URL = stale
  200 walau object terhapus — bukti: DELETE 200 + bucket list tanpa yatim),
  bukti uji menumpang lintas-run (#99; owner >1 usaha) → assert before/after.
- **Guard jalur RED**: elemen absen → catat FAIL + lanjut (run RED tetap
  menyimpan JSON 27 PASS + 4 FAIL — bukan throw sebelum write).

## Hasil produksi (T6, 9 Des)

- Tag **`0028-production-v1` → `2f685d0`** (SEBELUM docs, #75).
- CI `48258546848` (workflow_dispatch + approval founder); **migrasi `0028`
  ter-apply produksi**; bundle `index-Ddn4PWy6.js`; Worker
  `f8bf3e1b-96d5-4935-8d4f-b773142f901b`; rollback `daaca750-…` (0026).
- Smoke produksi: **g8 31/31 PASS (1,1 mnt)** — seksi keluar+simpan+upload+chip
  + path N1 uuid; lightbox signed URL 200 image/jpeg; hapus (chip hilang +
  baris 0 + object sign 400); ganti (unique 23505); seksi masuk + preview +
  chip; file besar/gif ditolak; anon 401; absensi publik 0 bocor · beranda +
  m8-t10 **2/2 19,2 dtk** · health OK.
- Angka kanonik: **pgTAP `Files=28, Tests=821`** (791+30) · **Vitest `463`**
  (455+8; dari log CI).

## Review (/ecc-review, 9 Des) — verdict: **MERGE**

Bukti: `docs/evidence/0028/review.json` (CEK1–CEK10, 10 pass, 5 temuan
non-blokir). Area terlarang **nol**; Q1–Q5 + N1–N3 ditegakkan; tag sebelum
docs; mask PII (fixture sintetis Q4); soak ≤14 Des.

## BACKLOG (temuan sesi ini yang di luar scope — tanpa ACC tidak dibuka)

- Tombol "Batalkan pengeluaran/pemasukan" (reversi UI — RPC reversi sudah ada).
- Pemetaan nama rekening `bank_accounts` ke pill Saldo (ambigu bila >1).
- Persistensi toggle mata; lampiran bukti pasca-simpan (chip tambah bukti
  kemudian — desain tidak menggambar; dari risiko upload gagal).
- G8f (poles warna kartu + header toko di laporan); gateway billing (Track D).
