-- Test golden 0030: businesses.onboarding_step + RPC set_onboarding_step.
-- Kontrak: plans/W4-M1-EXTENDED-ONBOARDING.md (ACC GATE PLAN 15 Des C6:
-- 0=belum mulai, 1=onboarding cepat selesai, 2=wizard legacy selesai).
-- RED proof (pra-migrasi, probe lokal 15 Des): kolom "onboarding_step" belum ada
-- + function public.set_onboarding_step(uuid, integer) does not exist (42883).
begin;

create extension if not exists pgtap with schema extensions;

select plan(20);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);
grant select, insert on test_ids to authenticated, anon;

insert into auth.users (id, email)
values
  ('d1e00000-0000-0000-0000-000000000001', 'owner-m1x-a@test.local'),
  ('d1e00000-0000-0000-0000-000000000002', 'owner-m1x-b@test.local'),
  ('d1e00000-0000-0000-0000-000000000003', 'tanpa-bisnis-m1x@test.local');

-- Fixture: biz A (owner 1), biz B (owner 2) via RPC nyata.
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"d1e00000-0000-0000-0000-000000000001","role":"authenticated"}';
select public.create_business('Usaha M1x 0030 A', 'makanan', 'TRANSFER');
insert into test_ids select 'biz_a', id from public.businesses where owner_id = auth.uid();

set local request.jwt.claims =
  '{"sub":"d1e00000-0000-0000-0000-000000000002","role":"authenticated"}';
select public.create_business('Usaha M1x 0030 B', 'fashion', 'TRANSFER');
insert into test_ids select 'biz_b', id from public.businesses where owner_id = auth.uid();

set local request.jwt.claims =
  '{"sub":"d1e00000-0000-0000-0000-000000000001","role":"authenticated"}';

-- ============ T1-T4: kolom onboarding_step ============
select has_column('public', 'businesses', 'onboarding_step', 'kolom onboarding_step ada');
select is(
  (select format_type(a.atttypid, a.atttypmod)
   from pg_attribute a
   where a.attrelid = 'public.businesses'::regclass and a.attname = 'onboarding_step'),
  'smallint',
  'tipe onboarding_step smallint'
);
select col_not_null('public', 'businesses', 'onboarding_step', 'onboarding_step NOT NULL');
select is(
  (select column_default from information_schema.columns
   where table_schema = 'public' and table_name = 'businesses'
     and column_name = 'onboarding_step'),
  '0',
  'default onboarding_step = 0'
);

-- ============ T5: bisnis baru → onboarding_step 0 & onboarding_selesai false ============
select is(
  (select onboarding_step::int || '|' || onboarding_selesai::text
   from public.businesses where id = (select id from test_ids where key = 'biz_a')),
  '0|false',
  'bisnis baru: onboarding_step=0, onboarding_selesai=false'
);

-- ============ T6-T7: fungsi ada + search_path ter-pin ============
select has_function(
  'public', 'set_onboarding_step',
  array['uuid', 'integer'],
  'set_onboarding_step(uuid,integer) ada'
);
select is(
  (select pg_get_functiondef('public.set_onboarding_step(uuid,integer)'::regprocedure)
     like '%SET search_path TO ''public''%'),
  true,
  'search_path set_onboarding_step ter-pin'
);

-- ============ T8-T10: owner set step 1 / 2 / 0 ============
select public.set_onboarding_step((select id from test_ids where key = 'biz_a'), 1);
select is(
  (select onboarding_step::int || '|' || onboarding_selesai::text
   from public.businesses where id = (select id from test_ids where key = 'biz_a')),
  '1|true',
  'step 1 → onboarding_step=1 & onboarding_selesai=true'
);

select public.set_onboarding_step((select id from test_ids where key = 'biz_a'), 2);
select is(
  (select onboarding_step::int || '|' || onboarding_selesai::text
   from public.businesses where id = (select id from test_ids where key = 'biz_a')),
  '2|true',
  'step 2 → onboarding_step=2 & onboarding_selesai=true'
);

select public.set_onboarding_step((select id from test_ids where key = 'biz_a'), 0);
select is(
  (select onboarding_step::int || '|' || onboarding_selesai::text
   from public.businesses where id = (select id from test_ids where key = 'biz_a')),
  '0|false',
  'step 0 → onboarding_step=0 & onboarding_selesai=false'
);

-- ============ T11-T13: step tidak valid ditolak 22023 ============
select throws_ok(
  'select public.set_onboarding_step(''d1e00000-0000-0000-0000-0000000000aa''::uuid, 3)',
  '22023', null, 'step 3 ditolak (STEP_TIDAK_VALID)'
);
select throws_ok(
  'select public.set_onboarding_step(''d1e00000-0000-0000-0000-0000000000aa''::uuid, -1)',
  '22023', null, 'step -1 ditolak (STEP_TIDAK_VALID)'
);
select throws_ok(
  'select public.set_onboarding_step(''d1e00000-0000-0000-0000-0000000000aa''::uuid, null)',
  '22023', null, 'step null ditolak (STEP_TIDAK_VALID)'
);

-- ============ T14: IDOR — owner B tak bisa set step bisnis A ============
set local request.jwt.claims =
  '{"sub":"d1e00000-0000-0000-0000-000000000002","role":"authenticated"}';
select throws_ok(
  'select public.set_onboarding_step((select id from test_ids where key = ''biz_a''), 1)',
  '42501', null, 'owner B ditolak set step biz A (IDOR 42501)'
);
-- Cek sebagai superuser: owner B tidak bisa melihat baris biz A (RLS).
reset role;
select is(
  (select onboarding_step::int from public.businesses
   where id = (select id from test_ids where key = 'biz_a')),
  0,
  'biz A onboarding_step tidak berubah oleh owner B'
);
set local role authenticated;

-- ============ T16: user tanpa bisnis ditolak ============
set local request.jwt.claims =
  '{"sub":"d1e00000-0000-0000-0000-000000000003","role":"authenticated"}';
select throws_ok(
  'select public.set_onboarding_step(''d1e00000-0000-0000-0000-0000000000bb''::uuid, 1)',
  '42501', null, 'tanpa bisnis / bisnis tak dikenal ditolak 42501'
);

-- ============ T17: CHECK constraint menolak 3 (superuser) ============
reset role;
select throws_ok(
  'update public.businesses set onboarding_step = 3 where id = (select id from test_ids where key = ''biz_a'')',
  '23514', null, 'CHECK businesses_onboarding_step_check menolak 3'
);
set local role authenticated;

-- ============ T18-T20: hak akses ============
select is(
  has_function_privilege('anon', 'public.set_onboarding_step(uuid,integer)', 'EXECUTE'),
  false,
  'anon tidak punya EXECUTE'
);
select is(
  has_function_privilege('service_role', 'public.set_onboarding_step(uuid,integer)', 'EXECUTE'),
  false,
  'service_role tidak punya EXECUTE'
);
select is(
  has_function_privilege('authenticated', 'public.set_onboarding_step(uuid,integer)', 'EXECUTE'),
  true,
  'authenticated punya EXECUTE'
);

select * from finish();
rollback;
