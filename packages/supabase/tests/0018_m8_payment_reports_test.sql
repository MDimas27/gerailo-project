-- Test golden 0018: M8 P1 — laporan pembayaran buyer (payment_reports).
-- Sumber kontrak: docs/API-CONTRACTS.md §A/§E + rules/00 §13 (satu-satunya tulis
-- publik; TIDAK PERNAH menulis payments/jurnal/orders.status) + docs/MODULES/M8.
-- RED proof: tabel `payment_reports` + RPC belum ada saat file ini dijalankan.
-- Uji juga `get_public_order.laporan_pending` (turunan buyer "Menunggu konfirmasi").
begin;

create extension if not exists pgtap with schema extensions;

select plan(26);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);

create temporary table test_tokens (
  key text primary key,
  token text not null
);

grant select, insert on test_ids to authenticated, anon;
grant select, insert on test_tokens to authenticated, anon;

insert into auth.users (id, email)
values
  ('18181818-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'owner-m8p-a@test.local'),
  ('28282828-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'owner-m8p-b@test.local');

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"18181818-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select public.create_business('Toko Lapor A', 'makanan', 'TRANSFER');

insert into test_ids
select 'biz_a', id from public.businesses where owner_id = auth.uid();

select public.create_product(
  (select id from test_ids where key = 'biz_a'),
  'Sosis Lapor',
  75000,
  0,
  array['sosis lapor'],
  10,
  null
);

insert into test_ids (key, id)
select 'order_a', public.create_manual_order(
  jsonb_build_array(jsonb_build_object(
    'product_id', (select id from public.products where nama = 'Sosis Lapor'),
    'qty', 2,
    'harga_satuan', 75000
  )),
  15000,
  100000,
  'Siti Lapor',
  '0813-1234-5678',
  null,
  null,
  array['TRANSFER']::text[],
  null
);

select public.confirm_order((select id from test_ids where key = 'order_a'));

insert into test_tokens
select 'token_a', share_token from public.orders
where id = (select id from test_ids where key = 'order_a');

-- --- G1: lapor by token → DILAPORKAN; uang/status TIDAK tersentuh ---
insert into test_ids (key, id)
select 'lapor_1', public.add_payment_report(
  (select token from test_tokens where key = 'token_a'),
  100000,
  null,
  'Sudah transfer ya kak, mohon dicek.'
);

select is(
  (select status from public.payment_reports
   where id = (select id from test_ids where key = 'lapor_1')),
  'DILAPORKAN',
  'G1 laporan baru berstatus DILAPORKAN'
);

select is(
  (select order_id from public.payment_reports
   where id = (select id from test_ids where key = 'lapor_1')),
  (select id from test_ids where key = 'order_a'),
  'G1 laporan terhubung ke order by token'
);

select is(
  (select count(*)::int from public.payments
   where order_id = (select id from test_ids where key = 'order_a')),
  0,
  'G1 NEGATIF: laporan TIDAK menulis payments'
);

select is(
  (select count(*)::int from public.journal_entries
   where order_id = (select id from test_ids where key = 'order_a')),
  0,
  'G1 NEGATIF: laporan TIDAK menulis jurnal'
);

select is(
  (select status from public.orders
   where id = (select id from test_ids where key = 'order_a')),
  'DIKONFIRMASI',
  'G1 NEGATIF: laporan TIDAK mengubah orders.status'
);

select is(
  public.get_public_order(
    (select token from test_tokens where key = 'token_a')
  )->>'sisa',
  '165000',
  'G1 NEGATIF: sisa halaman buyer tidak berubah oleh laporan'
);

select is(
  public.get_public_order(
    (select token from test_tokens where key = 'token_a')
  )->>'laporan_pending',
  'true',
  'G1 buyer melihat laporan_pending = true'
);

-- --- G2: token salah → ORDER_TIDAK_DITEMUKAN ---
select throws_ok(
  $$ select public.add_payment_report(
    'deadbeefdeadbeefdeadbeefdeadbeef', 100000, null, 'tes'
  ) $$,
  '22023',
  'ORDER_TIDAK_DITEMUKAN',
  'G2 token salah ditolak'
);

-- --- G12: jumlah ≤ 0 & catatan > 500 ---
select throws_ok(
  $$ select public.add_payment_report(
    (select token from test_tokens where key = 'token_a'), 0, null, 'nol'
  ) $$,
  '22023',
  'JUMLAH_TIDAK_VALID',
  'G12 jumlah 0 ditolak'
);

select throws_ok(
  $$ select public.add_payment_report(
    (select token from test_tokens where key = 'token_a'), -1000, null, 'minus'
  ) $$,
  '22023',
  'JUMLAH_TIDAK_VALID',
  'G12 jumlah negatif ditolak'
);

select throws_ok(
  $$ select public.add_payment_report(
    (select token from test_tokens where key = 'token_a'),
    50000,
    null,
    repeat('x', 501)
  ) $$,
  '22023',
  'CATATAN_TERLALU_PANJANG',
  'G12 catatan > 500 ditolak'
);

-- --- G10: laporan berlebihan tetap DILAPORKAN (laporan bukan uang) ---
insert into test_ids (key, id)
select 'lapor_besar', public.add_payment_report(
  (select token from test_tokens where key = 'token_a'),
  200000,
  null,
  'Transfer lebih dulu, sisa dianggap pelunasan.'
);

select is(
  (select status from public.payment_reports
   where id = (select id from test_ids where key = 'lapor_besar')),
  'DILAPORKAN',
  'G10 laporan melebihi sisa tetap DILAPORKAN (seller yang memutuskan)'
);

select is(
  (select count(*)::int from public.payments
   where order_id = (select id from test_ids where key = 'order_a')),
  0,
  'G10 NEGATIF: laporan besar tetap tidak menulis payments'
);

-- --- G13: resolve — guard owner, status valid, sekali-putus ---
set local request.jwt.claims =
  '{"sub":"28282828-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';

select public.create_business('Toko Lapor B', 'fashion', 'COD');

insert into test_ids
select 'biz_b', id from public.businesses where owner_id = auth.uid();

select throws_ok(
  $$ select public.resolve_payment_report(
    (select id from test_ids where key = 'lapor_1'), 'KONFIRMASI'
  ) $$,
  '22023',
  'LAPORAN_TIDAK_DITEMUKAN',
  'G13 resolve oleh usaha B ditolak guard owner'
);

set local request.jwt.claims =
  '{"sub":"18181818-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select throws_ok(
  $$ select public.resolve_payment_report(
    (select id from test_ids where key = 'lapor_1'), 'SELESAI'
  ) $$,
  '22023',
  'STATUS_TIDAK_VALID',
  'G13 status di luar KONFIRMASI/DITOLAK ditolak'
);

select lives_ok(
  $$ select public.resolve_payment_report(
    (select id from test_ids where key = 'lapor_1'), 'KONFIRMASI'
  ) $$,
  'G13 owner A konfirmasi laporan'
);

select is(
  (select status from public.payment_reports
   where id = (select id from test_ids where key = 'lapor_1')),
  'KONFIRMASI',
  'G13 status berubah KONFIRMASI'
);

select throws_ok(
  $$ select public.resolve_payment_report(
    (select id from test_ids where key = 'lapor_1'), 'DITOLAK'
  ) $$,
  '22023',
  'LAPORAN_SUDAH_DIPUTUS',
  'G13 laporan yang sudah diputus tidak bisa diputus lagi'
);

select is(
  public.get_public_order(
    (select token from test_tokens where key = 'token_a')
  )->>'laporan_pending',
  'false',
  'G13 laporan_pending false setelah diputus (menunggu konfirmasi hilang)'
);

select lives_ok(
  $$ select public.resolve_payment_report(
    (select id from test_ids where key = 'lapor_besar'), 'DITOLAK'
  ) $$,
  'G13 laporan kedua ditolak owner'
);

-- --- G14: RLS publik — laporan hanya terlihat owner, tulis hanya via RPC ---
set local role anon;

select is(
  (select count(*)::int from public.payment_reports),
  0,
  'G14 anon tidak bisa SELECT payment_reports'
);

select throws_ok(
  $$
    insert into public.payment_reports (order_id, business_id, jumlah, catatan)
    values (
      (select id from test_ids where key = 'order_a'),
      (select id from test_ids where key = 'biz_a'),
      100000,
      'rampok'
    )
  $$,
  '42501',
  null,
  'G14 anon tidak bisa INSERT payment_reports langsung'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"28282828-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';

select is(
  (select count(*)::int from public.payment_reports
   where business_id = (select id from test_ids where key = 'biz_a')),
  0,
  'G14 usaha B tidak melihat laporan usaha A'
);

set local request.jwt.claims =
  '{"sub":"18181818-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select is(
  (select count(*)::int from public.payment_reports
   where business_id = (select id from test_ids where key = 'biz_a')),
  2,
  'G14 owner A melihat kedua laporannya'
);

select * from finish();
rollback;
