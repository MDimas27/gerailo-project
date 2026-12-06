-- Test golden 0023: trial_start() TANPA parameter (syarat pengikat ACC 6 Des).
-- Business SELALU diturunkan dari auth.uid() (IDOR tertutup by construction).
-- Hanya untuk business yang BELUM punya baris subscriptions sama sekali.
-- Paket STARTER, status TRIAL (existing 0022 — tanpa enum baru), durasi 14 hari
-- server-side. TIDAK menyentuh jurnal/core posting; TRIAL→PAID = Track B.
-- Kontrak: plans/W4-LAUNCH-GATE.md §3a (plan 20) + docs/API-CONTRACTS.md.
-- RED proof: fungsi belum ada → 42883 (docs/evidence/launch-gate/red-pgtap.txt).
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
  ('b1000000-0000-0000-0000-000000000001', 'owner-launch-a@test.local'),
  ('b2000000-0000-0000-0000-000000000002', 'owner-launch-b@test.local'),
  ('b3000000-0000-0000-0000-000000000003', 'owner-launch-c@test.local'),
  ('b4000000-0000-0000-0000-000000000004', 'tanpa-bisnis@test.local');

-- Fixture: biz A (owner 1), B (owner 2), C (owner 3); user 4 tanpa bisnis.
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select public.create_business('Usaha Launch A', 'makanan', 'TRANSFER');
insert into test_ids select 'biz_a', id from public.businesses where owner_id = auth.uid();

set local request.jwt.claims =
  '{"sub":"b2000000-0000-0000-0000-000000000002","role":"authenticated"}';
select public.create_business('Usaha Launch B', 'fashion', 'TRANSFER');
insert into test_ids select 'biz_b', id from public.businesses where owner_id = auth.uid();

set local request.jwt.claims =
  '{"sub":"b3000000-0000-0000-0000-000000000003","role":"authenticated"}';
select public.create_business('Usaha Launch C', 'kerajinan', 'TRANSFER');
insert into test_ids select 'biz_c', id from public.businesses where owner_id = auth.uid();
reset role;

-- T1 (matrix #1): fungsi ada
select has_function('public', 'trial_start', 'trial_start ada');

-- T2 (matrix #17): search_path ter-pin (pola 0021)
select is(
  (select pg_get_functiondef('public.trial_start()'::regprocedure)
     like '%SET search_path TO ''public''%'),
  true,
  'search_path ter-pin'
);

-- T3 (matrix #2): anon ditolak
set local role anon;
set local request.jwt.claims = '{}';
select throws_ok(
  'select public.trial_start()',
  '42501',
  null,
  'anon trial_start ditolak (42501)'
);

-- T4 (matrix #3): authenticated tanpa business → P0002
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b4000000-0000-0000-0000-000000000004","role":"authenticated"}';
select throws_ok(
  'select public.trial_start()',
  'P0002',
  null,
  'tanpa business ditolak (P0002 BISNIS_TIDAK_ADA)'
);

-- T5 (matrix #4 + #16): owner A → insert sukses (SECURITY DEFINER berjalan
-- meski authenticated tidak punya grant tulis ke subscriptions)
set local request.jwt.claims =
  '{"sub":"b1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select public.trial_start();
select is(
  (select count(*)::int from public.subscriptions
   where business_id = (select id from test_ids where key = 'biz_a')),
  1,
  'trial_start: baris terbentuk untuk biz A'
);

-- T6 (matrix #5): paket STARTER
select is(
  (select paket from public.subscriptions
   where business_id = (select id from test_ids where key = 'biz_a')),
  'STARTER',
  'paket STARTER'
);

-- T7 (matrix #6): status TRIAL (tanpa enum baru)
select is(
  (select status from public.subscriptions
   where business_id = (select id from test_ids where key = 'biz_a')),
  'TRIAL',
  'status TRIAL'
);

-- T8+T9 (matrix #7 + #8): mulai/berakhir server-side (≈ now() & now()+14 hari)
select ok(
  (select berakhir between now() + interval '13 days 23 hours'
                      and now() + interval '14 days 1 hour'
     and mulai between now() - interval '1 minute'
                   and now() + interval '1 minute'
   from public.subscriptions
   where business_id = (select id from test_ids where key = 'biz_a')),
  'mulai/berakhir dihitung server-side'
);

-- T10 (matrix #9): dibuat_oleh = pemanggil
select is(
  (select dibuat_oleh from public.subscriptions
   where business_id = (select id from test_ids where key = 'biz_a')),
  'b1000000-0000-0000-0000-000000000001'::uuid,
  'dibuat_oleh = auth.uid() pemanggil'
);

-- T11 (matrix #10): panggil ulang → SUDAH_PUNYA_LANGGANAN (P0002)
select throws_ok(
  'select public.trial_start()',
  'P0002',
  null,
  'panggil ulang ditolak (SUDAH_PUNYA_LANGGANAN)'
);

-- Fixture: baris SELESAI untuk biz B (superuser; non-aktif tetap ditolak).
reset role;
insert into public.subscriptions (business_id, status, mulai, berakhir)
select (select id from test_ids where key = 'biz_b'), 'SELESAI',
       now() - interval '2 days', now() - interval '1 day';

-- T12 (matrix #11): business dengan baris SELESAI pun ditolak
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b2000000-0000-0000-0000-000000000002","role":"authenticated"}';
select throws_ok(
  'select public.trial_start()',
  'P0002',
  null,
  'baris SELESAI tetap ditolak (belum punya = tidak boleh ada baris apa pun)'
);

-- T13 (matrix #12): partial unique tetap menjaga (insert kedua aktif → 23505)
reset role;
select throws_ok(
  $$insert into public.subscriptions (business_id, status, mulai, berakhir)
    values ((select id from test_ids where key = 'biz_a'), 'AKTIF',
            now(), now() + interval '30 days')$$,
  '23505',
  null,
  'partial unique: tidak boleh 2 baris aktif'
);

-- T14 (matrix #13): owner A hanya melihat barisnya
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"b1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select is(
  (select count(*)::int from public.subscriptions),
  1,
  'RLS: owner A melihat tepat 1 baris'
);

-- T15 (matrix #14): owner B tidak melihat baris owner A
set local request.jwt.claims =
  '{"sub":"b2000000-0000-0000-0000-000000000002","role":"authenticated"}';
select is(
  (select count(*)::int from public.subscriptions
   where business_id = (select id from test_ids where key = 'biz_a')),
  0,
  'RLS: owner B tidak melihat baris A'
);

-- T16–T18 (matrix #15): tulis langsung ditolak
select throws_ok(
  $$insert into public.subscriptions (business_id, status, berakhir)
    values ((select id from test_ids where key = 'biz_a'), 'AKTIF',
            now() + interval '7 days')$$,
  '42501',
  null,
  'INSERT langsung ditolak'
);
select throws_ok(
  'update public.subscriptions set status = ''SELESAI''',
  '42501',
  null,
  'UPDATE langsung ditolak'
);
select throws_ok(
  'delete from public.subscriptions',
  '42501',
  null,
  'DELETE langsung ditolak'
);

-- T19 (matrix #18): SATU signature — TANPA parameter sama sekali
select is(
  (select count(*)::int from pg_proc p
   join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'trial_start'),
  1,
  'satu signature: trial_start() tanpa parameter (IDOR by construction)'
);

-- T20 (matrix #19 + #20): dua user berbeda masing-masing dapat TRIAL; total TRIAL=2
set local request.jwt.claims =
  '{"sub":"b3000000-0000-0000-0000-000000000003","role":"authenticated"}';
select public.trial_start();
select is(
  (select count(*)::int from public.subscriptions
   where business_id = (select id from test_ids where key = 'biz_c')
     and status = 'TRIAL'),
  1,
  'owner C mendapat TRIAL untuk biz C-nya sendiri'
);
reset role;
select is(
  (select count(*)::int from public.subscriptions where status = 'TRIAL'),
  2,
  'total TRIAL = 2 (A dan C; B hanya SELESAI) — tanpa duplikat'
);

select * from finish();
rollback;
