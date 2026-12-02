-- Test golden 0021: katalog publik M9 Fase 1 — RPC get_public_catalog(p_slug)
-- SECURITY DEFINER (pin search_path) + grant/revoke + guard filter di dalam fungsi
-- + bentuk {toko, produk[]} + TANPA HPP/stok_min/alias/angka stok + chip stok
-- + varian = LABEL saja + 404 parity (slug salah / katalog_aktif=false / slug null).
-- Kontrak: plans/W4-SLICE-B-KATALOG.md (P1–P10; ACC PREP 2 Des 2026 butir Q2).
-- RED proof: fungsi belum ada → 42883 saat dipanggil (lihat docs/evidence/katalog/
-- red-pgtap.txt). Semua assert diturunkan dari docs/ (Blueprint §7.1 blok 01–02,
-- M9 doc, rules/00 §14, DATA-MODEL, API-CONTRACTS §F) — bukan dari implementasi.
begin;

create extension if not exists pgtap with schema extensions;

select plan(33);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);
grant select, insert on test_ids to authenticated, anon;

insert into auth.users (id, email)
values
  ('50505050-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'owner-katalog-a@test.local'),
  ('60606060-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'owner-katalog-b@test.local');

-- ============ Fixture: 2 usaha (A katalog uji, B lintas usaha) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"50505050-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';
select public.create_business('Toko Katalog Uji', 'makanan', 'TRANSFER');
insert into test_ids
select 'biz_a', id from public.businesses where owner_id = auth.uid();

set local request.jwt.claims =
  '{"sub":"60606060-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';
select public.create_business('Toko Katalog B', 'makanan', 'TRANSFER');
insert into test_ids
select 'biz_b', id from public.businesses where owner_id = auth.uid();

reset role;

-- Profil toko A lengkap (kelola via superuser; UI seller memakai RLS owner).
insert into public.store_profiles
  (business_id, nama_toko, slug, katalog_aktif, logo_path, deskripsi_singkat,
   kontak, alamat_singkat)
select id, 'Dapur Katalog Uji', 'katalog-uji', true,
       'biz-a/logo.webp', 'Sambal rumahan tanpa pengawet',
       '6281234567890', 'Jakarta Selatan'
from public.businesses where id = (select id from test_ids where key = 'biz_a');

insert into public.store_profiles (business_id, nama_toko, slug, katalog_aktif)
select id, 'Toko Katalog B', 'katalog-uji-b', true
from public.businesses where id = (select id from test_ids where key = 'biz_b');

-- Produk A — tampil + promo + kategori + foto (Tersedia: saldo 10 > stok_min 5).
insert into public.products
  (id, business_id, nama, harga_jual, harga_promo, foto_paths, deskripsi_singkat,
   kategori, tampil_katalog, stok_min, aktif)
select 'a0000000-0000-4000-8000-000000000001', id, 'Sambal Cumi', 45000, 40000,
       array['biz-a/produk/cumi.webp'], 'Potongan cumi melimpah', 'Sambal', true, 5, true
from public.businesses where id = (select id from test_ids where key = 'biz_a');
insert into test_ids values ('produk_a', 'a0000000-0000-4000-8000-000000000001');

-- Produk B — aktif TAPI tampil_katalog=false (tidak boleh muncul).
insert into public.products
  (id, business_id, nama, harga_jual, tampil_katalog, aktif)
select 'a0000000-0000-4000-8000-000000000002', id, 'Sambal Tersembunyi', 30000,
       false, true
from public.businesses where id = (select id from test_ids where key = 'biz_a');

-- Produk C — tampil_katalog=true TAPI aktif=false (tidak boleh muncul).
insert into public.products
  (id, business_id, nama, harga_jual, tampil_katalog, aktif)
select 'a0000000-0000-4000-8000-000000000003', id, 'Sambal Nonaktif', 35000,
       true, false
from public.businesses where id = (select id from test_ids where key = 'biz_a');

-- Produk D — tampil, TANPA movement (status stok harus null / tanpa chip).
insert into public.products
  (id, business_id, nama, harga_jual, tampil_katalog, stok_min, aktif)
select 'a0000000-0000-4000-8000-000000000004', id, 'Abon Sapi', 60000, true, 5, true
from public.businesses where id = (select id from test_ids where key = 'biz_a');

-- Produk E — tampil, saldo 5 ≤ stok_min 10 (Menipis).
insert into public.products
  (id, business_id, nama, harga_jual, tampil_katalog, stok_min, aktif)
select 'a0000000-0000-4000-8000-000000000005', id, 'Sambal Roa', 55000, true, 10, true
from public.businesses where id = (select id from test_ids where key = 'biz_a');

-- Produk F — tampil, saldo 0 (Habis): MASUK 5 + KELUAR -5.
insert into public.products
  (id, business_id, nama, harga_jual, tampil_katalog, stok_min, aktif)
select 'a0000000-0000-4000-8000-000000000006', id, 'Sambal Bawang', 40000, true, 0, true
from public.businesses where id = (select id from test_ids where key = 'biz_a');

-- Produk G milik usaha B — tidak boleh bocor ke katalog A.
insert into public.products
  (id, business_id, nama, harga_jual, tampil_katalog, aktif)
select 'b0000000-0000-4000-8000-000000000001', id, 'Produk Usaha Lain', 99000, true, true
from public.businesses where id = (select id from test_ids where key = 'biz_b');

-- Varian A: 'Pedas' aktif (label), 'Manis' nonaktif (harus gugur).
insert into public.product_variants (business_id, product_id, nama, selisih_harga, aktif)
select id, 'a0000000-0000-4000-8000-000000000001', 'Pedas', 2000, true
from public.businesses where id = (select id from test_ids where key = 'biz_a');
insert into public.product_variants (business_id, product_id, nama, selisih_harga, aktif)
select id, 'a0000000-0000-4000-8000-000000000001', 'Manis', 0, false
from public.businesses where id = (select id from test_ids where key = 'biz_a');

-- Alias internal A — tidak boleh muncul di respons publik.
insert into public.product_aliases (business_id, product_id, alias)
select id, 'a0000000-0000-4000-8000-000000000001', 'sambal juara'
from public.businesses where id = (select id from test_ids where key = 'biz_a');

-- Pergerakan stok.
insert into public.stock_movements (business_id, product_id, jenis, qty, alasan)
select id, 'a0000000-0000-4000-8000-000000000001', 'MASUK', 10, 'stok awal'
from public.businesses where id = (select id from test_ids where key = 'biz_a');
insert into public.stock_movements (business_id, product_id, jenis, qty, alasan)
select id, 'a0000000-0000-4000-8000-000000000005', 'MASUK', 5, 'stok awal'
from public.businesses where id = (select id from test_ids where key = 'biz_a');
insert into public.stock_movements (business_id, product_id, jenis, qty, alasan)
select id, 'a0000000-0000-4000-8000-000000000006', 'MASUK', 5, 'stok awal'
from public.businesses where id = (select id from test_ids where key = 'biz_a');
insert into public.stock_movements (business_id, product_id, jenis, qty, alasan)
select id, 'a0000000-0000-4000-8000-000000000006', 'KELUAR', -5, 'kirim pesanan'
from public.businesses where id = (select id from test_ids where key = 'biz_a');

-- ============ P1: fungsi ada & konfigurasi aman (pola 0019:69-86) ============
select ok(
  to_regprocedure('public.get_public_catalog(text)') is not null,
  'get_public_catalog(text) ada (P1a)'
);

select ok(
  (
    select prosecdef
    from pg_proc
    where oid = to_regprocedure('public.get_public_catalog(text)')
  ),
  'fungsi SECURITY DEFINER (P1b)'
);

select ok(
  (
    select coalesce(proconfig::text, '') like '%search_path=public%'
    from pg_proc
    where oid = to_regprocedure('public.get_public_catalog(text)')
  ),
  'search_path dipin ke public (P1c)'
);

-- ============ P2: grant/revoke EXECUTE eksplisit (pola 0019:84-86) ============
select ok(
  has_function_privilege('anon', 'public.get_public_catalog(text)', 'EXECUTE'),
  'anon boleh EXECUTE (jalur buyer) (P2a)'
);
select ok(
  has_function_privilege(
    'authenticated', 'public.get_public_catalog(text)', 'EXECUTE'
  ),
  'authenticated boleh EXECUTE (P2b)'
);
select ok(
  not has_function_privilege('public', 'public.get_public_catalog(text)', 'EXECUTE'),
  'public (semua) TIDAK boleh EXECUTE (P2c)'
);
select ok(
  not has_function_privilege(
    'service_role', 'public.get_public_catalog(text)', 'EXECUTE'
  ),
  'service_role TIDAK boleh EXECUTE (P2d)'
);

-- ============ P3: least privilege tabel — RPC satu-satunya pintu ============
select ok(not has_table_privilege('anon', 'public.products', 'SELECT'),
  'anon tanpa SELECT products (P3a)');
select ok(not has_table_privilege('anon', 'public.product_variants', 'SELECT'),
  'anon tanpa SELECT product_variants (P3b)');
select ok(not has_table_privilege('anon', 'public.product_aliases', 'SELECT'),
  'anon tanpa SELECT product_aliases (P3c)');
select ok(not has_table_privilege('anon', 'public.store_profiles', 'SELECT'),
  'anon tanpa SELECT store_profiles (P3d)');

-- ============ P4: happy path — blok 01 + 02 (Blueprint §7.1:330-333) ============
select is(
  public.get_public_catalog('katalog-uji') -> 'toko',
  jsonb_build_object(
    'nama_toko', 'Dapur Katalog Uji',
    'logo_path', 'biz-a/logo.webp',
    'deskripsi_singkat', 'Sambal rumahan tanpa pengawet',
    'kontak', '6281234567890',
    'alamat_singkat', 'Jakarta Selatan',
    'slug', 'katalog-uji'
  ),
  'toko = blok 01 Blueprint (P4a)'
);

select is(
  jsonb_array_length(public.get_public_catalog('katalog-uji') -> 'produk'),
  4,
  'hanya produk aktif+tampil_katalog: 4 dari 6 (B tersembunyi, C nonaktif) (P4b)'
);

select ok(
  not exists (
    select 1
    from jsonb_array_elements(public.get_public_catalog('katalog-uji') -> 'produk') p
    where p ->> 'nama' in ('Sambal Tersembunyi', 'Sambal Nonaktif', 'Produk Usaha Lain')
  ),
  'produk tersembunyi/nonaktif/usaha lain tidak bocor (P4c)'
);

-- ============ P5: 404 parity (Blueprint §7.1:346 + M9 doc) ============
select ok(
  public.get_public_catalog('slug-tidak-ada') is null,
  'slug salah → NULL (P5a)'
);
select ok(
  public.get_public_catalog(null) is null,
  'slug null → NULL (P5b)'
);

reset role;
update public.store_profiles
set katalog_aktif = false
where business_id = (select id from test_ids where key = 'biz_a');
select ok(
  public.get_public_catalog('katalog-uji') is null,
  'katalog_aktif=false → NULL (P5c)'
);
update public.store_profiles
set katalog_aktif = true
where business_id = (select id from test_ids where key = 'biz_a');

-- ============ P6: TANPA HPP/stok_min/alias/angka stok (rules/00 §14) ============
select ok(
  not exists (
    select 1
    from jsonb_array_elements(public.get_public_catalog('katalog-uji') -> 'produk') p
    where p ? 'hpp_rata_rata' or p ? 'hpp' or p ? 'alias'
  ),
  'payload tanpa kunci HPP/alias (P6a)'
);
select ok(
  not exists (
    select 1
    from jsonb_array_elements(public.get_public_catalog('katalog-uji') -> 'produk') p
    where p ? 'stok_min' or p ? 'saldo' or p ? 'qty'
  ),
  'payload tanpa stok_min/saldo/qty (P6b)'
);
select ok(
  (public.get_public_catalog('katalog-uji')::text not like '%sambal juara%'),
  'nilai alias internal tidak muncul di payload (P6c)'
);

-- ============ P7: chip stok dari saldo MASUK−KELUAR (M9 doc) ============
with p as (
  select x
  from jsonb_array_elements(public.get_public_catalog('katalog-uji') -> 'produk') x
)
select is(
  (select x ->> 'status_stok' from p where x ->> 'nama' = 'Sambal Cumi'),
  'Tersedia',
  'saldo 10 > stok_min 5 → Tersedia (P7a)'
);
with p as (
  select x
  from jsonb_array_elements(public.get_public_catalog('katalog-uji') -> 'produk') x
)
select is(
  (select x ->> 'status_stok' from p where x ->> 'nama' = 'Abon Sapi'),
  null::text,
  'tanpa movement → tanpa chip (P7b)'
);
with p as (
  select x
  from jsonb_array_elements(public.get_public_catalog('katalog-uji') -> 'produk') x
)
select is(
  (select x ->> 'status_stok' from p where x ->> 'nama' = 'Sambal Roa'),
  'Menipis',
  'saldo 5 ≤ stok_min 10 → Menipis (P7c)'
);
with p as (
  select x
  from jsonb_array_elements(public.get_public_catalog('katalog-uji') -> 'produk') x
)
select is(
  (select x ->> 'status_stok' from p where x ->> 'nama' = 'Sambal Bawang'),
  'Habis',
  'saldo 0 → Habis (P7d)'
);

-- ============ P8: varian = LABEL saja (ACC Q2.1) ============
with p as (
  select x
  from jsonb_array_elements(public.get_public_catalog('katalog-uji') -> 'produk') x
)
select is(
  (select x -> 'varian' from p where x ->> 'nama' = 'Sambal Cumi'),
  '["Pedas"]'::jsonb,
  'varian = label aktif saja; nonaktif gugur (P8a)'
);
with p as (
  select x
  from jsonb_array_elements(public.get_public_catalog('katalog-uji') -> 'produk') x
)
select ok(
  (select x -> 'varian' from p where x ->> 'nama' = 'Abon Sapi') = '[]'::jsonb,
  'produk tanpa varian → array kosong (bukan null) (P8b)'
);

-- ============ P9: harga + promo (Blueprint blok 02) ============
with p as (
  select x
  from jsonb_array_elements(public.get_public_catalog('katalog-uji') -> 'produk') x
)
select is(
  (select (x ->> 'harga_jual')::bigint from p where x ->> 'nama' = 'Sambal Cumi'),
  45000::bigint,
  'harga_jual benar (P9a)'
);
with p as (
  select x
  from jsonb_array_elements(public.get_public_catalog('katalog-uji') -> 'produk') x
)
select is(
  (select (x ->> 'harga_promo')::bigint from p where x ->> 'nama' = 'Sambal Cumi'),
  40000::bigint,
  'harga_promo benar (P9b)'
);
select throws_ok(
  $$
    insert into public.products
      (business_id, nama, harga_jual, harga_promo, aktif)
    select id, 'Promo Di Atas Harga', 10000, 20000, true
    from public.businesses
    where id = (select id from test_ids where key = 'biz_a')
  $$,
  '23514',
  null,
  'promo > harga_jual ditolak CHECK 0002 (P9c)'
);

-- ============ P10: RLS owner tetap utuh (DATA-MODEL + 0017) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"50505050-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select lives_ok(
  $$
    update public.store_profiles
    set slug = 'katalog-uji-2'
    where business_id = (select id from test_ids where key = 'biz_a')
  $$,
  'owner boleh ubah slug (P10a)'
);
select lives_ok(
  $$
    update public.store_profiles
    set katalog_aktif = false
    where business_id = (select id from test_ids where key = 'biz_a')
  $$,
  'owner boleh matikan katalog (P10b)'
);

-- Lintas usaha: owner B mengubah profil A → 0 baris (RLS) — cek sebagai superuser.
set local request.jwt.claims =
  '{"sub":"60606060-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';
update public.store_profiles
set slug = 'hacked'
where business_id = (select id from test_ids where key = 'biz_a');

reset role;
select is(
  (select slug from public.store_profiles
   where business_id = (select id from test_ids where key = 'biz_a')),
  'katalog-uji-2',
  'lintas usaha: slug tidak berubah (P10c)'
);

-- Kembalikan state agar assert sebelumnya tetap valid bila dijalankan ulang.
update public.store_profiles
set slug = 'katalog-uji', katalog_aktif = true
where business_id = (select id from test_ids where key = 'biz_a');

select throws_ok(
  $$
    update public.store_profiles
    set slug = 'Slug Tidak Valid!'
    where business_id = (select id from test_ids where key = 'biz_a')
  $$,
  '23514',
  null,
  'slug bentuk invalid ditolak CHECK 0017 (P10d)'
);

select * from finish();

rollback;
