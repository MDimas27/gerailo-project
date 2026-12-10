-- Test golden 0029: view v_laba_produk_bulan (laba per produk bulanan).
-- Kontrak: plans/W4-0029-TAB-KEUANGAN.md (matrix P1-P9; GATE PREP Q2-Q3 ACC
-- 10 Des + GATE PLAN N1 re-ship anti-HPP-dobel + N3 bulan WIB) + rules/01
-- §4/§10 + HARD-RULES §4 (snapshot harga_beli movement KELUAR).
-- RED proof (pra-migrasi): query view `42P02` + has_view 42P01 (log run).
-- Temuan RED (dinyatakan): unique index `stock_movements_keluar_order_produk_key`
-- (0011:9 — KELUAR unik per (order_id, product_id)) membuat re-ship dengan
-- KELUAR kedua MUSTAHIL struktural → HPP dobel dijaga DB; P9a = assert 23505
-- (keterbatasan nyatakan eksplisit, ruling N1) + P9b = guard retur-terakhir.
-- Fixture via RPC nyata (pola 0011/G8c-7): create_business/create_product/
-- create_manual_order/confirm_order/record_payment/mark_ready/ship_order/
-- receive_order/gagal_kirim/cancel_order — TANPA INSERT jurnal langsung.
-- Tanggal T2 (P8) + status dipaksa (P5b/P9b) = manipulasi fixture SUPERUSER
-- (konteks test lokal; update jurnal oleh authenticated TETAP ditolak —
-- teruji 0010:132).
begin;

create extension if not exists pgtap with schema extensions;

select plan(58);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);

create temporary table test_ints (
  key text primary key,
  val bigint not null
);

grant select, insert on test_ids to authenticated, anon, service_role;
grant select, insert on test_ints to authenticated, anon, service_role;

insert into auth.users (id, email)
values
  ('a9000000-0000-0000-0000-000000000001', 'owner-0029-a@test.local'),
  ('b9000000-0000-0000-0000-000000000002', 'owner-0029-b@test.local');

-- ============ Fixture: usaha A + produk (RPC nyata) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"a9000000-0000-0000-0000-000000000001","role":"authenticated"}';

select public.create_business('Usaha 0029 A', 'makanan', 'TRANSFER');
insert into test_ids select 'biz_a', id from public.businesses where owner_id = auth.uid();

-- produk ber-HPP: stok awal 20 @ harga_beli 30000 -> hpp_rata_rata 30000 (pola 0011)
select lives_ok(
  $$
    select public.create_product(
      (select id from test_ids where key = 'biz_a'),
      'Kopi Laba 200g', 75000, 0, array['kopi laba'], 20, 30000
    )
  $$,
  'create_product kopi (hpp 30000)'
);
insert into test_ids select 'prod_kopi', id from public.products where nama = 'Kopi Laba 200g';

-- layanan: harga_beli 0 -> hpp_rata_rata 0 -> ship_order TIDAK membuat KELUAR
-- (bukti 0012: `if v_item.hpp_rata_rata > 0`) = P4
select lives_ok(
  $$
    select public.create_product(
      (select id from test_ids where key = 'biz_a'),
      'Layanan Cuci 0029', 50000, 0, array['cuci 0029'], 10, 0
    )
  $$,
  'create_product layanan (hpp 0)'
);
insert into test_ids select 'prod_layanan', id from public.products where nama = 'Layanan Cuci 0029';

-- teh untuk P9 (re-ship struktural): harga_beli 25000
select lives_ok(
  $$
    select public.create_product(
      (select id from test_ids where key = 'biz_a'),
      'Teh Laba 100g', 60000, 0, array['teh laba'], 20, 25000
    )
  $$,
  'create_product teh (hpp 25000)'
);
insert into test_ids select 'prod_teh', id from public.products where nama = 'Teh Laba 100g';

-- order1 = P3/P4 (campur produk ber-HPP + layanan): kopi 2@75000 + layanan
-- 1@50000, ongkir 15000, DP 50000 -> dikirim -> pelunasan 165000 -> SELESAI
select lives_ok(
  $$
    insert into test_ids (key, id)
    select 'order_selesai', public.create_manual_order(
      jsonb_build_array(
        jsonb_build_object(
          'product_id', (select id from test_ids where key = 'prod_kopi'),
          'qty', 2, 'harga_satuan', 75000
        ),
        jsonb_build_object(
          'product_id', (select id from test_ids where key = 'prod_layanan'),
          'qty', 1, 'harga_satuan', 50000
        )
      ),
      15000, 50000, 'Siti 0029', '0812-2222-0001', null, null,
      array['TRANSFER']::text[], null
    )
  $$,
  'order_selesai dibuat'
);
select lives_ok($$ select public.confirm_order((select id from test_ids where key = 'order_selesai')) $$, 'confirm order_selesai');
select lives_ok($$ select public.record_payment((select id from test_ids where key = 'order_selesai'), 'DP', 50000::bigint, 'MANUAL', null) $$, 'DP order_selesai');
select lives_ok($$ select public.mark_ready((select id from test_ids where key = 'order_selesai')) $$, 'mark_ready order_selesai');
select lives_ok($$ select public.ship_order((select id from test_ids where key = 'order_selesai'), 'JNE', null) $$, 'ship order_selesai (T2+T3+KELUAR)');
select lives_ok($$ select public.record_payment((select id from test_ids where key = 'order_selesai'), 'PELUNASAN', 165000::bigint, 'MANUAL', null) $$, 'pelunasan 165000');
select lives_ok($$ select public.receive_order((select id from test_ids where key = 'order_selesai')) $$, 'receive_order -> SELESAI');

-- order2 = P8 (bulan boundary): kopi 1@75000, ongkir 0, DP 20000 -> DIKIRIM
select lives_ok(
  $$
    insert into test_ids (key, id)
    select 'order_kirim', public.create_manual_order(
      jsonb_build_array(jsonb_build_object(
        'product_id', (select id from test_ids where key = 'prod_kopi'),
        'qty', 1, 'harga_satuan', 75000
      )),
      0, 20000, 'Rina 0029', '0812-2222-0002', null, null,
      array['TRANSFER']::text[], null
    )
  $$,
  'order_kirim dibuat'
);
select lives_ok($$ select public.confirm_order((select id from test_ids where key = 'order_kirim')) $$, 'confirm order_kirim');
select lives_ok($$ select public.record_payment((select id from test_ids where key = 'order_kirim'), 'DP', 20000::bigint, 'MANUAL', null) $$, 'DP order_kirim');
select lives_ok($$ select public.mark_ready((select id from test_ids where key = 'order_kirim')) $$, 'mark_ready order_kirim');
select lives_ok($$ select public.ship_order((select id from test_ids where key = 'order_kirim'), 'JNE', null) $$, 'ship order_kirim -> DIKIRIM');

-- order3 = P5 (gagal kirim): kopi 2@75000, dp 0 -> ship -> gagal_kirim
select lives_ok(
  $$
    insert into test_ids (key, id)
    select 'order_gagal', public.create_manual_order(
      jsonb_build_array(jsonb_build_object(
        'product_id', (select id from test_ids where key = 'prod_kopi'),
        'qty', 2, 'harga_satuan', 75000
      )),
      0, 0, 'Budi 0029', '0812-2222-0003', null, null,
      array['TRANSFER']::text[], null
    )
  $$,
  'order_gagal dibuat'
);
select lives_ok($$ select public.confirm_order((select id from test_ids where key = 'order_gagal')) $$, 'confirm order_gagal');
select lives_ok($$ select public.mark_ready((select id from test_ids where key = 'order_gagal')) $$, 'mark_ready order_gagal');
select lives_ok($$ select public.ship_order((select id from test_ids where key = 'order_gagal'), 'JNE', null) $$, 'ship order_gagal');
select lives_ok($$ select public.gagal_kirim((select id from test_ids where key = 'order_gagal')) $$, 'gagal_kirim order_gagal (BATAL + retur)');

-- order4 = P6 (BATAL pra-kirim): layanan 1@50000 -> confirm -> cancel_order
select lives_ok(
  $$
    insert into test_ids (key, id)
    select 'order_batal', public.create_manual_order(
      jsonb_build_array(jsonb_build_object(
        'product_id', (select id from test_ids where key = 'prod_layanan'),
        'qty', 1, 'harga_satuan', 50000
      )),
      0, 0, 'Cici 0029', '0812-2222-0004', null, null,
      array['TRANSFER']::text[], null
    )
  $$,
  'order_batal dibuat'
);
select lives_ok($$ select public.confirm_order((select id from test_ids where key = 'order_batal')) $$, 'confirm order_batal');
select lives_ok($$ select public.cancel_order((select id from test_ids where key = 'order_batal')) $$, 'cancel_order order_batal (BATAL pra-kirim)');

-- order5 = P9 (re-ship struktural): teh 2@60000 -> ship (KELUAR 2x@25000)
-- -> gagal_kirim (MASUK retur + reversi T2/T3) -> status dipaksa DIKIRIM
select lives_ok(
  $$
    insert into test_ids (key, id)
    select 'order_reship', public.create_manual_order(
      jsonb_build_array(jsonb_build_object(
        'product_id', (select id from test_ids where key = 'prod_teh'),
        'qty', 2, 'harga_satuan', 60000
      )),
      0, 0, 'Dewi 0029', '0812-2222-0005', null, null,
      array['TRANSFER']::text[], null
    )
  $$,
  'order_reship dibuat'
);
select lives_ok($$ select public.confirm_order((select id from test_ids where key = 'order_reship')) $$, 'confirm order_reship');
select lives_ok($$ select public.mark_ready((select id from test_ids where key = 'order_reship')) $$, 'mark_ready order_reship');
select lives_ok($$ select public.ship_order((select id from test_ids where key = 'order_reship'), 'JNE', null) $$, 'ship order_reship (KELUAR pertama)');
select lives_ok($$ select public.gagal_kirim((select id from test_ids where key = 'order_reship')) $$, 'gagal_kirim order_reship (retur)');

-- ============ Usaha B (lintas usaha P7) ============
set local request.jwt.claims =
  '{"sub":"b9000000-0000-0000-0000-000000000002","role":"authenticated"}';
select public.create_business('Usaha 0029 B', 'fashion', 'TRANSFER');
insert into test_ids select 'biz_b', id from public.businesses where owner_id = auth.uid();
reset role;

-- ============ Fixture superuser (test lokal, bukan jalur aplikasi) ============
-- P8: T2 order_kirim dipindah ke bulan lalu (tengah bulan -> aman lintas TZ WIB)
update public.journal_entries
set tanggal = date_trunc('month', now()) - interval '1 month'
where order_id = (select id from test_ids where key = 'order_kirim')
  and kejadian = 'T2';

-- ============ P1-P2: view ada + invoker + grants (pola 0027) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"a9000000-0000-0000-0000-000000000001","role":"authenticated"}';

select has_view(
  'public', 'v_laba_produk_bulan',
  'view v_laba_produk_bulan ada (0029)'
);
select is(
  (select exists (
    select 1 from pg_class c
    where c.relname = 'v_laba_produk_bulan'
      and 'security_invoker=true' = any(coalesce(c.reloptions, array[]::text[]))
  )),
  true,
  'v_laba_produk_bulan security_invoker = on'
);
select is(
  has_table_privilege('authenticated', 'public.v_laba_produk_bulan', 'SELECT'),
  true,
  'authenticated punya SELECT v_laba_produk_bulan'
);
select is(
  has_table_privilege('anon', 'public.v_laba_produk_bulan', 'SELECT'),
  false,
  'anon TIDAK punya SELECT v_laba_produk_bulan'
);
select is(
  has_table_privilege('service_role', 'public.v_laba_produk_bulan', 'SELECT'),
  true,
  'service_role punya SELECT v_laba_produk_bulan'
);

-- ============ Kolom eksak (6-13) ============
select has_column('public', 'v_laba_produk_bulan', 'business_id', 'kolom business_id');
select has_column('public', 'v_laba_produk_bulan', 'bulan', 'kolom bulan (YYYY-MM WIB)');
select has_column('public', 'v_laba_produk_bulan', 'product_id', 'kolom product_id');
select has_column('public', 'v_laba_produk_bulan', 'nama_produk', 'kolom nama_produk');
select has_column('public', 'v_laba_produk_bulan', 'qty', 'kolom qty');
select has_column('public', 'v_laba_produk_bulan', 'pendapatan', 'kolom pendapatan');
select has_column('public', 'v_laba_produk_bulan', 'hpp', 'kolom hpp');
select has_column('public', 'v_laba_produk_bulan', 'laba', 'kolom laba');

-- ============ P3+P4: order_selesai (campur produk + layanan) ============
select is(
  (select qty::bigint from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_kopi')
     and bulan = to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM')),
  2::bigint,
  'P3 kopi qty = 2'
);
select is(
  (select pendapatan::bigint from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_kopi')
     and bulan = to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM')),
  150000::bigint,
  'P3 kopi pendapatan = 150000 (2 x 75000; TANPA ongkir 15000)'
);
select is(
  (select hpp::bigint from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_kopi')
     and bulan = to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM')),
  60000::bigint,
  'P3 kopi hpp = 60000 (oi.qty 2 x harga_beli KELUAR 30000 — snapshot; satu-satunya KELUAR)'
);
select is(
  (select laba::bigint from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_kopi')
     and bulan = to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM')),
  90000::bigint,
  'P3 kopi laba = 90000'
);
select is(
  (select count(*)::int from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_kopi')
     and bulan = to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM')),
  1,
  'P5 kopi baris bulan sekarang = 1 (order_gagal BATAL TERSARING)'
);
select is(
  (select qty::bigint from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_layanan')
     and bulan = to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM')),
  1::bigint,
  'P4 layanan qty = 1'
);
select is(
  (select pendapatan::bigint from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_layanan')
     and bulan = to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM')),
  50000::bigint,
  'P4 layanan pendapatan = 50000'
);
select is(
  (select hpp::bigint from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_layanan')
     and bulan = to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM')),
  0::bigint,
  'P4 layanan hpp = 0 (tanpa movement — 0012)'
);
select is(
  (select laba::bigint from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_layanan')
     and bulan = to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM')),
  50000::bigint,
  'P4 layanan laba = 50000 (= pendapatan)'
);

-- ============ P8: order_kirim (bulan lalu) + kumulatif ============
select is(
  (select count(*)::int from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_kopi')),
  2,
  'P8 kopi = 2 baris (2 bulan: sekarang + lalu)'
);
select is(
  (select pendapatan::bigint from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_kopi')
     and bulan = to_char(
       (date_trunc('month', now()) - interval '1 month') at time zone 'Asia/Jakarta',
       'YYYY-MM')),
  75000::bigint,
  'P8 kopi bulan lalu pendapatan = 75000 (1 x 75000)'
);
select is(
  (select hpp::bigint from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_kopi')
     and bulan = to_char(
       (date_trunc('month', now()) - interval '1 month') at time zone 'Asia/Jakarta',
       'YYYY-MM')),
  30000::bigint,
  'P8 kopi bulan lalu hpp = 30000 (snapshot)'
);

-- ============ P5b: gagal-kirim dengan status dipaksa DIKIRIM TETAP tersaring ============
reset role;
update public.orders
set status = 'DIKIRIM'
where id = (select id from test_ids where key = 'order_gagal');

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"a9000000-0000-0000-0000-000000000001","role":"authenticated"}';

select is(
  (select count(*)::int from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_kopi')
     and bulan = to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM')),
  1,
  'P5b gagal-kirim dengan status DIKIRIM TETAP tersaring (guard movement retur-terakhir)'
);

reset role;
update public.orders
set status = 'BATAL'
where id = (select id from test_ids where key = 'order_gagal');

-- ============ P9b: order_reship (retur = movement terakhir) TETAP tersaring ============
update public.orders
set status = 'DIKIRIM'
where id = (select id from test_ids where key = 'order_reship');

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"a9000000-0000-0000-0000-000000000001","role":"authenticated"}';

select is(
  (select count(*)::int from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_teh')),
  0,
  'P9b re-ship tanpa KELUAR baru TETAP tersaring (retur = movement terakhir)'
);

-- ============ P9a: KELUAR kedua (order, produk) sama = 23505 (unique index) ============
reset role;
select throws_ok(
  $$
    insert into public.stock_movements (
      business_id, product_id, jenis, qty, harga_beli, alasan, order_id
    )
    values (
      (select id from test_ids where key = 'biz_a'),
      (select id from test_ids where key = 'prod_teh'),
      'KELUAR', -2, 35000, 'pengiriman ulang (simulasi re-ship test)',
      (select id from test_ids where key = 'order_reship')
    )
  $$,
  '23505',
  null,
  'P9a KELUAR kedua untuk (order, produk) sama DITOLAK unique index 0011:9 — HPP dobel mustahil struktural (N1)'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"a9000000-0000-0000-0000-000000000001","role":"authenticated"}';

-- ============ P6: BATAL pra-kirim TERSARING ============
select is(
  (select count(*)::int from public.v_laba_produk_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and product_id = (select id from test_ids where key = 'prod_layanan')),
  1,
  'P6 layanan = 1 baris saja (order_batal pra-kirim TERSARING)'
);

-- ============ P7: lintas usaha 0 (security_invoker + RLS) ============
set local request.jwt.claims =
  '{"sub":"b9000000-0000-0000-0000-000000000002","role":"authenticated"}';

select is(
  (select count(*)::int from public.v_laba_produk_bulan),
  0,
  'P7 owner B melihat 0 baris usaha A'
);

select * from finish();
rollback;
