-- Test golden 0024: G8 catat pengeluaran + reversi koreksi.
-- Kontrak: plans/W4-G8-UANG-KELUAR.md (matrix #1–#10; ACC PLAN 8 Des K1–K4)
-- + docs/ACCOUNTING-RULES.md (T9, COA 6-6010..6-6050) + rules/01 §2/§4/§8.
-- RED proof: catat_pengeluaran/reversi_pengeluaran belum ada -> 42883
-- (docs/evidence/g8/red-pgtap.txt). Hazard probe: post_journal TIDAK mencegah
-- reversi ganda -> guard wajib di RPC (assert terpisah di bawah).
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
  ('c1000000-0000-0000-0000-000000000001', 'owner-g8-a@test.local'),
  ('c2000000-0000-0000-0000-000000000002', 'owner-g8-b@test.local'),
  ('c3000000-0000-0000-0000-000000000003', 'tanpa-bisnis-g8@test.local');

-- ============ Fixture: usaha A (uji), usaha B (lintas), user tanpa bisnis ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select public.create_business('Usaha G8 A', 'makanan', 'TRANSFER');
insert into test_ids select 'biz_a', id from public.businesses where owner_id = auth.uid();

set local request.jwt.claims =
  '{"sub":"c2000000-0000-0000-0000-000000000002","role":"authenticated"}';
select public.create_business('Usaha G8 B', 'fashion', 'TRANSFER');
insert into test_ids select 'biz_b', id from public.businesses where owner_id = auth.uid();

reset role;

-- ============ #1–#4: fungsi ada + search_path ter-pin ============
select has_function(
  'public', 'catat_pengeluaran',
  array['text', 'bigint', 'text', 'timestamp with time zone', 'text'],
  'catat_pengeluaran ada (K1: tanpa p_catatan; 0025 + p_keterangan)'
);
select has_function(
  'public', 'reversi_pengeluaran', array['uuid'],
  'reversi_pengeluaran ada'
);
select is(
  (select pg_get_functiondef(
     'public.catat_pengeluaran(text,bigint,text,timestamptz,text)'::regprocedure)
     like '%SET search_path TO ''public''%'),
  true, 'search_path catat_pengeluaran ter-pin'
);
select is(
  (select pg_get_functiondef('public.reversi_pengeluaran(uuid)'::regprocedure)
     like '%SET search_path TO ''public''%'),
  true, 'search_path reversi_pengeluaran ter-pin'
);

-- ============ #5–#7: grant/revoke (K2: PUBLIC/anon/service_role ditolak) ============
select is(
  has_function_privilege(
    'anon',
    'public.catat_pengeluaran(text,bigint,text,timestamp with time zone,text)',
    'EXECUTE'),
  false, 'anon TIDAK punya EXECUTE catat_pengeluaran'
);
select is(
  has_function_privilege(
    'service_role',
    'public.catat_pengeluaran(text,bigint,text,timestamp with time zone,text)',
    'EXECUTE'),
  false, 'service_role TIDAK punya EXECUTE catat_pengeluaran'
);
select is(
  has_function_privilege(
    'authenticated',
    'public.catat_pengeluaran(text,bigint,text,timestamp with time zone,text)',
    'EXECUTE'),
  true, 'authenticated punya EXECUTE catat_pengeluaran'
);

-- ============ #8–#11: guard auth ============
set local role anon;
set local request.jwt.claims = '{}';
select throws_ok(
  $$ select public.catat_pengeluaran('6-6040', 10000::bigint, 'KAS', now()) $$,
  '42501', null, 'anon ditolak (permission denied)'
);
reset role;

set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';
select throws_ok(
  $$ select public.catat_pengeluaran('6-6040', 10000::bigint, 'KAS', now()) $$,
  '42501', null, 'service_role ditolak (permission denied)'
);
reset role;

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"c3000000-0000-0000-0000-000000000003","role":"authenticated"}';
select throws_ok(
  $$ select public.catat_pengeluaran('6-6040', 10000::bigint, 'KAS', now()) $$,
  '42501', 'USAHA_TIDAK_DITEMUKAN', 'user tanpa bisnis ditolak'
);

set local request.jwt.claims = '{"role":"authenticated"}';
select throws_ok(
  $$ select public.catat_pengeluaran('6-6040', 10000::bigint, 'KAS', now()) $$,
  '28000', 'AUTH_REQUIRED', 'tanpa JWT ditolak'
);

-- ============ #12–#15: mapping 5 kategori (C1) + sumber Kas/Bank ============
set local request.jwt.claims =
  '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}';

insert into test_ids select 'cat_6010',
  public.catat_pengeluaran('6-6010', 10000::bigint, 'KAS', now());
insert into test_ids select 'cat_6020',
  public.catat_pengeluaran('6-6020', 20000::bigint, 'KAS', now());
insert into test_ids select 'cat_6030',
  public.catat_pengeluaran('6-6030', 30000::bigint, 'KAS', now());
insert into test_ids select 'cat_6040',
  public.catat_pengeluaran('6-6040', 40000::bigint, 'KAS', now());
insert into test_ids select 'cat_6050',
  public.catat_pengeluaran('6-6050', 50000::bigint, 'KAS', now());
insert into test_ids select 'bank_1',
  public.catat_pengeluaran('6-6040', 75000::bigint, 'BANK', now());

select is(
  (select array_agg(t.key || '|' || dk.kode || '|' || d.debit || '|' || kk.kode
                    order by t.key)
   from test_ids t
   join public.journal_entries e on e.id = t.id
   join public.journal_lines d
     on d.entry_id = e.id and d.debit > 0
   join public.accounts dk on dk.id = d.account_id
   join public.journal_lines k
     on k.entry_id = e.id and k.kredit > 0
   join public.accounts kk on kk.id = k.account_id
   where t.key like 'cat\_%'),
  array[
    'cat_6010|6-6010|10000|1-1010',
    'cat_6020|6-6020|20000|1-1010',
    'cat_6030|6-6030|30000|1-1010',
    'cat_6040|6-6040|40000|1-1010',
    'cat_6050|6-6050|50000|1-1010'
  ],
  'mapping 5 kategori 1:1 (C1) + kredit Kas'
);

select is(
  (select count(*)
   from test_ids t
   join public.journal_entries e on e.id = t.id
   where t.key like 'cat\_%'
     and e.kejadian = 'T9'
     and e.order_id is null
     and e.reversi_dari_id is null
     and (select count(*) from public.journal_lines l
          where l.entry_id = e.id) = 2
     and (select sum(l.debit) - sum(l.kredit)
          from public.journal_lines l where l.entry_id = e.id) = 0),
  5::bigint,
  'setiap pengeluaran = 1 entri T9, 2 baris, debit = kredit'
);

select is(
  (select count(distinct l.entry_id)
   from public.journal_lines l
   join public.accounts a on a.id = l.account_id
   join test_ids t on t.id = l.entry_id
   where a.kode = '1-1010' and l.kredit > 0 and t.key like 'cat\_%'),
  5::bigint,
  'sumber KAS -> kredit 1-1010 pada 5 kategori'
);

select is(
  (select l.kredit
   from public.journal_lines l
   join public.accounts a on a.id = l.account_id
   where a.kode = '1-1020'
     and l.entry_id = (select id from test_ids where key = 'bank_1')),
  75000::bigint,
  'sumber BANK -> kredit 1-1020'
);

-- ============ #16–#19: validasi whitelist & jumlah ============
select throws_ok(
  $$ select public.catat_pengeluaran('6-6040', 0::bigint, 'KAS', now()) $$,
  '22023', 'JUMLAH_TIDAK_VALID', 'jumlah 0 ditolak'
);
select throws_ok(
  $$ select public.catat_pengeluaran('6-6040', (-1000)::bigint, 'KAS', now()) $$,
  '22023', 'JUMLAH_TIDAK_VALID', 'jumlah negatif ditolak'
);
select throws_ok(
  $$ select public.catat_pengeluaran('6-9999', 10000::bigint, 'KAS', now()) $$,
  '22023', 'BEBAN_TIDAK_VALID', 'akun beban asing ditolak'
);
select throws_ok(
  $$ select public.catat_pengeluaran('6-6040', 10000::bigint, 'EWALLET', now()) $$,
  '22023', 'SUMBER_TIDAK_VALID', 'sumber asing ditolak'
);

-- ============ #20–#21: isolasi usaha (business dari auth.uid) ============
set local request.jwt.claims =
  '{"sub":"c2000000-0000-0000-0000-000000000002","role":"authenticated"}';
insert into test_ids select 'b_exp',
  public.catat_pengeluaran('6-6040', 25000::bigint, 'KAS', now());
reset role;

select is(
  (select e.business_id from public.journal_entries e
   where e.id = (select id from test_ids where key = 'b_exp')),
  (select id from test_ids where key = 'biz_b'),
  'entri owner B tercatat di usaha B'
);
select is(
  (select count(*) from public.journal_entries
   where business_id = (select id from test_ids where key = 'biz_a')),
  6::bigint,
  'usaha A tidak bertambah oleh aksi owner B (5 kategori + bank)'
);

-- ============ #22–#27: reversi koreksi (C2) ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}';
insert into test_ids select 'rev_a',
  public.reversi_pengeluaran((select id from test_ids where key = 'cat_6040'));

select throws_ok(
  format($$ select public.reversi_pengeluaran(%L) $$,
         (select id from test_ids where key = 'cat_6040')),
  '22023', 'SUDAH_DIREVERSI', 'reversi ganda ditolak (guard RPC — C2)'
);
select throws_ok(
  format($$ select public.reversi_pengeluaran(%L) $$,
         (select id from test_ids where key = 'b_exp')),
  '22023', 'REVERSI_TIDAK_VALID', 'reversi entri usaha lain ditolak'
);
reset role;

select is(
  (select count(*)
   from public.journal_entries e
   where e.id = (select id from test_ids where key = 'rev_a')
     and e.kejadian = 'T9'
     and e.reversi_dari_id = (select id from test_ids where key = 'cat_6040')
     and (select sum(l.debit) from public.journal_lines l
          join public.accounts a on a.id = l.account_id
          where l.entry_id = e.id and a.kode in ('1-1010', '1-1020')) = 40000
     and (select sum(l.kredit) from public.journal_lines l
          join public.accounts a on a.id = l.account_id
          where l.entry_id = e.id and a.kode like '6-%') = 40000),
  1::bigint,
  'reversi = mirror debit/kredit + reversi_dari_id (rules/01 §4)'
);

-- Entri non-T9 (T10 via engine post_journal) tidak boleh direversi RPC ini.
insert into test_ids select 'non_t9',
  public.post_journal(
    (select id from test_ids where key = 'biz_a'), 'T10', now(), null, null,
    jsonb_build_array(
      jsonb_build_object('account_kode', '6-6040', 'debit', 1000, 'kredit', 0),
      jsonb_build_object('account_kode', '1-1010', 'debit', 0, 'kredit', 1000)
    )
  );

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok(
  format($$ select public.reversi_pengeluaran(%L) $$,
         (select id from test_ids where key = 'non_t9')),
  '22023', 'REVERSI_TIDAK_VALID', 'reversi entri non-T9 ditolak'
);

set local request.jwt.claims = '{"role":"authenticated"}';
select throws_ok(
  format($$ select public.reversi_pengeluaran(%L) $$,
         (select id from test_ids where key = 'cat_6010')),
  '28000', 'AUTH_REQUIRED', 'reversi tanpa JWT ditolak'
);
reset role;

-- ============ #28–#30: laporan otomatis tanpa ubah view ============
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"c2000000-0000-0000-0000-000000000002","role":"authenticated"}';
select is(
  (select coalesce(sum(keluar), 0)::bigint from public.v_arus_kas
   where business_id = (select id from test_ids where key = 'biz_b')),
  25000::bigint,
  'arus kas menampilkan pengeluaran 25.000 (biz_b)'
);
insert into test_ids select 'b_rev',
  public.reversi_pengeluaran((select id from test_ids where key = 'b_exp'));
reset role;

set local role authenticated;
set local request.jwt.claims =
  '{"sub":"c2000000-0000-0000-0000-000000000002","role":"authenticated"}';
select is(
  (select coalesce(sum(masuk) - sum(keluar), 0)::bigint from public.v_arus_kas
   where business_id = (select id from test_ids where key = 'biz_b')),
  0::bigint,
  'arus kas neto 0 setelah reversi (masuk - keluar)'
);
select is(
  (select coalesce(sum(beban), 0)::bigint from public.v_pnl_bulan
   where business_id = (select id from test_ids where key = 'biz_b')),
  0::bigint,
  'laba rugi beban neto 0 setelah reversi (6-%)'
);
reset role;

-- ============ #31: hazard probe — post_journal TIDAK mencegah reversi ganda ============
insert into test_ids select 'hazard',
  public.post_journal(
    (select id from test_ids where key = 'biz_a'), 'T9', now(), null, null,
    jsonb_build_array(
      jsonb_build_object('account_kode', '6-6040', 'debit', 2000, 'kredit', 0),
      jsonb_build_object('account_kode', '1-1010', 'debit', 0, 'kredit', 2000)
    )
  );

select public.post_journal(
  (select id from test_ids where key = 'biz_a'), 'T9', now(), null,
  (select id from test_ids where key = 'hazard'),
  jsonb_build_array(
    jsonb_build_object('account_kode', '1-1010', 'debit', 2000, 'kredit', 0),
    jsonb_build_object('account_kode', '6-6040', 'debit', 0, 'kredit', 2000)
  )
);
select public.post_journal(
  (select id from test_ids where key = 'biz_a'), 'T9', now(), null,
  (select id from test_ids where key = 'hazard'),
  jsonb_build_array(
    jsonb_build_object('account_kode', '1-1010', 'debit', 2000, 'kredit', 0),
    jsonb_build_object('account_kode', '6-6040', 'debit', 0, 'kredit', 2000)
  )
);

select is(
  (select count(*) from public.journal_entries
   where reversi_dari_id = (select id from test_ids where key = 'hazard')),
  2::bigint,
  'hazard: post_journal menerima reversi ganda -> guard wajib di RPC (C2)'
);

select * from finish();

rollback;
