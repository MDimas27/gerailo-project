-- 0019: QRIS seller (opsional) — instruksi bayar di halaman pembeli.
-- Kontrak: ACC PREP S2 (tabel payment_qris) + E1 (bucket privat + buyer lewat RPC
-- anon + Worker signing) + N1 (policy Storage owner prefix business_id/...) +
-- BINDING 2 (file_size_limit 1 MB + allowed_mime_types jpeg/png).
-- Murni additive: tidak menyentuh tabel/policy existing. DB forward-only.
-- Uang/jurnal TIDAK tersentuh: QRIS hanya instruksi bayar; `record_payment` tetap.
begin;

-- ============ 1. Tabel QRIS (satu QR per usaha) ============
create table public.payment_qris (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null unique
    references public.businesses (id) on delete cascade,
  image_path text not null check (char_length(btrim(image_path)) between 1 and 300),
  aktif boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============ 2. RLS owner (pola 0017 store_profiles/bank_accounts) ============
alter table public.payment_qris enable row level security;

create policy payment_qris_select_own
on public.payment_qris for select to authenticated
using (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
);

create policy payment_qris_insert_own
on public.payment_qris for insert to authenticated
with check (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
);

create policy payment_qris_update_own
on public.payment_qris for update to authenticated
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

create policy payment_qris_delete_own
on public.payment_qris for delete to authenticated
using (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
);

grant select, insert, update, delete on public.payment_qris to authenticated;
-- anon & service_role TANPA grant tabel: baca publik lewat RPC di bawah.
-- LESSONS #74: tabel BARU mendapat SELECT dari default privileges Supabase —
-- REVOKE eksplisit wajib, bukan mengandalkan "tanpa grant".
revoke all on public.payment_qris from anon, service_role;

-- ============ 3. RPC publik: QR aktif untuk token order (jalur buyer) ============
-- Membaca hanya path (bukan URL) — Worker yang menandatangani signed URL 10 menit.
-- Token salah/rotasi/QR nonaktif → 0 baris (tidak bisa diakses publik, E1).
create or replace function public.get_public_qris(p_token text)
returns table (image_path text)
language sql
stable
security definer
set search_path = public
as $$
  select q.image_path
  from public.orders o
  join public.payment_qris q on q.business_id = o.business_id
  where o.share_token = p_token
    and q.aktif
  limit 1;
$$;

revoke all on function public.get_public_qris(text)
  from public, authenticated, service_role;
grant execute on function public.get_public_qris(text) to anon, authenticated;

-- ============ 4. Storage bucket privat (E1 + BINDING 2) ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'qris-seller',
  'qris-seller',
  false,
  1048576, -- 1 MB
  array['image/jpeg', 'image/png']::text[]
)
on conflict (id) do nothing;

-- ============ 5. Policy Storage owner (prefix business_id/, pola 0005) ============
drop policy if exists qris_seller_insert_own on storage.objects;
create policy qris_seller_insert_own
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'qris-seller'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
);

drop policy if exists qris_seller_select_own on storage.objects;
create policy qris_seller_select_own
on storage.objects
for select
to authenticated
using (
  bucket_id = 'qris-seller'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
);

drop policy if exists qris_seller_update_own on storage.objects;
create policy qris_seller_update_own
on storage.objects
for update
to authenticated
using (
  bucket_id = 'qris-seller'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
)
with check (
  bucket_id = 'qris-seller'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
);

drop policy if exists qris_seller_delete_own on storage.objects;
create policy qris_seller_delete_own
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'qris-seller'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
);

commit;
