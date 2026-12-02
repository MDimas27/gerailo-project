-- Test golden 0020: profil usaha — kolom store_profiles + CHECK deskripsi 200 + bucket
-- publik katalog-media + policy owner-prefix + grant update businesses + backfill idempotent.
-- Kontrak: ACC PLAN W4-SLICE-A-PROFIL (binding i/iii/a/b/e + amendemen §2/P7/P8).
-- RED proof: kolom & bucket belum ada → 42703 / `select ... = 0`; policy storage gagal
-- (insert anon ke bucket tak dikenal = FK/42501 berbeda). P4/P7/P8 = guard permanen.
begin;

create extension if not exists pgtap with schema extensions;

select plan(14);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);
grant select, insert on test_ids to authenticated, anon;

insert into auth.users (id, email)
values
  ('30303030-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'owner-profil-a@test.local'),
  ('40404040-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'owner-profil-b@test.local');

-- ============ P1: kolom baru ada & nullable ============
select is(
  (
    select count(*)
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'store_profiles'
      and column_name in ('logo_path', 'deskripsi_singkat')
      and is_nullable = 'YES'
  ),
  2::bigint,
  'logo_path & deskripsi_singkat ada dan nullable (P1)'
);

-- ============ Fixture businesses (owner A & B) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"30303030-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';
select public.create_business('Toko Profil A', 'makanan', 'TRANSFER');
insert into test_ids
select 'biz_a', id from public.businesses where owner_id = auth.uid();

set local request.jwt.claims =
  '{"sub":"40404040-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';
select public.create_business('Toko Profil B', 'makanan', 'TRANSFER');
insert into test_ids
select 'biz_b', id from public.businesses where owner_id = auth.uid();

-- ============ P8: backfill idempotent (statement migrasi 0020, dijalankan 2x) ============
reset role;
insert into public.store_profiles (business_id, nama_toko, slug, katalog_aktif)
select id, nama, 'toko-' || id, false from public.businesses
on conflict (business_id) do nothing;
insert into public.store_profiles (business_id, nama_toko, slug, katalog_aktif)
select id, nama, 'toko-' || id, false from public.businesses
on conflict (business_id) do nothing;
select is(
  (select count(*) from public.store_profiles),
  (select count(*) from public.businesses),
  'backfill 2x mencakup semua business & tidak berlipat (P8)'
);

-- ============ P2: boundary deskripsi 200/201 (owner A) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"30303030-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select lives_ok(
  $$
    update public.store_profiles
    set deskripsi_singkat = repeat('x', 200)
    where business_id = (select id from test_ids where key = 'biz_a')
  $$,
  'deskripsi 200 karakter diterima (P2)'
);

select throws_ok(
  $$
    update public.store_profiles
    set deskripsi_singkat = repeat('x', 201)
    where business_id = (select id from test_ids where key = 'biz_a')
  $$,
  '23514',
  null,
  'deskripsi 201 karakter ditolak (23514)'
);

-- ============ P3: RLS owner — lintas usaha tidak mengubah ============
set local request.jwt.claims =
  '{"sub":"40404040-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';

update public.store_profiles
set deskripsi_singkat = 'hacked'
where business_id = (select id from test_ids where key = 'biz_a');

set local request.jwt.claims =
  '{"sub":"30303030-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select is(
  (
    select deskripsi_singkat from public.store_profiles
    where business_id = (select id from test_ids where key = 'biz_a')
  ),
  repeat('x', 200),
  'UPDATE dari usaha B tidak mengubah profil usaha A (P3)'
);

-- ============ P4: anon ditolak pada tabel ============
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  'select * from public.store_profiles',
  '42501',
  null,
  'anon SELECT store_profiles ditolak (P4)'
);

select throws_ok(
  $$
    insert into public.store_profiles (business_id, nama_toko, slug)
    values ('00000000-0000-0000-0000-000000000000', 'Anon', 'anon-toko')
  $$,
  '42501',
  null,
  'anon INSERT store_profiles ditolak (P4)'
);

-- ============ P5: bucket katalog-media (publik, 1 MB, 3 mime) ============
reset role;

select results_eq(
  $$ select public, file_size_limit from storage.buckets where id = 'katalog-media' $$,
  $$ values (true, 1048576::bigint) $$,
  'bucket katalog-media publik & membatasi 1 MB (P5)'
);

select ok(
  (select allowed_mime_types from storage.buckets where id = 'katalog-media')
    @> array['image/jpeg', 'image/png', 'image/webp']::text[],
  'bucket menerima jpeg/png/webp (P5)'
);

-- ============ P6: policy storage owner-prefix (pola 0019) ============
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$
    insert into storage.objects (bucket_id, name)
    values ('katalog-media', 'anon/x.webp')
  $$,
  '42501',
  null,
  'anon tidak bisa INSERT ke bucket katalog-media (P6)'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"30303030-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select throws_ok(
  $$
    insert into storage.objects (bucket_id, name, owner)
    values (
      'katalog-media',
      (select id::text from test_ids where key = 'biz_b') || '/x.webp',
      auth.uid()
    )
  $$,
  '42501',
  null,
  'owner tidak bisa menulis path milik usaha lain (P6)'
);

select lives_ok(
  $$
    insert into storage.objects (bucket_id, name, owner)
    values (
      'katalog-media',
      (select id::text from test_ids where key = 'biz_a') || '/logo.webp',
      auth.uid()
    )
  $$,
  'owner bisa menulis path business_id miliknya (P6)'
);

reset role;

select is(
  (
    select count(*) from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname like 'katalog_media%'
  ),
  4::bigint,
  'empat policy owner (insert/select/update/delete) di storage.objects (P6)'
);

-- ============ P7: grant update kolom businesses untuk authenticated ============
select is(
  (
    select count(*)
    from information_schema.column_privileges
    where table_schema = 'public'
      and table_name = 'businesses'
      and grantee = 'authenticated'
      and privilege_type = 'UPDATE'
      and column_name in ('nama', 'jenis', 'metode_bayar')
  ),
  3::bigint,
  'authenticated punya UPDATE untuk nama/jenis/metode_bayar (P7)'
);

select * from finish();

rollback;
