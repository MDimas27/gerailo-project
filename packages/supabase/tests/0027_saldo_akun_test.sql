-- Test golden 0027: view v_saldo_akun (Saldo Operasional — net Kas/Bank).
-- Kontrak: plans/W4-0027-SALDO.md (matrix §5; ACC GATE PREP N1–N3 + GATE
-- PLAN toggle-semua/nama-COA/koreksi urutan RED) + rules/01 §4 + #114-5.
-- RED proof (pra-migrasi): has_view gagal (42P01) + query view `42P02`.
-- Saldo eksak dari fixture RPC nyata: T9/T14/T13/DP + reversi (net).
-- Regresi penuh: 26 file suite lama tetap hijau (Files=27).
begin;

create extension if not exists pgtap with schema extensions;

select plan(16);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);
grant select, insert on test_ids to authenticated, anon, service_role;

insert into auth.users (id, email)
values
  ('f1000000-0000-0000-0000-000000000001', 'owner-0027-a@test.local'),
  ('f2000000-0000-0000-0000-000000000002', 'owner-0027-b@test.local');

-- ============ Fixture: usaha A (uji), usaha B (RLS) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"f1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select public.create_business('Usaha 0027 A', 'makanan', 'TRANSFER');
insert into test_ids select 'biz_a', id from public.businesses where owner_id = auth.uid();

set local request.jwt.claims =
  '{"sub":"f2000000-0000-0000-0000-000000000002","role":"authenticated"}';
select public.create_business('Usaha 0027 B', 'fashion', 'TRANSFER');
insert into test_ids select 'biz_b', id from public.businesses where owner_id = auth.uid();
reset role;

-- ============ #1–#4: view + invoker + grants (pola 0015) ============
select has_view(
  'public', 'v_saldo_akun',
  'view v_saldo_akun ada (0027)'
);
select is(
  (select exists (
    select 1 from pg_class c
    where c.relname = 'v_saldo_akun'
      and 'security_invoker=true' = any(coalesce(c.reloptions, array[]::text[]))
  )),
  true,
  'v_saldo_akun security_invoker = on'
);
select is(
  has_table_privilege('authenticated', 'public.v_saldo_akun', 'SELECT'),
  true,
  'authenticated punya SELECT v_saldo_akun'
);
select is(
  has_table_privilege('anon', 'public.v_saldo_akun', 'SELECT'),
  false,
  'anon TIDAK punya SELECT v_saldo_akun'
);
select is(
  has_table_privilege('service_role', 'public.v_saldo_akun', 'SELECT'),
  true,
  'service_role punya SELECT v_saldo_akun'
);

-- ============ #5–#13: saldo eksak dari fixture RPC nyata (net) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"f1000000-0000-0000-0000-000000000001","role":"authenticated"}';

-- Kas −25.000 (T9) → +65.000 (T14-4-4010) → Bank +70.000 (T14-4-4030)
-- → Kas +100.000 (T13-3-3010) → DP −20.000 (T1) → Kas −10.000 (T9) → reversi 0 net.
insert into test_ids select 't9_keluar', public.catat_pengeluaran('6-6040', 25000::bigint, 'KAS', now());
insert into test_ids select 't14_tunai', public.catat_pemasukan('PENJUALAN_TUNAI', 65000::bigint, 'KAS', now());
insert into test_ids select 't14_lain', public.catat_pemasukan('LAIN_LAIN', 70000::bigint, 'BANK', now());
insert into test_ids select 't13_modal', public.catat_pemasukan('TAMBAH_MODAL', 100000::bigint, 'KAS', now());
insert into test_ids select 't9_rev', public.catat_pengeluaran('6-6040', 10000::bigint, 'KAS', now());
insert into test_ids select 'rev_kas', public.reversi_pengeluaran((select id from test_ids where key = 't9_rev'));
insert into test_ids select 'prod27',
  public.create_product(
    (select id from test_ids where key = 'biz_a'),
    'Produk 0027', 50000::bigint, 0, '{}'::text[], 10, 10000::bigint
  );
insert into test_ids select 'order27',
  public.create_manual_order(
    jsonb_build_array(jsonb_build_object(
      'product_id', (select id from test_ids where key = 'prod27'),
      'qty', 1,
      'harga_satuan', 50000
    )),
    0::bigint, 0::bigint, 'Pelanggan 0027', '081200000027', null, null,
    array['TRANSFER']::text[], null
  );
insert into test_ids select 'confirm27', public.confirm_order((select id from test_ids where key = 'order27'));
insert into test_ids select 'dp27', public.record_payment(
  (select id from test_ids where key = 'order27'), 'DP', 20000::bigint, 'MANUAL'
);
reset role;

select is(
  (select saldo::bigint from public.v_saldo_akun
   where business_id = (select id from test_ids where key = 'biz_a')
     and akun_kode = '1-1010'),
  160000::bigint,
  'saldo Kas = +65.000 (T14) +100.000 (T13) +20.000 (DP T1 — uang masuk) −25.000 (T9) ±0 (T9+reversi net) = 160.000'
);
select is(
  (select saldo::bigint from public.v_saldo_akun
   where business_id = (select id from test_ids where key = 'biz_a')
     and akun_kode = '1-1020'),
  70000::bigint,
  'saldo Bank = +70.000 (T14 lain-lain)'
);
select is(
  (select akun_nama from public.v_saldo_akun
   where business_id = (select id from test_ids where key = 'biz_a')
     and akun_kode = '1-1010'),
  'Kas',
  'akun_nama baris Kas = nama COA'
);
select is(
  (select akun_nama from public.v_saldo_akun
   where business_id = (select id from test_ids where key = 'biz_a')
     and akun_kode = '1-1020'),
  'Bank / e-wallet',
  'akun_nama baris Bank = nama COA'
);
select is(
  (select count(*)::int from public.v_saldo_akun
   where business_id = (select id from test_ids where key = 'biz_a')),
  2,
  'usaha A tepat 2 baris (Kas + Bank)'
);
select is(
  (select count(*)::int from public.v_saldo_akun
   where business_id = (select id from test_ids where key = 'biz_b')),
  2,
  'usaha B tetap 2 baris (left join — saldo 0 bila belum ada pergerakan)'
);
select is(
  (select coalesce(sum(abs(saldo::bigint)), 0)::bigint from public.v_saldo_akun
   where business_id = (select id from test_ids where key = 'biz_b')),
  0::bigint,
  'usaha B saldo 0 (tanpa pergerakan)'
);
select is(
  (select count(*)::int from public.v_saldo_akun
   where business_id = (select id from test_ids where key = 'biz_b')
     and akun_kode in ('1-1010', '1-1020')),
  2,
  'view hanya akun kas/bank (1-1010/1-1020)'
);

-- ============ #14: RLS lintas usaha ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"f2000000-0000-0000-0000-000000000002","role":"authenticated"}';
select is(
  (select count(*)::int from public.v_saldo_akun
   where business_id = (select id from test_ids where key = 'biz_a')),
  0,
  'RLS: usaha B tidak melihat baris saldo usaha A'
);
reset role;

-- ============ #15–#16: journal TETAP immutable (regresi grants) ============
select ok(
  not has_table_privilege('authenticated', 'public.journal_entries', 'UPDATE'),
  'authenticated TIDAK punya UPDATE journal_entries (immutable)'
);
select ok(
  not has_table_privilege('authenticated', 'public.journal_entries', 'DELETE'),
  'authenticated TIDAK punya DELETE journal_entries (immutable)'
);

select * from finish();
rollback;
