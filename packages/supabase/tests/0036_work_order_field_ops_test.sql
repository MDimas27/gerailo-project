-- Test golden 0036: Work Order field ops — RPC update_work_progress (progress_note,
-- status transisi, checklist dinamis add/rename/toggle/delete, register metadata foto
-- before/progress/after via path validasi), guard assigned teknisi vs owner/admin,
-- atomik rollback, RLS tabel/storage.
-- Kontrak: plans/W4-WORK-ORDER.md (ACC GATE PLAN 19 Des 2026) + Blueprint v2.9.
-- RED proof (pra-migrasi 0036): RPC update_work_progress belum ada ->
-- `function public.update_work_progress(...) does not exist`.
begin;

create extension if not exists pgtap with schema extensions;

select plan(42);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);
create temporary table test_json (
  key text primary key,
  j jsonb not null
);
grant select, insert on test_ids, test_json to authenticated, anon;

insert into auth.users (id, email)
values
  ('b3600000-0000-0000-0000-000000000001', 'owner-wo-0036-a@test.local'),
  ('b3600000-0000-0000-0000-000000000002', 'owner-wo-0036-b@test.local'),
  ('b3600000-0000-0000-0000-000000000003', 'teknisi-wo-0036-budi@test.local'),
  ('b3600000-0000-0000-0000-000000000004', 'admin-wo-0036-a@test.local'),
  ('b3600000-0000-0000-0000-000000000005', 'teknisi-wo-0036-lain@test.local');

-- ============ Setup: owner A, member teknisi Budi + Teknisi Lain + admin, work order ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b3600000-0000-0000-0000-000000000001","role":"authenticated"}';

select public.create_business('Toko WO 0036 A', 'jasa', 'TRANSFER');
insert into test_ids
select 'biz_a', id from public.businesses where owner_id = auth.uid();

insert into public.business_members (business_id, user_id, nama, role, accepted_at)
values (
  (select id from test_ids where key = 'biz_a'),
  'b3600000-0000-0000-0000-000000000003',
  'Budi',
  'technician',
  now()
);
insert into test_ids
select 'budi_member', id from public.business_members
where business_id = (select id from test_ids where key = 'biz_a')
  and user_id = 'b3600000-0000-0000-0000-000000000003';

insert into public.business_members (business_id, user_id, nama, role, accepted_at)
values (
  (select id from test_ids where key = 'biz_a'),
  'b3600000-0000-0000-0000-000000000005',
  'Teknisi Lain',
  'technician',
  now()
);
insert into test_ids
select 'tech2_member', id from public.business_members
where business_id = (select id from test_ids where key = 'biz_a')
  and user_id = 'b3600000-0000-0000-0000-000000000005';

insert into public.business_members (business_id, user_id, nama, role, accepted_at)
values (
  (select id from test_ids where key = 'biz_a'),
  'b3600000-0000-0000-0000-000000000004',
  'Admin A',
  'admin',
  now()
);

-- Work order Siti: awal survey, checklist 2 item; lalu assign Budi (scheduled)
insert into test_ids
select 'wo_siti',
  (public.create_work_order(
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
  )->>'id')::uuid;

insert into test_ids
select 'chk1', id from public.work_checklists
where work_order_id = (select id from test_ids where key = 'wo_siti')
  and order_index = 0;
insert into test_ids
select 'chk2', id from public.work_checklists
where work_order_id = (select id from test_ids where key = 'wo_siti')
  and order_index = 1;

select public.assign_technician(
  (select id from test_ids where key = 'wo_siti'),
  (select id from test_ids where key = 'budi_member'),
  '2026-12-21'::date,
  '10:00'::time
);

-- Work order kedua: di-assign ke Teknisi Lain (untuk uji teknisi non-assigned)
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

select public.assign_technician(
  (select id from test_ids where key = 'wo_lain'),
  (select id from test_ids where key = 'tech2_member'),
  '2026-12-21'::date,
  '13:00'::time
);

-- Owner B (bisnis lain)
set local request.jwt.claims =
  '{"sub":"b3600000-0000-0000-0000-000000000002","role":"authenticated"}';
select public.create_business('Toko WO 0036 B', 'jasa', 'TRANSFER');

-- ============ A. Teknisi assigned Budi: scheduled -> in_progress + checklist ============
set local request.jwt.claims =
  '{"sub":"b3600000-0000-0000-0000-000000000003","role":"authenticated"}';

insert into test_json (key, j)
select 'update1', public.update_work_progress(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_status => 'in_progress',
  p_progress_note => 'Mulai cek unit',
  p_checklist => jsonb_build_array(
    jsonb_build_object('action', 'add', 'title', 'Pasang pipa', 'is_custom', true),
    jsonb_build_object(
      'action', 'toggle',
      'id', (select id from test_ids where key = 'chk1'),
      'is_done', true
    )
  ),
  p_photos => null,
  p_target_date => null,
  p_target_time => null,
  p_payment_status => null
);

select is(
  (select (j->>'status') || '|' || (j->>'progress_note') || '|'
          || jsonb_array_length(j->'checklist')::text
   from test_json where key = 'update1'),
  'in_progress|Mulai cek unit|3',
  'teknisi: transisi scheduled->in_progress + progress_note + add checklist (3 item)'
);

select is(
  (select status::text || '|' || progress_note || '|'
          || target_date::text || '|' || target_time::text
   from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  'in_progress|Mulai cek unit|2026-12-21|10:00:00',
  'row work_orders: status in_progress, note tersimpan, target tidak berubah'
);

insert into test_ids
select 'chk_pipa', id from public.work_checklists
where work_order_id = (select id from test_ids where key = 'wo_siti')
  and title = 'Pasang pipa';

select is(
  (select is_custom::text || '|' || order_index::text
   from public.work_checklists where id = (select id from test_ids where key = 'chk_pipa')),
  'true|2',
  'checklist custom baru: is_custom=true, order_index=2'
);
select is(
  (select is_done::text || '|' || (done_at is not null)::text || '|' || done_by::text
   from public.work_checklists where id = (select id from test_ids where key = 'chk1')),
  'true|true|b3600000-0000-0000-0000-000000000003',
  'toggle done: is_done=true, done_at terisi, done_by=teknisi'
);

-- Toggle balik chk1 -> done false / done_at null, rename chk2, delete custom chk_pipa
insert into test_json (key, j)
select 'update2', public.update_work_progress(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_status => null,
  p_progress_note => null,
  p_checklist => jsonb_build_array(
    jsonb_build_object(
      'action', 'toggle',
      'id', (select id from test_ids where key = 'chk1'),
      'is_done', false
    ),
    jsonb_build_object(
      'action', 'rename',
      'id', (select id from test_ids where key = 'chk2'),
      'title', 'Bersihkan filter (2x)'
    ),
    jsonb_build_object(
      'action', 'delete',
      'id', (select id from test_ids where key = 'chk_pipa')
    )
  ),
  p_photos => null,
  p_target_date => null,
  p_target_time => null,
  p_payment_status => null
);

select is(
  (select is_done::text || '|' || (done_at is null)::text || '|' || (done_by is null)::text
   from public.work_checklists where id = (select id from test_ids where key = 'chk1')),
  'false|true|true',
  'toggle undone: done_at & done_by dikosongkan'
);
select is(
  (select title from public.work_checklists where id = (select id from test_ids where key = 'chk2')),
  'Bersihkan filter (2x)',
  'rename checklist tersimpan'
);
select is(
  (select count(*)::int from public.work_checklists
   where id = (select id from test_ids where key = 'chk_pipa')),
  0,
  'delete checklist custom: baris hilang'
);

-- ============ B. Foto before/progress/after via update_work_progress ============
insert into test_json (key, j)
select 'update_photos', public.update_work_progress(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_status => null,
  p_progress_note => null,
  p_checklist => null,
  p_photos => jsonb_build_array(
    jsonb_build_object(
      'type', 'before',
      'storage_path', (select id::text from test_ids where key = 'biz_a') || '/'
        || (select id::text from test_ids where key = 'wo_siti')
        || '/a1111111-1111-4111-8111-111111111111.jpg',
      'caption', 'Sebelum'
    ),
    jsonb_build_object(
      'type', 'progress',
      'storage_path', (select id::text from test_ids where key = 'biz_a') || '/'
        || (select id::text from test_ids where key = 'wo_siti')
        || '/a2222222-2222-4222-8222-222222222222.jpg',
      'caption', 'Progres'
    ),
    jsonb_build_object(
      'type', 'after',
      'storage_path', (select id::text from test_ids where key = 'biz_a') || '/'
        || (select id::text from test_ids where key = 'wo_siti')
        || '/a3333333-3333-4333-8333-333333333333.png',
      'caption', 'Sesudah'
    )
  ),
  p_target_date => null,
  p_target_time => null,
  p_payment_status => null
);

select is(
  (select jsonb_array_length(j->'photos')::text from test_json where key = 'update_photos'),
  '3',
  'update_work_progress mengembalikan 3 foto'
);

select is(
  (select string_agg(type::text || ':' || caption, ','
                     order by case type
                       when 'before' then 1 when 'progress' then 2 when 'after' then 3 else 4 end)
   from public.work_photos where work_order_id = (select id from test_ids where key = 'wo_siti')),
  'before:Sebelum,progress:Progres,after:Sesudah',
  '3 foto terdaftar (before/progress/after) dengan caption'
);

select is(
  (select count(*)::int from public.work_photos
   where work_order_id = (select id from test_ids where key = 'wo_siti')
     and uploaded_by = 'b3600000-0000-0000-0000-000000000003'),
  3,
  'uploaded_by foto = teknisi Budi'
);

-- Atomik: checklist valid + foto invalid -> seluruh panggilan rollback
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => null,
       p_progress_note => null,
       p_checklist => jsonb_build_array(
         jsonb_build_object('action', 'add', 'title', 'Harusnya Rollback')
       ),
       p_photos => jsonb_build_array(
         jsonb_build_object(
           'type', 'after',
           'storage_path', (select id::text from test_ids where key = 'biz_a') || '/'
             || (select id::text from test_ids where key = 'wo_siti') || '/bukan-uuid.jpg'
         )
       ),
       p_target_date => null,
       p_target_time => null,
       p_payment_status => null
     ) $$,
  '22023', null, 'foto path invalid -> 22023'
);

select is(
  (select count(*)::int from public.work_checklists
   where work_order_id = (select id from test_ids where key = 'wo_siti')
     and title = 'Harusnya Rollback'),
  0,
  'rollback atomik: checklist valid ikut batal saat foto invalid'
);
select is(
  (select count(*)::int from public.work_photos
   where work_order_id = (select id from test_ids where key = 'wo_siti')),
  3,
  'rollback atomik: jumlah foto tetap 3'
);

-- Validasi tipe/ukuran/path foto
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => null, p_progress_note => null, p_checklist => null,
       p_photos => jsonb_build_array(jsonb_build_object(
         'type', 'salah',
         'storage_path', (select id::text from test_ids where key = 'biz_a') || '/'
           || (select id::text from test_ids where key = 'wo_siti')
           || '/a4444444-4444-4444-8444-444444444444.jpg'
       )),
       p_target_date => null, p_target_time => null, p_payment_status => null
     ) $$,
  '22023', null, 'tipe foto salah ditolak 22023'
);
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => null, p_progress_note => null, p_checklist => null,
       p_photos => jsonb_build_array(jsonb_build_object(
         'type', 'after',
         'storage_path', (select id::text from test_ids where key = 'biz_a') || '/'
           || (select id::text from test_ids where key = 'wo_siti')
           || '/a5555555-5555-4555-8555-555555555555.gif'
       )),
       p_target_date => null, p_target_time => null, p_payment_status => null
     ) $$,
  '22023', null, 'ekstensi foto gif ditolak 22023'
);
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => null, p_progress_note => null, p_checklist => null,
       p_photos => jsonb_build_array(jsonb_build_object(
         'type', 'after',
         'storage_path', '00000000-0000-0000-0000-000000000000/'
           || (select id::text from test_ids where key = 'wo_siti')
           || '/a6666666-6666-4666-8666-666666666666.jpg'
       )),
       p_target_date => null, p_target_time => null, p_payment_status => null
     ) $$,
  '22023', null, 'path folder business salah ditolak 22023'
);
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => null, p_progress_note => null, p_checklist => null,
       p_photos => jsonb_build_array(
         jsonb_build_object(
           'type', 'after',
           'storage_path', (select id::text from test_ids where key = 'biz_a') || '/'
             || (select id::text from test_ids where key = 'wo_siti')
             || '/a7777777-7777-4777-8777-777777777777.jpg',
           'caption', repeat('x', 201)
         )
       ),
       p_target_date => null, p_target_time => null, p_payment_status => null
     ) $$,
  '22023', null, 'caption foto > 200 karakter ditolak 22023'
);

-- ============ C. Guard teknisi: tidak boleh set completed/mundur/target/payment/order lain ============
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => 'completed',
       p_progress_note => null, p_checklist => null, p_photos => null,
       p_target_date => null, p_target_time => null, p_payment_status => null
     ) $$,
  '42501', null, 'teknisi ditolak set status completed (hanya owner mark_completed)'
);
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => 'scheduled',
       p_progress_note => null, p_checklist => null, p_photos => null,
       p_target_date => null, p_target_time => null, p_payment_status => null
     ) $$,
  '42501', null, 'teknisi ditolak mundur ke scheduled'
);
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => null,
       p_progress_note => null, p_checklist => null, p_photos => null,
       p_target_date => '2026-12-25'::date, p_target_time => null, p_payment_status => null
     ) $$,
  '42501', null, 'teknisi ditolak ubah target_date'
);
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => null,
       p_progress_note => null, p_checklist => null, p_photos => null,
       p_target_date => null, p_target_time => null, p_payment_status => 'pending'
     ) $$,
  '42501', null, 'teknisi ditolak ubah payment_status'
);
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_lain'),
       p_status => 'in_progress',
       p_progress_note => null, p_checklist => null, p_photos => null,
       p_target_date => null, p_target_time => null, p_payment_status => null
     ) $$,
  '42501', null, 'teknisi ditolak update work order yang tidak di-assign'
);
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => '00000000-0000-0000-0000-000000000099'::uuid,
       p_status => null,
       p_progress_note => null, p_checklist => null, p_photos => null,
       p_target_date => null, p_target_time => null, p_payment_status => null
     ) $$,
  'P0002', null, 'work order tidak ada ditolak P0002'
);
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => null,
       p_progress_note => repeat('x', 501), p_checklist => null, p_photos => null,
       p_target_date => null, p_target_time => null, p_payment_status => null
     ) $$,
  '22023', null, 'progress_note > 500 karakter ditolak 22023'
);
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => null,
       p_progress_note => null,
       p_checklist => jsonb_build_array(jsonb_build_object(
         'action', 'toggle',
         'id', '00000000-0000-0000-0000-000000000099'::uuid,
         'is_done', true
       )),
       p_photos => null,
       p_target_date => null, p_target_time => null, p_payment_status => null
     ) $$,
  '22023', null, 'toggle checklist id tidak ada ditolak 22023'
);
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => null,
       p_progress_note => null,
       p_checklist => jsonb_build_array(jsonb_build_object(
         'action', 'add', 'title', ''
       )),
       p_photos => null,
       p_target_date => null, p_target_time => null, p_payment_status => null
     ) $$,
  '22023', null, 'add checklist judul kosong ditolak 22023'
);

-- ============ D. Owner/Admin: transisi, reschedule, payment_status, negatif ============
set local request.jwt.claims =
  '{"sub":"b3600000-0000-0000-0000-000000000001","role":"authenticated"}';

insert into test_json (key, j)
select 'owner_reschedule', public.update_work_progress(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_status => 'scheduled',
  p_progress_note => 'Dijadwalkan ulang',
  p_checklist => null,
  p_photos => null,
  p_target_date => '2026-12-23'::date,
  p_target_time => '14:00'::time,
  p_payment_status => null
);
select is(
  (select status::text || '|' || target_date::text || '|' || target_time::text || '|' || progress_note
   from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  'scheduled|2026-12-23|14:00:00|Dijadwalkan ulang',
  'owner/admin: transisi ke scheduled + reschedule target + note'
);

insert into test_json (key, j)
select 'owner_pending', public.update_work_progress(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_status => null,
  p_progress_note => null, p_checklist => null, p_photos => null,
  p_target_date => null, p_target_time => null,
  p_payment_status => 'pending'
);
select is(
  (select payment_status::text from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  'pending',
  'owner menandai payment_status pending (belum ada pembayaran)'
);
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => null,
       p_progress_note => null, p_checklist => null, p_photos => null,
       p_target_date => null, p_target_time => null, p_payment_status => 'paid'
     ) $$,
  '22023', null, 'owner tidak boleh set payment_status paid manual (22023)'
);

set local request.jwt.claims =
  '{"sub":"b3600000-0000-0000-0000-000000000004","role":"authenticated"}';
insert into test_json (key, j)
select 'admin_update', public.update_work_progress(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_status => 'in_progress',
  p_progress_note => 'Admin mencatat progres',
  p_checklist => null, p_photos => null,
  p_target_date => null, p_target_time => null, p_payment_status => null
);
select is(
  (select status::text || '|' || progress_note
   from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  'in_progress|Admin mencatat progres',
  'admin anggota bisa update progress/status'
);

set local request.jwt.claims =
  '{"sub":"b3600000-0000-0000-0000-000000000002","role":"authenticated"}';
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => null,
       p_progress_note => 'hack', p_checklist => null, p_photos => null,
       p_target_date => null, p_target_time => null, p_payment_status => null
     ) $$,
  '42501', null, 'owner B lintas usaha ditolak 42501'
);

set local role anon;
set local request.jwt.claims = '{}';
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => null,
       p_progress_note => null, p_checklist => null, p_photos => null,
       p_target_date => null, p_target_time => null, p_payment_status => null
     ) $$,
  '42501', null, 'anon ditolak execute update_work_progress'
);

-- ============ E. RLS tabel & storage object ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b3600000-0000-0000-0000-000000000003","role":"authenticated"}';

select is(
  (select count(*)::int from public.work_photos
   where work_order_id = (select id from test_ids where key = 'wo_siti')),
  3,
  'teknisi assigned melihat 3 foto work order-nya'
);
select is(
  (select count(*)::int from public.work_photos),
  3,
  'teknisi tidak melihat foto work order lain (total 3)'
);
select throws_ok(
  $$ insert into public.work_photos (work_order_id, type, storage_path, uploaded_by)
     values ((select id from test_ids where key = 'wo_siti'), 'after',
             'x/y/z.jpg', 'b3600000-0000-0000-0000-000000000003') $$,
  '42501', null, 'technisi ditolak INSERT work_photos langsung (hanya RPC)'
);

select lives_ok(
  $$ insert into storage.objects (bucket_id, name, owner)
     values (
       'work-order-photos',
       (select id::text from test_ids where key = 'biz_a') || '/'
         || (select id::text from test_ids where key = 'wo_siti') || '/'
         || 'c1111111-1111-4111-8111-111111111111.jpg',
       auth.uid()
     ) $$,
  'teknisi assigned bisa upload foto ke storage folder order assigned'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner)
     values (
       'work-order-photos',
       (select id::text from test_ids where key = 'biz_a') || '/'
         || (select id::text from test_ids where key = 'wo_lain') || '/'
         || 'c2222222-2222-4222-8222-222222222222.jpg',
       auth.uid()
     ) $$,
  '42501', null, 'teknisi ditolak upload ke folder order yang tidak di-assign'
);

set local request.jwt.claims =
  '{"sub":"b3600000-0000-0000-0000-000000000002","role":"authenticated"}';
select is(
  (select count(*)::int from public.work_photos),
  0,
  'owner B lintas usaha melihat 0 foto'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner)
     values (
       'work-order-photos',
       '00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002/c3333333-3333-4333-8333-333333333333.jpg',
       auth.uid()
     ) $$,
  '42501', null, 'owner B ditolak upload storage folder usaha lain'
);

-- ============ F. Invariant akhir ============
reset role;
select is(
  (select count(*)::int from public.work_photos
   where work_order_id = (select id from test_ids where key = 'wo_siti')),
  3,
  'total foto work order Siti tetap 3 (semua rollback terjaga)'
);
select is(
  (select string_agg(title, ',' order by order_index)
   from public.work_checklists
   where work_order_id = (select id from test_ids where key = 'wo_siti')),
  'Cek unit,Bersihkan filter (2x)',
  'checklist akhir: 2 item (custom sudah dihapus, rename tersimpan)'
);
select is(
  (select status::text || '|' || progress_note || '|' || payment_status::text
   from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  'in_progress|Admin mencatat progres|pending',
  'state akhir work order Siti konsisten'
);

select * from finish();
rollback;
