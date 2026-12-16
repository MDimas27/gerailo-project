-- Test golden 0033: create_business whitelist jenis (3 baru + 4 legacy),
-- seed COA 20 + app_settings, update jenis owner via grant kolom, RLS negatif.
-- Kontrak: plans/W4-0033-ONBOARDING-JENIS.md (ACC 16 Des 2026, default 'campur').
-- RED proof (pra-migrasi, probe staging ROLLBACK 16 Des):
-- create_business(p_jenis='ngawur') DITERIMA (businesses.jenis='ngawur')
-- -> PT8 throws_ok 22023 akan MERAH sebelum 0033 (whitelist belum ada).
begin;

create extension if not exists pgtap with schema extensions;

select plan(13);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);
grant select, insert on test_ids to authenticated, anon;

insert into auth.users (id, email)
values
  ('d3e00000-0000-0000-0000-000000000001', 'owner-0033-a@test.local'),
  ('d3e00000-0000-0000-0000-000000000002', 'owner-0033-b@test.local');

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"d3e00000-0000-0000-0000-000000000001","role":"authenticated"}';

-- ============ PT1-PT2: fungsi & search_path ============
select has_function(
  'public', 'create_business',
  array['text', 'text', 'text'],
  'create_business(p_nama,p_jenis,p_metode_bayar) ada'
);
select is(
  (select pg_get_functiondef('public.create_business(text,text,text)'::regprocedure)
     like '%SET search_path TO ''public''%'),
  true,
  'search_path create_business ter-pin'
);

-- ============ PT3: nilai 'produk' tersimpan ============
insert into test_ids (key, id)
values ('biz_produk', public.create_business('Toko 0033 Produk', 'produk', 'TRANSFER'));

select is(
  (select jenis from public.businesses
   where id = (select id from test_ids where key = 'biz_produk')),
  'produk',
  'create_business produk -> businesses.jenis=produk'
);

-- ============ PT4: seed 20 COA + 1 app_settings ============
select is(
  (select (select count(*) from public.accounts a where a.business_id = b.id)::text
          || '|' ||
          (select count(*) from public.app_settings s where s.business_id = b.id)::text
   from public.businesses b
   where b.id = (select id from test_ids where key = 'biz_produk')),
  '20|1',
  'seed 20 akun COA + 1 app_settings tetap'
);

-- ============ PT5-PT6: nilai 'jasa' & 'campur' tersimpan ============
insert into test_ids (key, id)
values ('biz_jasa', public.create_business('Toko 0033 Jasa', 'jasa', 'TRANSFER'));

select is(
  (select jenis from public.businesses
   where id = (select id from test_ids where key = 'biz_jasa')),
  'jasa',
  'create_business jasa -> businesses.jenis=jasa'
);

insert into test_ids (key, id)
values ('biz_campur', public.create_business('Toko 0033 Campur', 'campur', 'TRANSFER'));

select is(
  (select jenis from public.businesses
   where id = (select id from test_ids where key = 'biz_campur')),
  'campur',
  'create_business campur (Keduanya) -> businesses.jenis=campur'
);

-- ============ PT7: 4 nilai legacy tetap diterima (regresi) ============
select public.create_business('Toko 0033 Legacy Makanan', 'makanan', 'TRANSFER');
select public.create_business('Toko 0033 Legacy Fashion', 'fashion', 'TRANSFER');
select public.create_business('Toko 0033 Legacy Kerajinan', 'kerajinan', 'TRANSFER');
select public.create_business('Toko 0033 Legacy Lainnya', 'lainnya', 'TRANSFER');

select is(
  (select string_agg(jenis, ',' order by jenis)
   from public.businesses
   where nama like 'Toko 0033 Legacy %'),
  'fashion,kerajinan,lainnya,makanan',
  '4 nilai legacy tetap diterima (regresi wizard lama + pgTAP existing)'
);

-- ============ PT8-PT10: nilai tidak valid ditolak 22023 ============
select throws_ok(
  $$ select public.create_business('Toko 0033 Invalid', 'ngawur', 'TRANSFER') $$,
  '22023', null,
  'jenis ngawur ditolak 22023 (JENIS_USAHA_TIDAK_VALID)'
);
select throws_ok(
  $$ select public.create_business('Toko 0033 Kosong', '', 'TRANSFER') $$,
  '22023', null,
  'jenis kosong ditolak 22023'
);
select throws_ok(
  $$ select public.create_business('Toko 0033 Null', null, 'TRANSFER') $$,
  '22023', null,
  'jenis null ditolak 22023'
);

-- ============ PT11: anon ditolak ============
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok(
  $$ select public.create_business('Toko 0033 Anon', 'produk', 'TRANSFER') $$,
  '42501',
  'permission denied for function create_business',
  'anon tidak boleh mengeksekusi create_business'
);

-- ============ PT12: owner update jenis via grant kolom (REST/Pengaturan) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"d3e00000-0000-0000-0000-000000000001","role":"authenticated"}';
update public.businesses
set jenis = 'jasa'
where id = (select id from test_ids where key = 'biz_produk');

select is(
  (select jenis from public.businesses
   where id = (select id from test_ids where key = 'biz_produk')),
  'jasa',
  'owner dapat mengubah jenis via grant kolom businesses (0002:19)'
);

-- ============ PT13: RLS negatif lintas usaha ============
set local request.jwt.claims =
  '{"sub":"d3e00000-0000-0000-0000-000000000002","role":"authenticated"}';
insert into test_ids (key, id)
values ('biz_b', public.create_business('Toko 0033 B', 'produk', 'TRANSFER'));

set local request.jwt.claims =
  '{"sub":"d3e00000-0000-0000-0000-000000000001","role":"authenticated"}';
update public.businesses
set jenis = 'jasa'
where id = (select id from test_ids where key = 'biz_b');

reset role;
select is(
  (select jenis from public.businesses
   where id = (select id from test_ids where key = 'biz_b')),
  'produk',
  'owner A tidak bisa mengubah jenis bisnis owner B (RLS negatif)'
);

reset role;
select * from finish();
rollback;
