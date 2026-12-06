# W4-LAUNCH-GATE — Menutup sisa launch-gate (menjelang cycle poles UI Stitch)

> dibuat 6 Des 2026 · status: **SELESAI — PRODUKSI 6 Des (tag
> `launch-gate-production-v1` → `f851ead`)** · ceiling ≤16 Des (freeze 7 Des)
> · tag pola #75 · lane: 1 penulis serial (all-GLM ACC).
> Tabu tetap: jurnal/`_post_payment`, parser M3, status/enum baru, `vite.config.ts`,
> perubahan RPC 0022, schema besar. Deploy hanya CI `main` + tag + ACC + smoke.

## 0. Keputusan ACC yang mengikat (6 Des)

> **Syarat pengikat tambahan (ACC founder 6 Des, catat di API-CONTRACTS + AGENTS):**
> 1. **Kontrak RPC**: `trial_start()` **TANPA parameter** — business selalu dari
>    `auth.uid()` (IDOR tertutup by construction); bila butuh parameter → berhenti,
>    minta ACC ulang. (pgTAP #3/#9/#18/#19 membuktikannya.)
> 2. **Task ⑪ iOS + CEK10 founder-manual** wajib sebelum tag (script/langkah dikirim
>    dulu; hasil pass/fail ke evidence + tabel gate pra-pilot; tanpa kode baru).
> 3. **PostHog** hanya "set key + deploy + verifikasi event" bila kode pengirim
>    event (fetch murni) sudah ada; bila perlu kode/SDK baru → berhenti, ACC terpisah.
> 4. **Kartu Langganan**: bila UI belum mengenal TRIAL, tambah cabang tampilan
>    (bukan enum baru); smoke L4 = bukti.
> Catatan disetujui: CTA langsung `/auth/register` + `/daftar` alias publik
> (deviasi kecil §0.2, perilaku user identik); L3 Mailpit bila email tak tertangkap
> → assert alternatif (auth user terbentuk/sesi aktif) + catat metode; root `/`
> anonim tidak diubah cycle ini (backlog: `/` anonim → `/mulai`, minta ACC nanti);
> label "9 task" dirapikan menjadi 10 baris + ⑪; saat teks hukum difinalkan (Track
> B), `/privasi` wajib menyebut analitik penggunaan (PostHog) pada halaman publik.

1. **Scope = tepat 7 butir** ①–⑦; potongan post-launch disetujui: catat uang
   keluar (G8), layar Keuangan tunggal (G6), M9 Fase 2 `order_leads`, gateway
   otomatis, laporan formal. **Poles UI = cycle berikutnya.**
2. **Landing minimal**: 1 halaman publik — pitch 3 blok + tombol **“Mulai 14 hari”**
   → `/daftar`. Statis, **tanpa dependency baru, tanpa query Supabase**, footer
   link `/privasi` + `/syarat`, **jangan ubah perilaku login user existing**.
   Konten dibekukan di ACC PLAN (bawah). Polish visual = cycle Stitch berikutnya.
3. **Consent**: tanpa migrasi (`pdpr_consent_at` sejak 0003); **timestamp saja**,
   set saat `verifyOtp` (+ setelah `create_business` untuk user baru); tanpa PII
   tambahan.
4. **Trial**: 1 RPC baru `public.trial_start`, status **TRIAL** existing (0022),
   paket STARTER, durasi **14 hari konstanta**. Mengikat:
   a. hanya untuk business yang **BELUM punya baris `subscriptions` sama sekali**
      (bukan hanya “tidak aktif”) → selain itu exception jelas.
      TRIAL→PAID = Track B; **JANGAN sentuh RPC 0022** cycle ini.
   b. `mulai/berakhir` dihitung **server-side** (`now()`), bukan input klien.
   c. pola keamanan 0021 bila SECURITY DEFINER (**pin search_path**); grant hanya
      `authenticated`; RLS owner-only tetap sumber kebenaran.
   d. kontrak RPC ditulis di `docs/API-CONTRACTS.md` **dalam commit yang sama**.
5. **Golden test**: RED-first; **fixture pgTAP dari MIGRASI 0022** (paket/status/
   mulai/berakhir/catatan/dibuat_oleh) — **BUKAN DATA-MODEL.md** (LESSONS #92);
   assert tambahan: tolak bila business sudah punya baris apa pun. Kanonik
   pgTAP/Vitest + hash bundle baru di-update di AGENTS saat hijau.
6. **Bukti**: `docs/evidence/launch-gate/`; `retest-results.json` memuat **pemetaan
   CEK↔nomor DoD**; laporan penutup membawa **tabel 13 DoD** (klaim: “11 terbukti;
   #11 menunggu pilot; #13 menunggu tanggal freeze” — dilarang klaim 100%). Tag
   **dipotong SEBELUM docs penutup** (#75). Tanpa PII; smoke hanya business
   **TEST-…**.
7. **Stop condition**: (a) Sentry tanpa DSN di akhir cycle; (b) teks hukum tidak
   tersedia saat EXECUTE selesai; (c) DoD #5 diputuskan ditunda → launch mundur
   **via changelog SSoT** (dilarang klaim selesai).
8. Tambahan: **Sentry dependency `@sentry/*` ACC sekarang** — ④ dieksekusi begitu
   `VITE_SENTRY_DSN` tersedia (secret CI, bukan repo; init **no-op bila kosong**).
   **Status page = nol kode** (UptimeRobot ke `/health`, founder).
   **PostHog**: SDK `posthog-js` **tidak** dipasang (event katalog sudah fetch
   murni); hanya set `VITE_POSTHOG_KEY` + deploy + verifikasi event; jika SDK
   diminta → ACC terpisah. **Sinkron DATA-MODEL** docs-only mengikuti 0022
   (hapus `ref_pembayaran`/`periode`); aturan permanen baru: **MIGRASI = SSoT**,
   DATA-MODEL disinkron tiap akhir cycle yang menyentuh DB (catat LESSONS saat
   commit).

## 1. Tujuan & kondisi akhir

Menutup sisa launch-gate agar **cycle ditutup**: 13 DoD terbukti (kecuali #11
pilot, #13 tanggal), gate pra-pilot hijau. Setelah sesi: `app.gerailo.com` punya
landing minimal + registrasi wajib consent + trial 14 hari otomatis (business
TEST-…), Sentry terpasang (no-op bila DSN kosong), dok fallback billing, PostHog
event nyata, docs sinkron.

## 2. Task berurutan (urutan beku sesuai ACC §7)

| # | Task | File utama | Status |
|---|---|---|---|
| ① | Sinkron docs: DATA-MODEL↔0022 + kontrak `trial_start` (docs-only) | `docs/DATA-MODEL.md`, `docs/API-CONTRACTS.md` | [x] |
| ② | RED pgTAP 0023 → migrasi `0023_trial_start.sql` → HIJAU + `supabase gen types` | `packages/supabase/migrations/0023*`, `tests/0023*`, `types/db.ts` | [x] |
| ③ | RED unit consent → implement set `pdpr_consent_at` (verifyOtp + onboarding) | `apps/web/src/lib/consent-pdp.ts(+test)`, `routes/auth.tsx`, `onboarding.tsx` | [x] |
| ④ | RED unit konten landing → implement `/mulai` (statis) + alias `/daftar` → `/auth/register` | `apps/web/src/lib/landing-konten.ts(+test)`, `routes/mulai.tsx`, `main.tsx` | [x] |
| ⑤ | RED smoke launch-gate (+6 CEK, staging business TEST-…) → wiring trial_start di onboarding | `tests/launch-gate-smoke.spec.ts`, `onboarding.tsx` | [x] |
| ⑥ | Dok fallback billing manual (DoD #6) — docs + runbook | `docs/RUNBOOK-PILOT.md`, `docs/ENV-SETUP.md` | [x] |
| ⑦ | PostHog: minta founder set `VITE_POSTHOG_KEY` (Variables) → deploy staging → verifikasi event `katalog_view`/`wa_click` | CI vars (founder) | [x] |
| ⑧ | Sentry: install `@sentry/react` (ACC), init `VITE_SENTRY_DSN` **no-op kosong**, tanpa PII; health `200` tetap | `apps/web/src/lib/sentry-init.ts(+test)`, `main.tsx`, `package.json` | [x] |
| ⑨ | CI staging → ACC promosi → produksi → smoke produksi → **tag `launch-gate-production-v1` SEBELUM docs** (#75) | — | [x] |
| ⑩ | Bukti: `docs/evidence/launch-gate/` + pemetaan CEK↔DoD + tabel 13 DoD + AGENTS/LESSONS/ROADMAP + laporan | — | [x] |
| ⑪ | **iOS + CEK10 validasi founder-manual** (syarat baru 6 Des): agent kirim script/langkah CEK **sebelum tag ⑨**; founder jalankan di iPhone; hasil pass/fail masuk evidence + tabel gate pra-pilot. Fail fungsional berat = tunda tag + triage; fail kosmetik = catat, tag jalan. **Tidak ada kode baru** untuk butir ini | `docs/evidence/launch-gate/ios-cek10.md` | [x] checklist terkirim; hasil founder manual menyusul (tercatat gate pra-pilot) |

## Review penutup (6 Des 2026) — verdict MERGE

- DoD terbukti: task ①–⑩ `[x]`, ⑪ checklist terkirim sebelum tag (hasil founder
  manual menyusul — dicatat gate pra-pilot); RED pgTAP/Vitest/unit/landing
  terbukti; kanonik pgTAP **Files=23, Tests=678** (CI `47630788967`), Vitest
  **358** (=355 target +3 unit sentry; dicatat REVIEW).
- Produksi: CI `47632620798` @ `f851ead`; migrasi **0023** applied; bundle
  `index-CH890bxv.js`; Worker `26bb0888-…`; tag `launch-gate-production-v1`
  **sebelum docs** (#75).
- Deviasi dicatat: PostHog **tanpa SDK** (fetch murni sudah ada — syarat 3);
  Sentry DSN via GitHub Variables (bukan secret, karena masuk bundle publik);
  fallback consent **kolom businesses** (grant 0003:17 terbukti — koreksi
  LESSONS #92) alih-alih user_metadata; smoke L3a assert validasi HTML5 native
  (bukan role-alert); Vitest +3 di atas target ACC.
- Bukti: `docs/evidence/launch-gate/` (RED pgTAP/unit/landing/smoke; staging 12/12;
  produksi 12/12 + regresi 5 suite) + `provenance.txt`.

## 3. Golden test matrix (DIBEKUKAN)

Target angka: pgTAP **658 → 678** (0023 plan(20)) · Vitest **349 → 355** (+6:
landing-konten 3, consent-pdp 3) · smoke launch-gate **+6 CEK** · regresi tetap
(G1 18, beranda 5, legal 5, katalog 22, billing 5).

### 3a. pgTAP `0023_trial_start_test.sql` — plan(20), RED `42883`

| # | Assert | Sumber dokumen |
|---|---|---|
| 1 | `has_function('public','trial_start')` | ACC kontrak |
| 2 | anon memanggil → `42501` (grant hanya authenticated) | ACC §2c |
| 3 | authenticated **tanpa business** → `P0002 BISNIS_TIDAK_ADA` | ACC §2a |
| 4 | owner business tanpa baris → insert sukses | ACC §2a; 0022 |
| 5 | `paket='STARTER'` | blueprint v2.2 §12.2; 0022 check |
| 6 | `status='TRIAL'` | 0022 check (tanpa enum baru — HARD-RULES #2) |
| 7 | `berakhir ≈ now()+14d` (toleransi 5 mnt) | ACC §2b (konstanta server) |
| 8 | `mulai ≈ now()` | ACC §2b |
| 9 | `dibuat_oleh = auth.uid()` | 0022 kolom |
| 10 | panggil ulang (sudah ada baris aktif) → exception `SUDAH_PUNYA_LANGGANAN` | ACC §2a |
| 11 | business dengan baris **SELESAI** (non-aktif pun) → ditolak | ACC §2a “belum punya baris sama sekali” |
| 12 | partial unique tetap terjaga (tidak ada 2 baris aktif) | 0022 index |
| 13 | owner A select `subscriptions` miliknya = 1 | 0022 RLS |
| 14 | owner B tidak melihat baris owner A | 0022 RLS |
| 15 | authenticated INSERT/UPDATE/DELETE langsung → `42501` | 0022 REVOKE |
| 16 | RPC berjalan meski `subscriptions` REVOKE tulis (SECURITY DEFINER) | ACC §2c |
| 17 | `search_path` ter-pin (fungsi proconfig `search_path=public`) | pola 0021 |
| 18 | durasi konstanta **tidak dari input** (RPC tanpa param durasi) | ACC §2b |
| 19 | dua user berbeda → masing-masing dapat TRIAL untuk business masing-masing | 0022 RLS |
| 20 | snapshot total baris tetap 2 (tanpa duplikat lintas pemanggilan) | 0022 |

### 3b. Vitest (RED dulu) — +6

| Test | File | Assert |
|---|---|---|
| L1–L3 | `lib/landing-konten.test.ts` | 3 blok pitch terisi; footer 2 link `/privasi`+`/syarat`; CTA target `/auth/register`; **tanpa** teks janji SLA/fitur belum ada |
| C1–C3 | `lib/consent-pdp.test.ts` | consent **wajib** sebelum kirim OTP (`butuhPersetujuan(false)`→blok); helper set timestamp (timestamp saja, tanpa PII); `sudahSetuju` idempoten |

### 3c. Smoke `tests/launch-gate-smoke.spec.ts` — +6 CEK (staging, business TEST-…)

| CEK | Assert | DoD |
|---|---|---|
| L1 | `/mulai` 200 + 3 blok + footer 2 link; tanpa login | #5 |
| L2 | tombol “Mulai 14 hari” → `/auth/register` (perilaku login existing tak berubah) | #5 |
| L3 | register **tanpa** consent → ditolak; **dengan** consent → kode terkirim (Mailpit dev-lokal) | #8 |
| L4 | setelah onboarding business `TEST-…`: kartu Langganan = **Trial · s.d. +14** | #5 |
| L5 | `pdpr_consent_at` terisi (REST service-role, nilai difilter) + baris TRIAL via RPC | #8/#5 |
| L6 | restore: hapus baris TEST-… (service-role); `fallback billing` docs ada; PostHog event (jika var sudah diset founder) | #6 |

## 4. Lane & kepemilikan

| Lane | Agent | Boleh menulis | Gate |
|---|---|---|---|
| DB | 1 penulis (serial) | `migrations/0023*`, `tests/0023*`, `types/db.ts` | RED→HIJAU; tanpa sentuh 0022/core posting |
| App | 1 penulis (serial, setelah DB) | `lib/landing-konten*`, `lib/consent-pdp*`, `routes/mulai.tsx`, `routes/auth.tsx`, `onboarding.tsx`, `main.tsx`, `lib/sentry-init*`, `tests/launch-gate-smoke.spec.ts` | golden beku |
| Docs | 1 penulis | DATA-MODEL, API-CONTRACTS (commit sama dgn RPC), RUNBOOK, ENV-SETUP, AGENTS/LESSONS/ROADMAP | tag #75 |

## 5. Konten landing minimal (DIBEKUKAN di ACC PLAN ini)

- Route publik `/mulai`; alias `/daftar` → redirect `/auth/register`.
- **Blok 1 (hero)**: judul “Dari chat WhatsApp jadi pesanan, stok, dan laporan.”;
  subteks “Gerailo mengubah chat WA jadi draft order terkonfirmasi — stok terpotong
  otomatis, jurnal double-entry rapi, laporan bisa dipercaya.”; tombol **“Mulai 14
  hari”** → `/auth/register`; teks kecil “Tanpa kartu kredit.”
- **Blok 2 (3 kartu)**: ① “Smart Paste — tempel chat, jadi pesanan.” ② “Katalog &
  halaman pembeli — bagikan lewat WhatsApp.” ③ “Laporan jurnal — double-entry
  sejak hari pertama.”
- **Blok 3 (kejujuran)**: “Pembayaran antar pihak manual ke rekeningmu — platform
  tidak memegang dana.” + “Data usahamu milikmu.” + footer: `Kebijakan Privasi` ·
  `Syarat Layanan`.
- Tanpa gambar besar; teks dari blueprint §1–3 & rules (tanpa janji SLA/fitur
  belum ada); tanpa query Supabase; tanpa dependency.

## 6. DoD

- [x] Semua RED terbukti sebelum implementasi; angka kanonik baru: pgTAP **678**,
      Vitest **355**; CI hijau.
- [x] `pdpr_consent_at` ter-set (verifyOtp & onboarding) tanpa migrasi.
- [x] `trial_start` live; business TEST-… dapat Trial 14; RPC 0022 tak tersentuh.
- [x] `/mulai` live statis; `/daftar` → register; perilaku login existing utuh.
- [x] Fallback billing manual terdokumentasi (DoD #6).
- [x] PostHog event nyata (jika key terpasang) — else no-op jujur + backlog.
- [x] Sentry terpasang, no-op tanpa DSN; stop condition (a) bila DSN tak ada.
- [x] Tag `launch-gate-production-v1` **sebelum docs penutup**; evidence lengkap;
      laporan membawa tabel 13 DoD (“11 terbukti; #11 pilot; #13 tanggal”).

## 7. Risiko & rollback

| Risiko | Mitigasi |
|---|---|
| Landing melebar jadi marketing | Konten dibekukan di plan ini; tanpa gambar/dep; deviasi = minta ACC |
| RPC trial double-call | guard “sudah punya baris apa pun” + partial unique (pgTAP #10–12) |
| RLS bocor | pgTAP #13–15 + REVOKE tetap; trial_start SECURITY DEFINER pin search_path |
| Consent hilang untuk user baru | set di onboarding setelah create_business + test smoke L5 |
| Sentry konflik React 19 | pilih versi stabil terbaru; init lazy no-op; error page tetap jalan |
| Batas Cloudflare pada smoke HP | jeda antar suite; desktop sebagai bukti utama; manual founder |
| Rollback | 0023 forward-only additive; revert kode; Worker rollback ke `c6e3e417-…` |

## 8. Backlog (di luar cycle)

`catat_uang_keluar` (G8) · layar Keuangan tunggal (G6) · M9 Fase 2 `order_leads` ·
gateway otomatis · laporan formal (neraca/CaLK) · aset `immutable` header · SDK
`posthog-js` · review pengacara legal (Track B) · UptimeRobot pasang (founder).
