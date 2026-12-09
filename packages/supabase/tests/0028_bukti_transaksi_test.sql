-- Test golden 0028: Bukti Transfer / Struk — bucket privat `bukti-transaksi`
-- + tabel `journal_bukti` (unik per entry, FK RESTRICT ke journal_entries)
-- + RLS owner + REVOKE anon/service_role + policy Storage 4 arah.
-- Kontrak: ACC GATE PREP Q1–Q5 (bucket BARU; path {business_id}/{entry_id}/{uuid};
-- limit 1 MB di config bucket; fixture gambar sintetis) + ACC GATE PLAN N1–N3.
-- JURNAL TIDAK TERSentuh: entri fixture dibuat via RPC existing
-- (catat_pengeluaran 0025 / catat_pemasukan 0026 — returns uuid = entry_id).
-- RED proof: `relation "journal_bukti" does not exist` (42P01) + bucket/policy
-- absen sebelum migrasi 0028.
begin;

create extension if not exists pgtap with schema extensions;

select plan(30);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);
grant select, insert on test_ids to authenticated, anon;

insert into auth.users (id, email)
values
  ('19191919-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'owner-bukti-a@test.local'),
  ('29292929-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'owner-bukti-b@test.local');

-- ============ Skema tabel (P1–P5) ============
select has_table('public', 'journal_bukti', 'tabel journal_bukti ada');

select is(
  (select relrowsecurity from pg_class where oid = 'public.journal_bukti'::regclass),
  true,
  'RLS aktif di journal_bukti'
);

select columns_are(
  'public', 'journal_bukti',
  array['id', 'business_id', 'entry_id', 'bukti_path', 'dibuat_pada'],
  'kolom journal_bukti eksak (id, business_id, entry_id, bukti_path, dibuat_pada)'
);

select fk_ok(
  'public', 'journal_bukti', 'entry_id',
  'public', 'journal_entries', 'id',
  'FK entry_id → journal_entries.id'
);

select col_is_unique('public', 'journal_bukti', 'entry_id', 'satu bukti per entri (unique entry_id)');

-- ============ Fixture: owner A membuat entri jurnal via RPC existing ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"19191919-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select public.create_business('Toko Bukti A', 'makanan', 'TRANSFER');

insert into test_ids
select 'biz_a', id from public.businesses where owner_id = auth.uid();

-- Entri T9 (pengeluaran kas) via RPC 0025 — returns uuid = entry_id.
insert into test_ids (key, id)
select 'entry_a1', public.catat_pengeluaran(
  '6-6010', 25000::bigint, 'KAS', '2026-12-09 10:00:00+07', 'Nota pasar uji bukti'
);

-- Entri T14 (pemasukan kas lain-lain) via RPC 0026 — returns uuid = entry_id.
insert into test_ids (key, id)
select 'entry_a2', public.catat_pemasukan(
  'LAIN_LAIN', 65000::bigint, 'KAS', '2026-12-09 11:00:00+07', 'Masuk kas uji bukti'
);

select is(
  (select count(*) from test_ids where key like 'entry_a%'),
  2::bigint,
  'dua entri jurnal dibuat via RPC existing (entry_id dari return RPC)'
);

-- ============ Owner A: lampir & baca buktinya (RLS owner) ============
select lives_ok(
  $$
    insert into public.journal_bukti (business_id, entry_id, bukti_path)
    values (
      (select id from test_ids where key = 'biz_a'),
      (select id from test_ids where key = 'entry_a1'),
      (select id::text from test_ids where key = 'biz_a') || '/' ||
      (select id::text from test_ids where key = 'entry_a1') || '/nota-a.png'
    )
  $$,
  'owner A bisa melampir bukti ke entri miliknya (path {b}/{entry}/{file})'
);

select lives_ok(
  $$
    insert into public.journal_bukti (business_id, entry_id, bukti_path)
    values (
      (select id from test_ids where key = 'biz_a'),
      (select id from test_ids where key = 'entry_a2'),
      (select id::text from test_ids where key = 'biz_a') || '/' ||
      (select id::text from test_ids where key = 'entry_a2') || '/bukti-transfer-a.png'
    )
  $$,
  'owner A bisa melampir bukti ke entri kedua'
);

select is(
  (select count(*) from public.journal_bukti),
  2::bigint,
  'owner A melihat 2 bukti miliknya'
);

-- ============ CHECK path (ACC Q3a): folder wajib {business_id}/{entry_id} ============
select throws_ok(
  $$
    insert into public.journal_bukti (business_id, entry_id, bukti_path)
    values (
      (select id from test_ids where key = 'biz_a'),
      (select id from test_ids where key = 'entry_a1'),
      (select id::text from test_ids where key = 'biz_a') || '/salah-folder/x.png'
    )
  $$,
  '23514',
  null,
  'path folder kedua bukan entry_id ditolak (CHECK bukti_path_pemilik)'
);

-- ============ FK RESTRICT deklaratif + klien tidak bisa menghapus jurnal ============
select is(
  (
    select confdeltype from pg_constraint
    where conrelid = 'public.journal_bukti'::regclass and contype = 'f'
      and conname like '%entry_id%'
  ),
  'r',
  'FK entry_id ON DELETE RESTRICT (RESTRICT di katalog constraint)'
);

-- Journal immutable (HARD-RULES #1): klien TIDAK punya grant DELETE —
-- entry ber-bukti maupun tidak, hapus dari klien SELALU ditolak 42501.
select throws_ok(
  $$
    delete from public.journal_entries
    where id = (select id from test_ids where key = 'entry_a1')
  $$,
  '42501',
  null,
  'klien tidak bisa menghapus entri jurnal ber-bukti (immutable — tanpa grant DELETE)'
);

-- ============ Owner B: negatif lintas usaha (P6/P12) ============
set local request.jwt.claims =
  '{"sub":"29292929-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';

select public.create_business('Toko Bukti B', 'makanan', 'TRANSFER');

insert into test_ids
select 'biz_b', id from public.businesses where owner_id = auth.uid();

select is(
  (select count(*) from public.journal_bukti),
  0::bigint,
  'usaha B tidak melihat bukti usaha A (0 baris)'
);

select throws_ok(
  $$
    insert into public.journal_bukti (business_id, entry_id, bukti_path)
    values (
      (select id from test_ids where key = 'biz_a'),
      (select id from test_ids where key = 'entry_a1'),
      (select id::text from test_ids where key = 'biz_b') || '/x.png'
    )
  $$,
  '42501',
  null,
  'usaha B tidak bisa menargetkan baris bukti usaha A (RLS with check)'
);

-- ============ Hapus lampiran TIDAK menghapus jurnal (immutable utuh) ============
set local request.jwt.claims =
  '{"sub":"19191919-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select lives_ok(
  $$
    delete from public.journal_bukti
    where entry_id = (select id from test_ids where key = 'entry_a2')
  $$,
  'owner A bisa menghapus lampiran bukti (lampiran mutable)'
);

select is(
  (
    select count(*) from public.journal_entries
    where id = (select id from test_ids where key = 'entry_a2')
  ),
  1::bigint,
  'entri jurnal tetap ada setelah lampiran dihapus (jurnal immutable)'
);

-- ============ Anon & service_role ditolak pada tabel (#74) ============
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  'select * from public.journal_bukti',
  '42501',
  null,
  'anon SELECT journal_bukti ditolak (42501)'
);

select throws_ok(
  $$
    insert into public.journal_bukti (business_id, entry_id, bukti_path)
    values ('00000000-0000-0000-0000-000000000000',
            '00000000-0000-0000-0000-000000000001', 'x/y.png')
  $$,
  '42501',
  null,
  'anon INSERT journal_bukti ditolak'
);

set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';

select throws_ok(
  'select * from public.journal_bukti',
  '42501',
  null,
  'service_role SELECT journal_bukti ditolak (lampiran seller-only)'
);

-- ============ Grants (pola 0019:60) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"19191919-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select ok(
  has_table_privilege('authenticated', 'public.journal_bukti', 'SELECT') and
  has_table_privilege('authenticated', 'public.journal_bukti', 'INSERT') and
  has_table_privilege('authenticated', 'public.journal_bukti', 'UPDATE') and
  has_table_privilege('authenticated', 'public.journal_bukti', 'DELETE'),
  'authenticated punya 4 hak akses journal_bukti'
);

select is(
  has_table_privilege('anon', 'public.journal_bukti', 'SELECT'),
  false,
  'anon TIDAK punya grant SELECT journal_bukti (REVOKE eksplisit #74)'
);

-- ============ Bucket Storage (ACC Q3b + pola 0019) ============
reset role;

select is(
  (select public from storage.buckets where id = 'bukti-transaksi'),
  false,
  'bucket bukti-transaksi privat (public=false)'
);

select is(
  (select file_size_limit from storage.buckets where id = 'bukti-transaksi'),
  1048576::bigint,
  'bucket membatasi ukuran file 1 MB (config bucket — bukan hanya klien)'
);

select ok(
  (
    select allowed_mime_types from storage.buckets where id = 'bukti-transaksi'
  ) @> array['image/jpeg', 'image/png', 'image/webp']::text[],
  'bucket hanya menerima image/jpeg, image/png & image/webp'
);

select is(
  (
    select count(*) from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname like 'bukti_transaksi%'
  ),
  4::bigint,
  'empat policy owner (insert/select/update/delete) di storage.objects'
);

-- ============ Storage RLS: anon & prefix salah ditolak (ACC Q3a) ============
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$
    insert into storage.objects (bucket_id, name)
    values ('bukti-transaksi', 'anon/x.png')
  $$,
  '42501',
  null,
  'anon tidak bisa INSERT ke bucket bukti-transaksi'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"19191919-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select throws_ok(
  $$
    insert into storage.objects (bucket_id, name, owner)
    values (
      'bukti-transaksi',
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
      'bukti-transaksi',
      (select id::text from test_ids where key = 'biz_a') || '/nota/a.png',
      auth.uid()
    )
  $$,
  'owner bisa menulis path business_id miliknya'
);

select is(
  (select count(*) from storage.objects where bucket_id = 'bukti-transaksi'),
  1::bigint,
  'owner melihat objek bukti miliknya'
);

set local role anon;
set local request.jwt.claims = '{}';

select is(
  (select count(*) from storage.objects where bucket_id = 'bukti-transaksi'),
  0::bigint,
  'anon tidak melihat objek bukti (0 baris)'
);

select * from finish();
rollback;
