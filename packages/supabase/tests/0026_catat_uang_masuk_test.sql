-- Test golden 0026: catat_pemasukan (T13/T14) + akun 4-4030 + v_pnl_bulan + jalur pelunasan.
-- Kontrak: plans/W4-0026-UANG-MASUK.md (matrix §5; ACC GATE PREP 5 ruling +
-- GATE PLAN N1-N4) + rules/01 §4/§5 + HARD-RULES #1/#4 + LESSONS #76/#112.
-- RED proof (pra-migrasi): akun `42703`/count 19 + catat_pemasukan `42883`
-- + CHECK tanpa T13/T14 + def post_journal tanpa T14 + v_pnl_bulan def lama.
-- Regresi penuh: 25 file suite lama tetap hijau (Files=26).
begin;

create extension if not exists pgtap with schema extensions;

select plan(37);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);
grant select, insert on test_ids to authenticated, anon, service_role;

insert into auth.users (id, email)
values
  ('e1000000-0000-0000-0000-000000000001', 'owner-0026-a@test.local'),
  ('e2000000-0000-0000-0000-000000000002', 'owner-0026-b@test.local');

-- ============ Fixture: usaha A (uji), usaha B (lintas) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select public.create_business('Usaha 0026 A', 'makanan', 'TRANSFER');
insert into test_ids select 'biz_a', id from public.businesses where owner_id = auth.uid();

set local request.jwt.claims =
  '{"sub":"e2000000-0000-0000-0000-000000000002","role":"authenticated"}';
select public.create_business('Usaha 0026 B', 'fashion', 'TRANSFER');
insert into test_ids select 'biz_b', id from public.businesses where owner_id = auth.uid();
reset role;

-- ============ #1-#3: seed COA 20 (N1 — create_business lewat 0026) ============
select is(
  (select count(*)::bigint from public.accounts
   where business_id = (select id from test_ids where key = 'biz_a')),
  20::bigint,
  'usaha baru (A) ter-seed 20 akun COA (19 lama + 4-4030)'
);
select is(
  (select tipe || '|' || nama from public.accounts
   where business_id = (select id from test_ids where key = 'biz_a')
     and kode = '4-4030'),
  'PENDAPATAN|Pendapatan lain-lain',
  'akun 4-4030 ada di usaha baru (nama + tipe eksak)'
);
select is(
  (select count(*)::bigint from public.accounts
   where business_id = (select id from test_ids where key = 'biz_b')),
  20::bigint,
  'usaha baru (B) juga ter-seed 20 akun COA'
);

-- ============ #4-#5: CHECK kejadian +T13/T14; T0 tetap ditolak ============
select is(
  (select count(*)::int
   from pg_constraint c
   where c.conrelid = 'public.journal_entries'::regclass
     and c.contype = 'c'
     and pg_get_constraintdef(c.oid) like '%kejadian%'
     and pg_get_constraintdef(c.oid) like '%''T13''%'
     and pg_get_constraintdef(c.oid) like '%''T14''%'),
  1,
  'CHECK kejadian memuat T13 & T14'
);
select throws_ok(
  $$ insert into public.journal_entries (business_id, kejadian, tanggal)
     values ((select id from test_ids where key = 'biz_a'), 'T0', now()) $$,
  '23514', null,
  'kejadian T0 tetap ditolak CHECK (posisi jurnal konsep)'
);

-- ============ #6-#8: post_journal whitelist + signature 0037 tetap ============
select is(
  (select pg_get_functiondef(
     'public.post_journal(uuid,text,timestamptz,uuid,uuid,jsonb,text,uuid)'::regprocedure)
     like '%''T14''%'),
  true,
  'whitelist post_journal memuat T14'
);
select is(
  (select pg_get_functiondef(
     'public.post_journal(uuid,text,timestamptz,uuid,uuid,jsonb,text,uuid)'::regprocedure)
     like '%''T13''%'),
  true,
  'whitelist post_journal memuat T13'
);
select has_function(
  'public', 'post_journal',
  array['uuid', 'text', 'timestamp with time zone', 'uuid', 'uuid', 'jsonb', 'text', 'uuid'],
  'post_journal 8-arg (signature 0037) tersedia'
);

-- ============ #9-#14: catat_pemasukan ada + atribut + grants (K2) ============
select has_function(
  'public', 'catat_pemasukan',
  array['text', 'bigint', 'text', 'timestamp with time zone', 'text'],
  'catat_pemasukan 5-arg ada'
);
select is(
  (select pg_get_functiondef(
     'public.catat_pemasukan(text,bigint,text,timestamptz,text)'::regprocedure)
     like '%SET search_path TO ''public''%'),
  true,
  'search_path catat_pemasukan ter-pin (N1 #112)'
);
select ok(
  (select prosecdef
   from pg_proc
   where oid = 'public.catat_pemasukan(text,bigint,text,timestamptz,text)'::regprocedure),
  'catat_pemasukan SECURITY DEFINER'
);
select is(
  has_function_privilege(
    'authenticated',
    'public.catat_pemasukan(text,bigint,text,timestamptz,text)',
    'EXECUTE'),
  true,
  'authenticated punya EXECUTE catat_pemasukan'
);
select is(
  has_function_privilege(
    'anon',
    'public.catat_pemasukan(text,bigint,text,timestamptz,text)',
    'EXECUTE'),
  false,
  'anon TIDAK punya EXECUTE catat_pemasukan (K2)'
);
select is(
  has_function_privilege(
    'service_role',
    'public.catat_pemasukan(text,bigint,text,timestamptz,text)',
    'EXECUTE'),
  false,
  'service_role TIDAK punya EXECUTE catat_pemasukan (K2)'
);

-- ============ #15-#22: T14/T13 seimbang per kategori + v_pnl_bulan ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}';

insert into test_ids select 'entry_tunai',
  public.catat_pemasukan('PENJUALAN_TUNAI', 50000::bigint, 'KAS', now(), 'Penjualan gerai hari ini');

insert into test_ids select 'entry_lain',
  public.catat_pemasukan('LAIN_LAIN', 70000::bigint, 'BANK', now(), 'Donasi acara komunitas');

insert into test_ids select 'entry_modal',
  public.catat_pemasukan('TAMBAH_MODAL', 100000::bigint, 'KAS', now());

select is(
  (select kejadian from public.journal_entries
   where id = (select id from test_ids where key = 'entry_tunai')),
  'T14',
  'PENJUALAN_TUNAI -> kejadian T14'
);
select is(
  (select string_agg(a.kode || '|' || jl.debit || '|' || jl.kredit, ',' order by a.kode)
   from public.journal_lines jl
   join public.accounts a on a.id = jl.account_id
   where jl.entry_id = (select id from test_ids where key = 'entry_tunai')),
  '1-1010|50000|0,4-4010|0|50000',
  'T14 Penjualan Tunai: debit Kas = kredit 4-4010 (seimbang, keterangan tersimpan)'
);
select is(
  (select string_agg(a.kode || '|' || jl.debit || '|' || jl.kredit, ',' order by a.kode)
   from public.journal_lines jl
   join public.accounts a on a.id = jl.account_id
   where jl.entry_id = (select id from test_ids where key = 'entry_lain')),
  '1-1020|70000|0,4-4030|0|70000',
  'T14 Lain-lain: debit Bank = kredit 4-4030 (akun baru)'
);
select is(
  (select kejadian from public.journal_entries
   where id = (select id from test_ids where key = 'entry_modal')),
  'T13',
  'TAMBAH_MODAL -> kejadian T13'
);
select is(
  (select string_agg(a.kode || '|' || jl.debit || '|' || jl.kredit, ',' order by a.kode)
   from public.journal_lines jl
   join public.accounts a on a.id = jl.account_id
   where jl.entry_id = (select id from test_ids where key = 'entry_modal')),
  '1-1010|100000|0,3-3010|0|100000',
  'T13 Tambah Modal: debit Kas = kredit 3-3010 (ekuitas)'
);
select is(
  (select pendapatan::bigint from public.v_pnl_bulan
   where business_id = (select id from test_ids where key = 'biz_a')
     and bulan = date_trunc('month', now())::date),
  120000::bigint,
  'v_pnl_bulan pendapatan = 50000 (T14 tunai) + 70000 (T14 lain-lain); T13 TIDAK terhitung pendapatan'
);

-- ============ #23-#26: guard input (22023) ============
select throws_ok(
  $$ select public.catat_pemasukan('PENJUALAN_TUNAI', 0::bigint, 'KAS', now()) $$,
  '22023', 'JUMLAH_TIDAK_VALID',
  'jumlah 0 ditolak (JUMLAH_TIDAK_VALID)'
);
select throws_ok(
  $$ select public.catat_pemasukan('MODAL_LUAAR', 1000::bigint, 'KAS', now()) $$,
  '22023', 'KATEGORI_TIDAK_VALID',
  'kategori di luar whitelist ditolak (KATEGORI_TIDAK_VALID)'
);
select throws_ok(
  $$ select public.catat_pemasukan('PENJUALAN_TUNAI', 1000::bigint, 'EWALLET', now()) $$,
  '22023', 'SUMBER_TIDAK_VALID',
  'sumber di luar KAS/BANK ditolak (SUMBER_TIDAK_VALID)'
);
select throws_ok(
  $$ select public.catat_pemasukan('PENJUALAN_TUNAI', 1000::bigint, 'KAS', now(), repeat('a', 201)) $$,
  '22023', 'KETERANGAN_TIDAK_VALID',
  'keterangan >200 ditolak (KETERANGAN_TIDAK_VALID)'
);

-- ============ #27-#28: keterangan trim/null + tanggal lampau (#76 trailing) ============
insert into test_ids select 'entry_trim',
  public.catat_pemasukan('PENJUALAN_TUNAI', 10000::bigint, 'KAS', now(), '   ');
select is(
  (select keterangan from public.journal_entries
   where id = (select id from test_ids where key = 'entry_trim')),
  null::text,
  'keterangan hanya-spasi -> null'
);
insert into test_ids select 'entry_lampau',
  public.catat_pemasukan(
    'PENJUALAN_TUNAI', 30000::bigint, 'KAS',
    '2026-10-05 12:00:00+07'::timestamptz, 'Setoran tanggal lampau'
  );
select is(
  (select keterangan from public.journal_entries
   where id = (select id from test_ids where key = 'entry_lampau')),
  'Setoran tanggal lampau',
  'tanggal lampau diterima (p_tanggal bebas) + keterangan tersimpan'
);

-- ============ #29: reversi T14 salin keterangan (0025 tetap) ============
-- post_journal = INTERNAL (REVOKE authenticated) -> blok ini role postgres.
reset role;
insert into test_ids select 'entry_okt',
  public.post_journal(
    (select id from test_ids where key = 'biz_a'), 'T14',
    '2026-09-20 12:00:00+07'::timestamptz, null, null,
    jsonb_build_array(
      jsonb_build_object('account_kode', '1-1010', 'debit', 500, 'kredit', 0),
      jsonb_build_object('account_kode', '4-4030', 'debit', 0, 'kredit', 500)
    ),
    'Setoran September salah'
  );
insert into test_ids select 'entry_okt_rev',
  public.post_journal(
    (select id from test_ids where key = 'biz_a'), 'T14',
    '2026-09-20 12:00:00+07'::timestamptz, null,
    (select id from test_ids where key = 'entry_okt'),
    jsonb_build_array(
      jsonb_build_object('account_kode', '4-4030', 'debit', 500, 'kredit', 0),
      jsonb_build_object('account_kode', '1-1010', 'debit', 0, 'kredit', 500)
    )
  );
select is(
  (select keterangan from public.journal_entries
   where id = (select id from test_ids where key = 'entry_okt_rev')),
  'Setoran September salah',
  'reversi T14 tanpa keterangan -> menyalin keterangan asli (0025 Q1b)'
);

-- ============ #30-#31: RLS lintas usaha ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"e2000000-0000-0000-0000-000000000002","role":"authenticated"}';
select is(
  (select count(*)::int from public.journal_entries
   where id = (select id from test_ids where key = 'entry_tunai')),
  0,
  'RLS: usaha B tidak melihat entri T14 usaha A'
);
select is(
  (select count(*)::int from public.accounts
   where business_id = (select id from test_ids where key = 'biz_a')),
  0,
  'RLS: usaha B tidak melihat akun (termasuk 4-4030) usaha A'
);

-- ============ #32-#33: tabel jurnal TETAP immutable ============
reset role;
select ok(
  not has_table_privilege('authenticated', 'public.journal_entries', 'UPDATE'),
  'authenticated TIDAK punya UPDATE journal_entries (immutable)'
);
select ok(
  not has_table_privilege('authenticated', 'public.journal_entries', 'DELETE'),
  'authenticated TIDAK punya DELETE journal_entries (immutable)'
);

-- ============ #34-#43: jalur pemilih pelunasan (ruling Q1.4) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}';
insert into test_ids select 'prod26',
  public.create_product(
    (select id from test_ids where key = 'biz_a'),
    'Produk 0026', 50000::bigint, 0, '{}'::text[], 10, 10000::bigint
  );
insert into test_ids select 'order26',
  public.create_manual_order(
    jsonb_build_array(jsonb_build_object(
      'product_id', (select id from test_ids where key = 'prod26'),
      'qty', 1,
      'harga_satuan', 50000
    )),
    0::bigint, 0::bigint, 'Pelanggan 0026', '081200000026', null, null,
    array['TRANSFER']::text[], null
  );

-- guard DRAFT 0025 tetap: pemilih pesanan tidak boleh memunculkan DRAFT.
select throws_ok(
  $$ select public.record_payment(
       (select id from test_ids where key = 'order26'),
       'PELUNASAN', 50000::bigint, 'MANUAL') $$,
  '22023', 'TRANSISI_TIDAK_VALID',
  'order DRAFT ditolak untuk PELUNASAN (guard 0025; pemilih tidak memunculkan DRAFT)'
);
select lives_ok(
  $$ select public.confirm_order((select id from test_ids where key = 'order26')) $$,
  'order 0026 dikonfirmasi (DIKONFIRMASI)'
);
select lives_ok(
  $$ select public.record_payment(
       (select id from test_ids where key = 'order26'),
       'DP', 20000::bigint, 'MANUAL') $$,
  'DP 20000 MANUAL (fixture order ber-sisa)'
);
-- COD TIDAK ditawarkan di pemilih; guard mesin tetap.
select throws_ok(
  $$ select public.record_payment(
       (select id from test_ids where key = 'order26'),
       'COD', 30000::bigint, 'MANUAL') $$,
  '22023', 'COD_HANYA_SAAT_KIRIM',
  'COD saat bukan DIKIRIM ditolak (pemilih tidak menawarkan COD)'
);
insert into test_ids select 'pelunasan26',
  public.record_payment(
    (select id from test_ids where key = 'order26'),
    'PELUNASAN', 30000::bigint, 'MANUAL'
  );
select is(
  (select count(*)::int from public.payments
   where order_id = (select id from test_ids where key = 'order26')),
  2,
  'PELUNASAN sisa via record_payment: 2 payment (DP + PELUNASAN) tanpa duplikasi RPC'
);
select is(
  (select coalesce(sum(jl.kredit), 0)::bigint
   from public.journal_lines jl
   join public.journal_entries je on je.id = jl.entry_id
   join public.accounts a on a.id = jl.account_id
   where je.order_id = (select id from test_ids where key = 'order26')
     and a.kode = '2-2010'),
  50000::bigint,
  'jurnal pembayaran order (T1 template): UMP 2-2010 kredit = 20000 + 30000 (piutang 1-1030 hanya di T2/T4 — mesin 0013)'
);

select * from finish();
rollback;
