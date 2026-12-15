-- Test golden 0031: create_sample_order() + hapus_sample_order(uuid).
-- Kontrak: plans/W4-M1-EXTENDED-ONBOARDING.md (ACC GATE PLAN 15 Des C4):
-- order contoh = DRAFT murni SAMPLE-001 (TANPA jurnal/stok/payment), dibuat
-- via RPC existing create_product + create_manual_order; idempoten (return
-- existing); hapus hanya DRAFT sample tanpa jejak akuntansi.
-- RED proof (pra-migrasi, probe lokal 15 Des): function public.create_sample_order()
-- / hapus_sample_order(uuid) does not exist (42883).
begin;

create extension if not exists pgtap with schema extensions;

select plan(30);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);
grant select, insert on test_ids to authenticated, anon, service_role;

insert into auth.users (id, email)
values
  ('d2e00000-0000-0000-0000-000000000001', 'owner-m1x-s1@test.local'),
  ('d2e00000-0000-0000-0000-000000000002', 'owner-m1x-s2@test.local'),
  ('d2e00000-0000-0000-0000-000000000003', 'tanpa-bisnis-m1x-s@test.local');

-- Fixture: biz A (owner 1), biz B (owner 2) via RPC nyata.
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"d2e00000-0000-0000-0000-000000000001","role":"authenticated"}';
select public.create_business('Usaha M1x 0031 A', 'makanan', 'TRANSFER');
insert into test_ids select 'biz_a', id from public.businesses where owner_id = auth.uid();

set local request.jwt.claims =
  '{"sub":"d2e00000-0000-0000-0000-000000000002","role":"authenticated"}';
select public.create_business('Usaha M1x 0031 B', 'fashion', 'TRANSFER');
insert into test_ids select 'biz_b', id from public.businesses where owner_id = auth.uid();
reset role;

-- ============ T1-T2: fungsi ada ============
select has_function('public', 'create_sample_order', 'create_sample_order() ada');
select has_function(
  'public', 'hapus_sample_order', array['uuid'],
  'hapus_sample_order(uuid) ada'
);

-- ============ T3-T4: search_path ter-pin ============
select is(
  (select pg_get_functiondef('public.create_sample_order()'::regprocedure)
     like '%SET search_path TO ''public''%'),
  true, 'search_path create_sample_order ter-pin'
);
select is(
  (select pg_get_functiondef('public.hapus_sample_order(uuid)'::regprocedure)
     like '%SET search_path TO ''public''%'),
  true, 'search_path hapus_sample_order ter-pin'
);

-- ============ T5-T10: hak akses ============
select is(
  has_function_privilege('anon', 'public.create_sample_order()', 'EXECUTE'),
  false, 'anon tidak punya EXECUTE create_sample_order'
);
select is(
  has_function_privilege('service_role', 'public.create_sample_order()', 'EXECUTE'),
  false, 'service_role tidak punya EXECUTE create_sample_order'
);
select is(
  has_function_privilege('anon', 'public.hapus_sample_order(uuid)', 'EXECUTE'),
  false, 'anon tidak punya EXECUTE hapus_sample_order'
);
select is(
  has_function_privilege('service_role', 'public.hapus_sample_order(uuid)', 'EXECUTE'),
  false, 'service_role tidak punya EXECUTE hapus_sample_order'
);
select is(
  has_function_privilege('authenticated', 'public.create_sample_order()', 'EXECUTE'),
  true, 'authenticated punya EXECUTE create_sample_order'
);
select is(
  has_function_privilege('authenticated', 'public.hapus_sample_order(uuid)', 'EXECUTE'),
  true, 'authenticated punya EXECUTE hapus_sample_order'
);

-- ============ T11-T18: owner A buat sample order (DRAFT murni) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"d2e00000-0000-0000-0000-000000000001","role":"authenticated"}';
insert into test_ids select 'sampel', public.create_sample_order();

select ok(
  (select id from test_ids where key = 'sampel') is not null,
  'create_sample_order mengembalikan id order'
);
select is(
  (select status::text || '|' || nomor from public.orders
   where id = (select id from test_ids where key = 'sampel')),
  'DRAFT|SAMPLE-001',
  'order sample = DRAFT nomor SAMPLE-001'
);
select is(
  (select count(*)::int || '|' || coalesce(min(qty), 0)::int || '|' || coalesce(min(harga_satuan), 0)::bigint
   from public.order_items
   where order_id = (select id from test_ids where key = 'sampel')),
  '1|1|50000',
  'order_items: 1 baris, qty 1, harga_satuan 50000'
);
select is(
  (select count(*)::int from public.products
   where business_id = (select id from test_ids where key = 'biz_a')
     and nama = 'Contoh Produk' and harga_jual = 50000),
  1,
  'produk sample Contoh Produk (50000) dibuat'
);
select is(
  (select count(*)::int from public.customers
   where business_id = (select id from test_ids where key = 'biz_a')
     and telepon = '6280000000001'),
  1,
  'customer sample Pelanggan Contoh dibuat'
);
select is(
  (select count(*)::int from public.journal_entries
   where order_id = (select id from test_ids where key = 'sampel')),
  0,
  'TANPA jurnal (order DRAFT murni)'
);
select is(
  (select count(*)::int from public.payments
   where order_id = (select id from test_ids where key = 'sampel')),
  0,
  'TANPA payment'
);
select is(
  (select count(*)::int from public.stock_movements
   where order_id = (select id from test_ids where key = 'sampel')),
  0,
  'TANPA stock movement'
);

-- ============ T19-T21: idempoten (2x panggil) ============
insert into test_ids select 'sampel2', public.create_sample_order();
select is(
  (select id from test_ids where key = 'sampel2'),
  (select id from test_ids where key = 'sampel'),
  'panggil ulang mengembalikan order sample yang sama'
);
select is(
  (select count(*)::int from public.orders
   where business_id = (select id from test_ids where key = 'biz_a')
     and nomor = 'SAMPLE-001'),
  1,
  'hanya 1 order SAMPLE-001 (tidak dobel)'
);
select is(
  (select count(*)::int from public.products
   where business_id = (select id from test_ids where key = 'biz_a')
     and nama = 'Contoh Produk'),
  1,
  'produk sample tidak dobel'
);

-- ============ T22: user tanpa bisnis ditolak ============
set local request.jwt.claims =
  '{"sub":"d2e00000-0000-0000-0000-000000000003","role":"authenticated"}';
select throws_ok(
  'select public.create_sample_order()',
  '42501', null, 'tanpa bisnis ditolak 42501 (USAHA_TIDAK_DITEMUKAN)'
);

-- ============ T23-T24: IDOR — owner B tak bisa hapus sample A ============
set local request.jwt.claims =
  '{"sub":"d2e00000-0000-0000-0000-000000000002","role":"authenticated"}';
select throws_ok(
  'select public.hapus_sample_order((select id from test_ids where key = ''sampel''))',
  '42501', null, 'owner B ditolak hapus sample A (IDOR 42501)'
);
-- Cek sebagai superuser: owner B tidak bisa melihat baris order A (RLS).
reset role;
select is(
  (select count(*)::int from public.orders
   where id = (select id from test_ids where key = 'sampel')),
  1,
  'order sample A tetap ada setelah percobaan B'
);

-- ============ T25-T26: hapus order non-sample ditolak HANYA_SAMPEL ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"d2e00000-0000-0000-0000-000000000001","role":"authenticated"}';
insert into test_ids select 'order_biasa', public.create_manual_order(
  p_items => jsonb_build_array(jsonb_build_object(
    'product_id', (select id from public.products
                   where business_id = (select id from test_ids where key = 'biz_a')
                     and nama = 'Contoh Produk' limit 1),
    'qty', 1, 'harga_satuan', 50000)),
  p_ongkir => 0,
  p_dp => 0,
  p_nama => 'Pelanggan Biasa',
  p_telepon => '6280000000002',
  p_metode_bayar => array['COD']::text[]
);
select throws_ok(
  'select public.hapus_sample_order((select id from test_ids where key = ''order_biasa''))',
  '22023', null, 'hapus order non-sample ditolak (HANYA_SAMPEL)'
);
select is(
  (select count(*)::int from public.orders
   where id = (select id from test_ids where key = 'order_biasa')),
  1,
  'order non-sample tidak terhapus'
);

-- ============ T27: sample dengan jejak stock movement ditolak ============
reset role;
insert into public.stock_movements (business_id, product_id, jenis, qty, alasan, order_id)
select business_id, product_id, 'KELUAR', -1, 'uji guard hapus sample', order_id
from public.order_items
where order_id = (select id from test_ids where key = 'sampel');
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"d2e00000-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok(
  'select public.hapus_sample_order((select id from test_ids where key = ''sampel''))',
  '22023', null, 'sample dengan stock movement ditolak dihapus (SAMPEL_TIDAK_DAPAT_DIHAPUS)'
);

-- ============ T28-T29: bersihkan fixture stock move → hapus sample sukses ============
reset role;
delete from public.stock_movements
where order_id = (select id from test_ids where key = 'sampel');
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"d2e00000-0000-0000-0000-000000000001","role":"authenticated"}';
select public.hapus_sample_order((select id from test_ids where key = 'sampel'));
select is(
  (select count(*)::int from public.orders
   where id = (select id from test_ids where key = 'sampel')),
  0,
  'order sample terhapus'
);
select is(
  (select count(*)::int from public.order_items
   where order_id = (select id from test_ids where key = 'sampel')),
  0,
  'order_items sample ikut terhapus (cascade)'
);

-- ============ T30: sample non-DRAFT ditolak dihapus ============
insert into test_ids select 'sampel_baru', public.create_sample_order();
reset role;
update public.orders set status = 'DIKONFIRMASI'
where id = (select id from test_ids where key = 'sampel_baru');
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"d2e00000-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok(
  'select public.hapus_sample_order((select id from test_ids where key = ''sampel_baru''))',
  '22023', null, 'sample non-DRAFT ditolak dihapus (SAMPEL_TIDAK_DAPAT_DIHAPUS)'
);

select * from finish();
rollback;
