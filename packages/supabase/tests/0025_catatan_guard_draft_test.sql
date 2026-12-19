-- Test golden 0025: catatan pengeluaran (journal_entries.keterangan) + guard DRAFT.
-- Kontrak: plans/W4-0025-CATATAN-GUARD-DRAFT.md (matrix #1–#11; ACC PLAN 8 Des
-- N1/N2) + rules/01 §1/§4 + HARD-RULES #1/#4 + LESSONS #76 (param trailing).
-- RED proof (pra-migrasi): kolom `42703` + fungsi 7-arg/5-arg `42883`/`42P13`
-- + hazard DRAFT lolos (probe G8c CEK10 DITERIMA-HAZARD -> di sini #25/#26 GAGAL
-- sebelum guard, HIJAU sesudah). 708 assertion suite lama tetap hijau (regresi).
begin;

create extension if not exists pgtap with schema extensions;

select plan(30);

create temporary table test_ids (
  key text primary key,
  id uuid not null
);
grant select, insert on test_ids to authenticated, anon, service_role;

insert into auth.users (id, email)
values
  ('d1000000-0000-0000-0000-000000000001', 'owner-0025-a@test.local'),
  ('d2000000-0000-0000-0000-000000000002', 'owner-0025-b@test.local');

-- ============ Fixture: usaha A (uji), usaha B (lintas) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"d1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select public.create_business('Usaha 0025 A', 'makanan', 'TRANSFER');
insert into test_ids select 'biz_a', id from public.businesses where owner_id = auth.uid();

set local request.jwt.claims =
  '{"sub":"d2000000-0000-0000-0000-000000000002","role":"authenticated"}';
select public.create_business('Usaha 0025 B', 'fashion', 'TRANSFER');
insert into test_ids select 'biz_b', id from public.businesses where owner_id = auth.uid();
reset role;

-- ============ #1–#2: kolom + CHECK ≤200 ============
select has_column(
  'public', 'journal_entries', 'keterangan',
  'journal_entries.keterangan ada (additive 0025)'
);
select is(
  (select count(*)::int
   from pg_constraint c
   where c.conrelid = 'public.journal_entries'::regclass
     and c.contype = 'c'
     and pg_get_constraintdef(c.oid) ilike '%keterangan%'),
  1,
  'CHECK keterangan (≤200) ada'
);

-- ============ #3–#8: post_journal 8-arg (0037 p_work_order_id trailing) ============
select has_function(
  'public', 'post_journal',
  array['uuid', 'text', 'timestamp with time zone', 'uuid', 'uuid', 'jsonb', 'text', 'uuid'],
  'post_journal 8-arg ada (p_work_order_id trailing)'
);
select hasnt_function(
  'public', 'post_journal',
  array['uuid', 'text', 'timestamp with time zone', 'uuid', 'uuid', 'jsonb'],
  'overload post_journal 6-arg SUDAH di-drop (N1)'
);
select is(
  (select pg_get_functiondef(
     'public.post_journal(uuid,text,timestamptz,uuid,uuid,jsonb,text,uuid)'::regprocedure)
     like '%SET search_path TO ''public''%'),
  true,
  'search_path post_journal 8-arg ter-pin'
);
select ok(
  (select prosecdef
   from pg_proc
   where oid = 'public.post_journal(uuid,text,timestamptz,uuid,uuid,jsonb,text,uuid)'::regprocedure),
  'post_journal 8-arg SECURITY DEFINER'
);
select is(
  has_function_privilege(
    'authenticated',
    'public.post_journal(uuid,text,timestamptz,uuid,uuid,jsonb,text,uuid)',
    'EXECUTE'),
  false,
  'authenticated TIDAK punya EXECUTE post_journal 8-arg (internal)'
);
select is(
  has_function_privilege(
    'anon',
    'public.post_journal(uuid,text,timestamptz,uuid,uuid,jsonb,text,uuid)',
    'EXECUTE'),
  false,
  'anon TIDAK punya EXECUTE post_journal 8-arg'
);

-- ============ #9–#15: catat_pengeluaran 5-arg (fungsi BARU — N1/K2) ============
select has_function(
  'public', 'catat_pengeluaran',
  array['text', 'bigint', 'text', 'timestamp with time zone', 'text'],
  'catat_pengeluaran 5-arg ada (p_keterangan trailing)'
);
select hasnt_function(
  'public', 'catat_pengeluaran',
  array['text', 'bigint', 'text', 'timestamp with time zone'],
  'overload catat_pengeluaran 4-arg SUDAH di-drop (N1 — cegah bug senyap)'
);
select is(
  (select pg_get_functiondef(
     'public.catat_pengeluaran(text,bigint,text,timestamptz,text)'::regprocedure)
     like '%SET search_path TO ''public''%'),
  true,
  'search_path catat_pengeluaran 5-arg ter-pin (N1)'
);
select ok(
  (select prosecdef
   from pg_proc
   where oid = 'public.catat_pengeluaran(text,bigint,text,timestamptz,text)'::regprocedure),
  'catat_pengeluaran 5-arg SECURITY DEFINER (N1)'
);
select is(
  has_function_privilege(
    'authenticated',
    'public.catat_pengeluaran(text,bigint,text,timestamptz,text)',
    'EXECUTE'),
  true,
  'authenticated punya EXECUTE catat_pengeluaran 5-arg'
);
select is(
  has_function_privilege(
    'anon',
    'public.catat_pengeluaran(text,bigint,text,timestamptz,text)',
    'EXECUTE'),
  false,
  'anon TIDAK punya EXECUTE catat_pengeluaran 5-arg (K2)'
);
select is(
  has_function_privilege(
    'service_role',
    'public.catat_pengeluaran(text,bigint,text,timestamptz,text)',
    'EXECUTE'),
  false,
  'service_role TIDAK punya EXECUTE catat_pengeluaran 5-arg (K2)'
);

-- ============ #16–#21: keterangan tersimpan (T9) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"d1000000-0000-0000-0000-000000000001","role":"authenticated"}';

insert into test_ids select 'entry_ket',
  public.catat_pengeluaran('6-6040', 10000::bigint, 'KAS', now(), '  Beli cabai rawit 5kg  ');

insert into test_ids select 'entry_kosong',
  public.catat_pengeluaran('6-6040', 10000::bigint, 'KAS', now(), '   ');

insert into test_ids select 'entry_200',
  public.catat_pengeluaran('6-6040', 10000::bigint, 'KAS', now(), repeat('a', 200));

insert into test_ids select 'entry_default',
  public.catat_pengeluaran('6-6040', 10000::bigint, 'KAS', now());

select throws_ok(
  $$ select public.catat_pengeluaran('6-6040', 1000::bigint, 'KAS', now(), repeat('a', 201)) $$,
  '22023', 'KETERANGAN_TIDAK_VALID',
  'keterangan >200 ditolak (KETERANGAN_TIDAK_VALID)'
);
reset role;

select is(
  (select keterangan from public.journal_entries
   where id = (select id from test_ids where key = 'entry_ket')),
  'Beli cabai rawit 5kg',
  'keterangan tersimpan & di-trim'
);
select is(
  (select keterangan from public.journal_entries
   where id = (select id from test_ids where key = 'entry_kosong')),
  null::text,
  'keterangan hanya-spasi -> null'
);
select is(
  (select char_length(keterangan) from public.journal_entries
   where id = (select id from test_ids where key = 'entry_200')),
  200,
  'keterangan 200 karakter diterima'
);
select is(
  (select keterangan from public.journal_entries
   where id = (select id from test_ids where key = 'entry_default')),
  null::text,
  'panggilan 4-posisional tetap bekerja (default null)'
);

-- post_journal 6-posisional (internal, role postgres) tetap bekerja via default.
insert into test_ids select 'entry_pj6',
  public.post_journal(
    (select id from test_ids where key = 'biz_a'), 'T9', now(), null, null,
    jsonb_build_array(
      jsonb_build_object('account_kode', '6-6040', 'debit', 1000, 'kredit', 0),
      jsonb_build_object('account_kode', '1-1010', 'debit', 0, 'kredit', 1000)
    )
  );
select is(
  (select keterangan from public.journal_entries
   where id = (select id from test_ids where key = 'entry_pj6')),
  null::text,
  'post_journal 6-posisional tetap bekerja (default null)'
);

-- ============ #22–#24: reversi membawa keterangan asli (Q1b) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"d1000000-0000-0000-0000-000000000001","role":"authenticated"}';
insert into test_ids select 'entry_rev',
  public.reversi_pengeluaran((select id from test_ids where key = 'entry_ket'));

insert into test_ids select 'entry_rev2',
  public.reversi_pengeluaran((select id from test_ids where key = 'entry_default'));
reset role;

select is(
  (select keterangan from public.journal_entries
   where id = (select id from test_ids where key = 'entry_rev')),
  'Beli cabai rawit 5kg',
  'reversi membawa keterangan entri asli'
);
select is(
  (select keterangan from public.journal_entries
   where id = (select id from test_ids where key = 'entry_rev2')),
  null::text,
  'reversi entri tanpa keterangan -> null'
);

-- Engine non-T9 dengan keterangan (7-arg, role postgres) tersimpan.
insert into test_ids select 'entry_t10',
  public.post_journal(
    (select id from test_ids where key = 'biz_a'), 'T10', now(), null, null,
    jsonb_build_array(
      jsonb_build_object('account_kode', '6-6010', 'debit', 500, 'kredit', 0),
      jsonb_build_object('account_kode', '1-1010', 'debit', 0, 'kredit', 500)
    ),
    'Uji engine keterangan'
  );
select is(
  (select keterangan from public.journal_entries
   where id = (select id from test_ids where key = 'entry_t10')),
  'Uji engine keterangan',
  'post_journal 7-arg menyimpan keterangan (engine umum)'
);

-- ============ #25–#26: guard DRAFT (_post_payment 0013:48 diperluas) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"d1000000-0000-0000-0000-000000000001","role":"authenticated"}';
insert into test_ids select 'produk_a',
  public.create_product(
    (select id from test_ids where key = 'biz_a'),
    'Produk 0025', 50000::bigint, 0, '{}'::text[], 10, 10000::bigint
  );

insert into test_ids select 'order_draft',
  public.create_manual_order(
    jsonb_build_array(jsonb_build_object(
      'product_id', (select id from test_ids where key = 'produk_a'),
      'qty', 1,
      'harga_satuan', 50000
    )),
    0::bigint, 0::bigint, 'Pelanggan 0025', '081200000025', null, null,
    array['TRANSFER']::text[], null
  );

select throws_ok(
  $$ select public.record_payment(
       (select id from test_ids where key = 'order_draft'),
       'PELUNASAN', 50000::bigint, 'MANUAL') $$,
  '22023', 'TRANSISI_TIDAK_VALID',
  'order DRAFT ditolak untuk PELUNASAN (guard 0025; hazard G8c tertutup)'
);
select throws_ok(
  $$ select public.record_payment(
       (select id from test_ids where key = 'order_draft'),
       'DP', 10000::bigint, 'MANUAL') $$,
  '22023', 'TRANSISI_TIDAK_VALID',
  'order DRAFT ditolak untuk DP'
);
reset role;

-- ============ #27: RLS lintas usaha ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"d2000000-0000-0000-0000-000000000002","role":"authenticated"}';
select is(
  (select count(*)::int from public.journal_entries
   where id = (select id from test_ids where key = 'entry_ket')),
  0,
  'RLS: usaha B tidak melihat keterangan entri usaha A'
);
reset role;

-- ============ #28–#30: grant tabel TIDAK berubah ============
select ok(
  has_table_privilege('authenticated', 'public.journal_entries', 'SELECT'),
  'authenticated tetap punya SELECT journal_entries'
);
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
