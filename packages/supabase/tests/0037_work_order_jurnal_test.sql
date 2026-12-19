-- Test golden 0037: Work Order jurnal — post_journal 8-arg + work_order_id,
-- helper _journal_work_event (Tj1..Tj5), RPC submit_completion_proof, mark_completed,
-- record_work_payment (dp/payment/expense + cache), get_public_work_order (masking,
-- tanpa HPP/alamat/HP penuh, 404 parity, rotate token), reversal koreksi mundur
-- (update_work_progress completed->in_progress), guard RLS.
-- Kontrak: plans/W4-WORK-ORDER.md (ACC GATE PLAN 19 Des 2026) + Blueprint v2.9 +
-- docs/ACCOUNTING-RULES.md §Work Order (Tj1–Tj5).
-- RED proof (pra-migrasi 0037): kolom journal_entries.work_order_id belum ada,
-- post_journal 8-arg belum ada, RPC completion/payment/public belum ada.
begin;

create extension if not exists pgtap with schema extensions;

select plan(81);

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
  ('b3700000-0000-0000-0000-000000000001', 'owner-wo-0037-a@test.local'),
  ('b3700000-0000-0000-0000-000000000002', 'owner-wo-0037-b@test.local'),
  ('b3700000-0000-0000-0000-000000000003', 'teknisi-wo-0037-budi@test.local'),
  ('b3700000-0000-0000-0000-000000000004', 'admin-wo-0037-a@test.local');

-- ============ A. Skema & helper ============
select has_column('public', 'journal_entries', 'work_order_id', 'kolom journal_entries.work_order_id ada');
select has_function(
  'public', 'post_journal',
  array['uuid', 'text', 'timestamp with time zone', 'uuid', 'uuid', 'jsonb', 'text', 'uuid'],
  'post_journal 8-arg ada (p_work_order_id arg ke-8)'
);
select hasnt_function(
  'public', 'post_journal',
  array['uuid', 'text', 'timestamp with time zone', 'uuid', 'uuid', 'jsonb', 'text'],
  'overload post_journal 7-arg sudah di-drop'
);
select ok(
  exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = '_journal_work_event'
  ),
  'helper _journal_work_event ada'
);
select ok(
  exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = '_work_reverse_entry'
  ),
  'helper _work_reverse_entry ada'
);

-- ============ B. Setup: owner A (bisnis + member), work order Siti, owner B ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000001","role":"authenticated"}';

select public.create_business('Toko WO 0037 A', 'jasa', 'TRANSFER');
insert into test_ids
select 'biz_a', id from public.businesses where owner_id = auth.uid();

insert into public.business_members (business_id, user_id, nama, role, accepted_at)
values (
  (select id from test_ids where key = 'biz_a'),
  'b3700000-0000-0000-0000-000000000003',
  'Budi',
  'technician',
  now()
);
insert into test_ids
select 'budi_member', id from public.business_members
where business_id = (select id from test_ids where key = 'biz_a')
  and user_id = 'b3700000-0000-0000-0000-000000000003';

insert into public.business_members (business_id, user_id, nama, role, accepted_at)
values (
  (select id from test_ids where key = 'biz_a'),
  'b3700000-0000-0000-0000-000000000004',
  'Admin A',
  'admin',
  now()
);

insert into test_json (key, j)
select 'create_siti', public.create_work_order(
  p_business_id => (select id from test_ids where key = 'biz_a'),
  p_title => 'Servis AC Siti',
  p_description => 'Cuci AC 2 unit',
  p_location => 'Jl. Melati No. 45',
  p_pic_name => 'Siti',
  p_pic_phone => '6281234567890',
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

select public.assign_technician(
  (select id from test_ids where key = 'wo_siti'),
  (select id from test_ids where key = 'budi_member'),
  '2026-12-21'::date,
  '10:00'::time
);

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

set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000002","role":"authenticated"}';
select public.create_business('Toko WO 0037 B', 'jasa', 'TRANSFER');

-- ============ C. DP 100.000 (Tj1) + guards ============
set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000001","role":"authenticated"}';

insert into test_json (key, j)
select 'pay_dp', public.record_work_payment(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_tipe => 'dp',
  p_jumlah => 100000::bigint,
  p_sumber => 'KAS',
  p_metode => 'TRANSFER',
  p_beban_kode => null,
  p_keterangan => 'DP Siti'
);

select is(
  (select (j->>'tipe') || '|' || (j->>'dp_received') || '|' || (j->>'payment_status') || '|' || (j->>'sisa_tagihan')
   from test_json where key = 'pay_dp'),
  'dp|100000|dp_received|400000',
  'record_work_payment dp: respons cache (dp_received, payment_status, sisa)'
);

select is(
  (select coalesce(string_agg(a.kode || ':' || jl.debit || ':' || jl.kredit, ',' order by a.kode), '')
   from public.journal_entries je
   join public.journal_lines jl on jl.entry_id = je.id
   join public.accounts a on a.id = jl.account_id
   where je.work_order_id = (select id from test_ids where key = 'wo_siti')
     and je.kejadian = 'Tj1'),
  '1-1010:100000:0,2-2010:0:100000',
  'Tj1: debit Kas 100000 / kredit UMP 100000'
);

select is(
  (select dp_received::text || '|' || payment_status::text
   from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  '100000|dp_received',
  'cache work_orders dp_received + payment_status sinkron'
);

select is(
  (select count(*)::int from (
    select je.id from public.journal_entries je
    join public.journal_lines jl on jl.entry_id = je.id
    where je.work_order_id = (select id from test_ids where key = 'wo_siti')
    group by je.id
    having sum(jl.debit) <> sum(jl.kredit)
  ) x),
  0,
  'semua entri jurnal Work Order seimbang (debit=kredit)'
);

select throws_ok(
  $$ select public.record_work_payment(
       (select id from test_ids where key = 'wo_siti'), 'dp', 450000::bigint,
       'KAS', 'TRANSFER', null, null) $$,
  '22023', null, 'DP melebihi total (kelebihan bayar) ditolak 22023'
);
select throws_ok(
  $$ select public.record_work_payment(
       (select id from test_ids where key = 'wo_siti'), 'dp', 0::bigint,
       'KAS', 'TRANSFER', null, null) $$,
  '22023', null, 'jumlah 0 ditolak 22023'
);
select throws_ok(
  $$ select public.record_work_payment(
       (select id from test_ids where key = 'wo_siti'), 'dp', 1000::bigint,
       'KAS', 'SALAH', null, null) $$,
  '22023', null, 'metode tidak valid ditolak 22023'
);
select throws_ok(
  $$ select public.record_work_payment(
       (select id from test_ids where key = 'wo_siti'), 'dp', 1000::bigint,
       'UTANG_SUPPLIER', 'TRANSFER', null, null) $$,
  '22023', null, 'sumber dp UTANG_SUPPLIER ditolak 22023'
);
select throws_ok(
  $$ select public.record_work_payment(
       (select id from test_ids where key = 'wo_siti'), 'salah', 1000::bigint,
       'KAS', 'TRANSFER', null, null) $$,
  '22023', null, 'tipe payment salah ditolak 22023'
);
select throws_ok(
  $$ select public.record_work_payment(
       (select id from test_ids where key = 'wo_siti'), 'payment', 1000::bigint,
       'KAS', 'TRANSFER', null, null) $$,
  '22023', null, 'pelunasan sebelum completed ditolak 22023'
);
select throws_ok(
  $$ select public.record_work_payment(
       '00000000-0000-0000-0000-000000000099'::uuid, 'dp', 1000::bigint,
       'KAS', 'TRANSFER', null, null) $$,
  'P0002', null, 'work order tidak ada ditolak P0002'
);

-- ============ D. Expense Tj5 (KAS & UTANG_SUPPLIER) + guards ============
insert into test_json (key, j)
select 'pay_expense_kas', public.record_work_payment(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_tipe => 'expense',
  p_jumlah => 50000::bigint,
  p_sumber => 'KAS',
  p_metode => null,
  p_beban_kode => '6-6040',
  p_keterangan => 'Transport'
);
select is(
  (select (j->>'tipe') || '|' || (j->>'dp_received') || '|' || (j->>'payment_status')
   from test_json where key = 'pay_expense_kas'),
  'expense|100000|dp_received',
  'expense tidak mengubah cache dp/payment_status'
);
select is(
  (select coalesce(string_agg(a.kode || ':' || jl.debit || ':' || jl.kredit, ',' order by a.kode), '')
   from public.journal_entries je
   join public.journal_lines jl on jl.entry_id = je.id
   join public.accounts a on a.id = jl.account_id
   where je.work_order_id = (select id from test_ids where key = 'wo_siti')
     and je.kejadian = 'Tj5' and je.keterangan like '%Transport%'),
  '1-1010:0:50000,6-6040:50000:0',
  'Tj5 KAS/Beban Operasional: debit 6-6040 50000 / kredit Kas 50000'
);

select public.record_work_payment(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_tipe => 'expense',
  p_jumlah => 30000::bigint,
  p_sumber => 'UTANG_SUPPLIER',
  p_metode => null,
  p_beban_kode => '5-5010',
  p_keterangan => 'Material kecil'
);
select is(
  (select count(*)::int from public.journal_entries je
   join public.journal_lines jl on jl.entry_id = je.id
   join public.accounts a on a.id = jl.account_id
   where je.work_order_id = (select id from test_ids where key = 'wo_siti')
     and je.kejadian = 'Tj5' and je.keterangan like '%Material kecil%'
     and ((a.kode = '5-5010' and jl.debit = 30000 and jl.kredit = 0)
       or (a.kode = '2-2020' and jl.debit = 0 and jl.kredit = 30000))),
  2,
  'Tj5 UTANG_SUPPLIER/HPP Jasa: debit 5-5010 30000 / kredit 2-2020 30000'
);

select throws_ok(
  $$ select public.record_work_payment(
       (select id from test_ids where key = 'wo_siti'), 'expense', 1000::bigint,
       'KAS', null, '6-6010', null) $$,
  '22023', null, 'beban_kode expense invalid ditolak 22023'
);
select throws_ok(
  $$ select public.record_work_payment(
       (select id from test_ids where key = 'wo_siti'), 'expense', 1000::bigint,
       'EMAS', null, '6-6040', null) $$,
  '22023', null, 'sumber expense invalid ditolak 22023'
);

-- ============ E. Field progress + proof: after wajib, nama penerima, biaya tambahan ============
set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000003","role":"authenticated"}';

select public.update_work_progress(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_status => 'in_progress',
  p_progress_note => 'Mulai cek unit',
  p_checklist => jsonb_build_array(jsonb_build_object(
    'action', 'toggle',
    'id', (select id from public.work_checklists
            where work_order_id = (select id from test_ids where key = 'wo_siti')
              and order_index = 0),
    'is_done', true
  )),
  p_photos => jsonb_build_array(jsonb_build_object(
    'type', 'before',
    'storage_path', (select id::text from test_ids where key = 'biz_a') || '/'
      || (select id::text from test_ids where key = 'wo_siti')
      || '/d1111111-1111-4111-8111-111111111111.jpg',
    'caption', 'Sebelum'
  )),
  p_target_date => null,
  p_target_time => null,
  p_payment_status => null
);

select is(
  (select status::text from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  'in_progress',
  'Budi: work order in_progress + 1 foto before terdaftar'
);

-- submit tanpa foto after -> FOTO_AFTER_WAJIB
select throws_ok(
  $$ select public.submit_completion_proof(
       (select id from test_ids where key = 'wo_siti'), 'Ibu Ratna', '[]'::jsonb) $$,
  '22023', null, 'submit_completion_proof tanpa foto after ditolak 22023'
);

-- register foto after
select public.update_work_progress(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_status => null,
  p_progress_note => null,
  p_checklist => null,
  p_photos => jsonb_build_array(jsonb_build_object(
    'type', 'after',
    'storage_path', (select id::text from test_ids where key = 'biz_a') || '/'
      || (select id::text from test_ids where key = 'wo_siti')
      || '/d2222222-2222-4222-8222-222222222222.jpg',
    'caption', 'Sesudah'
  )),
  p_target_date => null,
  p_target_time => null,
  p_payment_status => null
);

-- owner mark_completed sebelum proof -> BUKTI_BELUM_DIKIRIM
set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok(
  $$ select public.mark_completed((select id from test_ids where key = 'wo_siti')) $$,
  '22023', null, 'mark_completed sebelum submit proof ditolak 22023'
);

set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000003","role":"authenticated"}';
-- nama penerima kosong -> NAMA_PENERIMA_WAJIB
select throws_ok(
  $$ select public.submit_completion_proof(
       (select id from test_ids where key = 'wo_siti'), '   ', '[]'::jsonb) $$,
  '22023', null, 'received_by kosong ditolak 22023'
);

-- valid proof + biaya tambahan 25.000 (Tj5)
insert into test_json (key, j)
select 'proof_siti', public.submit_completion_proof(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_received_by => 'Ibu Ratna',
  p_biaya_tambahan => '[{"amount":"25000","beban_kode":"6-6040","sumber":"KAS","keterangan":"Parkir"}]'::jsonb
);

select is(
  (select (j->>'received_by') || '|' || (j->>'status') || '|' || ((j->>'proof_submitted_at') is not null)::text
   from test_json where key = 'proof_siti'),
  'Ibu Ratna|in_progress|true',
  'submit_completion_proof: received_by, status tetap in_progress, proof_submitted_at terisi'
);
select is(
  (select (proof_submitted_at is not null)::text || '|' || (proof_submitted_by)::text || '|'
          || received_by || '|' || (received_at is not null)::text
   from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  'true|b3700000-0000-0000-0000-000000000003|Ibu Ratna|true',
  'row work_orders: proof_submitted_at/by + received_by/at Budi'
);
select is(
  (select count(*)::int from public.journal_entries je
   where je.work_order_id = (select id from test_ids where key = 'wo_siti')
     and je.kejadian in ('Tj2', 'Tj3')),
  0,
  'belum ada jurnal Tj2/Tj3 sebelum Owner mark_completed'
);
reset role;
select is(
  (select count(*)::int from public.journal_entries je
   where je.work_order_id = (select id from test_ids where key = 'wo_siti')
     and je.kejadian = 'Tj5'),
  3,
  'Tj5: 2 expense + 1 biaya tambahan proof = 3 entri'
);
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000003","role":"authenticated"}';
select throws_ok(
  $$ select public.submit_completion_proof(
       (select id from test_ids where key = 'wo_siti'), 'Ibu Ratna', '[]'::jsonb) $$,
  '22023', null, 'submit_completion_proof kedua ditolak 22023'
);
select throws_ok(
  $$ select public.mark_completed((select id from test_ids where key = 'wo_siti')) $$,
  '42501', null, 'teknisi ditolak mark_completed 42501'
);

-- ============ F. Owner mark_completed -> Tj2 + Tj3 (Siti) ============
set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000001","role":"authenticated"}';

insert into test_json (key, j)
select 'mark_siti', public.mark_completed((select id from test_ids where key = 'wo_siti'));

select is(
  (select (j->>'status') || '|' || (j->>'completed_by') || '|'
          || ((j->>'tj2_entry_id') is not null)::text || '|'
          || ((j->>'tj3_entry_id') is not null)::text
   from test_json where key = 'mark_siti'),
  'completed|b3700000-0000-0000-0000-000000000001|true|true',
  'mark_completed: status completed, completed_by owner, Tj2+Tj3 terbentuk'
);
select is(
  (select status::text || '|' || (completed_at is not null)::text || '|' || (completed_by)::text
   from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  'completed|true|b3700000-0000-0000-0000-000000000001',
  'row work_orders completed_at/by terisi'
);
select is(
  (select coalesce(string_agg(a.kode || ':' || jl.debit || ':' || jl.kredit, ',' order by a.kode), '')
   from public.journal_entries je
   join public.journal_lines jl on jl.entry_id = je.id
   join public.accounts a on a.id = jl.account_id
   where je.work_order_id = (select id from test_ids where key = 'wo_siti')
     and je.kejadian = 'Tj2'),
  '1-1030:400000:0,2-2010:100000:0,4-4010:0:500000',
  'Tj2: UMP 100000 + Piutang 400000 / Pendapatan Jasa 500000'
);
select is(
  (select coalesce(string_agg(a.kode || ':' || jl.debit || ':' || jl.kredit, ',' order by a.kode), '')
   from public.journal_entries je
   join public.journal_lines jl on jl.entry_id = je.id
   join public.accounts a on a.id = jl.account_id
   where je.work_order_id = (select id from test_ids where key = 'wo_siti')
     and je.kejadian = 'Tj3'),
  '1-1040:0:150000,5-5010:250000:0,6-6020:0:100000',
  'Tj3: HPP Jasa 250000 / Persediaan Material 150000 + Biaya Tenaga 100000'
);
select is(
  (select ((select coalesce(sum(jl.kredit - jl.debit), 0)::bigint
            from public.journal_entries je
            join public.journal_lines jl on jl.entry_id = je.id
            join public.accounts a on a.id = jl.account_id
            where je.work_order_id = (select id from test_ids where key = 'wo_siti')
              and je.kejadian = 'Tj2' and a.kode = '4-4010')
        - (select coalesce(sum(jl.debit - jl.kredit), 0)::bigint
            from public.journal_entries je
            join public.journal_lines jl on jl.entry_id = je.id
            join public.accounts a on a.id = jl.account_id
            where je.work_order_id = (select id from test_ids where key = 'wo_siti')
              and je.kejadian = 'Tj3' and a.kode = '5-5010'))::text),
  '250000',
  'laba kotor Siti = pendapatan 500000 - HPP 250000 = 250000'
);
select throws_ok(
  $$ select public.mark_completed((select id from test_ids where key = 'wo_siti')) $$,
  '22023', null, 'mark_completed kedua ditolak 22023'
);

-- ============ G. Pelunasan 400.000 (Tj4) + cache paid + overpay ============
insert into test_json (key, j)
select 'pay_lunas', public.record_work_payment(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_tipe => 'payment',
  p_jumlah => 400000::bigint,
  p_sumber => 'KAS',
  p_metode => 'TRANSFER',
  p_beban_kode => null,
  p_keterangan => 'Pelunasan Siti'
);
select is(
  (select (j->>'tipe') || '|' || (j->>'dp_received') || '|' || (j->>'payment_status') || '|' || (j->>'sisa_tagihan')
   from test_json where key = 'pay_lunas'),
  'payment|100000|paid|0',
  'pelunasan 400000: dp_received tetap 100000, payment_status paid, sisa 0'
);
select is(
  (select coalesce(string_agg(a.kode || ':' || jl.debit || ':' || jl.kredit, ',' order by a.kode), '')
   from public.journal_entries je
   join public.journal_lines jl on jl.entry_id = je.id
   join public.accounts a on a.id = jl.account_id
   where je.work_order_id = (select id from test_ids where key = 'wo_siti')
     and je.kejadian = 'Tj4'),
  '1-1010:400000:0,1-1030:0:400000',
  'Tj4: debit Kas 400000 / kredit Piutang 400000'
);
select is(
  (select dp_received::text || '|' || payment_status::text
   from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  '100000|paid',
  'cache final Siti: dp_received 100000, payment_status paid'
);
select throws_ok(
  $$ select public.record_work_payment(
       (select id from test_ids where key = 'wo_siti'), 'payment', 1::bigint,
       'KAS', 'TRANSFER', null, null) $$,
  '22023', null, 'pelunasan melebihi sisa (overpay) ditolak 22023'
);
select is(
  (select count(*)::int from public.work_payments
   where work_order_id = (select id from test_ids where key = 'wo_siti')),
  5,
  '5 baris work_payments (dp, 2 expense, biaya proof, pelunasan)'
);
select is(
  (select count(*)::int from (
    select je.id from public.journal_entries je
    join public.journal_lines jl on jl.entry_id = je.id
    where je.work_order_id = (select id from test_ids where key = 'wo_siti')
    group by je.id
    having sum(jl.debit) <> sum(jl.kredit)
  ) x),
  0,
  'semua entri jurnal Siti seimbang setelah Tj2/Tj3/Tj4/Tj5'
);

-- ============ H. Public token: masking, tanpa HPP/alamat, 404 parity, rotate ============
set local role anon;
set local request.jwt.claims = '{}';

insert into test_json (key, j)
select 'public_siti', public.get_public_work_order(
  (select token from test_tokens where key = 'wo_siti_token')
);

select is(
  (select (j->>'nomor') || '|' || (j->>'status') || '|' || (j->>'title')
   from test_json where key = 'public_siti'),
  (select (j->>'nomor') || '|completed|Servis AC Siti'
   from test_json where key = 'create_siti'),
  'public: nomor + status completed + title'
);
select is(
  (select (j->>'pic_phone') || '|' || (j->>'estimated_total') || '|' || (j->>'sisa_tagihan')
   from test_json where key = 'public_siti'),
  '0812-****-7890|500000|0',
  'public: telepon termasking + estimated_total + sisa_tagihan'
);
select is(
  (select (j->>'received_by') || '|' || ((j->>'completed_at') is not null)::text
          || '|' || ((j->>'proof_submitted_at') is not null)::text
   from test_json where key = 'public_siti'),
  'Ibu Ratna|true|true',
  'public: received_by + completed_at + proof_submitted_at'
);
select is(
  (select jsonb_array_length(j->'checklist')::text || '|' || jsonb_array_length(j->'photos')::text
   from test_json where key = 'public_siti'),
  '2|2',
  'public: checklist 2 item + 2 foto'
);
select is(
  (select (j ? 'material_cost')::text || '|' || (j ? 'technician_fee')::text
          || '|' || (j ? 'location')::text || '|' || (j ? 'dp_received')::text
   from test_json where key = 'public_siti'),
  'false|false|false|false',
  'public: TANPA material_cost/technician_fee/location/dp_received'
);
select is(
  public.get_public_work_order('wrk_00000000000000000000000000000000'),
  null,
  'public: token tidak ada -> NULL (404 parity)'
);
select is(
  public.get_public_work_order('token-salah'),
  null,
  'public: format token salah -> NULL (404 parity)'
);
select is(
  public.get_public_work_order('0123456789abcdef0123456789abcdef'),
  null,
  'public: token order bukan work order -> NULL'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000001","role":"authenticated"}';
insert into test_tokens (key, token)
select 'wo_siti_token_rotated',
  public.rotate_work_share_token((select id from test_ids where key = 'wo_siti'));

select is(
  (select case when t.token <> old.token then 'beda' else 'sama' end
   from test_tokens t join test_tokens old on old.key = 'wo_siti_token'
   where t.key = 'wo_siti_token_rotated'),
  'beda',
  'rotate token menghasilkan token baru'
);
set local role anon;
set local request.jwt.claims = '{}';
select is(
  public.get_public_work_order((select token from test_tokens where key = 'wo_siti_token')),
  null,
  'token lama setelah rotate -> NULL (404)'
);
select is(
  (public.get_public_work_order((select token from test_tokens where key = 'wo_siti_token_rotated'))->>'status'),
  'completed',
  'token baru setelah rotate -> valid (completed)'
);

-- ============ I. Reversal koreksi mundur (update_work_progress completed->in_progress) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000001","role":"authenticated"}';

insert into test_json (key, j)
select 'koreksi_siti', public.update_work_progress(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_status => 'in_progress',
  p_progress_note => 'Koreksi mundur',
  p_checklist => null,
  p_photos => null,
  p_target_date => null,
  p_target_time => null,
  p_payment_status => null
);

select is(
  (select j->>'status' from test_json where key = 'koreksi_siti'),
  'in_progress',
  'update_work_progress completed->in_progress sukses untuk Owner A'
);
select is(
  (select status::text || '|' || (completed_at is null)::text || '|'
          || (completed_by is null)::text || '|' || (proof_submitted_at is not null)::text
   from public.work_orders where id = (select id from test_ids where key = 'wo_siti')),
  'in_progress|true|true|true',
  'row setelah koreksi mundur: completed_at/by null, proof tetap'
);
select is(
  (select count(*)::int from public.journal_entries
   where work_order_id = (select id from test_ids where key = 'wo_siti')
     and reversi_dari_id is not null),
  2,
  '2 entri reversal Tj2/Tj3 dibuat'
);
select is(
  (select count(*)::int from public.journal_entries
   where work_order_id = (select id from test_ids where key = 'wo_siti')
     and kejadian in ('Tj2', 'Tj3')
     and reversi_dari_id is null
     and not exists (
       select 1 from public.journal_entries r where r.reversi_dari_id = journal_entries.id
     )),
  0,
  'tidak ada Tj2/Tj3 aktif setelah koreksi mundur'
);
select is(
  (select count(*)::int from (
    select a.kode
    from public.journal_entries je
    join public.journal_lines jl on jl.entry_id = je.id
    join public.accounts a on a.id = jl.account_id
    where je.work_order_id = (select id from test_ids where key = 'wo_siti')
      and je.kejadian in ('Tj2', 'Tj3')
    group by a.kode
    having sum(jl.debit - jl.kredit) <> 0
  ) x),
  0,
  'net Tj2/Tj3 kembali nol setelah reversal (semua akun)'
);

-- guard transisi: work order non-completed tidak boleh lompat status via koreksi
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_lain'),
       p_status => 'in_progress') $$,
  '22023', null, 'transisi survey->in_progress ditolak 22023'
);
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => '00000000-0000-0000-0000-000000000099'::uuid,
       p_status => 'in_progress') $$,
  'P0002', null, 'koreksi work order tidak ada ditolak P0002'
);

-- double-reversal guard di helper internal (dipanggil sebagai postgres)
reset role;
select throws_ok(
  $$ select public._work_reverse_entry(
       (select je.id from public.journal_entries je
        join public.journal_entries r on r.reversi_dari_id = je.id
        where je.work_order_id = (select id from test_ids where key = 'wo_siti')
          and je.kejadian = 'Tj2'
        limit 1),
       now(),
       (select id from test_ids where key = 'wo_siti'),
       'double') $$,
  '22023', null, 'double-reversal entry yang sudah direversi ditolak 22023'
);

-- re-mark completed setelah reopen -> Tj2/Tj3 baru (sekali)
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000001","role":"authenticated"}';
select public.mark_completed((select id from test_ids where key = 'wo_siti'));
select is(
  (select count(*)::int from public.journal_entries
   where work_order_id = (select id from test_ids where key = 'wo_siti')
     and kejadian in ('Tj2', 'Tj3')
     and reversi_dari_id is null
     and not exists (
       select 1 from public.journal_entries r where r.reversi_dari_id = journal_entries.id
     )),
  2,
  're-mark completed setelah koreksi mundur: 2 entri Tj2/Tj3 aktif baru'
);

-- negatif role koreksi mundur (status completed)
set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000003","role":"authenticated"}';
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => 'in_progress') $$,
  '42501', null, 'teknisi ditolak koreksi mundur completed->in_progress 42501'
);
set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000002","role":"authenticated"}';
select throws_ok(
  $$ select public.update_work_progress(
       p_work_order_id => (select id from test_ids where key = 'wo_siti'),
       p_status => 'in_progress') $$,
  '42501', null, 'owner B ditolak koreksi mundur usaha A 42501'
);

-- koreksi mundur kedua oleh Owner A (dari completed hasil re-mark)
set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000001","role":"authenticated"}';
insert into test_json (key, j)
select 'koreksi_siti_2', public.update_work_progress(
  p_work_order_id => (select id from test_ids where key = 'wo_siti'),
  p_status => 'in_progress',
  p_progress_note => 'Koreksi mundur kedua',
  p_checklist => null,
  p_photos => null,
  p_target_date => null,
  p_target_time => null,
  p_payment_status => null
);
select is(
  (select j->>'status' from test_json where key = 'koreksi_siti_2'),
  'in_progress',
  'koreksi mundur kedua (re-mark completed -> in_progress) sukses'
);
select is(
  (select count(*)::int from public.journal_entries
   where work_order_id = (select id from test_ids where key = 'wo_siti')
     and reversi_dari_id is not null),
  4,
  'total 4 entri reversal setelah dua kali koreksi mundur'
);
select is(
  (select count(*)::int from public.journal_entries
   where work_order_id = (select id from test_ids where key = 'wo_siti')
     and kejadian in ('Tj2', 'Tj3')
     and reversi_dari_id is null
     and not exists (
       select 1 from public.journal_entries r where r.reversi_dari_id = journal_entries.id
     )),
  0,
  'tidak ada Tj2/Tj3 aktif setelah koreksi mundur via update_work_progress'
);

-- ============ J. RLS negatif lintas tabel + privilege ============
set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000003","role":"authenticated"}';
select is(
  (select count(*)::int from public.journal_entries
   where work_order_id = (select id from test_ids where key = 'wo_siti')),
  0,
  'teknisi tidak melihat journal_entries Work Order (RLS 0 baris)'
);
select is(
  (select count(*)::int from public.journal_lines
   where business_id = (select id from test_ids where key = 'biz_a')),
  0,
  'teknisi tidak melihat journal_lines usaha (RLS 0 baris)'
);
select is(
  (select count(*)::int from public.work_payments),
  0,
  'teknisi tidak melihat work_payments (RLS 0 baris)'
);
select is(
  (select count(*)::int from public.payments),
  0,
  'teknisi tidak melihat payments (RLS 0 baris)'
);
select is(
  (select count(*)::int from public.accounts),
  0,
  'teknisi tidak melihat accounts/COA (RLS 0 baris)'
);
select is(
  (select count(*)::int from public.products),
  0,
  'teknisi tidak melihat products/HPP (RLS 0 baris)'
);
select is(
  has_function_privilege(
    'authenticated',
    'public.post_journal(uuid,text,timestamptz,uuid,uuid,jsonb,text,uuid)',
    'EXECUTE'),
  false,
  'authenticated tidak punya EXECUTE post_journal 8-arg (internal)'
);

set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000001","role":"authenticated"}';
select is(
  (select count(*)::int from public.work_payments),
  5,
  'owner A melihat 5 work_payments usaha sendiri'
);
set local request.jwt.claims =
  '{"sub":"b3700000-0000-0000-0000-000000000002","role":"authenticated"}';
select is(
  (select count(*)::int from public.work_payments),
  0,
  'owner B tidak melihat work_payments usaha A'
);

set local role anon;
set local request.jwt.claims = '{}';
select throws_ok(
  $$ select public.mark_completed((select id from test_ids where key = 'wo_siti')) $$,
  '42501', null, 'anon ditolak execute mark_completed'
);
select throws_ok(
  $$ select public.record_work_payment(
       (select id from test_ids where key = 'wo_siti'), 'dp', 1000::bigint,
       'KAS', 'TRANSFER', null, null) $$,
  '42501', null, 'anon ditolak execute record_work_payment'
);
select throws_ok(
  'select * from public.journal_entries where business_id = (select id from test_ids where key = ''biz_a'')',
  '42501', null, 'anon SELECT journal_entries ditolak 42501'
);

reset role;
select is(
  (select count(*)::int from (
    select je.id from public.journal_entries je
    join public.journal_lines jl on jl.entry_id = je.id
    where je.work_order_id = (select id from test_ids where key = 'wo_siti')
    group by je.id
    having sum(jl.debit) <> sum(jl.kredit)
  ) x),
  0,
  'seluruh entri jurnal Work Order tetap seimbang setelah reversal'
);

select * from finish();
rollback;
