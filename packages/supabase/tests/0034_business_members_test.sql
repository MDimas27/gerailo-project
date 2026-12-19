-- Test golden 0034: enum work_role, tabel business_members, backfill owner,
-- trigger owner untuk bisnis baru, guard owner terakhir, helper role, RLS per role.
-- Kontrak: plans/W4-WORK-ORDER.md (ACC GATE PLAN 19 Des 2026) + Blueprint v2.9.
-- RED proof (pra-migrasi 0034): query `public.business_members` ->
-- `42P01 relation "business_members" does not exist` / tipe `work_role` tidak ada.
begin;

create extension if not exists pgtap with schema extensions;

select plan(32);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);
grant select, insert on test_ids to authenticated, anon;

insert into auth.users (id, email)
values
  ('a3400000-0000-0000-0000-000000000001', 'owner-wo-0034-a@test.local'),
  ('a3400000-0000-0000-0000-000000000002', 'owner-wo-0034-b@test.local'),
  ('a3400000-0000-0000-0000-000000000003', 'teknisi-wo-0034-budi@test.local'),
  ('a3400000-0000-0000-0000-000000000004', 'admin-wo-0034-a@test.local');

-- ============ Skema: enum, tabel, kolom, constraint, FK, RLS ============
select is(
  (select count(*)::int
   from pg_type t
   join pg_namespace n on n.oid = t.typnamespace
   where n.nspname = 'public' and t.typname = 'work_role' and t.typtype = 'e'),
  1,
  'enum work_role ada'
);

select has_table('public', 'business_members', 'tabel business_members ada');
select has_column('public', 'business_members', 'id', 'kolom id ada');
select has_column('public', 'business_members', 'business_id', 'kolom business_id ada');
select has_column('public', 'business_members', 'user_id', 'kolom user_id ada');
select has_column('public', 'business_members', 'nama', 'kolom nama ada');
select has_column('public', 'business_members', 'role', 'kolom role ada');
select has_column('public', 'business_members', 'invited_at', 'kolom invited_at ada');
select has_column('public', 'business_members', 'accepted_at', 'kolom accepted_at ada');

select ok(
  exists (
    select 1 from pg_constraint
    where conrelid = 'public.business_members'::regclass
      and conname = 'business_members_business_user_key'
      and contype = 'u'
  ),
  'unique (business_id, user_id) ada'
);

select ok(
  exists (
    select 1 from pg_constraint
    where conrelid = 'public.business_members'::regclass
      and conname = 'business_members_id_business_key'
      and contype = 'u'
  ),
  'unique (id, business_id) ada (untuk FK komposit 0035)'
);

select fk_ok(
  'public', 'business_members', 'business_id',
  'public', 'businesses', 'id',
  'FK business_id -> businesses.id'
);

select fk_ok(
  'public', 'business_members', 'user_id',
  'auth', 'users', 'id',
  'FK user_id -> auth.users.id'
);

select is(
  (select relrowsecurity from pg_class where oid = 'public.business_members'::regclass),
  true,
  'RLS aktif di business_members'
);

-- ============ Owner A: trigger bisnis baru + insert member ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"a3400000-0000-0000-0000-000000000001","role":"authenticated"}';

select public.create_business('Toko WO 0034 A', 'jasa', 'TRANSFER');

insert into test_ids
select 'biz_a', id from public.businesses where owner_id = auth.uid();

insert into test_ids
select 'owner_a_member', id
from public.business_members
where business_id = (select id from test_ids where key = 'biz_a')
  and user_id = 'a3400000-0000-0000-0000-000000000001';

select is(
  (select role::text from public.business_members
   where id = (select id from test_ids where key = 'owner_a_member')),
  'owner',
  'trigger AFTER INSERT businesses membuat member owner'
);

insert into public.business_members (business_id, user_id, nama, role, invited_at, accepted_at)
values (
  (select id from test_ids where key = 'biz_a'),
  'a3400000-0000-0000-0000-000000000003',
  'Budi',
  'technician',
  now(),
  now()
);

insert into test_ids
select 'budi_member', id
from public.business_members
where business_id = (select id from test_ids where key = 'biz_a')
  and user_id = 'a3400000-0000-0000-0000-000000000003';

select is(
  (select (nama || '|' || role::text) from public.business_members
   where id = (select id from test_ids where key = 'budi_member')),
  'Budi|technician',
  'owner bisa INSERT anggota teknisi + nama tersimpan'
);

insert into public.business_members (business_id, user_id, role, accepted_at)
values (
  (select id from test_ids where key = 'biz_a'),
  'a3400000-0000-0000-0000-000000000004',
  'admin',
  now()
);

select is(
  (select count(*)::int from public.business_members
   where business_id = (select id from test_ids where key = 'biz_a')
     and role = 'admin'),
  1,
  'owner bisa menambah admin usaha'
);

select throws_ok(
  $$
    insert into public.business_members (business_id, user_id, role)
    values (
      (select id from test_ids where key = 'biz_a'),
      'a3400000-0000-0000-0000-000000000003',
      'technician'
    )
  $$,
  '23505', null,
  'duplikat (business_id, user_id) ditolak 23505'
);

select is(
  public._work_is_owner_admin((select id from test_ids where key = 'biz_a')),
  true,
  'helper _work_is_owner_admin: owner usaha sendiri = true'
);

-- ============ Guard owner terakhir (update turun role & delete) ============
select throws_ok(
  $$
    update public.business_members
    set role = 'admin'
    where id = (select id from test_ids where key = 'owner_a_member')
  $$,
  '22023', null,
  'owner terakhir tidak bisa diturunkan dari owner (OWNER_TERAKHIR)'
);

select throws_ok(
  $$
    delete from public.business_members
    where id = (select id from test_ids where key = 'owner_a_member')
  $$,
  '22023', null,
  'owner terakhir tidak bisa dihapus (OWNER_TERAKHIR)'
);

-- ============ Admin member: helper true; Budi: false ============
set local request.jwt.claims =
  '{"sub":"a3400000-0000-0000-0000-000000000004","role":"authenticated"}';

select is(
  public._work_is_owner_admin((select id from test_ids where key = 'biz_a')),
  true,
  'helper _work_is_owner_admin: admin anggota = true'
);

set local request.jwt.claims =
  '{"sub":"a3400000-0000-0000-0000-000000000003","role":"authenticated"}';

select is(
  public._work_is_owner_admin((select id from test_ids where key = 'biz_a')),
  false,
  'helper _work_is_owner_admin: teknisi = false'
);

-- ============ Teknisi Budi: hanya SELECT baris sendiri; tulis ditolak ============
select is(
  (select count(*)::int from public.business_members),
  1,
  'teknisi hanya melihat 1 baris member (dirinya)'
);

select is(
  (select count(*)::int from public.business_members
   where id = (select id from test_ids where key = 'owner_a_member')),
  0,
  'teknisi tidak melihat baris owner usaha'
);

update public.business_members
set role = 'admin'
where id = (select id from test_ids where key = 'budi_member');

select is(
  (select role::text from public.business_members
   where id = (select id from test_ids where key = 'budi_member')),
  'technician',
  'teknisi tidak bisa menaikkan role dirinya (UPDATE 0 baris/RLS)'
);

select throws_ok(
  $$
    insert into public.business_members (business_id, user_id, role)
    values (
      (select id from test_ids where key = 'biz_a'),
      'a3400000-0000-0000-0000-000000000002',
      'technician'
    )
  $$,
  '42501', null,
  'teknisi ditolak INSERT member (RLS with check)'
);

-- ============ Owner B: negatif lintas usaha ============
set local request.jwt.claims =
  '{"sub":"a3400000-0000-0000-0000-000000000002","role":"authenticated"}';

select public.create_business('Toko WO 0034 B', 'jasa', 'TRANSFER');

insert into test_ids
select 'biz_b', id from public.businesses where owner_id = auth.uid();

select is(
  (select count(*)::int from public.business_members
   where business_id = (select id from test_ids where key = 'biz_a')),
  0,
  'owner B tidak melihat member usaha A (lintas usaha)'
);

select throws_ok(
  $$
    insert into public.business_members (business_id, user_id, role)
    values (
      (select id from test_ids where key = 'biz_a'),
      'a3400000-0000-0000-0000-000000000002',
      'owner'
    )
  $$,
  '42501', null,
  'owner B ditolak INSERT member ke usaha A'
);

-- ============ Anon & service_role ditolak ============
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  'select * from public.business_members',
  '42501', null,
  'anon SELECT business_members ditolak (42501)'
);

set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';

select throws_ok(
  'select * from public.business_members',
  '42501', null,
  'service_role SELECT business_members ditolak (42501)'
);

-- ============ Invariant backfill: semua bisnis punya baris owner ============
reset role;

select is(
  (select count(*)::int
   from public.businesses b
   where not exists (
     select 1 from public.business_members m
     where m.business_id = b.id
       and m.user_id = b.owner_id
       and m.role = 'owner'
   )),
  0,
  'setiap bisnis memiliki baris owner (backfill + trigger)'
);

select * from finish();
rollback;
