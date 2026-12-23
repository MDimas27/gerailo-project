-- Test golden 0017: M8 P0 — halaman pembeli publik ber-token.
-- Sumber kontrak: docs/DATA-MODEL.md §M8 + docs/API-CONTRACTS.md §E + rules/00 §13.
-- RED proof: `store_profiles`/`bank_accounts` + RPC `get_public_order`/
-- `rotate_share_token` belum ada saat file ini pertama dijalankan →
-- `relation "store_profiles" does not exist` / `function public.get_public_order
-- does not exist` (0 test lulus). Re-pin: G9 mark_ready/tanpa-jurnal perilaku 0005/0011.
begin;

create extension if not exists pgtap with schema extensions;

select plan(34);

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
  ('17171717-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'owner-m8-a@test.local'),
  ('27272727-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'owner-m8-b@test.local');

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"17171717-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select public.create_business('Toko M8 A', 'makanan', 'TRANSFER');

insert into test_ids
select 'biz_a', id from public.businesses where owner_id = auth.uid();

-- --- Fixture G1/G6: identitas toko + rekening (owner A, INSERT langsung RLS owner) ---
select lives_ok(
  $$
    insert into public.store_profiles (business_id, nama_toko, kontak)
    values (
      (select id from test_ids where key = 'biz_a'),
      'Warung Sosis A',
      '0812-9999-8888'
    )
  $$,
  'G6 owner A bisa INSERT store_profiles sendiri (RLS owner)'
);

select lives_ok(
  $$
    insert into public.bank_accounts (business_id, bank, nomor_rekening, atas_nama, aktif)
    values
      ((select id from test_ids where key = 'biz_a'), 'BCA', '1234567890', 'Warung Sosis A', true),
      ((select id from test_ids where key = 'biz_a'), 'BRI', '0987654321', 'Warung Sosis A', false)
  $$,
  'G6 owner A bisa INSERT bank_accounts sendiri (RLS owner)'
);

-- --- Fixture order A: 2x Sosis 75000 + ongkir 15000, DP 100000, due_date +3 hari ---
select public.create_product(
  (select id from test_ids where key = 'biz_a'),
  'Sosis M8',
  75000,
  0,
  array['sosis m8'],
  10,
  null
);

insert into test_ids (key, id)
select 'order_a', public.create_manual_order(
  jsonb_build_array(jsonb_build_object(
    'product_id', (select id from public.products where nama = 'Sosis M8'),
    'qty', 2,
    'harga_satuan', 75000
  )),
  15000,
  100000,
  'Siti M8',
  '0813-1234-5678',
  null,
  null,
  array['TRANSFER']::text[],
  now() + interval '3 days'
);

-- DP parsial hanya memindah status dari DIKONFIRMASI (0005:206-207) → confirm dulu.
select public.confirm_order((select id from test_ids where key = 'order_a'));

select public.record_payment(
  (select id from test_ids where key = 'order_a'), 'DP', 100000, 'MANUAL'
);

insert into test_tokens
select 'token_a', share_token from public.orders
where id = (select id from test_ids where key = 'order_a');

create temporary table pub_a as
select public.get_public_order((select token from test_tokens where key = 'token_a')) as r;

-- --- G1: hanya kolom aman + masking PII ---
select is(
  (select r->>'nama_toko' from pub_a),
  'Warung Sosis A',
  'G1 identitas toko dari store_profiles (bukan hardcode)'
);

select is(
  (select r->>'telepon_masked' from pub_a),
  '0813-****-5678',
  'G1 telepon pembeli ter-mask 0813-****-5678'
);

select is(
  (select r->>'status' from pub_a),
  'DP_DITERIMA',
  'G1 status internal tersaji untuk turunan timeline buyer'
);

select is(
  (select r->>'nomor' from pub_a),
  (select nomor from public.orders where id = (select id from test_ids where key = 'order_a')),
  'G1 nomor pesanan ORD-… satu untuk semua tampilan'
);

select is(
  (select r->>'total' from pub_a),
  '165000',
  'G1 total server-side = 2x75000 + 15000 (BIGINT string)'
);

select is(
  (select r->>'dp_dibayar' from pub_a),
  '100000',
  'G1 DP dibayar dari payments'
);

select is(
  (select r->>'sisa' from pub_a),
  '65000',
  'G1 sisa = total - DP dibayar'
);

select is(
  (select r->'items'->0->>'nama' from pub_a),
  'Sosis M8',
  'G1 item nama produk'
);

select is(
  (select r->'items'->0->>'harga_satuan' from pub_a),
  '75000',
  'G1 item harga satuan (tanpa HPP)'
);

select ok(
  NOT (select r ? 'alamat' from pub_a),
  'G1 TANPA alamat penuh pembeli'
);

select ok(
  NOT (select r ? 'share_token' from pub_a),
  'G1 TANPA share_token internal di payload'
);

select ok(
  NOT ((select r->'items'->0 from pub_a) ? 'hpp'),
  'G1 item TANPA HPP/harga beli'
);

select ok(
  (select r ? 'due_date' from pub_a),
  'G5 due_date DP tersaji saat sisa > 0'
);

select is(
  (select jsonb_array_length(r->'rekening') from pub_a),
  1,
  'G5 hanya rekening AKTIF tersaji (aktif=false disaring)'
);

select is(
  (select r->'rekening'->0->>'nomor_rekening' from pub_a),
  '1234567890',
  'G5 nomor rekening aktif untuk tombol salin'
);

-- --- G2: token salah → kosong ---
select is(
  public.get_public_order('deadbeefdeadbeefdeadbeefdeadbeef'),
  null,
  'G2 token salah/kosong = null (Worker → 404)'
);

-- --- G3: lintas usaha tidak bocor (owner B) ---
set local request.jwt.claims =
  '{"sub":"27272727-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';

select public.create_business('Toko M8 B', 'fashion', 'COD');

insert into test_ids
select 'biz_b', id from public.businesses where owner_id = auth.uid();

select is(
  (select count(*)::int from public.orders
   where business_id = (select id from test_ids where key = 'biz_a')),
  0,
  'G3 usaha B tidak melihat order usaha A (RLS)'
);

select is(
  public.get_public_order((select token from test_tokens where key = 'token_a'))->>'nama_toko',
  'Warung Sosis A',
  'G3 token A tetap menampilkan data usaha A saja — tidak ada data usaha B'
);

-- --- G4: rotasi token (owner A) ---
set local request.jwt.claims =
  '{"sub":"17171717-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

insert into test_tokens (key, token)
select 'token_a_baru', public.rotate_share_token(
  (select id from test_ids where key = 'order_a')
);

select ok(
  (select token from test_tokens where key = 'token_a_baru') <>
    (select token from test_tokens where key = 'token_a'),
  'G4 token baru berbeda dari token lama'
);

select ok(
  (select token from test_tokens where key = 'token_a_baru') ~ '^[0-9a-f]{32}$',
  'G4 token baru hex 32 (128-bit)'
);

select is(
  public.get_public_order((select token from test_tokens where key = 'token_a')),
  null,
  'G4 token lama mati setelah rotasi (404)'
);

select is(
  public.get_public_order((select token from test_tokens where key = 'token_a_baru'))->>'nomor',
  (select nomor from public.orders where id = (select id from test_ids where key = 'order_a')),
  'G4 token baru tetap menampilkan order yang sama'
);

set local request.jwt.claims =
  '{"sub":"27272727-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';

select throws_ok(
  $$
    select public.rotate_share_token(
      (select id from test_ids where key = 'order_a')
    )
  $$,
  '22023',
  'ORDER_TIDAK_DITEMUKAN',
  'G4 rotasi oleh non-owner (usaha B) ditolak guard owner'
);

set local request.jwt.claims =
  '{"sub":"17171717-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

-- --- G6: RLS negatif publik (anon & usaha lain) ---
set local role anon;

select throws_ok(
  $$ select count(*)::int from public.store_profiles $$,
  '42501',
  null,
  'G6 anon ditolak SELECT store_profiles (REVOKE 0020; postur #74 lebih kuat dari RLS 0-baris)'
);

select throws_ok(
  $$ select count(*)::int from public.bank_accounts $$,
  '42501',
  null,
  'G6 anon ditolak SELECT bank_accounts (REVOKE 0038; postur #74 lebih kuat dari RLS 0-baris)'
);

select throws_ok(
  $$ select count(*)::int from public.orders $$,
  '42501',
  null,
  'G6 anon tidak bisa SELECT orders (REVOKE langsung, lebih kuat dari RLS 0-baris)'
);

select throws_ok(
  $$
    insert into public.store_profiles (business_id, nama_toko)
    values ('17171717-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Rampok')
  $$,
  '42501',
  null,
  'G6 anon tidak bisa INSERT store_profiles'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"27272727-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';

update public.store_profiles
set nama_toko = 'Diambil Alih'
where business_id = (select id from test_ids where key = 'biz_a');

set local request.jwt.claims =
  '{"sub":"17171717-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select is(
  (select nama_toko from public.store_profiles
   where business_id = (select id from test_ids where key = 'biz_a')),
  'Warung Sosis A',
  'G6 update lintas usaha oleh B tidak berdampak (owner A tetap asli)'
);

-- --- G9 regresi: mark_ready TANPA jurnal; SELESAI → SIAP_DIKIRIM ditolak ---
create temporary table jurnal_count (n int);
insert into jurnal_count
select count(*)::int from public.journal_entries
where order_id = (select id from test_ids where key = 'order_a');

select public.mark_ready((select id from test_ids where key = 'order_a'));

select is(
  (select count(*)::int from public.journal_entries
   where order_id = (select id from test_ids where key = 'order_a')),
  (select n from jurnal_count),
  'G9 mark_ready tidak menambah/mengubah jurnal'
);

-- Order COD lunas → auto-SELESAI (0013) → mark_ready harus ditolak
insert into test_ids (key, id)
select 'order_cod', public.create_manual_order(
  jsonb_build_array(jsonb_build_object(
    'product_id', (select id from public.products where nama = 'Sosis M8'),
    'qty', 1,
    'harga_satuan', 75000
  )),
  0,
  0,
  'Budi COD',
  '0814-9999-0001',
  null,
  null,
  array['COD']::text[],
  null
);

-- COD hanya saat DIKIRIM (0005:179): confirm → mark_ready → ship_order → bayar COD
-- → auto-SELESAI (re-pin 0013).
select public.confirm_order((select id from test_ids where key = 'order_cod'));
select public.mark_ready((select id from test_ids where key = 'order_cod'));
select public.ship_order((select id from test_ids where key = 'order_cod'));

select public.record_payment(
  (select id from test_ids where key = 'order_cod'), 'COD', 75000, 'COD'
);

select is(
  (select status from public.orders where id = (select id from test_ids where key = 'order_cod')),
  'SELESAI',
  'G9 fixture COD lunas auto-SELESAI (re-pin 0013)'
);

select is(
  public.get_public_order(
    (select share_token from public.orders
     where id = (select id from test_ids where key = 'order_cod'))
  )->>'sisa',
  '0',
  'G9 order lunas sisa 0'
);

select throws_ok(
  $$
    select public.mark_ready((select id from test_ids where key = 'order_cod'))
  $$,
  '22023',
  'TRANSISI_TIDAK_VALID',
  'G9 SELESAI → SIAP_DIKIRIM ditolak (state machine tetap)'
);

select * from finish();
rollback;
