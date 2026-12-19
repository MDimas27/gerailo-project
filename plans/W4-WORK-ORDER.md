# W4-WORK-ORDER — Fase 7 Work Order (MVP Publish) — Technical Spec & Rencana Eksekusi

> Dibuat oleh `/ecc-plan` pada 19 Desember 2026 · status: **DISETUJUI — ACC GATE PLAN 19 DES 2026 (5 keputusan teknis ACC; T1.1 selesai)**
> Dasar: **ACC PREP GATE (5 keputusan founder + 9 keputusan dikunci)** + **Blueprint v2.9 ACC**
> (`docs/SSOT/Blueprint_v2.9_Amendment_WorkOrder.md`, commit `47bd5ce`).
> Sifat sesi: fitur penuh **DB + RPC/RLS + jurnal + shared/Worker + UI Work Mode + template WA**
> untuk **staging**; production deploy/tag = gate terpisah setelah CI + smoke + tag + approval
> + **verify manual founder HP (WAJIB sebelum production gate)**.
> Catatan: technical spec + plan digabung di file ini; **module doc terpisah belum dibuat** (keputusan Q1).

## Keputusan Founder yang mengikat (ACC PREP 19 Des 2026)

| # | Area | Keputusan |
|---|---|---|
| Q1 | Scope | **7 RPC inti** (`create_work_order`, `assign_technician`, `update_work_progress`, `submit_completion_proof`, `mark_completed`, `record_work_payment`, `get_public_work_order`), **5 tabel**, **4 enum**, RLS matrix, golden test, **6 phase**; checklist/foto **via RPC atomic**; technical spec + plan di `plans/W4-WORK-ORDER.md` (tanpa module doc dulu); OUT: Katalog Layanan Publik, Detail Layanan Quick-Brief, reminder WA opsional = **BACKLOG** |
| Q2 | Data & Safety | **Penulis tunggal serial** (migrasi/RLS/RPC/jurnal). (a) RLS `business_members` **hanya tabel Work Order dulu**; tabel existing (owner existing) **TIDAK disentuh**; teknisi DENY absolut via policy baru. (b) Review Owner: teknisi `submit_completion_proof` → set `proof_submitted_at`; Owner/Admin `mark_completed` → trigger revenue **Tj2 + HPP Tj3**; **tanpa status ke-5**. (c) Tj3 kredit `1-1040` Persediaan Material (material) + `6-6020` Biaya Tenaga (upah teknisi); Tj5 biaya operasional lain (peralatan, transport, dsb) dipicu saat `record_work_payment` tipe `expense` ATAU `submit_completion_proof` jika ada biaya tambahan. (d) Token `/t/{token}` pola M8: `get_public_work_order` masking/rate-limit/no-store; resolver `share_token` (unik, ≥128-bit); rotasi token via RPC; foto bukti **private bucket + signed URL** (bukan public) |
| Q3 | Golden Test | **Fixture Siti Work Order** dikunci: survey→scheduled→in_progress→completed; total 500k, DP 100k, material 150k, teknisi fee 100k; Tj1 Kas 100k/UMP 100k; Tj2 UMP 100k + Piutang 400k / Pendapatan Jasa 500k (hanya Owner mark completed); Tj3 HPP Jasa 250k / (Persediaan Material 150k + Biaya Tenaga 100k); Tj4 Kas 400k/Piutang 400k; laba kotor 250k; UMP & Piutang kembali 0; negatif RLS teknisi; token publik masking/no-store/404 parity; foto after ≥1 wajib; template WA tanpa PII; reversi koreksi mundur dari completed (Tj2/Tj3 reversi) |
| Q4 | Bukti | Evidence folder **`docs/evidence/work-order-dev/`** (kanonik #101). **Verify manual founder HP WAJIB sebelum production gate** |
| Q5 | Risiko | Setuju stop conditions — mitigasi matriks RLS, golden jurnal RED-first, helper SECURITY DEFINER, serial `--workers=1`, stop bila v2.9 scope exceeded |

## Konteks yang dibaca

- [x] `AGENTS.md` (PROSES WAJIB + status terbaru), `sop/HARD-RULES.md`, `sop/SWARM-DISCIPLINE.md`
- [x] `LESSONS-LEARNED.md` (#50–#147; kunci #98 MIGRASI=SSoT, #99, #101, #104, #111, #118, #122, #124, #128, #132, #144, #145, #146, #147)
- [x] `docs/SSOT/Gerailo_Blueprint.md` **v2.9** + `docs/SSOT/Blueprint_v2.9_Amendment_WorkOrder.md`
- [x] `docs/ROADMAP.md`, `docs/STITCH-DESIGN.md`, `docs/UI-UX.md` (baca konteks; desain Work Mode lokal `design/stitch/{detail_update_progres_pekerjaan,detail_progres_pekerjaan,pelacakan_pekerjaan_work_mode,pekerjaan_selesai_serah_terima}`; `katalog_layanan_work_mode` = BACKLOG)
- [x] `docs/DATA-MODEL.md`, `docs/API-CONTRACTS.md`, `docs/ACCOUNTING-RULES.md` (bagian Work Order baru)
- [x] `rules/00-iron-rules.md`, `rules/01-accounting-safety.md`, `rules/02-parser-safety.md`, `rules/03-git-deploy-discipline.md`
- [x] `plans/TEMPLATE-PLAN.md`, `plans/W4-*.md` (pola plan terbaru), `.opencode/command/ecc-plan.md`
- [x] Kode/migrasi existing (baca-only): `0001` (businesses/accounts/RLS), `0003` (orders/customers/token), `0010`/`0011`/`0025`/`0026` (`post_journal`, `_journal_event`, whitelist T1–T14), `0017` (`get_public_order` grant/anon), `0028` (bucket/policy/RLS), `0033`, serta `apps/worker/src/{index.ts,routes/public-order.ts}`, `apps/web/src/{main.tsx,routes/orders.tsx,hooks/use-orders.ts}`, `packages/shared/src/{wa-update.ts,money.ts}`
- [x] Catatan: `docs/MODULES/<FASE7-WORK-ORDER>.md` dan `skills/work-order/SKILL.md` **belum ada** — sesuai keputusan Q1 technical spec di plan ini; module doc tidak dibuat di fase ini.

## 1. Tujuan sesi

Setelah sesi ini selesai, **staging** memiliki **Fase 7 Work Order (Jasa & Proyek)** yang berfungsi ujung-ke-ujung di atas satu aplikasi & satu mesin jurnal: 5 tabel baru (`business_members`, `work_orders`, `work_checklists`, `work_photos`, `work_payments`), 4 enum (`work_role`, `work_order_status`, `payment_status`, `photo_type`), RLS multi-role (Owner/Admin vs Teknisi) tanpa menyentuh policy tabel existing, 7 RPC inti + 1 RPC rotasi token, jurnal Tj1–Tj5 (COA existing `5-5010`/`6-6020`/`2-2020`, revenue hanya saat Owner `mark_completed`), foto privat + signed URL, template WA jasa 4 template, Worker endpoint publik `/api/public/work-order/:token` + SPA `/t/{token}` (token `wrk_`), dan UI Work Mode (Mode Switcher `/orders`, Dashboard Seller/Teknisi, Detail & Update Progres, Selesai & Serah Terima, Pelacakan Publik) — dengan golden test hijau, evidence kanonik, CI 4/4, dan review MERGE. **Tidak ada** perubahan pada Order Mode/parser/M9 existing; production deploy/tag tidak dilakukan di sesi staging ini (verify manual founder HP = prasyarat gate produksi terpisah).

## 2. Technical Spec (final — ditetapkan di PLAN ini)

> Prinsip: satu aplikasi PWA role-based; satu mesin jurnal double-entry; BIGINT rupiah via `packages/shared/src/money.ts`; RLS deny-by-default; semua operasi multi-tabel atomik via RPC; penulis tunggal serial. **Deviasi teknis kecil dari draft yang dimintakan ACC di GATE PLAN** ditandai ⚠ dan dijelaskan di §2.10.

### 2.1 Enum (4 — tidak ada enum/status lain)

| Enum | Nilai | Dipakai |
|---|---|---|
| `work_role` | `owner`, `admin`, `technician` | `business_members.role` |
| `work_order_status` | `survey`, `scheduled`, `in_progress`, `completed` | `work_orders.status` (label UI: Survei & Penawaran / Dijadwalkan / Dikerjakan / Selesai & Serah Terima) |
| `payment_status` | `unpaid`, `dp_received`, `pending`, `paid` | `work_orders.payment_status` (**cache**; label: Belum Bayar / DP Masuk / Bayar Nanti / Lunas) |
| `photo_type` | `before`, `progress`, `after` | `work_photos.type` |

`work_payments.type` **bukan enum** (text + CHECK `('dp','payment','expense')`) — 4 enum di atas sudah dikunci.

### 2.2 Tabel & kolom final (5 tabel baru + perluasan `journal_entries`)

Konvensi: semua tabel baru RLS deny-by-default; `created_at timestamptz not null default now()`; `updated_at` + trigger `public.set_updated_at()` bila mutable; REVOKE eksplisit `anon`/`service_role` (#74); BIGINT untuk uang.

#### (1) `business_members` (migrasi `0034_business_members.sql`)

| Kolom | Tipe / Constraint |
|---|---|
| `id` | `uuid primary key default gen_random_uuid()` |
| `business_id` | `uuid not null references businesses(id) on delete cascade` |
| `user_id` | `uuid not null references auth.users(id) on delete cascade` |
| `nama` | `text null check (char_length(btrim(nama)) between 1 and 120)` — nama tampil teknisi/anggota (fallback UI: email prefix; tidak wajib untuk owner backfill) |
| `role` | `work_role not null default 'technician'` |
| `invited_at` | `timestamptz null` |
| `accepted_at` | `timestamptz null` |
| `created_at` / `updated_at` | `timestamptz not null default now()` |

- Constraint: `unique (business_id, user_id)`, `unique (id, business_id)` (untuk FK komposit), index `(business_id, role)`, `(user_id)`.
- Backfill: `INSERT INTO business_members (business_id,user_id,role,accepted_at) SELECT id,owner_id,'owner',now() FROM businesses ON CONFLICT (business_id,user_id) DO NOTHING`.
- Trigger `AFTER INSERT ON businesses` (SECURITY DEFINER) → insert member `owner` untuk pemilik baru; trigger updated_at.
- Guard `cegah owner terakhir dihapus/diturunkan` (trigger BEFORE UPDATE/DELETE `business_members` menolak bila tidak tersisa owner lain — error `OWNER_TERAKHIR` 22023).
- RPC/CRUD: owner/admin mengelola anggota langsung via RLS (tanpa RPC tambahan — 7 RPC dikunci; provisioning undangan email = BACKLOG); teknisi hanya SELECT baris dirinya.

#### (2) `work_orders` (migrasi `0035_work_order_core.sql`, tabel BARU)

| Kolom | Tipe / Constraint |
|---|---|
| `id` | `uuid primary key default gen_random_uuid()` |
| `business_id` | `uuid not null references businesses(id) on delete restrict` |
| `customer_id` | `uuid null`, FK komposit `(customer_id, business_id) references customers(id, business_id)` (pola `orders`) `on delete set null` |
| `nomor` | `text not null` — dibuat trigger `BEFORE INSERT`: `WRK-YYYYMMDD-###` unik per usaha per hari (WIB), pola sama `orders.nomor`; tampil `#WRK-…`; CHECK `^WRK-[0-9]{8}-[0-9]{3,}$`; `unique (business_id, nomor)` |
| `share_token` | `text not null default 'wrk_' || encode(gen_random_bytes(16),'hex')`; CHECK `^wrk_[0-9a-f]{32}$`; `unique (share_token)` — 128-bit random + prefix `wrk_` (resolver route `/t/{token}`, lihat §2.5 ⚠) |
| `status` | `work_order_status not null default 'survey'` |
| `title` | `text not null check (char_length(btrim(title)) between 1 and 120)` |
| `description` | `text null check (char_length(description) <= 1000)` |
| `location` | `text null check (char_length(location) <= 300)` (internal seller/teknisi; tidak dikembalikan ke publik) |
| `pic_name` | `text not null check (char_length(btrim(pic_name)) between 1 and 120)` |
| `pic_phone` | `text not null check (char_length(btrim(pic_phone)) between 6 and 30)` |
| `assigned_technician_id` | `uuid null`; FK komposit `(assigned_technician_id, business_id) references business_members(id, business_id) on delete restrict`; trigger/guard hanya member `role='technician'` (error `TEKNISI_TIDAK_VALID` 22023) |
| `target_date` | `date null` |
| `target_time` | `time null` |
| `estimated_total` | `bigint not null check (estimated_total > 0)` |
| `material_cost` | `bigint not null default 0 check (material_cost >= 0)` |
| `technician_fee` | `bigint not null default 0 check (technician_fee >= 0)` |
| `dp_received` | `bigint not null default 0 check (dp_received >= 0 and dp_received <= estimated_total)` — **cache** (single source = `work_payments`) |
| `payment_status` | `payment_status not null default 'unpaid'` — **cache** |
| `progress_note` | `text null check (char_length(progress_note) <= 500)` — catatan progres terkini (kolom yang boleh di-UPDATE langsung teknisi via column grant) |
| `proof_submitted_at` | `timestamptz null` — di-set `submit_completion_proof` oleh teknisi/assigned |
| `proof_submitted_by` | `uuid null references auth.users(id)` |
| `received_by` | `text null check (char_length(btrim(received_by)) between 1 and 120)` — nama penerima serah terima |
| `received_at` | `timestamptz null` — stempel waktu serah terima (diisi saat submit_completion_proof) |
| `completed_at` | `timestamptz null` — di-set `mark_completed` Owner/Admin |
| `completed_by` | `uuid null references auth.users(id)` |
| `created_by` | `uuid not null references auth.users(id)` |
| `created_at` / `updated_at` | `timestamptz not null default now()` |

- Index: `(business_id, status)`, `(business_id, target_date, target_time)`, `(assigned_technician_id)`, `unique (business_id, nomor)`, `unique (share_token)`; index `(business_id, created_at desc)` untuk daftar.
- Trigger: `set_updated_at`; generator nomor/token `BEFORE INSERT`; guard transisi/assignment di RPC (`_work_*`), bukan CHECK kompleks.
- Status flow (tak ada status ke-5): `survey → scheduled` (assign_technician) → `in_progress` (teknisi mulai / owner) → (teknisi `submit_completion_proof` set `proof_submitted_at`, status tetap `in_progress`) → Owner/Admin `mark_completed` set `completed` + jurnal. Koreksi mundur Owner/Admin: `completed → in_progress` (reversal Tj2/Tj3); `in_progress ↔ scheduled` (Tunda/Reschedule).

#### (3) `work_checklists` (migrasi `0035_work_order_core.sql`)

| Kolom | Tipe / Constraint |
|---|---|
| `id` | `uuid primary key default gen_random_uuid()` |
| `work_order_id` | `uuid not null references work_orders(id) on delete cascade` |
| `title` | `text not null check (char_length(btrim(title)) between 1 and 160)` |
| `is_custom` | `boolean not null default false` |
| `order_index` | `integer not null default 0 check (order_index >= 0)` |
| `is_done` | `boolean not null default false` |
| `done_at` | `timestamptz null` |
| `done_by` | `uuid null references auth.users(id)` |
| `created_at` / `updated_at` | `timestamptz not null default now()` |

Index `(work_order_id, order_index)`. Tanpa `business_id` (akses via parent `work_orders`); RLS SELECT via `_work_can_read_order(work_order_id)`; **tulis hanya via RPC** `update_work_progress` (grant select saja).

#### (4) `work_photos` (migrasi `0035_work_order_core.sql`)

| Kolom | Tipe / Constraint |
|---|---|
| `id` | `uuid primary key default gen_random_uuid()` |
| `work_order_id` | `uuid not null references work_orders(id) on delete cascade` |
| `type` | `photo_type not null` |
| `storage_path` | `text not null check (char_length(storage_path) <= 300)` — format `{business_id}/{work_order_id}/{uuid}.{jpg|jpeg|png|webp}`; trigger validasi folder cocok dengan `business_id`/`work_order_id` + nama file UUID |
| `caption` | `text null check (char_length(caption) <= 200)` |
| `uploaded_by` | `uuid not null references auth.users(id)` |
| `uploaded_at` | `timestamptz not null default now()` |
| `created_at` | `timestamptz not null default now()` |

Index `(work_order_id, type)`; RLS SELECT via `_work_can_read_order`; tulis metadata hanya via RPC `update_work_progress` (foto `after` ≥1 wajib sebelum `submit_completion_proof`). File diunggah client ke bucket privat `work-order-photos` **sebelum** memanggil RPC register metadata (path divalidasi trigger + storage policy).

#### (5) `work_payments` (migrasi `0035_work_order_core.sql`)

| Kolom | Tipe / Constraint |
|---|---|
| `id` | `uuid primary key default gen_random_uuid()` |
| `work_order_id` | `uuid not null references work_orders(id) on delete restrict` |
| `type` | `text not null check (type in ('dp','payment','expense'))` |
| `amount` | `bigint not null check (amount > 0)` |
| `method` | `text null check (method is null or method in ('TRANSFER','COD','QRIS','LAINNYA'))` — wajib untuk `dp`/`payment`, null untuk `expense` |
| `sumber` | `text not null check (sumber in ('KAS','BANK','UTANG_SUPPLIER'))` — `dp`/`payment` hanya `KAS`/`BANK`; `expense` boleh `UTANG_SUPPLIER` |
| `beban_kode` | `text null check (beban_kode is null or beban_kode in ('5-5010','6-6040'))` — wajib untuk `expense` |
| `keterangan` | `text null check (char_length(keterangan) <= 200)` |
| `received_at` | `timestamptz not null default now()` |
| `recorded_by` | `uuid not null references auth.users(id)` |
| `created_at` | `timestamptz not null default now()` |

Constraint tambahan: `check ((type = 'expense' AND beban_kode IS NOT NULL AND method IS NULL) OR (type IN ('dp','payment') AND beban_kode IS NULL AND method IS NOT NULL AND sumber IN ('KAS','BANK')))`.
Index `(work_order_id, type)`, `(received_at)`. **Single source of truth** pembayaran Work Order; `work_orders.dp_received`/`payment_status` diperbarui helper/RPC (cache). RLS: SELECT hanya Owner/Admin; tulis hanya via RPC (grant select saja).

#### (6) Perluasan `journal_entries` (migrasi `0037_work_order_jurnal.sql`)

- Tambah kolom nullable `work_order_id uuid null references work_orders(id) on delete restrict` + index `(business_id, work_order_id, kejadian)`; tidak ada data lama berubah.
- Perluas CHECK `journal_entries_kejadian_check` → `'T1'..'T14' + 'Tj1','Tj2','Tj3','Tj4','Tj5'`.
- Tidak ada perubahan pada `journal_lines`; jurnal tetap immutable (REVOKE UPDATE/DELETE existing dipertahankan); semua posting lewat `post_journal`.

### 2.3 RLS Matrix & Helper (keputusan Q2a: tabel existing TIDAK diubah)

| Tabel | Owner/Admin | Teknisi | anon | `service_role` |
|---|---|---|---|---|
| `business_members` | SELECT/INSERT/UPDATE/DELETE baris usaha sendiri (`_work_is_owner_admin(business_id)`); guard owner terakhir | SELECT baris dirinya (`user_id = auth.uid()`) saja | DENY (no grant/policy) | DENY (REVOKE) |
| `work_orders` | SELECT semua baris usaha sendiri; UPDATE via RPC (grant kolom `progress_note` saja untuk direct update; policy UPDATE owner/admin) | SELECT baris yang di-assign ke member dirinya; UPDATE hanya kolom `progress_note` untuk baris yang di-assign (`_work_is_assigned_technician(id)`); RPC progres/proof terbatas | DENY | DENY (REVOKE) |
| `work_checklists` | SELECT via parent order usaha (`_work_can_read_order(work_order_id)`) | SELECT via parent order yang di-assign | DENY | DENY |
| `work_photos` | SELECT via parent order usaha | SELECT via parent order yang di-assign | DENY | DENY |
| `work_payments` | SELECT via parent order usaha (`_work_is_owner_admin(wo.business_id)`) | **DENY absolut** (0 baris / tanpa grant policy) | DENY | DENY |
| `journal_entries`, `journal_lines`, `payments`, `expenses`, `accounts`, `products` | **policy existing TIDAK diubah** | **DENY** (tidak ada policy untuk teknisi; RLS existing owner-based → 0 baris) | DENY | sesuai existing |
| Storage `work-order-photos` (bucket privat 1 MB; jpeg/png/webp) | INSERT/SELECT/UPDATE/DELETE folder `{business_id}/...` milik usaha sendiri | INSERT/SELECT folder `{business_id}/{work_order_id}/...` hanya untuk work order yang di-assign ke dirinya | DENY | service_role untuk signed URL (Worker) |

- Helper internal `SECURITY DEFINER` pin `search_path = public, pg_temp`, REVOKE dari public/anon, GRANT execute authenticated seperlunya:
  - `public._work_is_owner_admin(p_business_id uuid) returns boolean` — cek `business_members` role owner/admin untuk `auth.uid()` **atau fallback** `businesses.owner_id = auth.uid()` (fail-safe owner).
  - `public._work_member_id(p_business_id uuid) returns uuid` — id `business_members` milik `auth.uid()`.
  - `public._work_is_assigned_technician(p_work_order_id uuid) returns boolean` — cek `work_orders.assigned_technician_id` = member teknisi milik `auth.uid()`.
  - `public._work_can_read_order(p_work_order_id uuid) returns boolean` — owner/admin usaha order ATAU teknisi yang di-assign.
- **Tabel existing = nol perubahan policy/grant** (keputusan Q2a). Teknisi memakai JWT auth user biasa; semua tabel existing tetap owner-only → teknisi DENY absolut. RLS tabel Work Order baru adalah penegakan utama; UI hanya lapis kedua.
- Provisioning anggota: owner/admin CRUD `business_members` langsung via REST + RLS (tanpa RPC baru — jumlah RPC dikunci); undangan email/acceptance otomatis = BACKLOG. Teknisi fixture/golden dibuat via owner insert member `role='technician'` + auth user terpisah.

### 2.4 RPC — payload, respons, guard (7 inti + 1 rotasi token ⚠)

Semua RPC mutasi: `SECURITY DEFINER`, `set search_path = public, pg_temp`, guard `auth.uid()` + role, `REVOKE ALL FROM public, anon, service_role; GRANT EXECUTE TO authenticated`. Error memakai `RAISE EXCEPTION 'KODE' USING ERRCODE = ...` (kode konsisten `22023` validasi, `42501` akses, `P0002` tidak ditemukan bila perlu).

| RPC | Aktor | Payload | Respons | Guard / aturan utama |
|---|---|---|---|---|
| `create_work_order` | Owner/Admin | `p_business_id uuid, p_title text, p_description text, p_location text, p_pic_name text, p_pic_phone text, p_customer_id uuid, p_target_date date, p_target_time time, p_estimated_total bigint, p_material_cost bigint default 0, p_technician_fee bigint default 0, p_checklist jsonb default '[]'` | `jsonb {id, nomor, share_token, status, estimated_total}` | `_work_is_owner_admin(p_business_id)`; validasi field (title/pic/telp/estimasi>0; cost ≥0); `customer_id` (bila ada) milik business sama; insert status `survey` (nomor+share_token dari DB trigger); insert item checklist awal `[{title, is_custom?}]`; satu transaksi |
| `assign_technician` | Owner/Admin | `p_work_order_id uuid, p_technician_member_id uuid, p_target_date date, p_target_time time` | `jsonb {id, status, assigned_technician_id, target_date, target_time}` | guard owner/admin business order; status harus `survey`/`scheduled`; member harus milik business sama & `role='technician'` (`TEKNISI_TIDAK_VALID`); set assigned + target + status `scheduled`; tanggal/waktu valid & wajib |
| `update_work_progress` | Teknisi assigned ATAU Owner/Admin | `p_work_order_id uuid, p_status text default null, p_progress_note text default null, p_checklist jsonb default null, p_photos jsonb default null, p_target_date date default null, p_target_time time default null, p_payment_status text default null` | `jsonb {id, status, progress_note, proof_submitted_at, completed_at, checklist:[...], photos:[...]}` | **Teknisi assigned**: hanya `scheduled→in_progress` atau tetap `in_progress`; TIDAK boleh set `completed`/mundur/ubah target/tanggal/payment_status; boleh progress_note (≤500), checklist ops, foto register. **Owner/Admin**: transisi sah `scheduled↔in_progress` (Tunda/Reschedule), `completed→in_progress` (**koreksi mundur** → reverse Tj2/Tj3 aktif via `post_journal` + `reversi_dari_id`; set `completed_at=NULL, completed_by=NULL`; guard `SUDAH_DIREVERSI`); `→completed` DILARANG di sini (wajib `mark_completed`); boleh ubah target date/time; boleh `p_payment_status` ∈ {`pending`,`unpaid`} (hanya bila total dibayar=0 untuk `unpaid`; nilai `dp_received`/`paid` dihitung sistem). **Checklist ops** array `{action:'add', title, is_custom?} | {action:'toggle', id, is_done} | {action:'rename', id, title} | {action:'delete', id}` — id harus milik work order; `done_at/done_by` di-set saat `is_done=true`, null saat false; atomik penuh. **Foto** array `{type:'before'|'progress'|'after', storage_path, caption?}` — validasi path `{business_id}/{work_order_id}/{uuid}.{jpg|jpeg|png|webp}` + tipe; insert metadata `work_photos`; atomik. Semua gagal = rollback penuh |
| `submit_completion_proof` | Teknisi assigned ATAU Owner/Admin | `p_work_order_id uuid, p_received_by text, p_biaya_tambahan jsonb default '[]'` | `jsonb {proof_submitted_at, received_by, received_at, biaya_tambahan:[...]}` | guard akses; status wajib `in_progress`; `proof_submitted_at` harus NULL (belum pernah submit — err `BUKTI_SUDAH_DIKIRIM` bila sudah); wajib ≥1 `work_photos.type='after'` (`FOTO_AFTER_WAJIB` 22023); `p_received_by` 1..120 (`NAMA_PENERIMA_WAJIB`); `p_biaya_tambahan` array (opsional) item `{amount bigint>0, beban_kode '5-5010'|'6-6040', sumber 'KAS'|'BANK'|'UTANG_SUPPLIER', keterangan?}` → tiap item insert `work_payments type='expense'` + posting **Tj5** lewat helper (rollback penuh bila jurnal gagal); set `proof_submitted_at=now(), proof_submitted_by=auth.uid(), received_by, received_at=now()`; **status tetap `in_progress`** (tanpa status ke-5) |
| `mark_completed` | **Owner/Admin saja** | `p_work_order_id uuid` | `jsonb {status:'completed', completed_at, completed_by, tj2_entry_id, tj3_entry_id}` | guard owner/admin; status harus `in_progress` (`STATUS_TIDAK_VALID`); `proof_submitted_at` NOT NULL (`BUKTI_BELUM_DIKIRIM`); ≥1 foto `after`; belum ada entry Tj2/Tj3 aktif (belum direversi) untuk order ini (`JURNAL_SUDAH_ADA` — idempoten); posting **Tj2** (debit `2-2010` UMP senilai dp_received bila >0 + debit `1-1030` Piutang senilai `estimated_total - dp_received` bila >0; kredit `4-4010` Pendapatan Jasa `estimated_total`) dan **Tj3** bila `material_cost + technician_fee > 0` (debit `5-5010` HPP Jasa total; kredit `1-1040` Persediaan Material `material_cost` bila >0 + kredit `6-6020` Biaya Tenaga `technician_fee` bila >0) via helper internal + `post_journal` (`work_order_id` terisi; `keterangan` ringkas ≤200); set `status='completed', completed_at=now(), completed_by=auth.uid()`; satu transaksi (gagal jurnal = rollback semua) |
| `record_work_payment` | Owner/Admin | `p_work_order_id uuid, p_tipe text, p_jumlah bigint, p_sumber text default 'KAS', p_metode text default 'TRANSFER', p_beban_kode text default null, p_keterangan text default null` | `jsonb {id, tipe, jumlah, dp_received, payment_status, sisa_tagihan, journal_entry_id}` | guard owner/admin; `p_tipe` ∈ `dp`,`payment`,`expense`; `p_jumlah > 0`; `p_keterangan` ≤200; satu transaksi. **`dp`**: status ∈ `survey\|scheduled\|in_progress`; `p_sumber` ∈ `KAS\|BANK`; `p_metode` ∈ `TRANSFER\|COD\|QRIS\|LAINNYA`; `dp_received + jumlah <= estimated_total` (`KELEBIHAN_BAYAR`); insert `work_payments(type='dp')`; posting **Tj1** debit akun sumber (`1-1010`/`1-1020`) / kredit `2-2010` UMP; update cache `dp_received` & `payment_status` (helper). **`payment`**: status wajib `completed` (`BELUM_SELESAI`); sisa = `estimated_total - Σ(dp+payment)` > 0; `jumlah <= sisa` (`KELEBIHAN_BAYAR`); `p_sumber` ∈ `KAS\|BANK`; insert type `payment`; posting **Tj4** debit akun sumber / kredit `1-1030` Piutang; update cache. **`expense`**: `p_beban_kode` ∈ `5-5010\|6-6040` (`BEBAN_TIDAK_VALID`); `p_sumber` ∈ `KAS\|BANK\|UTANG_SUPPLIER` (`SUMBER_TIDAK_VALID`); `p_metode` diabaikan/null; insert type `expense` + `beban_kode`/`sumber`; posting **Tj5** debit `beban_kode` / kredit akun sumber (`1-1010`/`1-1020`/`2-2020`); TIDAK mengubah cache `dp_received`/`payment_status`. Cache `payment_status`: `paid` bila Σ(dp+payment) ≥ estimated_total; `dp_received` bila Σ > 0 dan belum lunas; `pending` bila owner menandai bayar nanti dan Σ=0; selain itu `unpaid` |
| `get_public_work_order` | publik (anon/authenticated; dipanggil Worker dengan anon key — pola M8) | `p_token text` | `jsonb` whitelist aman atau `NULL` | `SECURITY DEFINER` pin `search_path`; lookup `work_orders.share_token = p_token`; token salah/format salah = `NULL` (404 parity, tidak mengungkap eksistensi). Whitelist: `nomor, title, description, status, target_date, target_time, teknisi_nama, pic_name, pic_phone (masked via `_mask_telepon` pola M8), estimated_total, sisa_tagihan, progress_note, proof_submitted_at, received_by, received_at, completed_at, checklist:[{title,is_done,order_index}], photos:[{type,caption,uploaded_at,storage_path}]`. **TIDAK** memuat: `location` alamat penuh, `material_cost`, `technician_fee`, `dp_received` internal, data pelanggan lain, isi jurnal. RPC mengembalikan `storage_path` hanya untuk Worker menandatangani URL; Worker **wajib** mengganti daftar foto menjadi URL bertanda tangan dan tidak meneruskan path mentah ke browser. Grant `anon, authenticated`; REVOKE `public, service_role` |
| `rotate_work_share_token` ⚠ | Owner/Admin | `p_work_order_id uuid` | `text` (token baru `wrk_…`) | Tambahan wajib dari keputusan Q2d ("rotasi token via RPC"); guard owner/admin; set `share_token = 'wrk_' \|\| encode(gen_random_bytes(16),'hex')` (unik); token lama langsung 404 parity (RPC return NULL) |

- Helper internal jurnal di `0037_work_order_jurnal.sql`: `public._journal_work_event(p_business_id, p_kejadian, p_tanggal, p_work_order_id, p_reversi_dari_id, p_lines, p_keterangan?)` (atau builder lines Tj1–Tj5) yang memanggil `post_journal`; **tidak menyalin logika `_post_payment`**; REVOKE public/anon/authenticated/service_role (hanya dipanggil RPC SECURITY DEFINER).
- `post_journal` ⚠: signature baru 8-arg `(p_business_id, p_kejadian, p_tanggal, p_order_id, p_reversi_dari_id, p_lines, p_keterangan default null, p_work_order_id default null)` dengan **overload 7-arg DROPPED** (pola 0025, hindari ambiguitas); whitelist kejadian `T1..T14 + Tj1..Tj5`; validasi bila `p_kejadian` Tj*: `p_work_order_id` wajib (dan milik business); `journal_entries.work_order_id` diisi; seluruh pemanggil RPC existing 7-arg tetap kompatibel (regresi pgTAP penuh wajib); grants dipertahankan (internal REVOKE semua role).

### 2.5 Public token, Worker endpoint, route `/t/{token}`

- Token work order: `share_token` = `wrk_` + 32 hex (128-bit acak DB). Prefix ⚠ dipakai **resolver** agar route `/t/:token` tidak ambigu dengan token order (`^[0-9a-f]{32}$`) tanpa request fallback/regresi M8.
- Worker route baru **`GET /api/public/work-order/:token`** (`apps/worker/src/routes/work-order.ts`, didaftarkan di `apps/worker/src/index.ts`): rate limit **30/menit (ip+token)** pola `public-order.ts`; header **`Cache-Control: no-store`**; memanggil `get_public_work_order` (anon key, pola M8); bila data ada → menandatangani `photos[].storage_path` dengan `createSignedUrl` TTL **600 dtk** via `service_role` (hanya di Worker) lalu **menghapus** `storage_path` mentah dari respons; token salah/format salah = **404 JSON** sama dengan order (paritas); token tidak di-log penuh.
- SPA route `/t/:token`: wrapper `apps/web/src/routes/public-token.tsx` (element route `/t/:token` di `main.tsx`) memilih `WorkOrderTrackingPage` bila token diawali `wrk_`, selain itu `<TransactionPage />` existing (nol perubahan perilaku M8). Halaman publik mengambil data dari Worker endpoint di atas (bukan supabase langsung), menampilkan progres 4 tahap, info aman, checklist, foto signed URL, serah terima (nama penerima + waktu), sisa tagihan/pelunasan; tanpa link menu internal; TanStack Query `staleTime: 0`.

### 2.6 Foto, bucket privat & kompresi browser

- Bucket `work-order-photos`: **privat** (`public=false`), `file_size_limit = 1048576` (1 MB), `allowed_mime_types = {image/jpeg,image/png,image/webp}`; dibuat di `0035_work_order_core.sql`; policy storage 4 arah (SELECT/INSERT/UPDATE/DELETE) owner/admin folder `{business_id}/...`; teknisi INSERT/SELECT hanya folder `{business_id}/{work_order_id}/...` jika `_work_is_assigned_technician(work_order_id)` (validasi via helper/query storage policy); path CHECK metadata `{business_id}/{work_order_id}/{uuid}.{ext}`; nama file UUID (nama asli user tidak disimpan — pola 0028 N1); hapus file = owner/admin (atau koreksi); tidak ada akses anon langsung (hanya signed URL via Worker).
- Kompresi browser: `apps/web/src/lib/kompresi-foto.ts` (Canvas API native, tanpa dependensi baru; target sisi terpanjang ≤1600px, JPEG/WebP kualitas ~0.75, hasil <1 MB; fallback bila hasil >1 MB → pesan jujur `Ukuran foto melebihi 1 MB setelah kompresi`). Tidak ada GPS/EXIF; upload via supabase-js Storage ke bucket privat; baru daftarkan metadata lewat update_work_progress.
- Foto `after` minimal 1 wajib sebelum `submit_completion_proof`; `before`/`progress` opsional. Tanda tangan digital/GPS/offline sync = OUT.

### 2.7 Jurnal Work Order Tj1–Tj5 & akuntansi (keputusan Q2c)

- COA existing (tanpa akun baru): `5-5010` = **HPP Jasa**; `6-6020` = **Biaya Tenaga**; `2-2020` = **Utang Supplier**; akun pendukung existing: `1-1010` Kas, `1-1020` Bank, `1-1030` Piutang usaha, `1-1040` Persediaan barang, `2-2010` Uang muka pelanggan, `4-4010` Pendapatan penjualan, `6-6040` Beban operasional lain.
- Event:

| Event | Kejadian | Debit | Kredit | Pemicu |
|---|---|---|---|---|
| Tj1 | DP Diterima | Kas/Bank (`1-1010`/`1-1020` sesuai `sumber`) | UMP (`2-2010`) | `record_work_payment type='dp'` |
| Tj2 | Revenue Selesai & Serah Terima | UMP (`2-2010`) dp_received + Piutang (`1-1030`) sisa | Pendapatan Jasa (`4-4010`) `estimated_total` | **hanya Owner/Admin `mark_completed`** |
| Tj3 | HPP Jasa | HPP Jasa (`5-5010`) `material_cost+technician_fee` | Persediaan Material (`1-1040`) `material_cost` + Biaya Tenaga (`6-6020`) `technician_fee` | **hanya Owner/Admin `mark_completed`** (jika total > 0) |
| Tj4 | Pelunasan Diterima | Kas/Bank (`1-1010`/`1-1020`) | Piutang Usaha (`1-1030`) | `record_work_payment type='payment'` (setelah completed) |
| Tj5 | Biaya Operasional Lain | HPP Jasa (`5-5010`) atau Beban Operasional (`6-6040`) sesuai `beban_kode` | Kas/Bank (`1-1010`/`1-1020`) atau Utang Supplier (`2-2020`) sesuai `sumber` | `record_work_payment type='expense'` ATAU `submit_completion_proof` dengan `p_biaya_tambahan` |

- Golden fixture Siti: DP 100k → Tj1 Kas 100k/UMP 100k; mark_completed → Tj2 UMP 100k + Piutang 400k / Pendapatan Jasa 500k; Tj3 HPP 250k / (Persediaan 150k + Biaya Tenaga 100k); pelunasan 400k → Tj4 Kas 400k/Piutang 400k; **laba kotor = pendapatan 500k − HPP 250k = 250k**; UMP & Piutang kembali 0.
- **Catatan akuntansi jujur (ditandai untuk ACC):** karena Tj3 mengkreditkan `6-6020` (akun BEBAN) sesuai keputusan founder, `v_pnl_bulan` existing (yang menghitung beban = Σ 6-* debit−kredit) akan mencatat beban −100k pada completion ⇒ laba bersih view = 350k (bukan 250k) sampai ada Tj5/penyesuaian debit 6-6020. Golden test menguji angka jurnal eksplisit + `laba kotor` 250k; technical spec **tidak mengubah view**; bila founder ingin koreksi pemetaan akun/penyesuaian view, putuskan di GATE PLAN sebelum implementasi. Tidak ada perubahan `v_pnl_bulan` di rencana ini.
- Reversal koreksi mundur `completed → in_progress`: reverse entry **Tj2** dan **Tj3** aktif (yang belum punya anak `reversi_dari_id`) lewat `post_journal` dengan `p_reversi_dari_id` = entry asal + lines mirror; guard `SUDAH_DIREVERSI`; field `completed_at/completed_by` di-null; UMP/DP tetap (Tj1 tidak direversi); `mark_completed` ulang memposting Tj2/Tj3 baru (guard `JURNAL_SUDAH_ADA` hanya blokir bila ada entry aktif belum direversi).
- Jurnal immutable: tidak ada UPDATE/DELETE; pembatalan/koreksi hanya reversi; `post_journal` whitelist Tj1..Tj5; `_journal_work_event` internal.

### 2.8 Template WA Jasa (4 template; reminder = BACKLOG)

File baru `packages/shared/src/work-order-wa.ts` (+ export `packages/shared/src/index.ts`), memakai `formatRupiah` dari `money.ts`; seluruh template mengarah `/t/{shareToken}` (`baseUrl + "/t/" + shareToken`):

| Fungsi/template | Trigger UI | Isi wajib (tanpa PII penuh/HP/alamat/HPP) |
|---|---|---|
| `waWorkDijadwalkan` | Status `scheduled` | Nomor `#WRK-…`, judul, target tanggal/jam, nama teknisi, link `/t/{token}` |
| `waWorkPenawaran` | Status `survey` + estimasi siap | Nomor, judul, estimasi total (format Rupiah), estimasi durasi/`target_date` bila ada, permintaan DP untuk kunci jadwal, link |
| `waWorkProgres` | Teknisi update checklist/foto | Nomor, judul, jumlah checklist selesai/total, pemberitahuan foto lapangan terbaru ada di link, link |
| `waWorkSelesai` | Status `completed` final | Nomor, judul, nama penerima + stempel waktu, bukti foto tersedia di link, sisa tagihan/pelunasan (format Rupiah), link |

Tidak memuat: nomor telepon penuh, alamat penuh, `material_cost`/`technician_fee`/HPP. Reminder H-1/pelunasan = **BACKLOG** (tidak dibuat). UI tombol "Kirim WA …" di detail seller/teknisi memakai `window.open("https://wa.me/...?text=")`/share sheet pola existing; nomor WA customer diambil seller-side hanya saat klik (tidak dicetak ke template/evidence).

### 2.9 UI Work Mode & scope layar (keputusan Q9)

| Layar IN | Route/File utama | Isi |
|---|---|---|
| Mode Switcher | `apps/web/src/routes/orders.tsx` (+ komponen tab work order di `routes/tab-work-orders.tsx` bila perlu) | Segmen `Semua \| Produk \| Jasa & Proyek` di `/orders`; mode Produk/Semua menjaga perilaku order existing |
| Dashboard Seller/Teknisi | dalam `/orders` mode Jasa & Proyek | Banner "Jadwal Hari Ini"; filter 4 status kerja; kartu work order + tag nama teknisi; teknisi hanya melihat tugasnya via RLS (default mode Jasa & Proyek bila role teknisi), fokus lokasi/PIC/checklist/foto |
| Buat Work Order | `apps/web/src/routes/work-order-new.tsx` route `/work-orders/new` | Form owner/admin: customer opsional (dropdown existing), title, deskripsi, lokasi, PIC nama/telepon, target tanggal/jam, estimasi total, material cost, teknisi fee, item checklist awal; validasi zod shared; semua uang string BIGINT |
| Detail & Update Progres (Seller/Teknisi) | `apps/web/src/routes/work-order-detail.tsx` route `/work-orders/:id` | Stepper 4 status; owner: assign teknisi dropdown (member role technician), target date/time, penawaran/DP, checklist, foto, panel keuangan/HPP, tombol `Catat Pembayaran`/`Catat Biaya`/`Tandai Selesai`/koreksi mundur/Tunda–Reschedule, tombol WA; teknisi: fokus lokasi, kontak PIC, checklist (centang/tambah custom), unggah foto (kompresi browser; after), catatan progres, tombol `Ajukan Selesai` (submit_completion_proof) — **tanpa menu/angka Keuangan/Laba Rugi/HPP**, tanpa aksi owner |
| Selesai & Serah Terima | state `completed` di `work-order-detail.tsx` (view serah terima) | Rekap checklist selesai, foto after (signed URL), nama penerima, stempel waktu, sisa tagihan/pelunasan; tombol WA selesai |
| Pelacakan Publik | `apps/web/src/routes/work-order-tracking.tsx` + `apps/web/src/routes/public-token.tsx` + `apps/web/src/main.tsx` | Route `/t/:token` cabang `wrk_`; fetch Worker `/api/public/work-order/:token`; tampilan progress 4 tahap, checklist, foto signed, serah terima, sisa tagihan; masking; tanpa menu internal |

Komponen pendukung: `apps/web/src/hooks/use-work-orders.ts` (TanStack Query + panggilan RPC via supabase-js/zod), `apps/web/src/lib/kompresi-foto.ts`, `apps/web/src/lib/work-order-presentation.ts` (label/stepper 4/tagihan format via money.ts — unit test Vitest), `apps/web/src/components/work-order/` bila perlu (opsional; tanpa sentuh komponen shared existing). Style mengikuti token Stitch existing (`@theme`, Lucide-only `data-icon`, tanpa hex arbitrary baru di luar yang sudah ada—bila desain perlu warna baru, gunakan token existing; sejalan guard G8f-2/Tahap C). Data contoh desain Work Mode (`#WRK-2041`, nama/nominal) **bukan fixture test** (no-fabrication).

### 2.10 Penyesuaian penomoran migrasi & keputusan kecil yang dimintakan ACC di GATE PLAN ⚠

1. **Migrasi (perlu ACC):** draft Blueprint v2.9 §10 menyebut 3 file `0034_business_members` → `0035_work_order_core` → `0036_work_order_jurnal`. Agar tiap fase eksekusi memiliki migrasi **forward-only sendiri** (migrasi yang sudah diterapkan staging tidak boleh diedit) dan tiap fase menjalankan **RED-first** (golden test RED sebelum implementasi migrasi), technical spec mengusulkan **4 file**:
   - `0034_business_members.sql` (Fase 1 — sesuai blueprint)
   - `0035_work_order_core.sql` (Fase 2 — tabel/enum/RLS/storage/helper + RPC core `create_work_order`, `assign_technician`, `rotate_work_share_token`)
   - `0036_work_order_field_ops.sql` (Fase 3 — RPC `update_work_progress`: progress/checklist/foto/transisi non-jurnal)
   - `0037_work_order_jurnal.sql` (Fase 4 — whitelist jurnal Tj1–Tj5 + `_journal_work_event` + `journal_entries.work_order_id` + `post_journal` 8-arg + RPC `submit_completion_proof`, `mark_completed`, `record_work_payment`, `get_public_work_order`, `create or replace update_work_progress` untuk koreksi mundur)
   Setiap migrasi diikuti `supabase gen types` + commit `types/db.ts` pada commit yang sama. Bila founder menolak penambahan file dan ingin tetap 3 file, seluruh SQL Fase 2–4 harus digabung di `0035`/`0036` pada Fase 1 (RED-first per fase tidak bisa dijaga ketat) — mohon putuskan di GATE PLAN.
2. **`work_order_id` di `journal_entries` + `post_journal` 8-arg** (drop overload 7-arg, pola 0025): diperlukan untuk audit/reversal Tj2/Tj3 dan idempotensi; semua RPC existing tetap memanggil dengan 7 argumen posisional/named (default null). Regresi pgTAP penuh wajib.
3. **Prefix token `wrk_`** (128-bit random + prefix) untuk resolver `/t/:token` tanpa mengubah perilaku halaman order M8.
4. **RPC `rotate_work_share_token`** (tambahan 1 dari 7 RPC inti) karena keputusan Q2d "rotasi token via RPC".
5. **Tj3 kredit `6-6020` (akun BEBAN)** dampak ke `v_pnl_bulan` (beban −100k saat completion) — golden menguji angka jurnal + laba kotor 250k; view tidak diubah. Bila ingin koreksi akun/perlakuan, putuskan sekarang.

## 3. Task berurutan (urutan beku — serial, 1 task 1 commit)

> Konvensi commit: `work-order: T<n> <ringkas>`. Setiap task: tulis/lengkapi golden test lebih dulu → jalankan lokal supaya **MERAH** (log ke `docs/evidence/work-order-dev/red-run/`) → implementasi → test HIJAU lokal → commit (test+migrasi/implementasi) → push → **CI 4/4** (quality, db-tests, db-migrate-staging, deploy-staging). Satu task satu commit; jangan push task berikut sebelum CI head hijau (hindari `cancel-in-progress`).

| # | Fase | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|---|
| T0 | — | PLAN — technical spec + golden matrix + lane (file ini) | docs/gate | `plans/W4-WORK-ORDER.md` | [x] |
| T1.1 | Fase 1 — Migrasi fondasi | Golden test RED `0034_business_members_test.sql` (enum/table/backfill/RLS/guard owner terakhir) → implementasi `0034_business_members.sql` + `supabase gen types` (`packages/supabase/types/db.ts`) | test+migrasi | `packages/supabase/tests/0034_business_members_test.sql`, `packages/supabase/migrations/0034_business_members.sql`, `packages/supabase/types/db.ts` | [x] |
| T2.1 | Fase 2 — RPC Core (create/assign) | Golden test RED `0035_work_order_core_test.sql` (4 enum, 4 tabel work, constraint/FK/index/trigger nomor-token, RLS matrix tabel work, bucket/policy storage, RPC `create_work_order`, `assign_technician`, `rotate_work_share_token`) → implementasi `0035_work_order_core.sql` + types + zod shared skema (`schemas/work-order.ts` + test) | test+migrasi+shared | `packages/supabase/tests/0035_work_order_core_test.sql`, `packages/supabase/migrations/0035_work_order_core.sql`, `packages/supabase/types/db.ts`, `packages/shared/src/schemas/work-order.ts`, `packages/shared/src/schemas/work-order.test.ts` | [ ] |
| T3.1 | Fase 3 — Field Ops (progress/photos/checklist) | Golden test RED `0036_work_order_field_ops_test.sql` (RPC `update_work_progress`: transisi aktor, checklist dinamis, register foto + validasi path/tipe, tolak dari teknisi lain/cross business, RLS/storage foto) → implementasi `0036_work_order_field_ops.sql` + types; tests | test+migrasi | `packages/supabase/tests/0036_work_order_field_ops_test.sql`, `packages/supabase/migrations/0036_work_order_field_ops.sql`, `packages/supabase/types/db.ts` | [ ] |
| T4.1 | Fase 4 — Completion + Revenue | Golden test RED `0037_work_order_jurnal_test.sql` (Siti fixture Tj1–Tj4, Tj5 expense & biaya tambahan proof, `mark_completed` actor/guard, `submit_completion_proof` after ≥1, nuisance RLS negatif + token public/masking/rotate + reversal koreksi mundur) → implementasi `0037_work_order_jurnal.sql` (whitelist Tj1..Tj5, `_journal_work_event`, `journal_entries.work_order_id`, `post_journal` 8-arg, RPC `submit_completion_proof`, `mark_completed`, `record_work_payment`, `get_public_work_order`, `create or replace update_work_progress` untuk koreksi mundur) + types; regresi pgTAP penuh hijau | test+migrasi | `packages/supabase/tests/0037_work_order_jurnal_test.sql`, `packages/supabase/migrations/0037_work_order_jurnal.sql`, `packages/supabase/types/db.ts` | [ ] |
| T5.1 | Fase 5 — Template WA | Golden test RED Vitest `work-order-wa.test.ts` (4 template: isi wajib, link `/t/{token}`, tanpa PII/HP/alamat/HPP/fee; reminder tidak ada) → implementasi `work-order-wa.ts` + export `packages/shared/src/index.ts` | test+shared | `packages/shared/src/work-order-wa.test.ts`, `packages/shared/src/work-order-wa.ts`, `packages/shared/src/index.ts` | [ ] |
| T6.1 | Fase 6 — UI Work Mode | Golden Playwright smoke RED `tests/work-order-smoke.spec.ts` (skenario UI Work Mode + publik; dijalankan vs staging pra-UI/bundle lama → catat red-run; CI quality belum menjalankan Playwright) | test | `tests/work-order-smoke.spec.ts`, `docs/evidence/work-order-dev/red-run/` | [ ] |
| T6.2 | Fase 6 — UI Work Mode | Unit test RED + implementasi helper presentasi & kompresi foto + Worker endpoint publik + hooks: `work-order-presentation.ts` (label/stepper 4/payment), `kompresi-foto.ts`, `apps/worker/src/routes/work-order.ts` (`GET /api/public/work-order/:token`: ratelimit 30/mnt, no-store, signed URL 600 dtk, 404 parity) + registrasi `apps/worker/src/index.ts`, `apps/web/src/hooks/use-work-orders.ts`; Vitest test presentasi/kompresi (helper) hijau; unit test Worker route/rate limit bila pola tersedia | test+worker+web | `apps/web/src/lib/work-order-presentation.ts` (+ test), `apps/web/src/lib/kompresi-foto.ts`, `apps/worker/src/routes/work-order.ts`, `apps/worker/src/index.ts`, `apps/web/src/hooks/use-work-orders.ts` | [ ] |
| T6.3 | Fase 6 — UI Work Mode | Wiring UI Seller/Teknisi: Mode Switcher `/orders` (Semua\|Produk\|Jasa & Proyek), dashboard work order (Jadwal Hari Ini, filter 4 status, tag teknisi), route `/work-orders/new` + `/work-orders/:id` (Detail & Update Progres; stepper, assign, target, penawaran/DP, checklist, foto kompresi, catatan, Ajukan Selesai, Tandai Selesai owner, Catat Pembayaran/Biaya owner, Tunda/Reschedule/koreksi mundur, panel keuangan owner-only, tanpa keuangan di UI teknisi), state Selesai & Serah Terima, tombol WA; daftar route `apps/web/src/main.tsx` (hanya `/work-orders/*`); style token Stitch + Lucide; tanpa logika uang di komponen (format via money.ts) | UI | `apps/web/src/routes/orders.tsx`, `apps/web/src/routes/work-order-new.tsx`, `apps/web/src/routes/work-order-detail.tsx`, `apps/web/src/main.tsx` (+ komponen work-order bila perlu) | [ ] |
| T6.4 | Fase 6 — UI Work Mode | Wiring Pelacakan Publik `/t/{token}`: `public-token.tsx` resolver prefix `wrk_`, `work-order-tracking.tsx` (fetch Worker endpoint, progres 4 tahap, checklist, foto signed, serah terima, sisa tagihan, tanpa menu internal; order M8 tidak berubah) + route `apps/web/src/main.tsx`; update smoke spec selectors final bila perlu (tetap RED/hijau staging ditunggu T6.5) | UI | `apps/web/src/routes/public-token.tsx`, `apps/web/src/routes/work-order-tracking.tsx`, `apps/web/src/main.tsx` | [ ] |
| T6.5 | Fase 6 — Penutup staging | GREEN final `tests/work-order-smoke.spec.ts` serial vs staging bundle terverifikasi + regresi `probe-guard-publik-m1x` 10/10 + `smoke-tahap-c-ringan` 18/18 + regresi Playwright M8/order existing; evidence lengkap `docs/evidence/work-order-dev/` (red-run, green-run, screenshots HP 390×844 + desktop 1366×900, `staging/hasil-staging.json`, `retest-results.json` kanonik, `review.json` MERGE CEK1–CEK10); sync docs (API-CONTRACTS, DATA-MODEL = SSoT migrasi final, ACCOUNTING-RULES bila ada penyesuaian, AGENTS, LESSONS #148+, plan `[x]`); staging-only (tag/deploy produksi TERPISAH setelah verify manual founder HP) | evidence/docs/review | `docs/evidence/work-order-dev/**`, `docs/API-CONTRACTS.md`, `docs/DATA-MODEL.md`, `plans/W4-WORK-ORDER.md`, `AGENTS.md`, `LESSONS-LEARNED.md` | [ ] |

> Urutan beku: T0 (ACC) → T1.1 → T2.1 → T3.1 → T4.1 → T5.1 → T6.1 → T6.2 → T6.3 → T6.4 → T6.5. Semua task serial; `migrasi/RPC/RLS/jurnal/logika uang = satu penulis`.

## 4. Golden test matrix (WAJIB — ditetapkan di PLAN)

> Fixture diturunkan dari dokumen: `docs/SSOT/Blueprint_v2.9_Amendment_WorkOrder.md`, `docs/ACCOUNTING-RULES.md` §Work Order, `docs/DATA-MODEL.md` §Fase 7, `rules/00-iron-rules.md` §13, `docs/UI-UX.md`/desain Work Mode. Fixture utama **Siti Work Order** (kunci founder): total 500.000, DP 100.000, material 150.000, teknisi fee 100.000; teknisi **Budi** (member `role=technician`); nama penerima **Ibu Ratna**; urutan `survey → scheduled → in_progress → completed`. Semua nominal BIGINT string di aplikasi; uji DB memakai integer rupiah.
> **RED proof**: setiap file test ditulis/dijalankan **sebelum** migrasi/guard terkait diterapkan pada DB lokal (`supabase test db --workdir packages`) dan log kegagalannya diarsipkan ke `docs/evidence/work-order-dev/red-run/` (untuk guard/RLS: probe query/negatif dijalankan pada objek yang belum punya policy/guard sehingga terbukti lolos/diterima sebelum guard); test Playwright dijalankan vs staging pra-UI/bundle lama.

| # | Test | Fixture (sumber docs) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| WO-01 | `business_members` skema + backfill owner + trigger bisnis baru | businesses existing + usaha baru via `create_business`; member Budi `technician` | Tabel/enum `work_role` ada; owner existing ter-backfill `owner`; bisnis baru otomatis punya baris owner; `unique(business_id,user_id)` menolak duplikat; guard hapus owner terakhir `OWNER_TERAKHIR` | Sebelum 0034: query `business_members` → `42P01 relation does not exist`; setelah backfill tanpa trigger: bisnis baru tidak punya owner row → assert gagal (probe) | `packages/supabase/tests/0034_business_members_test.sql` |
| WO-02 | RLS `business_members` per role | Owner A, teknisi Budi (A), owner B | Owner/admin A bisa CRUD member A; Budi hanya SELECT baris dirinya (1 baris, tak bisa lihat member lain); lintas usaha B 0 baris/denied; Budi tidak bisa INSERT/UPDATE/DELETE member | Sebelum policy/guard: set role authenticated Budi (`set local role authenticated` + JWT claim) SELECT member lain/CRUD berhasil → assert negatif gagal (probe) | `packages/supabase/tests/0034_business_members_test.sql` |
| WO-03 | `create_work_order` happy path Siti | Owner A; payload Siti: judul, deskripsi, lokasi, PIC, target date/time, `estimated_total=500000`, `material_cost=150000`, `technician_fee=100000`, checklist awal 2 item | Response `{id, nomor, share_token, status, estimated_total}`; DB: status `survey`, `nomor ~ ^WRK-\d{8}-\d{3,}$`, `share_token ~ ^wrk_[0-9a-f]{32}$` (128-bit), `business_id/customer_id` benar, checklist awal tersimpan, `dp_received=0`, `payment_status='unpaid'`, `created_by` owner | Sebelum 0035: RPC `create_work_order` tidak ada `42883`; tanpa guard validasi, probe payload invalid (`estimated_total<=0`, negative cost, judul kosong) diterima → assert negatif gagal | `packages/supabase/tests/0035_work_order_core_test.sql` |
| WO-04 | `create_work_order` guards/otorisasi | payload invalid; user Budi teknisi; Owner B business lain | Non-owner/teknisi ditolak `42501`; lintas usaha ditolak `P0002/42501`; `estimated_total <= 0` → `VALIDASI_TIDAK_VALID`; material/fee negatif ditolak; customer business lain ditolak; checklist non-array/terlalu panjang ditolak; tidak ada baris terinsert saat gagal (rollback) | Sebelum guard role/validasi: panggilan dari teknisi/owner B/invalid berhasil insert → assert negatif gagal (probe) | `packages/supabase/tests/0035_work_order_core_test.sql` |
| WO-05 | `assign_technician` + reschedule/Tunda | Owner A; member Budi (`technician`); member owner A (bukan teknisi); member B (teknisi usaha lain); work order Siti `survey` | Assign Budi + target date/time → status `scheduled`, `assigned_technician_id` Budi, target tersimpan; assign ke member non-teknisi/lintas business → `TEKNISI_TIDAK_VALID`/ditolak; Budi tidak boleh assign (`42501`); owner bisa pindah jadwal (Tunda/Reschedule) saat survey/scheduled; status asal `completed` ditolak assign | Sebelum RPC/guard: assign ke member non-teknisi diterima / teknisi bisa assign → assert negatif gagal | `packages/supabase/tests/0035_work_order_core_test.sql` |
| WO-06 | `update_work_progress` teknisi: transisi + progress_note + checklist dinamis | Work order assigned Budi status `scheduled`; checklist awal | Budi `scheduled → in_progress` sukses; `progress_note` ≤500 tersimpan; checklist: tambah item kustom `"Pasang pipa"` (`is_custom=true`), toggle selesai (`is_done=true`, `done_at`/`done_by` terisi), rename, delete; toggle balik → `done_at/done_by` null; Budi tidak bisa set `completed`/mundur/ubah `target_date`/`payment_status` → ditolak; Budi tidak bisa update work order lain (RLS 0 baris/error); owner boleh `in_progress ↔ scheduled` dan mengubah target; ID checklist order lain ditolak | Sebelum 0036/guard: Budi set status completed / update order lain / toggle checklist order lain berhasil → assert negatif gagal (probe) | `packages/supabase/tests/0036_work_order_field_ops_test.sql` |
| WO-07 | `update_work_progress` register foto + validasi path/tipe + storage RLS | Work order assigned Budi; metadata foto | Register foto `before`, `progress`, `after` dengan path valid `{business_id}/{work_order_id}/{uuid}.jpg` → 3 baris `work_photos`, `uploaded_by`=&Budi; path salah folder/uuid/ekstensi atau `type` invalid → ditolak rollback penuh (tidak ada foto/checklist yang tersimpan parsial); storage: Budi bisa insert/select objek folder order assigned; Budi ditolak folder order lain/lintas usaha; anon ditolak; owner A bisa folder usaha; hapus file hanya owner/admin; bucket privat (akses publik langsung tanpa signed URL ditolak) | Sebelum trigger/validasi/storage policy: path invalid tersimpan dan teknisi bisa upload ke folder order lain → assert negatif gagal | `packages/supabase/tests/0036_work_order_field_ops_test.sql` |
| WO-08 | `submit_completion_proof` — after wajib, proof_submitted_at, biaya tambahan Tj5 | Work order Siti assigned Budi `in_progress`; skenario A tanpa foto after; skenario B 1 foto after + `received_by="Ibu Ratna"`; skenario C `p_biaya_tambahan` 25.000 transport (`6-6040`, `KAS`) | A: ditolak `FOTO_AFTER_WAJIB`; B: sukses, `proof_submitted_at` terisi, `proof_submitted_by=&Budi`, `received_by="Ibu Ratna"`, `received_at` terisi, **status tetap `in_progress`**, belum ada jurnal Tj2/Tj3; C: `work_payments` expense 25.000 + jurnal Tj5 debit `6-6040` 25.000 / kredit `1-1010` 25.000, semua atomik; `received_by` kosong ditolak `NAMA_PENERIMA_WAJIB`; submit kedua ditolak `BUKTI_SUDAH_DIKIRIM`; `mark_completed` oleh Budi ditolak `42501`; `mark_completed` owner sebelum proof ditolak `BUKTI_BELUM_DIKIRIM` | Sebelum 0037/guard: submit tanpa foto after diterima, status langsung completed, atau Budi bisa mark_completed → assert negatif gagal (probe) | `packages/supabase/tests/0037_work_order_jurnal_test.sql` |
| WO-09 | Golden Siti: `record_work_payment` DP → `mark_completed` revenue Tj2/Tj3 | Siti: owner A, DP 100.000 via `record_work_payment(type='dp', sumber='KAS', metode='TRANSFER')`; lalu proof + `mark_completed` Owner A | Tj1: debit `1-1010` 100.000 / kredit `2-2010` 100.000; cache `dp_received=100000`, `payment_status='dp_received'`; setelah `mark_completed`: status `completed`, `completed_at/by` terisi; Tj2: debit `2-2010` 100.000 + debit `1-1030` 400.000 / kredit `4-4010` 500.000; Tj3: debit `5-5010` 250.000 / kredit `1-1040` 150.000 + kredit `6-6020` 100.000; setiap entry debit=kredit; `journal_entries.work_order_id` = id; `mark_completed` kedua ditolak `JURNAL_SUDAH_ADA`/`STATUS_TIDAK_VALID`; total pendapatan 500.000; HPP 250.000; laba kotor 250.000; UMP & Piutang kembali 0 setelah pelunasan (WO-10); jurnal tak ada jika mark dibatalkan/by teknisi; **catatan: v_pnl_bulan beban −100.000 akibat kredit 6-6020 didokumentasikan** | Sebelum 0037/guard: `mark_completed` tanpa revenue/Tj3 atau DP diakui pendapatan/double mark diterima → assert jurnal/guard gagal (probe); sebelum whitelist Tj1–Tj5 `post_journal` menolak `KEJADIAN_JURNAL_TIDAK_VALID` | `packages/supabase/tests/0037_work_order_jurnal_test.sql` |
| WO-10 | `record_work_payment` pelunasan, overpay, otorisasi, cache | Lanjutan Siti completed dengan sisa 400.000; skenario overpay, payment sebelum completed, DP melebihi total, owner B/Budi | Pelunasan 400.000 `payment` → Tj4 Kas 400.000/Piutang 400.000; cache `dp_received` tetap 100.000, `payment_status='paid'`, sisa 0; pelunasan > sisa (400.001) → `KELEBIHAN_BAYAR` tanpa insert/jurnal; payment sebelum completed → ditolak `BELUM_SELESAI`; DP > total → ditolak; jumlah ≤0 → `JUMLAH_TIDAK_VALID`; Budi/owner B ditolak `42501`; `sumber='UTANG_SUPPLIER'` untuk dp/payment ditolak; cache `dp_received`=Σ dp, tidak bisa dimanipulasi langsung (RPC only) | Sebelum guard: overpay diterima/insert; payment sebelum completed menerima; Budi dapat memanggil → assert negatif gagal | `packages/supabase/tests/0037_work_order_jurnal_test.sql` |
| WO-11 | `record_work_payment` expense Tj5 + `submit_completion_proof` biaya tambahan | Owner A; work order Siti; expense 50.000 `beban_kode=6-6040`, `sumber=KAS`; expense 30.000 `5-5010`, `sumber=UTANG_SUPPLIER`; invalid beban/sumber | Tj5 #1: debit `6-6040` 50.000 / kredit `1-1010` 50.000; Tj5 #2: debit `5-5010` 30.000 / kredit `2-2020` 30.000; baris `work_payments` type `expense` tersimpan; cache `dp_received/payment_status` **tidak berubah**; beban invalid (`6-6010`/null) → `BEBAN_TIDAK_VALID`; sumber invalid → `SUMBER_TIDAK_VALID`; method untuk expense null; Budi/owner B ditolak; Tj5 via submit_completion_proof atomik (rollback semua bila salah satu biaya invalid) | Sebelum guard/whitelist: expense invalid diterima/cache berubah → assert negatif gagal | `packages/supabase/tests/0037_work_order_jurnal_test.sql` |
| WO-12 | Koreksi mundur `completed → in_progress` + reversal Tj2/Tj3 | Siti completed (Tj2+Tj3 aktif) + DP Tj1; Owner A panggil `update_work_progress(status='in_progress')`; percobaan teknisi/double | Entry reversal Tj2 & Tj3 dibuat dengan `reversi_dari_id` menunjuk entry asal; lines mirror debit↔kredit; net Tj2/Tj3 = 0 (pendapatan/HPP/piutang/UMP kembali sesuai DP=100k UMP tetap); `status='in_progress'`, `completed_at=NULL`, `completed_by=NULL`, `proof_submitted_at` tetap; Budi tidak boleh koreksi mundur; koreksi mundur kedua ditolak (`SUDAH_DIREVERSI`/tidak ada entry aktif); Owner `mark_completed` ulang memposting Tj2/Tj3 baru sekali (guard `JURNAL_SUDAH_ADA` bekerja); jurnal immutable (REVOKE UPDATE/DELETE tetap) | Sebelum 0037/reversal: completed→in_progress tanpa reversal (jurnal tetap) atau double reversal diterima → assert negatif gagal | `packages/supabase/tests/0037_work_order_jurnal_test.sql` |
| WO-13 | `get_public_work_order` + `rotate_work_share_token` + masking/404 parity | anon; token `wrk_…` Siti completed; token invalid; token lama setelah rotate; data internal (material_cost/technician_fee/location/pic_phone penuh/notes internal) | Anon panggil `get_public_work_order(token)` → data whitelist (nomor,title,status,checklist,photos metadata,received_by/received_at,completed_at,sisa_tagihan); `pic_phone` termasking (contoh `0812-****-1234`), **tidak ada** key `material_cost`/`technician_fee`/`location`/`journal`; token invalid/format salah → `NULL`; rotate oleh Owner → token baru format `wrk_` 32-hex, token lama → `NULL` (404 parity); Budi/owner B tak bisa rotate (`42501`); grants: anon/authenticated bisa execute `get_public_work_order`, `service_role`/public tidak; RPC mutasi hanya authenticated; fungsi internal `_journal_work_event` tidak bisa dieksekusi authenticated/anon | Sebelum fungsi/masking: anon bisa SELECT langsung `work_orders`/`work_payments` (RLS belum ada) atau RPC bocorkan HPP/telp penuh → assert negatif gagal | `packages/supabase/tests/0037_work_order_jurnal_test.sql` |
| WO-14 | RLS negatif lintas tabel (teknisi + lintas usaha) + tabel existing tidak berubah | Auth contexts: Budi (teknisi A), Owner A, Owner B, anon; data Siti + work order lain milik A (assigned lain) + order/payment/journal/expense/product/account existing A | Budi: SELECT `work_orders` hanya order assigned (order lain 0), `work_checklists`/`work_photos` hanya parent assigned; **`work_payments` 0 baris/tanpa akses**, `journal_entries`/`journal_lines` 0, `payments` 0, `expenses` 0, `accounts` 0, `products` 0; INSERT/UPDATE/DELETE langsung `work_payments`/`journal_*` ditolak; UPDATE `work_orders` hanya kolom `progress_note` (percobaan set `estimated_total`/`status` via UPDATE langsung ditolak); Owner B lintas usaha 0 baris di semua tabel work; anon langsung 0; Owner A sees semua order A; **kebijakan tabel existing (orders/payments/journal/accounts/products) tetap owner-only tanpa perubahan — tes regresi existing hijau** | Sebelum policy/guard: Budi SELECT `work_payments`/order lain atau UPDATE kolom terlarang berhasil → assert negatif gagal; sebelum 0035 tabel work belum ada | `packages/supabase/tests/0037_work_order_jurnal_test.sql` (plus regresi `0034`/`0035`/`0036` tests) |
| WO-15 | Storage bucket `work-order-photos` RLS + signed URL | Objek uji di bucket privat; auth Owner A, Budi, Owner B, anon | Bucket `public=false`, limit 1 MB, MIME jpeg/png/webp; Owner A insert/select/delete folder `{A}/…` sukses; Budi insert/select folder `{A}/{order_assigned}/…` sukses; Budi ke folder order lain/B ditolak; Owner B ke folder A ditolak; anon ditolak; signed URL via Worker/service_role TTL 600 dtk (jalan) dan akses publik langsung tanpa sign ditolak; `work_photos.storage_path` tetap path internal (bukan URL publik) | Sebelum policy: Budi/anon dapat mengunggah/baca folder apa pun → assert negatif gagal (probe storage HTTP) | `packages/supabase/tests/0035_work_order_core_test.sql` / `0036_work_order_field_ops_test.sql` (bucket/policy di 0035; konteks akses di 0036) |
| WO-16 | RPC grants + `post_journal` 8-arg + regresi pemanggil existing | Semua RPC Work Order; RPC existing (record_payment, catat_pengeluaran, catat_pemasukan, ship_order, dll.) | Mutasi Work Order: SECURITY DEFINER pin search_path; EXECUTE hanya authenticated (REVOKE anon/public/service_role); `get_public_work_order` grant anon+authenticated, revoke public/service_role; `post_journal` 8-arg (overload 7-arg tidak ada), whitelist T1..T14+Tj1..Tj5, T0 tetap ditolak, `journal_entries.work_order_id` terisi untuk Tj*; seluruh pgTAP existing hijau tanpa perubahan; panggilan `post_journal` 7-arg dari RPC existing tetap berjalan | Sebelum migrasi grant/whitelist: `post_journal` menolak Tj* / overload ganda ambigu; RPC baru bisa dipanggil anon → assert negatif gagal | `packages/supabase/tests/0037_work_order_jurnal_test.sql` + seluruh tests existing (regresi CI) |
| WO-17 | Template WA jasa (Vitest) | Fixture Siti + token `wrk_` + nama teknisi Budi + penerima Ibu Ratna + sisa tagihan | `waWorkDijadwalkan` memuat nomor, jadwal, nama teknisi, `/t/{token}`; `waWorkPenawaran` memuat estimasi total format Rupiah, estimasi/DP, link; `waWorkProgres` memuat jumlah checklist selesai/total + link; `waWorkSelesai` memuat nama penerima, stempel waktu, sisa tagihan/lunas, link; semua tanpa nomor telepon penuh/alamat/HPP/material_cost/technician_fee; tidak ada template reminder | Sebelum implementasi: modul `work-order-wa` tidak ada (`Cannot find module` / import gagal) → test MERAH; setelah implementasi ada guard negatif PII diuji | `packages/shared/src/work-order-wa.test.ts` |
| WO-18 | Skema zod shared + presentasi/kompresi (Vitest) | Payload create/assign/progress/payment valid & invalid; label status/payment/stepper 4; helper kompresi | Schema zod menerima payload valid (uang string BIGINT), menolak `estimated_total<=0`, jumlah ≤0, enum status/photo/type invalid, path foto invalid; helper presentasi: 4 status label resmi, 4 label payment, stepper urut, format Rupiah via money.ts tanpa `Number()`; helper kompresi: hasil ≤1 MB untuk input di atas batas / menolak dengan pesan jujur (unit terisolasi; canvas di-mock bila perlu) | Sebelum implementasi modul skema/helper tidak ada → test MERAH; probe bypass validasi ditolak | `packages/shared/src/schemas/work-order.test.ts`, `apps/web/src/lib/work-order-presentation.test.ts` (jika setup Vitest memungkinkan; bila tidak, gabung shared test) |
| WO-19 | Worker endpoint publik `/api/public/work-order/:token` + cache/rate limit | Token Siti `wrk_…`; invalid token; rotated token; 31+ request beruntun; foto ada | `GET /api/public/work-order/:token` → 200 JSON aman (foto sudah signed URL TTL 600, tanpa `storage_path` mentah, tanpa HPP/`location`/phone penuh); header `Cache-Control: no-store`; token invalid/rotated → **404 JSON** paritas; rate limit 30/menit (ip+token) → 429 setelah ambang; token tidak tercetak penuh di log; `GET /api/public/order/:token` existing regression (smoke M8) tetap berjalan | Sebelum route ada: 404/`not found` untuk token valid (assert 200 gagal); tanpa rate/no-store test gagal | `tests/work-order-smoke.spec.ts` (CEK endpoint) + bila ada unit worker test di `apps/worker/tests/` |
| WO-20 | Playwright smoke UI Work Mode staging (serial `--workers=1`, `SMOKE_DESKTOP=1`) | Sesi fresh staging (owner + teknisi via `scripts/smoke-sesi.mjs`/fixture `TEST-UI-*`, service role), file foto PNG kecil; skema end-to-end Siti | CEK0 bundle staging cocok; Mode Switcher `/orders` menampilkan `Semua\|Produk\|Jasa & Proyek` dan mode Produk tetap order existing; owner membuat work order Siti (form/atau RPC fixture) → tampil kartu dengan tag teknisi & status; owner assign teknisi/tanggal → status Dijadwalkan; teknisi login di PWA yang sama → hanya melihat tugasnya (RLS UI) + detail fokus lokasi/PIC/checklist/foto, **tidak ada menu/angka Keuangan/Laba Rugi/HPP**; teknisi tambah checklist kustom, centang, unggah foto before/after (kompresi), isi catatan, `Ajukan Selesai`; owner `Tandai Selesai` → status Selesai & Serah Terima + data penerima/timestamp + panel keuangan owner tampil; owner catat DP/pelunasan/expense; halaman publik `/t/wrk_…` menampilkan progress/checklist/foto signed + masking telepon + tanpa HPP/internal; tombol WA template 4 menghasilkan teks yang diharapkan (tanpa PII/HPP); screenshot HP 390×844 + desktop 1366×900 tiap layar; zero console error pada alur utama | Test ditulis lebih dulu vs staging pra-UI/bundle lama (`index-BE65o9jS.js` / bundle saat eksekusi) → MERAH (elemen/route belum ada), arsip `red-run/`; setelah UI T6.3–T6.4 di staging, jalankan GREEN serial | `tests/work-order-smoke.spec.ts` |

## 5. Test pendukung

- **Negatif RLS**: teknisi vs `journal_*`/`payments`/`work_payments`/`expenses`/`accounts`/`products`/work order lain; lintas usaha owner B (0 baris di semua tabel work); anon 401/0 baris; storage lintas folder/anon; direct UPDATE kolom terlarang ditolak (column grant); existing Order Mode RLS tidak berubah (regresi pgTAP existing).
- **Edge kasus**: DP melebihi total ditolak; pelunasan melebihi sisa ditolak; payment sebelum completed ditolak; mark_completed tanpa proof/after ditolak; double mark/double reversal ditolak; koreksi mundur + re-mark completed sekali; checklist id work order lain ditolak; foto path invalid/tipe invalid/mime/ukuran >1 MB ditolak; `submit_completion_proof` biaya tambahan invalid → rollback seluruhnya; token rotate → token lama 404; rate limit 31 request; `post_journal` T0 tetap ditolak; jurnal seimbang ganda (assert RPC + trigger).
- **Regresi wajib**: seluruh pgTAP existing (baseline Files=32 Tests=942) tetap hijau; Vitest existing (548/76) hijau; Playwright existing M8/order/legal/qris/profil/tabungan regresi minimal `probe-guard-publik-m1x` 10/10 + `smoke-tahap-c-ringan` 18/18 + suite M8/order-stitch yang relevan.

## 6. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| **Lane Uji (golden MERAH)** | GLM 5.3 Flash | `packages/supabase/tests/0034_business_members_test.sql`, `0035_work_order_core_test.sql`, `0036_work_order_field_ops_test.sql`, `0037_work_order_jurnal_test.sql`; `packages/shared/src/work-order-wa.test.ts`; `packages/shared/src/schemas/work-order.test.ts`; `tests/work-order-smoke.spec.ts`; `docs/evidence/work-order-dev/red-run/**` | Serial per fase (test ditulis/dijalankan MERAH sebelum implementasi pasangannya) | RED proof tersimpan; assert dari docs; tidak menulis file implementasi |
| **Lane Implementasi DB (penulis tunggal serial)** | DeepSeek 4.1 Flash (presisi tinggi core DB; routing AGENTS) | `packages/supabase/migrations/0034_business_members.sql`, `0035_work_order_core.sql`, `0036_work_order_field_ops.sql`, `0037_work_order_jurnal.sql`, `packages/supabase/types/db.ts` | **Serial ketat** — migrasi/RPC/RLS/jurnal/uang hanya satu penulis; tidak paralel dengan lane lain yang menulis file sama | GATE PLAN ACC; RED proof ada; CI 4/4 tiap task; regresi pgTAP penuh |
| **Lane Shared/Worker/Web UI (setelah test beku & DB hijau)** | DeepSeek 4.1 Flash | `packages/shared/src/work-order-wa.ts`, `packages/shared/src/schemas/work-order.ts`, `packages/shared/src/index.ts`; `apps/worker/src/routes/work-order.ts`, `apps/worker/src/index.ts`; `apps/web/src/hooks/use-work-orders.ts`, `apps/web/src/lib/{kompresi-foto.ts,work-order-presentation.ts}`, `apps/web/src/routes/{orders.tsx,work-order-new.tsx,work-order-detail.tsx,work-order-tracking.tsx,public-token.tsx}`, `apps/web/src/components/work-order/**` (bila perlu), `apps/web/src/main.tsx` (routing baru + wrapper `/t/:token`) | Serial per task fase 5–6 (UI wiring setelah DB+shared tersedia); tidak paralel dengan lane DB | Test MERAH/smoke RED tercatat; token Stitch Lucide-only; tanpa logika uang/`Number()`; CI 4/4 |
| **Lane Evidence/Docs (penutup)** | DeepSeek 4.1 Flash (dokumentasi) | `docs/evidence/work-order-dev/**`, `docs/API-CONTRACTS.md`, `docs/DATA-MODEL.md` (sinkron migrasi final — MIGRASI=SSoT), `docs/ACCOUNTING-RULES.md` (bila ada penyesuaian ACC), `plans/W4-WORK-ORDER.md`, `AGENTS.md`, `LESSONS-LEARNED.md`; docs/SSOT **hanya bila ACC eksplisit** (mis. persetujuan penomoran 0034–0037) | Serial setelah GREEN final staging; paralel read-only riset boleh | Review MERGE CEK1–CEK10; CI 4/4; nol edit kode/DB dari lane ini |
| **Lane Riset read-only** | GLM 5.3 Flash (read-only) | tidak menulis file | paralel boleh | Laporan temuan + kutipan file:baris |
| **LOCKED (nol tulis)** | — | `packages/supabase/migrations/0001–0033*.sql`, policy/grant tabel existing, `packages/shared/src/money.ts` & parser M3, `apps/web/src/routes/{transaction.tsx,orders-detail.tsx,reports*.tsx,settings.tsx}` dan komponen shared existing (kecuali yang dinyatakan di atas), `vite.config.ts`, `design/stitch/**`, `docs/SSOT/**` (kecuali ACC), desain/arsip/backlog, `pwa-smoke.spec.ts` | — | STOP bila terpaksa menyentuh; lapor founder |

> Semua perubahan migrasi/RPC/RLS/jurnal + logika uang = **satu penulis, serial** (SWARM-DISCIPLINE). Tidak ada subagent paralel yang menulis file sama. Lane aman (riset read-only, docs, test MERAH) boleh paralel hanya bila tidak menulis file implementasi. Semua task dieksekusi berurutan sesuai §3; `--workers=1` untuk semua Playwright/smoke.

## 7. Definition of Done (staging + review MERGE; production gate terpisah)

- [ ] **Migrasi & tipe**: `0034_business_members.sql`, `0035_work_order_core.sql`, `0036_work_order_field_ops.sql`, `0037_work_order_jurnal.sql` (atau sesuai ACC GATE PLAN atas penomoran §2.10) diterapkan di staging via CI; `packages/supabase/types/db.ts` di-commit tiap migrasi; CI `db-tests` hijau (regresi penuh existing).
- [ ] **Golden test hijau**: seluruh matriks WO-01–WO-20 lulus (pgTAP baru 4 file + Vitest WA/skema/presentasi + Playwright smoke); baseline pgTAP 32/942 dan Vitest 548/76 tetap hijau (angka final baru dari log CI dicatat di LAPORAN + LESSONS; tidak ada test existing dilonggarkan).
- [ ] **RED-first terbukti**: log MERAH tiap fase/guard tersimpan di `docs/evidence/work-order-dev/red-run/` sebelum implementasi; tidak ada klaim hijau tanpa RED.
- [ ] **Regresi**: `scripts/probe-guard-publik-m1x.mjs` 10/10; `scripts/smoke-tahap-c-ringan.mjs` 18/18; suite Playwright terkait (M8/order-stitch/legal/profil/qris dll.) hijau; existing Order Mode/RLS/table tidak berubah.
- [ ] **Smoke staging & UI**: `tests/work-order-smoke.spec.ts` hijau serial vs bundle staging terverifikasi; alur Siti end-to-end owner+teknisi+publik; screenshot HP 390×844 + desktop 1366×900 (data uji sintetis, PII masked).
- [ ] **CI staging 4/4 tiap commit** + provenance gabungan `docs/evidence/work-order-dev/staging/hasil-staging.json` (CI run, bundle, Worker version, rollback); **tidak ada production deploy/tag di sesi ini** (verify manual founder HP = prasyarat gate produksi terpisah).
- [ ] **Evidence kanonik** `docs/evidence/work-order-dev/`: `red-run/`, `green-run/`, `screenshots/`, `retest-results.json` (`stamp`/`shotDir`/`results[]`), `staging/hasil-staging.json`, `review.json` MERGE CEK1–CEK10, `verify-manual-founder.md` (checklist untuk verify founder HP wajib sebelum production gate).
- [ ] **Review `/ecc-review` = MERGE**: CEK1–CEK10 lulus; `git diff --name-only` hanya berkas lane; nol edit area LOCKED/backlog/arsip; nol secret/PII.
- [ ] **Docs penutup**: sync `docs/API-CONTRACTS.md` (RPC/endpoint baru), `docs/DATA-MODEL.md` (migrasi final = SSoT), `docs/ACCOUNTING-RULES.md` bila final berbeda dari draft; `AGENTS.md` status; `LESSONS-LEARNED.md` entri baru (#148+); plan `[x]` + deviasi + review.
- [ ] **Gates**: `pnpm lint` 0 error (9 warning pre-existing), `pnpm typecheck`, `pnpm test` (angka baru), `pnpm build`, `pnpm check:mojibake` hijau; pgTAP angka baru dari CI hijau.

## 8. Risiko + mitigasi + rollback + BACKLOG

| Risiko | Mitigasi |
|---|---|
| RLS multi-role meregresi akses owner existing / membocorkan data ke teknisi | Policy tabel existing **tidak diubah** (Q2a); hanya tabel Work Order baru + helper `SECURITY DEFINER`; default-deny; uji negatif ekshaustif WO-02/WO-14/WO-15 (teknisi/anon/lintas usaha); owner/admin fallback `businesses.owner_id`; guard owner terakhir; kolom direct-update teknisi hanya `progress_note`; regresi pgTAP existing penuh |
| Integritas jurnal Tj1–Tj5, revenue only completed, reversal koreksi mundur | Golden Siti WO-09/10/11/12 RED-first; assertion debit=kredit + constraint trigger DEFERRED; jurnal immutable; `_journal_work_event` satu-satunya builder lines; `mark_completed` guard idempotensi; koreksi mundur reversal linked `reversi_dari_id`; tidak menyalin `_post_payment`; regresi `post_journal` 8-arg terhadap semua RPC existing |
| `post_journal` overload 8-arg / `journal_entries.work_order_id` merusak fungsi existing | drop overload 7-arg eksplisit pola 0025; default null; jalankan seluruh pgTAP existing (32 file) sebelum lanjut UI; rollback forward-only bila perlu (migrasi 0037 additive) |
| Tj3 kredit `6-6020` (BEBAN) → beban negatif di `v_pnl_bulan` (laba bersih 350k vs laba kotor 250k) | Didokumentasikan jujur di §2.7 + WO-09; golden menguji angka jurnal eksplisit + laba kotor 250k; **tidak mengubah view**; putuskan koreksi di GATE PLAN (stop jika founder ingin desain akuntansi berbeda dari yang di-ACC) |
| Token publik work order / PII / foto bukti | Token 128-bit `wrk_` prefix, RPC `get_public_work_order` whitelist tanpa HPP/location/phone penuh (masking `_mask_telepon`), Worker rate limit 30/mnt + `no-store` + signed URL TTL 600 detik (bucket privat), token tidak di-log, 404 parity, rotasi token mematikan link lama; golden WO-13/WO-15/WO-19; tidak cache SW `/t/*` |
| Migrasi forward-only / urutan dependensi / types | Nomor urut 0034→0037 sesuai dependensi (`business_members` dulu); tiap migrasi + `supabase gen types` commit sama; tidak mengedit migrasi terpakai; deviasi penomoran 4 file dimintakan ACC di §2.10 |
| Scope creep UI/backlog (Katalog Layanan Publik, QRIS, dll.) | Scope IN terkunci di §2.9; reminder WA/Katalog Publik/Quick-Brief OUT=BACKLOG; tidak menyentuh route/komponen existing di luar daftar; test negatif "tanpa menu Keuangan di teknisi"; STOP bila butuh fitur/enum di luar v2.9 |
| CI concurrency / infra runner port (pola #146) | Satu task satu commit; tunggu CI head hijau sebelum push berikutnya; bila `db-tests` gagal infra port (bukan test), rerun job gagal; catat jujur di laporan |
| Fixture/data uji mengotori staging / PII | Fixture `TEST-UI-*`/data sintetis via `scripts/smoke-sesi.mjs`; jurnal/order uji permanen #99 tidak dihapus; cleanup data uji non-permanen dipastikan; screenshot data sintetis; PII di-mask; evidence scan secret/JWT |

**Rollback:** migrasi additive/forward-only (tidak ada down-migration; perbaikan lewat migrasi koreksi forward-only); perubahan kode UI/Worker dapat di-`git revert` per commit; tabel Work Order baru tidak mempengaruhi data Order Mode existing (RLS tabel existing tidak disentuh) sehingga rollback kode meninggalkan tabel baru aman (unused); staging app bundle kembali ke versi sebelumnya via rollback Worker; produksi tidak disentuh di sesi ini (bila nanti production gate, rollback Worker + forward-only DB). Backup harian existing tetap berlaku.

**BACKLOG (di luar scope sesi ini — dicatat, tidak dikerjakan):**
- Katalog Layanan Publik (`katalog_layanan_work_mode`), Detail Layanan Quick-Brief (`detail_layanan_quick_brief_wa`), form tambah produk layanan HPP (`form_tambah_produk_layanan_hpp`) — keputusan Q1/Q9.
- Reminder WA opsional (H-1 jadwal / pengingat pelunasan) — keputusan Q1.
- Auto-assign, kalender grid bulanan/mingguan, recurring, GPS/live tracking, full offline sync, tanda tangan digital, payroll, stok gudang.
- Alur undangan/acceptance anggota (`invited_at`/`accepted_at` email flow) & UI manajemen anggota lengkap; grafik workload teknisi.
- Laporan/alokasi lanjutan Work Order (per-teknisi/per-layanan; `v_laba_produk_bulan` tetap hanya order produk), integrasi WA Cloud API, dsb.
- Penyesuaian `v_pnl_bulan`/akuntansi bila founder memutuskan perlakuan lain atas kredit `6-6020` (bila tidak diputuskan di GATE PLAN).

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- —

## Review (diisi setelah `/ecc-review`)

- —
