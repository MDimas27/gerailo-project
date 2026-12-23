-- Test golden 0038: view laporan berbasis WIB (v_rekap_harian, v_arus_kas,
-- v_pnl_bulan) + REVOKE bank_accounts dari public/anon/service_role.
-- Kontrak: plans/W4-TRACK-B-DB.md (ACC GATE PLAN 23 Des 2026 Cycle B-1) +
-- docs/DATA-MODEL.md §Views + docs/ACCOUNTING-RULES.md + rules/00 §6/§14.
-- Fixture tanggal EKSPLISIT via post_journal 8-arg (p_tanggal tetap; deterministik
-- tiap jam, tidak bergantung current_date/now()):
--   J1 T9 2026-01-15 17:30:00+00 (= 2026-01-16 00:30 WIB) -> geser ke 16 Jan
--   J2 T9 2026-01-15 16:59:59+00 (= 2026-01-15 23:59:59 WIB) -> tetap 15 Jan
--   J3 T2 2026-01-31 17:30:00+00 (= 2026-02-01 00:30 WIB) -> geser ke Feb
--   J4 T2 2026-01-31 16:59:59+00 (= 2026-01-31 23:59:59 WIB) -> tetap Jan
-- RED proof (pra-migrasi 0038, view UTC + default privileges Supabase):
--   J1 masuk tanggal 2026-01-15 (UTC) -> A1 `tanggal='2026-01-16'` = 0 baris;
--   A15/A16 `has_table_privilege` anon/service_role SELECT bank_accounts = true;
--   A18/A19 throws_ok tidak melempar (anon dapat 0 baris, service_role dapat baris).
begin;

create extension if not exists pgtap with schema extensions;

select plan(23);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);

create temporary table test_tokens (
  key text primary key,
  token text not null
);

grant select, insert on test_ids to authenticated, anon, service_role;
grant select, insert on test_tokens to authenticated, anon;

insert into auth.users (id, email)
values
  ('38383838-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'owner-wib-a@test.local'),
  ('38383839-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'owner-wib-b@test.local');

-- ============ Setup owner A: bisnis + produk + rekening + order ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"38383838-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select public.create_business('Toko WIB A', 'makanan', 'TRANSFER');
insert into test_ids
select 'biz_a', id from public.businesses where owner_id = auth.uid();

select public.create_product(
  (select id from test_ids where key = 'biz_a'),
  'Sosis WIB',
  75000,
  0,
  array['sosis wib'],
  10,
  null
);

insert into test_ids (key, id)
select 'prod_sosis', id from public.products where nama = 'Sosis WIB';

insert into public.store_profiles (business_id, nama_toko, kontak)
values (
  (select id from test_ids where key = 'biz_a'),
  'Toko WIB A',
  '0812-9999-0001'
);

insert into public.bank_accounts (business_id, bank, nomor_rekening, atas_nama, aktif)
values (
  (select id from test_ids where key = 'biz_a'),
  'BCA',
  '1234567890',
  'Toko WIB A',
  true
);

insert into test_ids (key, id)
select 'order_a', public.create_manual_order(
  jsonb_build_array(jsonb_build_object(
    'product_id', (select id from test_ids where key = 'prod_sosis'),
    'qty', 1,
    'harga_satuan', 75000
  )),
  0,
  0,
  'Siti WIB',
  '0812-9999-0002',
  null,
  null,
  array['TRANSFER']::text[],
  null
);

insert into test_tokens
select 'token_a', share_token from public.orders
where id = (select id from test_ids where key = 'order_a');

-- ============ Fixture jurnal fixed timestamp (superuser via post_journal) ============
reset role;

-- J1: T9 2026-01-15 17:30Z = 2026-01-16 00:30 WIB (beban 50000, kas keluar 50000)
select public.post_journal(
  (select id from test_ids where key = 'biz_a'),
  'T9',
  '2026-01-15 17:30:00+00'::timestamptz,
  null,
  null,
  jsonb_build_array(
    jsonb_build_object('account_kode', '6-6010', 'debit', 50000::bigint, 'kredit', 0::bigint),
    jsonb_build_object('account_kode', '1-1010', 'debit', 0::bigint, 'kredit', 50000::bigint)
  )
);

-- J2: T9 2026-01-15 16:59:59Z = 2026-01-15 23:59:59 WIB (batas; tetap 15 Jan)
select public.post_journal(
  (select id from test_ids where key = 'biz_a'),
  'T9',
  '2026-01-15 16:59:59+00'::timestamptz,
  null,
  null,
  jsonb_build_array(
    jsonb_build_object('account_kode', '6-6010', 'debit', 20000::bigint, 'kredit', 0::bigint),
    jsonb_build_object('account_kode', '1-1010', 'debit', 0::bigint, 'kredit', 20000::bigint)
  )
);

-- J3: T2 2026-01-31 17:30Z = 2026-02-01 00:30 WIB (pendapatan 100000 -> bulan Feb)
select public.post_journal(
  (select id from test_ids where key = 'biz_a'),
  'T2',
  '2026-01-31 17:30:00+00'::timestamptz,
  null,
  null,
  jsonb_build_array(
    jsonb_build_object('account_kode', '1-1030', 'debit', 100000::bigint, 'kredit', 0::bigint),
    jsonb_build_object('account_kode', '4-4010', 'debit', 0::bigint, 'kredit', 100000::bigint)
  )
);

-- J4: T2 2026-01-31 16:59:59Z = 2026-01-31 23:59:59 WIB (batas; tetap Jan)
select public.post_journal(
  (select id from test_ids where key = 'biz_a'),
  'T2',
  '2026-01-31 16:59:59+00'::timestamptz,
  null,
  null,
  jsonb_build_array(
    jsonb_build_object('account_kode', '1-1030', 'debit', 30000::bigint, 'kredit', 0::bigint),
    jsonb_build_object('account_kode', '4-4010', 'debit', 0::bigint, 'kredit', 30000::bigint)
  )
);

-- ============ A1-A8: pergeseran tanggal/bulan WIB (sebagai owner A) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"38383838-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select is(
  (select beban::bigint from public.v_rekap_harian
   where business_id = (select id from test_ids where key = 'biz_a')
     and tanggal = '2026-01-16'::date),
  50000::bigint,
  'A1 v_rekap_harian WIB: T9 17:30Z masuk tanggal 2026-01-16 (beban 50000)'
);

select is(
  (select beban::bigint from public.v_rekap_harian
   where business_id = (select id from test_ids where key = 'biz_a')
     and tanggal = '2026-01-15'::date),
  20000::bigint,
  'A2 v_rekap_harian WIB: T9 16:59:59Z tetap tanggal 2026-01-15 (beban 20000)'
);

select is(
  (select pendapatan::bigint from public.v_rekap_harian
   where business_id = (select id from test_ids where key = 'biz_a')
     and tanggal = '2026-02-01'::date),
  100000::bigint,
  'A3 v_rekap_harian WIB: T2 31 Jan 17:30Z masuk tanggal 2026-02-01 (pendapatan 100000)'
);

select is(
  (select coalesce(sum(keluar), 0)::bigint from public.v_arus_kas
   where business_id = (select id from test_ids where key = 'biz_a')
     and tanggal = '2026-01-16'::date
     and akun_kode = '1-1010'),
  50000::bigint,
  'A4 v_arus_kas WIB: T9 17:30Z masuk tanggal 2026-01-16 (keluar 50000)'
);

select is(
  (select coalesce(sum(keluar), 0)::bigint from public.v_arus_kas
   where business_id = (select id from test_ids where key = 'biz_a')
     and tanggal = '2026-01-15'::date
     and akun_kode = '1-1010'),
  20000::bigint,
  'A5 v_arus_kas WIB: T9 16:59:59Z tetap tanggal 2026-01-15 (keluar 20000)'
);

select is(
  (select pendapatan::bigint from public.v_pnl_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and bulan = '2026-02-01'::date),
  100000::bigint,
  'A6 v_pnl_bulan WIB: T2 31 Jan 17:30Z masuk bulan 2026-02-01 (pendapatan 100000)'
);

select is(
  (select pendapatan::bigint from public.v_pnl_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and bulan = '2026-01-01'::date),
  30000::bigint,
  'A7 v_pnl_bulan WIB: T2 31 Jan 16:59:59Z tetap bulan 2026-01-01 (pendapatan 30000)'
);

select is(
  (select count(*)::int from public.v_pnl_bulan
   where business_id = (select id from test_ids where key = 'biz_a')),
  2,
  'A8 v_pnl_bulan WIB: hanya 2 baris bulan (Jan + Feb), tanpa bulan UTC palsu'
);

-- ============ A9-A14: postur view (security_invoker, grant, RLS lintas usaha) ============
select ok(
  exists (
    select 1 from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'v_rekap_harian'
      and 'security_invoker=true' = any(coalesce(c.reloptions, array[]::text[]))
  ),
  'A9 v_rekap_harian tetap security_invoker=true setelah create or replace'
);

select ok(
  exists (
    select 1 from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'v_arus_kas'
      and 'security_invoker=true' = any(coalesce(c.reloptions, array[]::text[]))
  ),
  'A10 v_arus_kas tetap security_invoker=true setelah create or replace'
);

select ok(
  exists (
    select 1 from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'v_pnl_bulan'
      and 'security_invoker=true' = any(coalesce(c.reloptions, array[]::text[]))
  ),
  'A11 v_pnl_bulan tetap security_invoker=true setelah create or replace'
);

select ok(
  not has_table_privilege('anon', 'public.v_rekap_harian', 'SELECT')
  and not has_table_privilege('anon', 'public.v_arus_kas', 'SELECT')
  and not has_table_privilege('anon', 'public.v_pnl_bulan', 'SELECT'),
  'A12 anon tidak punya SELECT pada 3 view laporan'
);

select ok(
  has_table_privilege('authenticated', 'public.v_rekap_harian', 'SELECT')
  and has_table_privilege('authenticated', 'public.v_arus_kas', 'SELECT')
  and has_table_privilege('authenticated', 'public.v_pnl_bulan', 'SELECT'),
  'A13 authenticated tetap punya SELECT pada 3 view laporan'
);

set local request.jwt.claims =
  '{"sub":"38383839-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';

select ok(
  (select count(*)::int from public.v_rekap_harian
   where business_id = (select id from test_ids where key = 'biz_a')) = 0
  and (select count(*)::int from public.v_arus_kas
   where business_id = (select id from test_ids where key = 'biz_a')) = 0
  and (select count(*)::int from public.v_pnl_bulan
   where business_id = (select id from test_ids where key = 'biz_a')) = 0,
  'A14 RLS lintas usaha: owner B lihat 0 baris ketiga view untuk usaha A'
);

-- ============ A15-A19: REVOKE bank_accounts (pola 0020 P4) ============
select ok(
  not has_table_privilege('anon', 'public.bank_accounts', 'SELECT'),
  'A15 anon tidak punya SELECT bank_accounts (REVOKE 0038)'
);

select ok(
  not has_table_privilege('service_role', 'public.bank_accounts', 'SELECT'),
  'A16 service_role tidak punya SELECT bank_accounts (REVOKE 0038)'
);

select ok(
  has_table_privilege('authenticated', 'public.bank_accounts', 'SELECT'),
  'A17 authenticated tetap punya SELECT bank_accounts'
);

set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  'select count(*)::int from public.bank_accounts',
  '42501',
  null,
  'A18 anon SELECT bank_accounts ditolak 42501 (bukan 0 baris)'
);

reset role;
set local role service_role;

select throws_ok(
  'select count(*)::int from public.bank_accounts',
  '42501',
  null,
  'A19 service_role SELECT bank_accounts ditolak 42501'
);

reset role;
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"38383838-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

-- ============ A20-A22: owner path + RLS negatif + jalur definer buyer ============
select is(
  (select count(*)::int from public.bank_accounts
   where business_id = (select id from test_ids where key = 'biz_a')),
  1,
  'A20 owner A tetap melihat rekening sendiri (RLS owner utuh)'
);

set local request.jwt.claims =
  '{"sub":"38383839-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';

select is(
  (select count(*)::int from public.bank_accounts
   where business_id = (select id from test_ids where key = 'biz_a')),
  0,
  'A21 owner B tidak melihat bank_accounts usaha A (RLS negatif lintas usaha)'
);

set local role anon;
set local request.jwt.claims = '{}';

select is(
  (select public.get_public_order(
     (select token from test_tokens where key = 'token_a')
   )->'rekening'->0->>'bank'),
  'BCA',
  'A22 anon tetap menerima rekening via get_public_order (SECURITY DEFINER) setelah REVOKE'
);

-- ============ A23: tanpa grant DELETE ============
reset role;

select ok(
  not has_table_privilege('authenticated', 'public.bank_accounts', 'DELETE'),
  'A23 authenticated tidak punya DELETE bank_accounts (3 hak saja)'
);

select * from finish();
rollback;
