-- Test golden 0019: QRIS seller — tabel payment_qris + RLS + RPC publik + gate Storage.
-- Kontrak: ACC PREP S2 (tabel) + E1 (bucket privat; buyer lewat RPC anon + Worker
-- signing) + N1 (policy Storage owner prefix business_id/...) + BINDING 2
-- (file_size_limit + allowed_mime_types).
-- RED proof: relasi/bucket/RPC belum ada → `relation "payment_qris" does not exist`
-- dan `function public.get_public_qris(text) does not exist`.
begin;

create extension if not exists pgtap with schema extensions;

select plan(27);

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
  ('19191919-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'owner-qris-a@test.local'),
  ('29292929-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'owner-qris-b@test.local');

-- ============ Skema tabel (S2) ============
select has_table('public', 'payment_qris', 'tabel payment_qris ada');
select has_column('public', 'payment_qris', 'image_path', 'kolom image_path ada');
select has_column('public', 'payment_qris', 'aktif', 'kolom aktif ada');
select col_is_unique('public', 'payment_qris', 'business_id', 'satu QR per usaha (unique business_id)');
select fk_ok(
  'public', 'payment_qris', 'business_id',
  'public', 'businesses', 'id',
  'FK business_id → businesses.id'
);
select is(
  (select relrowsecurity from pg_class where oid = 'public.payment_qris'::regclass),
  true,
  'RLS aktif di payment_qris'
);

-- ============ Owner A: CRUD via RLS (tanpa RPC tulis) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"19191919-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select public.create_business('Toko QRIS A', 'makanan', 'TRANSFER');

insert into test_ids
select 'biz_a', id from public.businesses where owner_id = auth.uid();

select lives_ok(
  $$
    insert into public.payment_qris (business_id, image_path)
    values (
      (select id from test_ids where key = 'biz_a'),
      (select id::text from test_ids where key = 'biz_a') || '/qris-a.png'
    )
  $$,
  'owner A bisa INSERT QR sendiri (RLS owner)'
);

select lives_ok(
  $$
    update public.payment_qris
    set aktif = false
    where business_id = (select id from test_ids where key = 'biz_a')
  $$,
  'owner A bisa menonaktifkan QR'
);

select lives_ok(
  $$
    update public.payment_qris
    set image_path = (select id::text from test_ids where key = 'biz_a') || '/qris-a2.png'
    where business_id = (select id from test_ids where key = 'biz_a')
  $$,
  'owner A bisa mengganti gambar QR'
);

-- ============ Owner B: negatif lintas usaha ============
set local request.jwt.claims =
  '{"sub":"29292929-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';

select public.create_business('Toko QRIS B', 'makanan', 'TRANSFER');

insert into test_ids
select 'biz_b', id from public.businesses where owner_id = auth.uid();

select is(
  (select count(*) from public.payment_qris),
  0::bigint,
  'usaha B tidak melihat QR usaha A'
);

select is(
  (
    select count(*) from public.payment_qris
    where business_id = (select id from test_ids where key = 'biz_a')
  ),
  0::bigint,
  'usaha B tidak bisa menargetkan baris QR usaha A'
);

update public.payment_qris
set aktif = true
where business_id = (select id from test_ids where key = 'biz_a');

set local request.jwt.claims =
  '{"sub":"19191919-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select is(
  (select aktif from public.payment_qris where business_id = (select id from test_ids where key = 'biz_a')),
  false,
  'UPDATE dari usaha B tidak mengubah QR usaha A'
);

-- ============ Anon & service_role ditolak pada tabel (rute publik via RPC) ============
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  'select * from public.payment_qris',
  '42501',
  null,
  'anon SELECT payment_qris ditolak (42501)'
);

select throws_ok(
  $$
    insert into public.payment_qris (business_id, image_path)
    values ('00000000-0000-0000-0000-000000000000', 'x/y.png')
  $$,
  '42501',
  null,
  'anon INSERT payment_qris ditolak'
);

set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';

select throws_ok(
  'select * from public.payment_qris',
  '42501',
  null,
  'service_role SELECT payment_qris ditolak (baca buyer via RPC)'
);

-- ============ Bucket Storage (E1 + BINDING 2) ============
reset role;

select is(
  (select public from storage.buckets where id = 'qris-seller'),
  false,
  'bucket qris-seller privat (public=false)'
);

select is(
  (select file_size_limit from storage.buckets where id = 'qris-seller'),
  1048576::bigint,
  'bucket membatasi ukuran file 1 MB'
);

select ok(
  (
    select allowed_mime_types from storage.buckets where id = 'qris-seller'
  ) @> array['image/jpeg', 'image/png']::text[],
  'bucket hanya menerima image/jpeg & image/png'
);

select is(
  (
    select count(*) from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname like 'qris_seller%'
  ),
  4::bigint,
  'empat policy owner (insert/select/update/delete) di storage.objects'
);

-- ============ Storage RLS: anon & prefix salah ditolak ============
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$
    insert into storage.objects (bucket_id, name)
    values ('qris-seller', 'anon/x.png')
  $$,
  '42501',
  null,
  'anon tidak bisa INSERT ke bucket qris-seller'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"19191919-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select throws_ok(
  $$
    insert into storage.objects (bucket_id, name, owner)
    values (
      'qris-seller',
      (select id::text from test_ids where key = 'biz_b') || '/x.png',
      auth.uid()
    )
  $$,
  '42501',
  null,
  'owner tidak bisa menulis path milik usaha lain'
);

select lives_ok(
  $$
    insert into storage.objects (bucket_id, name, owner)
    values (
      'qris-seller',
      (select id::text from test_ids where key = 'biz_a') || '/qris-a.png',
      auth.uid()
    )
  $$,
  'owner bisa menulis path business_id miliknya'
);

select is(
  (select count(*) from storage.objects where bucket_id = 'qris-seller'),
  1::bigint,
  'owner melihat objek QR miliknya'
);

set local role anon;
set local request.jwt.claims = '{}';

select is(
  (select count(*) from storage.objects where bucket_id = 'qris-seller'),
  0::bigint,
  'anon tidak melihat objek QR (0 baris)'
);

-- ============ RPC publik get_public_qris (E1) ============
-- Fixture order A untuk token valid.
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"19191919-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select public.create_product(
  (select id from test_ids where key = 'biz_a'),
  'Sosis QRIS',
  75000,
  0,
  array['sosis qris'],
  10,
  null
);

insert into test_ids (key, id)
select 'order_a', public.create_manual_order(
  jsonb_build_array(jsonb_build_object(
    'product_id', (select id from public.products where nama = 'Sosis QRIS'),
    'qty', 2,
    'harga_satuan', 75000
  )),
  15000,
  100000,
  'Siti QRIS',
  '0813-1234-5678',
  null,
  null,
  array['TRANSFER']::text[],
  null
);

insert into test_tokens (key, token)
select 'token_a', share_token from public.orders
where id = (select id from test_ids where key = 'order_a');

set local role anon;
set local request.jwt.claims = '{}';

select is(
  (select count(*) from public.get_public_qris('ffffffffffffffffffffffffffffffff')),
  0::bigint,
  'RPC token tidak dikenal → 0 baris'
);

select is(
  (select count(*) from public.get_public_qris((select token from test_tokens where key = 'token_a'))),
  0::bigint,
  'RPC QR nonaktif → 0 baris (tidak bisa diakses publik)'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"19191919-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

update public.payment_qris
set aktif = true
where business_id = (select id from test_ids where key = 'biz_a');

set local role anon;
set local request.jwt.claims = '{}';

select results_eq(
  format(
    'select image_path from public.get_public_qris(%L)',
    (select token from test_tokens where key = 'token_a')
  ),
  format(
    'select %L::text',
    (select id::text from test_ids where key = 'biz_a') || '/qris-a2.png'
  ),
  'RPC QR aktif → satu baris path yang benar'
);

select * from finish();

rollback;
