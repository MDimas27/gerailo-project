-- Test golden 0022: billing langganan (Task ④) — tabel app_admins + subscriptions,
-- RLS (owner vs admin vs anon), RPC admin_aktifkan_langganan (guard, validasi,
-- trial 14, perpanjang), partial unique satu aktif, admin_daftar_pelanggan.
-- Kontrak: plans/W4-BILLING.md (ACC founder 3 Des, golden matrix §3a).
-- RED proof: tabel/fungsi belum ada → has_table false / 42883.
begin;

create extension if not exists pgtap with schema extensions;

select plan(27);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);
grant select, insert on test_ids to authenticated, anon;

insert into auth.users (id, email)
values
  ('70707070-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'admin-billing@test.local'),
  ('80808080-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'owner-billing-a@test.local'),
  ('90909090-cccc-cccc-cccc-cccccccccccc', 'owner-billing-b@test.local');

insert into public.app_admins (user_id)
values ('70707070-aaaa-aaaa-aaaa-aaaaaaaaaaaa');

-- ============ Fixture: 2 usaha (A uji, B lintas usaha) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"80808080-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';
select public.create_business('Usaha Billing A', 'makanan', 'TRANSFER');
insert into test_ids
select 'biz_a', id from public.businesses where owner_id = auth.uid();

set local request.jwt.claims =
  '{"sub":"90909090-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}';
select public.create_business('Usaha Billing B', 'fashion', 'TRANSFER');
insert into test_ids
select 'biz_b', id from public.businesses where owner_id = auth.uid();
reset role;

-- #1–2 Struktur tabel
select has_table('public', 'app_admins', 'tabel app_admins ada');
select has_table('public', 'subscriptions', 'tabel subscriptions ada');

-- #3 app_admins tidak bisa dibaca authenticated
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"80808080-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';
select throws_ok(
  'select * from public.app_admins',
  '42501',
  null,
  'authenticated SELECT app_admins ditolak (42501)'
);

-- #4 anon tidak bisa memanggil is_app_admin
set local role anon;
set local request.jwt.claims = '{}';
select throws_ok(
  'select public.is_app_admin()',
  '42501',
  null,
  'anon is_app_admin ditolak (42501)'
);

-- #5 non-admin = false
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"80808080-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';
select is(public.is_app_admin(), false, 'owner non-admin: is_app_admin false');

-- #6 admin = true
set local request.jwt.claims =
  '{"sub":"70707070-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';
select is(public.is_app_admin(), true, 'admin: is_app_admin true');

-- #10–12 tulis langsung ditolak
set local request.jwt.claims =
  '{"sub":"80808080-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';
select throws_ok(
  $$insert into public.subscriptions (business_id, status, berakhir)
    values ((select id from test_ids where key = 'biz_a'), 'TRIAL', now() + interval '7 days')$$,
  '42501',
  null,
  'authenticated INSERT subscriptions ditolak'
);
select throws_ok(
  $$update public.subscriptions set status = 'SELESAI'$$,
  '42501',
  null,
  'authenticated UPDATE subscriptions ditolak'
);
select throws_ok(
  'delete from public.subscriptions',
  '42501',
  null,
  'authenticated DELETE subscriptions ditolak'
);

-- #13 RPC non-admin ditolak
select throws_ok(
  $$select public.admin_aktifkan_langganan(
      (select id from test_ids where key = 'biz_a'), 'TRIAL', 14, null)$$,
  '42501',
  null,
  'non-admin admin_aktifkan_langganan ditolak'
);

-- #14 durasi tidak sah (0 / 367)
set local request.jwt.claims =
  '{"sub":"70707070-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';
select throws_ok(
  $$select public.admin_aktifkan_langganan(
      (select id from test_ids where key = 'biz_a'), 'TRIAL', 0, null)$$,
  '22023',
  null,
  'durasi 0 ditolak (22023)'
);
select throws_ok(
  $$select public.admin_aktifkan_langganan(
      (select id from test_ids where key = 'biz_a'), 'TRIAL', 367, null)$$,
  '22023',
  null,
  'durasi 367 ditolak (22023)'
);

-- #15 business tidak ada
select throws_ok(
  $$select public.admin_aktifkan_langganan(
      gen_random_uuid(), 'TRIAL', 14, null)$$,
  'P0002',
  null,
  'business tidak ada ditolak (P0002)'
);

-- #16–19 aktivasi TRIAL 14 hari (admin)
select public.admin_aktifkan_langganan(
  (select id from test_ids where key = 'biz_a'), 'TRIAL', 14, 'kohort uji'
);
select is(
  (select status from public.subscriptions
   where business_id = (select id from test_ids where key = 'biz_a')),
  'TRIAL',
  'aktivasi: status TRIAL'
);
select ok(
  (select berakhir between now() + interval '13 days 23 hours'
                      and now() + interval '14 days 1 hour'
   from public.subscriptions
   where business_id = (select id from test_ids where key = 'biz_a')),
  'aktivasi: berakhir ≈ now()+14 hari'
);
select is(
  (select dibuat_oleh from public.subscriptions
   where business_id = (select id from test_ids where key = 'biz_a')),
  '70707070-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
  'aktivasi: dibuat_oleh = admin'
);

-- #20–21 perpanjang: status AKTIF, berakhir bertambah, tetap satu baris
select public.admin_aktifkan_langganan(
  (select id from test_ids where key = 'biz_a'), 'AKTIF', 30, null
);
select is(
  (select status from public.subscriptions
   where business_id = (select id from test_ids where key = 'biz_a')),
  'AKTIF',
  'perpanjang: status AKTIF'
);
select ok(
  (select berakhir >= now() + interval '43 days'
   from public.subscriptions
   where business_id = (select id from test_ids where key = 'biz_a')),
  'perpanjang: berakhir bertambah (>= 43 hari dari sekarang)'
);
select is(
  (select count(*)::int from public.subscriptions
   where business_id = (select id from test_ids where key = 'biz_a')),
  1,
  'perpanjang: tetap satu baris (update, bukan duplikat)'
);

-- #22 partial unique satu aktif per business (insert manual kedua → 23505)
reset role;
select throws_ok(
  $$insert into public.subscriptions (business_id, status, berakhir)
    values ((select id from test_ids where key = 'biz_a'), 'TRIAL',
            now() + interval '7 days')$$,
  '23505',
  null,
  'satu baris aktif per usaha (23505)'
);

-- Seed langganan biz_b (superuser) untuk uji RLS lintas usaha.
insert into public.subscriptions (business_id, status, berakhir)
select b.id, 'TRIAL', now() + interval '14 days'
from public.businesses b
where b.id = (select id from test_ids where key = 'biz_b');

-- #23–25 RLS: owner A melihat miliknya saja, tidak B; admin melihat semua
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"80808080-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';
select is(
  (select count(*)::int from public.subscriptions),
  1,
  'RLS: owner A melihat tepat 1 langganan (miliknya)'
);
select is(
  (select count(*)::int from public.subscriptions
   where business_id = (select id from test_ids where key = 'biz_b')),
  0,
  'RLS: owner A tidak melihat langganan usaha B'
);

set local request.jwt.claims =
  '{"sub":"70707070-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';
select is(
  (select count(*)::int from public.subscriptions),
  2,
  'RLS: admin melihat 2 langganan'
);

-- #26–28 admin_daftar_pelanggan
set local request.jwt.claims =
  '{"sub":"80808080-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';
select throws_ok(
  'select * from public.admin_daftar_pelanggan()',
  '42501',
  null,
  'non-admin admin_daftar_pelanggan ditolak'
);

set local request.jwt.claims =
  '{"sub":"70707070-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';
select is(
  (select count(*)::int from public.admin_daftar_pelanggan()
   where business_id in (
     (select id from test_ids where key = 'biz_a'),
     (select id from test_ids where key = 'biz_b')
   )),
  2,
  'admin_daftar_pelanggan: memuat kedua usaha'
);
select is(
  (select langganan_status from public.admin_daftar_pelanggan()
   where business_id = (select id from test_ids where key = 'biz_a')),
  'AKTIF',
  'admin_daftar_pelanggan: status AKTIF terbarui'
);

-- #29 anon RPC ditolak
set local role anon;
set local request.jwt.claims = '{}';
select throws_ok(
  $$select public.admin_aktifkan_langganan(
      (select id from test_ids where key = 'biz_a'), 'TRIAL', 14, null)$$,
  '42501',
  null,
  'anon admin_aktifkan_langganan ditolak'
);

select * from finish();
rollback;
