-- Test golden 0035: Work Order core — enum work_order_status/payment_status/photo_type,
-- tabel work_orders/work_checklists/work_photos/work_payments (+ constraint/FK/index/trigger),
-- helper role, RLS per role, bucket privat work-order-photos, RPC core:
-- create_work_order, assign_technician, rotate_work_share_token.
-- Kontrak: plans/W4-WORK-ORDER.md (ACC GATE PLAN 19 Des 2026) + Blueprint v2.9.
-- RED proof (pra-migrasi 0035): tipe/tabel/fungsi di bawah belum ada ->
-- `type "work_order_status" does not exist` / `relation work_orders does not exist`.
begin;

create extension if not exists pgtap with schema extensions;

select plan(97);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);
create temporary table test_tokens (
  key text primary key,
  token text not null
);
create temporary table test_json (
  key text primary key,
  j jsonb not null
);
grant select, insert on test_ids, test_tokens, test_json to authenticated, anon;

insert into auth.users (id, email)
values
  ('b3500000-0000-0000-0000-000000000001', 'owner-wo-0035-a@test.local'),
  ('b3500000-0000-0000-0000-000000000002', 'owner-wo-0035-b@test.local'),
  ('b3500000-0000-0000-0000-000000000003', 'teknisi-wo-0035-budi@test.local'),
  ('b3500000-0000-0000-0000-000000000004', 'admin-wo-0035-a@test.local'),
  ('b3500000-0000-0000-0000-000000000005', 'teknisi-wo-0035-b@test.local');

-- ============ A. Skema: enum, tabel, kolom final, RLS, trigger, constraint ============
select is(
  (select string_agg(enumlabel, ',' order by enumsortorder)
   from pg_enum e join pg_type t on t.oid = e.enumtypid
   join pg_namespace n on n.oid = t.typnamespace
   where n.nspname = 'public' and t.typname = 'work_order_status'),
  'survey,scheduled,in_progress,completed',
  'enum work_order_status = survey,scheduled,in_progress,completed'
);

select is(
  (select string_agg(enumlabel, ',' order by enumsortorder)
   from pg_enum e join pg_type t on t.oid = e.enumtypid
   join pg_namespace n on n.oid = t.typnamespace
   where n.nspname = 'public' and t.typname = 'payment_status'),
  'unpaid,dp_received,pending,paid',
  'enum payment_status = unpaid,dp_received,pending,paid'
);

select is(
  (select string_agg(enumlabel, ',' order by enumsortorder)
   from pg_enum e join pg_type t on t.oid = e.enumtypid
   join pg_namespace n on n.oid = t.typnamespace
   where n.nspname = 'public' and t.typname = 'photo_type'),
  'before,progress,after',
  'enum photo_type = before,progress,after'
);

select has_table('public', 'work_orders', 'tabel work_orders ada');
select has_table('public', 'work_checklists', 'tabel work_checklists ada');
select has_table('public', 'work_photos', 'tabel work_photos ada');
select has_table('public', 'work_payments', 'tabel work_payments ada');

select is(
  (select string_agg(column_name, ',' order by column_name)
   from information_schema.columns
   where table_schema = 'public' and table_name = 'work_orders'),
  'assigned_technician_id,business_id,completed_at,completed_by,created_at,created_by,customer_id,description,dp_received,estimated_total,id,location,material_cost,nomor,payment_status,pic_name,pic_phone,progress_note,proof_submitted_at,proof_submitted_by,received_at,received_by,share_token,status,target_date,target_time,technician_fee,title,updated_at',
  'kolom work_orders lengkap & final'
);

select is(
  (select string_agg(column_name, ',' order by column_name)
   from information_schema.columns
   where table_schema = 'public' and table_name = 'work_checklists'),
  'created_at,done_at,done_by,id,is_custom,is_done,order_index,title,updated_at,work_order_id',
  'kolom work_checklists lengkap'
);

select is(
  (select string_agg(column_name, ',' order by column_name)
   from information_schema.columns
   where table_schema = 'public' and table_name = 'work_photos'),
  'caption,created_at,id,storage_path,type,uploaded_at,uploaded_by,work_order_id',
  'kolom work_photos lengkap'
);

select is(
  (select string_agg(column_name, ',' order by column_name)
   from information_schema.columns
   where table_schema = 'public' and table_name = 'work_payments'),
  'amount,beban_kode,created_at,id,keterangan,method,received_at,recorded_by,sumber,type,work_order_id',
  'kolom work_payments lengkap'
);

select is(
  (select count(*)::int from pg_class
   where oid in (
     'public.work_orders'::regclass,
     'public.work_checklists'::regclass,
     'public.work_photos'::regclass,
     'public.work_payments'::regclass
   )
   and relrowsecurity),
  4,
  'RLS aktif di 4 tabel Work Order'
);

select ok(
  exists (select 1 from pg_constraint
          where conrelid = 'public.work_orders'::regclass
            and conname = 'work_orders_business_nomor_key' and contype = 'u'),
  'unique (business_id, nomor) ada'
);
select ok(
  exists (select 1 from pg_constraint
          where conrelid = 'public.work_orders'::regclass
            and conname = 'work_orders_share_token_key' and contype = 'u'),
  'unique (share_token) ada'
);
select ok(
  exists (select 1 from pg_constraint
          where conrelid = 'public.work_orders'::regclass
            and conname = 'work_orders_nomor_format' and contype = 'c'),
  'CHECK format nomor WRK-YYYYMMDD-### ada'
);
select ok(
  exists (select 1 from pg_constraint
          where conrelid = 'public.work_orders'::regclass
            and conname = 'work_orders_share_token_format' and contype = 'c'),
  'CHECK format share_token wrk_+32hex ada'
);
select ok(
  exists (select 1 from pg_constraint
          where conrelid = 'public.work_orders'::regclass
            and conname = 'work_orders_customer_fkey' and contype = 'f'),
  'FK komposit customer_id,business_id -> customers ada'
);
select ok(
  exists (select 1 from pg_constraint
          where conrelid = 'public.work_orders'::regclass
            and conname = 'work_orders_technician_fkey' and contype = 'f'),
  'FK komposit assigned_technician_id,business_id -> business_members ada'
);
select ok(
  exists (select 1 from pg_constraint
          where conrelid = 'public.work_payments'::regclass
            and conname = 'work_payments_type_check' and contype = 'c'),
  'CHECK tipe/beban/metode work_payments ada'
);

select ok(
  exists (select 1 from pg_trigger
          where tgrelid = 'public.work_orders'::regclass
            and tgname = 'work_orders_set_nomor_token' and not tgisinternal),
  'trigger nomor + share_token BEFORE INSERT ada'
);
select ok(
  exists (select 1 from pg_trigger
          where tgrelid = 'public.work_orders'::regclass
            and tgname = 'work_orders_validate_technician' and not tgisinternal),
  'trigger validasi teknisi ada'
);
select ok(
  exists (select 1 from pg_trigger
          where tgrelid = 'public.work_photos'::regclass
            and tgname = 'work_photos_validate_path' and not tgisinternal),
  'trigger validasi path foto ada'
);
select ok(
  exists (select 1 from pg_trigger
          where tgrelid = 'public.work_orders'::regclass
            and tgname = 'work_orders_set_updated_at' and not tgisinternal),
  'trigger updated_at work_orders ada'
);

select ok(
  exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public' and p.proname = '_work_is_assigned_technician'),
  'helper _work_is_assigned_technician ada'
);
select ok(
  exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public' and p.proname = '_work_can_read_order'),
  'helper _work_can_read_order ada'
);

-- ============ B. Setup owner A (bisnis + member), owner B, teknisi ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000001","role":"authenticated"}';

select public.create_business('Toko WO 0035 A', 'jasa', 'TRANSFER');
insert into test_ids
select 'biz_a', id from public.businesses where owner_id = auth.uid();
insert into test_ids
select 'owner_a_member', id from public.business_members
where business_id = (select id from test_ids where key = 'biz_a')
  and user_id = auth.uid();

insert into public.business_members (business_id, user_id, nama, role, accepted_at)
values (
  (select id from test_ids where key = 'biz_a'),
  'b3500000-0000-0000-0000-000000000003',
  'Budi',
  'technician',
  now()
);
insert into test_ids
select 'budi_member', id from public.business_members
where business_id = (select id from test_ids where key = 'biz_a')
  and user_id = 'b3500000-0000-0000-0000-000000000003';

insert into public.business_members (business_id, user_id, nama, role, accepted_at)
values (
  (select id from test_ids where key = 'biz_a'),
  'b3500000-0000-0000-0000-000000000004',
  'Admin A',
  'admin',
  now()
);
insert into test_ids
select 'admin_a_member', id from public.business_members
where business_id = (select id from test_ids where key = 'biz_a')
  and user_id = 'b3500000-0000-0000-0000-000000000004';

-- ============ C. create_work_order — Siti happy path ============
insert into test_json (key, j)
select 'create_siti', public.create_work_order(
  p_business_id => (select id from test_ids where key = 'biz_a'),
  p_title => 'Servis AC Siti',
  p_description => 'Cuci AC 2 unit',
  p_location => 'Jl. Melati No. 45',
  p_pic_name => 'Siti',
  p_pic_phone => '081234567890',
  p_customer_id => null,
  p_target_date => '2026-12-20'::date,
  p_target_time => '09:00'::time,
  p_estimated_total => 500000::bigint,
  p_material_cost => 150000::bigint,
  p_technician_fee => 100000::bigint,
  p_checklist => '[{"title":"Cek unit","is_custom":false},{"title":"Bersihkan filter","is_custom":false}]'::jsonb
);

insert into test_ids
select 'wo_siti', (j->>'id')::uuid from test_json where key = 'create_siti';
insert into test_tokens
select 'wo_siti_token', j->>'share_token' from test_json where key = 'create_siti';

select is(
  (select (j->>'status') || '|' || (j->>'estimated_total')
          || '|' || ((j->>'nomor') ~ '^WRK-[0-9]{8}-[0-9]{3}$')::text
   from test_json where key = 'create_siti'),
  'survey|500000|true',
  'create_work_order respons: status survey, estimated_total, nomor WRK'
);

select is(
  (select (status::text) || '|' || (nomor) || '|' || (share_token) || '|'
          || (estimated_total)::text || '|' || (material_cost)::text || '|'
          || (technician_fee)::text || '|' || (dp_received)::text || '|'
          || (payment_status::text) || '|' || (created_by)::text
   from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  'survey|' || (select nomor from public.work_orders where id = (select id from test_ids where key = 'wo_siti'))
    || '|' || (select share_token from public.work_orders where id = (select id from test_ids where key = 'wo_siti'))
    || '|500000|150000|100000|0|unpaid|b3500000-0000-0000-0000-000000000001',
  'row work_orders: angka, cache, status, created_by'
);

select is(
  (select (nomor ~ '^WRK-[0-9]{8}-[0-9]{3}$')::text || '|'
          || (share_token ~ '^wrk_[0-9a-f]{32}$')::text
   from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  'true|true',
  'format nomor WRK-YYYYMMDD-### dan share_token wrk_+32hex (128-bit)'
);

select is(
  (select string_agg(order_index::text || ':' || title || ':' || is_custom::text, ',' order by order_index)
   from public.work_checklists where work_order_id = (select id from test_ids where key = 'wo_siti')),
  '0:Cek unit:false,1:Bersihkan filter:false',
  'checklist awal tersimpan (2 item, is_custom=false, urut)'
);

-- ============ D. create_work_order — guards ============
select throws_ok(
  $$ select public.create_work_order(
       (select id from test_ids where key = 'biz_a'), '', null, null, 'Siti', '081234567890',
       null, null, null, 100000::bigint, 0::bigint, 0::bigint, '[]'::jsonb) $$,
  '22023', null, 'judul kosong ditolak 22023'
);
select throws_ok(
  $$ select public.create_work_order(
       (select id from test_ids where key = 'biz_a'), 'Judul', null, null, 'Siti', '081234567890',
       null, null, null, 0::bigint, 0::bigint, 0::bigint, '[]'::jsonb) $$,
  '22023', null, 'estimated_total 0 ditolak 22023'
);
select throws_ok(
  $$ select public.create_work_order(
       (select id from test_ids where key = 'biz_a'), 'Judul', null, null, 'Siti', '081234567890',
       null, null, null, 100000::bigint, -1::bigint, 0::bigint, '[]'::jsonb) $$,
  '22023', null, 'material_cost negatif ditolak 22023'
);
select throws_ok(
  $$ select public.create_work_order(
       (select id from test_ids where key = 'biz_a'), 'Judul', null, null, 'Siti', '0812',
       null, null, null, 100000::bigint, 0::bigint, 0::bigint, '[]'::jsonb) $$,
  '22023', null, 'pic_phone terlalu pendek ditolak 22023'
);
select throws_ok(
  $$ select public.create_work_order(
       (select id from test_ids where key = 'biz_a'), 'Judul', null, null, 'Siti', '081234567890',
       null, null, null, 100000::bigint, 0::bigint, 0::bigint, '{"title":"x"}'::jsonb) $$,
  '22023', null, 'checklist bukan array ditolak 22023'
);
select throws_ok(
  $$ select public.create_work_order(
       (select id from test_ids where key = 'biz_a'), 'Judul', null, null, 'Siti', '081234567890',
       null, null, null, 100000::bigint, 0::bigint, 0::bigint, '[{"title":""}]'::jsonb) $$,
  '22023', null, 'checklist item tanpa judul ditolak 22023'
);
select throws_ok(
  $$ select public.create_work_order(
       (select id from test_ids where key = 'biz_a'), 'Judul', null, null, 'Siti', '081234567890',
       '00000000-0000-0000-0000-000000000099'::uuid, null, null, 100000::bigint, 0::bigint, 0::bigint, '[]'::jsonb) $$,
  '22023', null, 'customer_id tidak ada ditolak 22023'
);

-- Owner A buat work order kedua (untuk uji assign terhadap status completed)
insert into test_ids
select 'wo_lain',
  (public.create_work_order(
    p_business_id => (select id from test_ids where key = 'biz_a'),
    p_title => 'Servis Lain',
    p_description => null,
    p_location => null,
    p_pic_name => 'Budi',
    p_pic_phone => '081200000002',
    p_customer_id => null,
    p_target_date => null,
    p_target_time => null,
    p_estimated_total => 100000::bigint,
    p_material_cost => 0::bigint,
    p_technician_fee => 0::bigint,
    p_checklist => '[]'::jsonb
  )->>'id')::uuid;

-- Owner B buat bisnis + teknisi B
set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000002","role":"authenticated"}';
select public.create_business('Toko WO 0035 B', 'jasa', 'TRANSFER');
insert into test_ids
select 'biz_b', id from public.businesses where owner_id = auth.uid();
insert into public.business_members (business_id, user_id, nama, role, accepted_at)
values (
  (select id from test_ids where key = 'biz_b'),
  'b3500000-0000-0000-0000-000000000005',
  'Teknisi B',
  'technician',
  now()
);
insert into test_ids
select 'tech_b_member', id from public.business_members
where business_id = (select id from test_ids where key = 'biz_b')
  and user_id = 'b3500000-0000-0000-0000-000000000005';

select throws_ok(
  $$ select public.create_work_order(
       (select id from test_ids where key = 'biz_a'), 'Judul', null, null, 'Siti', '081234567890',
       null, null, null, 100000::bigint, 0::bigint, 0::bigint, '[]'::jsonb) $$,
  '42501', null, 'owner B ditolak create_work_order ke usaha A'
);

set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000003","role":"authenticated"}';
select throws_ok(
  $$ select public.create_work_order(
       (select id from test_ids where key = 'biz_a'), 'Judul', null, null, 'Siti', '081234567890',
       null, null, null, 100000::bigint, 0::bigint, 0::bigint, '[]'::jsonb) $$,
  '42501', null, 'teknisi ditolak create_work_order'
);

set local role anon;
set local request.jwt.claims = '{}';
select throws_ok(
  $$ select public.create_work_order(
       (select id from test_ids where key = 'biz_a'), 'Judul', null, null, 'Siti', '081234567890',
       null, null, null, 100000::bigint, 0::bigint, 0::bigint, '[]'::jsonb) $$,
  '42501', null, 'anon ditolak execute create_work_order'
);

reset role;
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000001","role":"authenticated"}';

-- ============ E. assign_technician ============
insert into test_json (key, j)
select 'assign1', public.assign_technician(
  (select id from test_ids where key = 'wo_siti'),
  (select id from test_ids where key = 'budi_member'),
  '2026-12-21'::date,
  '10:00'::time
);

select is(
  (select (j->>'status') || '|' || (j->>'assigned_technician_id')
   from test_json where key = 'assign1'),
  'scheduled|' || (select id::text from test_ids where key = 'budi_member'),
  'assign_technician: status scheduled + budi_member'
);

select is(
  (select status::text || '|' || assigned_technician_id::text || '|'
          || target_date::text || '|' || target_time::text
   from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  'scheduled|' || (select id::text from test_ids where key = 'budi_member')
    || '|2026-12-21|10:00:00',
  'row work_orders: assigned, target_date, target_time tersimpan'
);

-- reschedule (Tunda/Reschedule) ketika sudah scheduled
select public.assign_technician(
  (select id from test_ids where key = 'wo_siti'),
  (select id from test_ids where key = 'budi_member'),
  '2026-12-22'::date,
  '11:30'::time
);
select is(
  (select target_date::text || '|' || target_time::text
   from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  '2026-12-22|11:30:00',
  'reschedule owner mengubah target date/time'
);

select throws_ok(
  $$ select public.assign_technician(
       (select id from test_ids where key = 'wo_siti'),
       (select id from test_ids where key = 'owner_a_member'),
       '2026-12-21'::date, '10:00'::time) $$,
  '22023', null, 'assign ke member non-teknisi ditolak 22023'
);
select throws_ok(
  $$ select public.assign_technician(
       (select id from test_ids where key = 'wo_siti'),
       (select id from test_ids where key = 'tech_b_member'),
       '2026-12-21'::date, '10:00'::time) $$,
  '22023', null, 'assign ke teknisi lintas usaha ditolak 22023'
);
select throws_ok(
  $$ select public.assign_technician(
       (select id from test_ids where key = 'wo_siti'),
       (select id from test_ids where key = 'budi_member'),
       null, '10:00'::time) $$,
  '22023', null, 'assign tanpa target_date ditolak 22023'
);
select throws_ok(
  $$ select public.assign_technician(
       '00000000-0000-0000-0000-000000000099'::uuid,
       (select id from test_ids where key = 'budi_member'),
       '2026-12-21'::date, '10:00'::time) $$,
  'P0002', null, 'assign work order tidak ada ditolak P0002'
);

reset role;
update public.work_orders
set status = 'completed'
where id = (select id from test_ids where key = 'wo_lain');
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000001","role":"authenticated"}';

select throws_ok(
  $$ select public.assign_technician(
       (select id from test_ids where key = 'wo_lain'),
       (select id from test_ids where key = 'budi_member'),
       '2026-12-21'::date, '10:00'::time) $$,
  '22023', null, 'assign saat status completed ditolak 22023'
);

set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000003","role":"authenticated"}';
select throws_ok(
  $$ select public.assign_technician(
       (select id from test_ids where key = 'wo_siti'),
       (select id from test_ids where key = 'budi_member'),
       '2026-12-21'::date, '10:00'::time) $$,
  '42501', null, 'teknisi ditolak assign_technician'
);

set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000002","role":"authenticated"}';
select throws_ok(
  $$ select public.assign_technician(
       (select id from test_ids where key = 'wo_siti'),
       (select id from test_ids where key = 'tech_b_member'),
       '2026-12-21'::date, '10:00'::time) $$,
  '42501', null, 'owner B ditolak assign work order usaha A'
);

-- ============ F. RLS select/update per role ============
set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000001","role":"authenticated"}';
select is(
  (select count(*)::int from public.work_orders),
  2,
  'owner A melihat 2 work order usaha A'
);
select is(
  public._work_can_read_order((select id from test_ids where key = 'wo_siti')),
  true,
  'owner A: _work_can_read_order true'
);

set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000003","role":"authenticated"}';
select is(
  (select count(*)::int from public.work_orders),
  1,
  'teknisi Budi hanya melihat 1 work order yang di-assign'
);
select is(
  (select count(*)::int from public.work_orders
   where id = (select id from test_ids where key = 'wo_lain')),
  0,
  'teknisi Budi tidak melihat work order lain'
);
select is(
  public._work_is_assigned_technician((select id from test_ids where key = 'wo_siti')),
  true,
  'helper _work_is_assigned_technician: Budi true'
);
select is(
  public._work_can_read_order((select id from test_ids where key = 'wo_siti')),
  true,
  'helper _work_can_read_order: Budi true (assigned)'
);

-- Budi boleh update progress_note (kolom di-grant) untuk order assigned
update public.work_orders
set progress_note = 'Mulai cek unit'
where id = (select id from test_ids where key = 'wo_siti');

-- Budi coba update title (kolom tidak di-grant) -> 42501
select throws_ok(
  $$ update public.work_orders
     set title = 'hack'
     where id = (select id from test_ids where key = 'wo_siti') $$,
  '42501', null, 'teknisi ditolak UPDATE title (di luar kolom progress_note)'
);

-- Budi coba update progress_note order lain (tidak assigned) -> 0 baris
update public.work_orders
set progress_note = 'hack'
where id = (select id from test_ids where key = 'wo_lain');

reset role;
select is(
  (select (progress_note) || '|' || (title)
   from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  'Mulai cek unit|Servis AC Siti',
  'update progress_note Budi tersimpan, title tidak berubah'
);
select is(
  (select progress_note from public.work_orders
   where id = (select id from test_ids where key = 'wo_lain')),
  null,
  'teknisi tidak bisa mengubah progress_note work order lain (RLS 0 baris)'
);
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000003","role":"authenticated"}';
select is(
  (select count(*)::int from public.work_checklists),
  2,
  'teknisi assigned melihat checklist work order-nya'
);
select throws_ok(
  $$ insert into public.work_checklists (work_order_id, title)
     values ((select id from test_ids where key = 'wo_siti'), 'hack') $$,
  '42501', null, 'teknisi ditolak INSERT checklist langsung (hanya via RPC)'
);
select is(
  (select count(*)::int from public.work_payments),
  0,
  'teknisi tidak melihat work_payments (0 baris; hanya owner/admin)'
);

set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000002","role":"authenticated"}';
select is(
  (select count(*)::int from public.work_orders),
  0,
  'owner B lintas usaha melihat 0 work order A'
);
select is(
  public._work_can_read_order((select id from test_ids where key = 'wo_siti')),
  false,
  'helper _work_can_read_order: owner B false'
);

select is(
  (select count(*)::int from public.work_checklists),
  0,
  'owner B melihat 0 checklist usaha A'
);

-- ============ G. Constraint work_payments + RLS select owner/admin ============
set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok(
  $$ insert into public.work_payments (work_order_id, type, amount, method, sumber, recorded_by)
     values ((select id from test_ids where key = 'wo_siti'), 'salah', 1000, 'TRANSFER', 'KAS',
             'b3500000-0000-0000-0000-000000000001') $$,
  '42501', null, 'insert langsung work_payments ditolak (RPC only)'
);

reset role;
select throws_ok(
  $$ insert into public.work_payments (work_order_id, type, amount, method, sumber, recorded_by)
     values ((select id from test_ids where key = 'wo_siti'), 'salah', 1000, 'TRANSFER', 'KAS',
             'b3500000-0000-0000-0000-000000000001') $$,
  '23514', null, 'CHECK tipe work_payments menolak tipe salah'
);
select throws_ok(
  $$ insert into public.work_payments (work_order_id, type, amount, method, sumber, recorded_by)
     values ((select id from test_ids where key = 'wo_siti'), 'dp', 0, 'TRANSFER', 'KAS',
             'b3500000-0000-0000-0000-000000000001') $$,
  '23514', null, 'CHECK amount > 0 menolak 0'
);
select throws_ok(
  $$ insert into public.work_payments (work_order_id, type, amount, method, sumber, recorded_by)
     values ((select id from test_ids where key = 'wo_siti'), 'dp', 1000, null, 'KAS',
             'b3500000-0000-0000-0000-000000000001') $$,
  '23514', null, 'CHECK dp/payment wajib method (bukan expense)'
);

insert into public.work_payments (work_order_id, type, amount, method, sumber, recorded_by)
values (
  (select id from test_ids where key = 'wo_siti'), 'dp', 100000, 'TRANSFER', 'KAS',
  'b3500000-0000-0000-0000-000000000001'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000001","role":"authenticated"}';
select is(
  (select count(*)::int from public.work_payments),
  1,
  'owner A melihat 1 work_payment'
);
set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000003","role":"authenticated"}';
select is(
  (select count(*)::int from public.work_payments),
  0,
  'teknisi tidak melihat work_payment usaha sendiri pun (RLS 0 baris)'
);
set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000002","role":"authenticated"}';
select is(
  (select count(*)::int from public.work_payments),
  0,
  'owner B tidak melihat work_payment usaha A'
);

-- ============ H. rotate_work_share_token ============
set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000001","role":"authenticated"}';
insert into test_tokens (key, token)
select 'wo_siti_token_rotated',
  public.rotate_work_share_token((select id from test_ids where key = 'wo_siti'));

select is(
  (select case when t.token <> old.token and t.token ~ '^wrk_[0-9a-f]{32}$' then true else false end
   from test_tokens t
   join test_tokens old on old.key = 'wo_siti_token'
   where t.key = 'wo_siti_token_rotated'),
  true,
  'rotate token: token baru berbeda & format wrk_+32hex'
);
select is(
  (select count(*)::int from public.work_orders
   where id = (select id from test_ids where key = 'wo_siti')
     and share_token = (select token from test_tokens where key = 'wo_siti_token_rotated')),
  1,
  'rotate token: kolom share_token ter-update'
);
select is(
  (select count(*)::int from public.work_orders
   where share_token = (select token from test_tokens where key = 'wo_siti_token')),
  0,
  'rotate token: token lama tidak berlaku lagi'
);
select throws_ok(
  $$ select public.rotate_work_share_token(
       '00000000-0000-0000-0000-000000000099'::uuid) $$,
  'P0002', null, 'rotate work order tidak ada ditolak P0002'
);

set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000003","role":"authenticated"}';
select throws_ok(
  $$ select public.rotate_work_share_token((select id from test_ids where key = 'wo_siti')) $$,
  '42501', null, 'teknisi ditolak rotate_work_share_token'
);
set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000002","role":"authenticated"}';
select throws_ok(
  $$ select public.rotate_work_share_token((select id from test_ids where key = 'wo_siti')) $$,
  '42501', null, 'owner B ditolak rotate_work_share_token usaha A'
);
set local role anon;
set local request.jwt.claims = '{}';
select throws_ok(
  $$ select public.rotate_work_share_token((select id from test_ids where key = 'wo_siti')) $$,
  '42501', null, 'anon ditolak rotate_work_share_token'
);

-- ============ I. Bucket privat + storage policies + RLS dasar ============
reset role;
select is(
  (select public from storage.buckets where id = 'work-order-photos'),
  false,
  'bucket work-order-photos privat (public=false)'
);
select is(
  (select file_size_limit from storage.buckets where id = 'work-order-photos'),
  1048576::bigint,
  'bucket work-order-photos limit 1 MB'
);
select ok(
  (select allowed_mime_types from storage.buckets where id = 'work-order-photos')
    @> array['image/jpeg', 'image/png', 'image/webp']::text[],
  'bucket hanya menerima jpeg/png/webp'
);
select is(
  (select count(*)::int from pg_policies
   where schemaname = 'storage' and tablename = 'objects'
     and policyname like 'work_order_photos_%'),
  4,
  '4 policy storage work-order-photos (insert/select/update/delete)'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok(
  $$ insert into storage.objects (bucket_id, name, owner)
     values (
       'work-order-photos',
       (select id::text from test_ids where key = 'biz_a') || '/'
         || (select id::text from test_ids where key = 'wo_siti') || '/'
         || '11111111-1111-1111-1111-111111111111.jpg',
       auth.uid()
     ) $$,
  'owner A bisa upload foto folder usaha + order sendiri'
);

set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000003","role":"authenticated"}';
select lives_ok(
  $$ insert into storage.objects (bucket_id, name, owner)
     values (
       'work-order-photos',
       (select id::text from test_ids where key = 'biz_a') || '/'
         || (select id::text from test_ids where key = 'wo_siti') || '/'
         || '22222222-2222-2222-2222-222222222222.jpg',
       auth.uid()
     ) $$,
  'teknisi assigned bisa upload foto folder order assigned'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner)
     values (
       'work-order-photos',
       (select id::text from test_ids where key = 'biz_a') || '/'
         || (select id::text from test_ids where key = 'wo_lain') || '/'
         || '33333333-3333-3333-3333-333333333333.jpg',
       auth.uid()
     ) $$,
  '42501', null, 'teknisi ditolak upload ke folder order yang tidak di-assign'
);
select is(
  (select count(*)::int from storage.objects where bucket_id = 'work-order-photos'),
  2,
  'teknisi assigned melihat 2 objek foto di order assigned'
);

set local request.jwt.claims =
  '{"sub":"b3500000-0000-0000-0000-000000000002","role":"authenticated"}';
select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner)
     values (
       'work-order-photos',
       (select id::text from test_ids where key = 'biz_a') || '/'
         || (select id::text from test_ids where key = 'wo_siti') || '/'
         || '44444444-4444-4444-4444-444444444444.jpg',
       auth.uid()
     ) $$,
  '42501', null, 'owner B ditolak upload ke folder usaha A'
);
select is(
  (select count(*)::int from storage.objects where bucket_id = 'work-order-photos'),
  0,
  'owner B tidak melihat objek foto usaha A'
);

set local role anon;
set local request.jwt.claims = '{}';
select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values (
       'work-order-photos',
       '00000000-0000-0000-0000-000000000000/00000000-0000-0000-0000-000000000000/x.jpg'
     ) $$,
  '42501', null, 'anon ditolak upload ke bucket work-order-photos'
);

-- ============ J. Anon & service_role ditolak tabel Work Order ============
select throws_ok('select * from public.work_orders', '42501', null, 'anon SELECT work_orders ditolak 42501');
select throws_ok('select * from public.work_checklists', '42501', null, 'anon SELECT work_checklists ditolak 42501');
select throws_ok('select * from public.work_photos', '42501', null, 'anon SELECT work_photos ditolak 42501');
select throws_ok('select * from public.work_payments', '42501', null, 'anon SELECT work_payments ditolak 42501');

set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';
select throws_ok('select * from public.work_orders', '42501', null, 'service_role SELECT work_orders ditolak 42501');
select throws_ok('select * from public.work_payments', '42501', null, 'service_role SELECT work_payments ditolak 42501');

-- ============ K. Invariant dasar: data Siti tetap utuh ============
reset role;
select is(
  (select count(*)::int from public.work_orders
   where business_id = (select id from test_ids where key = 'biz_a')
     and status = 'scheduled'
     and assigned_technician_id = (select id from test_ids where key = 'budi_member')
     and estimated_total = 500000
     and material_cost = 150000
     and technician_fee = 100000),
  1,
  'work order Siti utuh (scheduled + assigned + angka)'
);
select is(
  (select count(*)::int from public.work_orders
   where business_id = (select id from test_ids where key = 'biz_a')),
  2,
  'total work order usaha A = 2 (Siti + Servis Lain)'
);

select * from finish();
rollback;
