-- 0020_profil_usaha.sql — Profil & identitas toko (Slice A, tag profil-toko-production-v1)
-- ACC: plans/W4-SLICE-A-PROFIL.md (binding i/iii/a/b/e + amendemen §2).
-- Additive murni: 2 kolom nullable + CHECK deskripsi ≤200; backfill idempotent;
-- bucket publik `katalog-media` + policy owner-prefix (adaptasi persis 0019 qris-seller).
-- Nol RPC, nol jurnal/uang; `logo_path` menyimpan PATH (bukan URL) — binding (a).

-- ============ 1. Kolom baru (nullable, tanpa backfill data pribadi) ============
alter table public.store_profiles
  add column if not exists logo_path text,
  add column if not exists deskripsi_singkat text;

alter table public.store_profiles
  drop constraint if exists store_profiles_deskripsi_max;

alter table public.store_profiles
  add constraint store_profiles_deskripsi_max
  check (deskripsi_singkat is null or char_length(deskripsi_singkat) <= 200);

-- ============ 1b. Least privilege: tutup grant default Supabase (LESSONS #74/#87) ============
-- 0017 hanya memberi grant ke authenticated, tetapi default privileges Supabase membuat
-- anon/service_role mendapat akses otomatis pada tabel baru — bukti RED: P4 gagal sebelum
-- REVOKE ini. Grant publik store_profiles tetap N/A (milik slice B, ACC catatan arsitektur).
revoke all on public.store_profiles from anon;
revoke all on public.store_profiles from service_role;

-- ============ 2. Backfill idempotent (amendemen ACC §2) ============
-- Fakta: create_business (0001) TIDAK membuat store_profiles; 0017 tanpa backfill.
-- nama_toko NOT NULL (0017:12) → diisi businesses.nama; katalog_aktif=false agar
-- backfill tidak membuka permukaan publik sebelum seller mengisi.
insert into public.store_profiles (business_id, nama_toko, slug, katalog_aktif)
select id, nama, 'toko-' || id, false
from public.businesses
on conflict (business_id) do nothing;

-- ============ 3. Bucket publik katalog-media (ACC iii) ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'katalog-media',
  'katalog-media',
  true,
  1048576, -- 1 MB
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do nothing;

-- ============ 4. Policy Storage owner (prefix business_id/, pola 0019:100-165) ============
drop policy if exists katalog_media_insert_own on storage.objects;
create policy katalog_media_insert_own
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'katalog-media'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
);

drop policy if exists katalog_media_select_own on storage.objects;
create policy katalog_media_select_own
on storage.objects
for select
to authenticated
using (
  bucket_id = 'katalog-media'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
);

drop policy if exists katalog_media_update_own on storage.objects;
create policy katalog_media_update_own
on storage.objects
for update
to authenticated
using (
  bucket_id = 'katalog-media'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
)
with check (
  bucket_id = 'katalog-media'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
);

drop policy if exists katalog_media_delete_own on storage.objects;
create policy katalog_media_delete_own
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'katalog-media'
  and exists (
    select 1
    from public.businesses b
    where b.id::text = split_part(name, '/', 1)
      and b.owner_id = (select auth.uid())
  )
);
