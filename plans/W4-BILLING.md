# W4-BILLING — Task ④ Billing langganan (slice launch: aktivasi manual)

> dibuat 3 Des 2026 · status: **PREP ACC → PLAN (ACC founder 3 Des: 5/5 gate,
> "lanjutkan acc") — EKSEKUSI** · ceiling ≤16 Des · lane serial ①→④ (all-GLM ACC).
> Tag pola #75 **`billing-production-v1`**. Keputusan ACC: (1) scope tabel+RPC
> admin+UI admin minimal, TANPA gateway/invoice; (2) trial 14 hari = opsi B
> (admin mengaktifkan kohort); (3) tanpa pemblokiran fitur (soft); (4) daftar
> admin = tabel `app_admins` (auditable; seed via runbook, bukan env);
> (5) Midtrans/Xendit ditunda pasca-launch (ADR-6), pembayaran manual
> terdokumentasi.

## 1. Tujuan sesi + kondisi staging setelah sesi

Admin (founder) dapat mengaktifkan/memperpanjang langganan STARTER per usaha
(trial 14 hari atau aktif) dari `/admin/billing`; pemilik usaha melihat status
langganannya di Pengaturan; fitur TIDAK diblokir (soft). Setelah sesi: pgTAP
0022 hijau, Vitest +N, smoke billing hijau, staging ter-deploy; produksi setelah
ACC promosi.

## 2. Task berurutan (urutan beku)

| # | Task | File utama | Status |
|---|---|---|---|
| ① | PLAN lengkap + golden matrix (file ini) | `plans/W4-BILLING.md` | [x] |
| ② | RED pgTAP 0022 (tabel/RPC belum ada) | `packages/supabase/tests/0022_billing_langganan_test.sql` | [x] |
| ③ | Migrasi `0022_billing_langganan.sql` (tabel app_admins + subscriptions, RLS, 3 RPC) | `packages/supabase/migrations/0022_billing_langganan.sql` | [x] |
| ④ | HIJAU pgTAP 27/27 + `supabase gen types` | `packages/supabase/types/db.ts` | [x] |
| ⑤ | RED unit formatter langganan → implement (8/8 hijau) | `apps/web/src/lib/langganan.ts` + `.test.ts` | [x] |
| ⑥ | Hook + UI admin `/admin/billing` + kartu status di Pengaturan | `apps/web/src/hooks/use-langganan.ts`, `routes/admin-billing.tsx`, `routes/settings.tsx`, `main.tsx` | [x] |
| ⑦ | Smoke billing (admin aktifkan → owner lihat; anon ditolak) | `tests/billing-smoke.spec.ts` | [~] menunggu deploy staging |
| ⑧ | CI staging → smoke staging → ACC promosi → produksi → smoke → **tag** sebelum docs | — | [ ] |
| ⑨ | Evidence `docs/evidence/billing/` + AGENTS/LESSONS/ROADMAP | — | [ ] |

## 3. Golden test matrix (DIBEKUKAN)

Target: pgTAP **631 → 658** (27 assertion 0022) · Vitest **338 → 346** (+8 unit
langganan) · smoke billing **+4 CEK**.

### 3a. pgTAP `0022_billing_langganan_test.sql` (24)

| # | Assert | RED proof |
|---|---|---|
| 1 | Tabel `app_admins` ada | to_regclass('public.app_admins') not null |
| 2 | Tabel `subscriptions` ada | to_regclass('public.subscriptions') not null |
| 3 | anon/authenticated TIDAK bisa SELECT `app_admins` | throws 42501 |
| 4 | `is_app_admin()` anon ditolak | throws 42501 |
| 5 | `is_app_admin()` non-admin = false | select |
| 6 | `is_app_admin()` admin = true | select |
| 7 | `subscriptions` RLS: owner A hanya lihat miliknya | count=1 |
| 8 | `subscriptions` RLS: owner A tidak lihat B | count baris B=0 |
| 9 | admin melihat semua langganan | count=2 |
| 10 | authenticated tidak bisa INSERT langsung | throws 42501 |
| 11 | authenticated tidak bisa UPDATE langsung | throws 42501 |
| 12 | authenticated tidak bisa DELETE langsung | throws 42501 |
| 13 | RPC non-admin ditolak BUKAN_ADMIN | throws 42501 |
| 14 | RPC durasi 0 / 367 ditolak | throws 22023 |
| 15 | RPC business tidak ada ditolak | throws P0002/22023 |
| 16 | admin aktivasi TRIAL 14: status TRIAL | select |
| 17 | berakhir ≈ now()+14 hari (toleransi 5 menit) | between |
| 18 | dibuat_oleh = admin | select |
| 19 | perpanjang membuat status AKTIF + berakhir bertambah ≥ sebelumnya | select |
| 20 | satu baris aktif per business (partial unique) | throws 23505 saat insert manual kedua |
| 21 | riwayat: baris lama tetap ada setelah perpanjang (update, bukan duplikat) | count=1 |
| 22 | `admin_daftar_pelanggan()` non-admin ditolak | throws 42501 |
| 23 | `admin_daftar_pelanggan()` admin memuat nama + status berakhir | row |
| 24 | grant execute RPC hanya authenticated (anon ditolak) | throws 42501 |

### 3b. Vitest `langganan.test.ts` (8)

- label status (TRIAL/AKTIF/SELESAI/DIBATALKAN) sesuai definisi kanonik;
- hari tersisa (bulat ke atas, 0 bila lewat, negatif → 0);
- format "berakhir s.d. d MMM yyyy" WIB;
- `statusLangganan` null → "Belum aktif";
- trial <=14 hari tampil "Trial";
- guard: paket selain STARTER ditolak tipe (compile-time) / fallback label;
- form validasi durasi 1–366;
- soft: tidak ada fungsi yang mengembalikan `blokir` (guard test).

### 3c. Smoke `billing-smoke.spec.ts` (+4 CEK)

| CEK | Assert |
|---|---|
| CEK1 | non-admin buka `/admin/billing` → "Tidak berwenang" (tidak ada data pelanggan) |
| CEK2 | admin buka `/admin/billing` → daftar usaha tampil + form aktifkan |
| CEK3 | admin aktifkan TRIAL 14 untuk usaha uji → baris status TRIAL tampil; owner di `/settings` melihat "Trial" |
| CEK4 | restore: batalkan/perpendek? — baris uji dihapus via SQL restore (superuser sesi) dan status owner kembali "Belum aktif"/semula |

Fixture diturunkan dari Blueprint §12.2 (STARTER), DoD launch #5/#6, instruksi
founder 3 Des (baseline manual), dan skema `businesses.plan` (0002).

## 4. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| DB (migrasi+RLS+RPC) | 1 penulis | `packages/supabase/migrations/0022*`, `tests/0022*`, `types/db.ts` | **serial, satu-satunya** | pgTAP merah→hijau |
| App | 1 penulis | `lib/langganan*`, `hooks/use-langganan.ts`, `routes/admin-billing.tsx`, `routes/settings.tsx`, `main.tsx`, `tests/billing-smoke.spec.ts` | serial setelah DB | golden beku |
| Docs | sama | AGENTS/LESSONS/ROADMAP + evidence | serial | tag-before-docs |

## 5. DoD

- [x] RED pgTAP (relasi belum ada) + RED unit terbukti; HIJAU pgTAP **658** (27
      assertion) + Vitest **346** (8 unit).
- [x] `pnpm typecheck`/lint/build/mojibake hijau; gen types di-commit.
- [x] Smoke billing staging **5/5 18,8 dtk** + regresi beranda 6,1 + G1 28,0 +
      katalog 22/22.
- [x] CI staging 4/4 (`47067598628`) → ACC promosi → produksi `47068008058` →
      smoke produksi billing 5/5 19,8 + beranda 6,0 + G1 19,3 + katalog 22/22
      19,2 → **tag `billing-production-v1` → `e090617`** sebelum docs (pola #75).
- [x] Evidence `docs/evidence/billing/` + `produksi/provenance.txt`; AGENTS +
      LESSONS #95 + ROADMAP.

## 6. Risiko + mitigasi + rollback

| Risiko | Mitigasi |
|---|---|
| RLS bocor (langganan lintas usaha) | pgTAP #7–9 + REVOKE tulis; admin-only RPC guard |
| Admin seed salah | `app_admins` diisi via runbook oleh superuser; RPC guard `auth.uid()` |
| Gate keras tidak sengaja | Tidak ada kode pemblokiran; unit #8 mengunci "tanpa blokir" |
| Unique partial bentrok | RPC memakai update jika ada baris aktif; pgTAP #20–21 |
| Rollback | Tanpa perubahan app breaking; DB forward-only (0022 additive). Rollback Worker ke `61c3d38a…` |

## 7. BACKLOG

- Gateway Midtrans/Xendit + invoice (ADR-6) pasca-launch.
- Landing trial otomatis + onboarding trial 14 hari (DoD #5) pasca-launch.
- R2 backup penuh (rule 03) + Sentry SDK (menunggu ACC).

## Review penutup (5 Des 2026) — verdict MERGE

- DoD terbukti: task `[x]`, golden test hijau, smoke staging+produksi, evidence.
- Deviasi dicatat: tag/penutup docs dibuat setelah deploy pada fix domain (#75
  dicatat di REVIEW F1); batas Cloudflare pada navigasi HP = lingkungan (ACC
  founder 5 Des), bukan blocker.
- Bukti: `docs/evidence/` terkait + `docs/evidence/domain-app-gerailo/retest-results.json`;
  kanonik pgTAP **Files=22, Tests=658**, Vitest **349**.
