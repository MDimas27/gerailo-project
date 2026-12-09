-- 0028: Bukti Transfer / Struk — lampiran bukti pada jurnal kas keluar/masuk.
-- Kontrak: ACC GATE PREP Q1–Q5 (bucket BARU `bukti-transaksi`; tabel
-- `journal_bukti` unik per entry FK RESTRICT; path {business_id}/{entry_id}/
-- {uuid}; file_size_limit 1 MB di config bucket; imutabilitas HANYA
-- journal_entries/journal_lines) + ACC GATE PLAN N1 (nama file = uuid,
-- nama asli tidak pernah tersimpan) / N2 (hapus/ganti via RLS owner) / N3
-- (signed URL client-side TTL 10 mnt — tanpa endpoint Worker).
-- Murni additive: tidak menyentuh tabel/policy/RPC existing. DB forward-only.
-- Jurnal immutable utuh: lampiran = tabel terpisah yang BOLEH diubah/hapus.
begin;

-- ============ 1. Tabel lampiran bukti (jurnal TIDAK disentuh) ============
create table public.journal_bukti (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null
    references public.businesses (id) on delete cascade,
  entry_id uuid not null unique
    references public.journal_entries (id) on delete restrict,
  bukti_path text not null
    check (char_length(btrim(bukti_path)) between 1 and 300),
  dibuat_pada timestamptz not null default now(),
  constraint bukti_path_pemilik check (
    split_part(bukti_path, '/', 1) = business_id::text
    and split_part(bukti_path, '/', 2) = entry_id::text
  )
);

-- ============ 2. RLS owner (pola 0019 payment_qris) ============
alter table public.journal_bukti enable row level security;

create policy journal_bukti_select_own
on public.journal_bukti for select to authenticated
using (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
);

create policy journal_bukti_insert_own
on public.journal_bukti for insert to authenticated
with check (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
);

create policy journal_bukti_update_own
on public.journal_bukti for update to authenticated
using (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
)
with check (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
);

create policy journal_bukti_delete_own
on public.journal_bukti for delete to authenticated
using (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
);

grant select, insert, update, delete on public.journal_bukti to authenticated;
-- anon & service_role TANPA grant tabel: lampiran = privat seller.
-- LESSONS #74: tabel BARU mendapat SELECT dari default privileges Supabase —
-- REVOKE eksplisit wajib, bukan mengandalkan "tanpa grant".
revoke all on public.journal_bukti from anon, service_role;

-- ============ 3. Bucket privat bukti-transaksi (Q3b: limit di config) ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'bukti-transaksi',
  'bukti-transaksi',
  false,
  1048576, -- 1 MB
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do nothing;

-- ============ 4. Policy Storage owner (folder pertama = business_id milik
-- auth.uid() — pola 0019 persis; Q5: upload/signed URL client-side) ============
drop policy if exists bukti_transaksi_insert_own on storage.objects;
create policy bukti_transaksi_insert_own
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'bukti-transaksi'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
);

drop policy if exists bukti_transaksi_select_own on storage.objects;
create policy bukti_transaksi_select_own
on storage.objects
for select
to authenticated
using (
  bucket_id = 'bukti-transaksi'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
);

drop policy if exists bukti_transaksi_update_own on storage.objects;
create policy bukti_transaksi_update_own
on storage.objects
for update
to authenticated
using (
  bucket_id = 'bukti-transaksi'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
)
with check (
  bucket_id = 'bukti-transaksi'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
);

drop policy if exists bukti_transaksi_delete_own on storage.objects;
create policy bukti_transaksi_delete_own
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'bukti-transaksi'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
);

commit;
