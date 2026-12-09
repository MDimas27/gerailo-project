-- 0026_catat_uang_masuk.sql — Catat Uang Masuk: T13 (Tambah Modal) + T14
-- (Penjualan Tunai / Pendapatan lain-lain 4-4030) + RPC catat_pemasukan.
-- ACC founder 9 Des 2026 (GATE PREP 5 ruling + GATE PLAN N1-N4).
-- Kontrak: plans/W4-0026-UANG-MASUK.md + rules/01 §4/§5 + HARD-RULES #1/#4.
-- Additive: baris akun 4-4030 (data) + CHECK kejadian +T13/T14 + whitelist
-- post_journal (signature 7-arg 0025 SAMA -> create or replace) + RPC baru
-- catat_pemasukan (5-arg, lines EKSLISIT via post_journal — template
-- _journal_event T13/T14 = CUT per ruling) + edit v_pnl_bulan (+4-4030).
-- N1: seed 4-4030 untuk usaha BARU = create or replace create_business DI SINI
--     (file 0001 yang sudah diterapkan DILARANG diedit — rules/03 §6);
--     atribut security definer + search_path dideklarasikan ulang (#112-1).
-- SSoT v2.4: pengecualian pengakuan "Penjualan Tunai" (non-order) + caption
--     stok; rules/01 §5 tetap berlaku untuk alur order.
-- Jurnal TETAP immutable; koreksi = reversi (post_journal p_reversi_dari_id).

-- ============ 1. Akun 4-4030 untuk usaha LAMA (idempotent, baris data) ============
insert into public.accounts (business_id, kode, nama, tipe)
select b.id, '4-4030', 'Pendapatan lain-lain', 'PENDAPATAN'
from public.businesses b
where not exists (
  select 1 from public.accounts a
  where a.business_id = b.id and a.kode = '4-4030'
);

-- ============ 2. create_business: seed COA 19 -> 20 (N1 — lewat 0026) ============
create or replace function public.create_business(
  p_nama text,
  p_jenis text,
  p_metode_bayar text default 'TRANSFER'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner_id uuid := auth.uid();
  v_business_id uuid;
  v_nama text := btrim(coalesce(p_nama, ''));
  v_jenis text := btrim(coalesce(p_jenis, ''));
  v_metode text := upper(btrim(coalesce(p_metode_bayar, 'TRANSFER')));
  v_account_count integer;
begin
  if v_owner_id is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  if char_length(v_nama) < 1 or char_length(v_nama) > 120 then
    raise exception 'NAMA_USAHA_TIDAK_VALID' using errcode = '22023';
  end if;

  if char_length(v_jenis) < 1 or char_length(v_jenis) > 60 then
    raise exception 'JENIS_USAHA_TIDAK_VALID' using errcode = '22023';
  end if;

  if v_metode not in ('TRANSFER', 'COD', 'QRIS', 'LAINNYA') then
    raise exception 'METODE_BAYAR_TIDAK_VALID' using errcode = '22023';
  end if;

  insert into public.businesses (owner_id, nama, jenis, metode_bayar)
  values (v_owner_id, v_nama, v_jenis, v_metode)
  returning id into v_business_id;

  -- 0026: COA 20 akun (19 lama + 4-4030 Pendapatan lain-lain).
  insert into public.accounts (business_id, kode, nama, tipe)
  values
    (v_business_id, '1-1010', 'Kas', 'ASET'),
    (v_business_id, '1-1020', 'Bank / e-wallet', 'ASET'),
    (v_business_id, '1-1030', 'Piutang usaha', 'ASET'),
    (v_business_id, '1-1040', 'Persediaan barang', 'ASET'),
    (v_business_id, '2-2010', 'Uang muka pelanggan', 'LIABILITAS'),
    (v_business_id, '2-2020', 'Utang supplier', 'LIABILITAS'),
    (v_business_id, '2-2030', 'Utang biaya / kurir', 'LIABILITAS'),
    (v_business_id, '2-2040', 'Utang pajak (cadangan)', 'LIABILITAS'),
    (v_business_id, '3-3010', 'Modal pemilik', 'EKUITAS'),
    (v_business_id, '3-3020', 'Prive', 'EKUITAS'),
    (v_business_id, '3-3030', 'Laba (tutup tahun)', 'EKUITAS'),
    (v_business_id, '4-4010', 'Pendapatan penjualan', 'PENDAPATAN'),
    (v_business_id, '4-4020', 'Pendapatan ongkir', 'PENDAPATAN'),
    (v_business_id, '4-4030', 'Pendapatan lain-lain', 'PENDAPATAN'),
    (v_business_id, '5-5010', 'HPP', 'HPP'),
    (v_business_id, '6-6010', 'Beban pengiriman', 'BEBAN'),
    (v_business_id, '6-6020', 'Beban bahan baku / produksi', 'BEBAN'),
    (v_business_id, '6-6030', 'Beban promosi / iklan', 'BEBAN'),
    (v_business_id, '6-6040', 'Beban operasional lain', 'BEBAN'),
    (v_business_id, '6-6050', 'Beban platform / fee gateway', 'BEBAN');

  select count(*) into v_account_count
  from public.accounts
  where business_id = v_business_id;

  if v_account_count <> 20 then
    raise exception 'SEED_COA_GAGAL' using errcode = 'P0001';
  end if;

  insert into public.app_settings (business_id)
  values (v_business_id);

  return v_business_id;
end;
$$;

-- Hanya pengguna login yang boleh membuat usaha; anon tidak (persis 0001).
revoke all on function public.create_business(text, text, text) from public;
revoke all on function public.create_business(text, text, text) from anon;
grant execute on function public.create_business(text, text, text) to authenticated;

-- ============ 3. CHECK kejadian +T13/T14 (drop-recreate dinamis) ============
do $$
declare
  v_nama_constraint text;
begin
  select c.conname into v_nama_constraint
  from pg_constraint c
  where c.conrelid = 'public.journal_entries'::regclass
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) like '%kejadian%'
  limit 1;

  if v_nama_constraint is not null then
    execute format('alter table public.journal_entries drop constraint %I', v_nama_constraint);
  end if;

  alter table public.journal_entries
    add constraint journal_entries_kejadian_check
    check (kejadian in (
      'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12',
      'T13', 'T14'
    ));
end;
$$;

-- ============ 4. post_journal whitelist +T13/T14 (signature 0025 SAMA) ============
create or replace function public.post_journal(
  p_business_id uuid,
  p_kejadian text,
  p_tanggal timestamptz,
  p_order_id uuid,
  p_reversi_dari_id uuid,
  p_lines jsonb,
  p_keterangan text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_entry_id uuid;
  v_line jsonb;
  v_akun_id uuid;
  v_debit bigint;
  v_kredit bigint;
  v_total_debit bigint := 0;
  v_total_kredit bigint := 0;
  v_reversi_business uuid;
  v_reversi_count integer;
  v_keterangan text := nullif(btrim(coalesce(p_keterangan, '')), '');
begin
  if p_business_id is null or p_tanggal is null then
    raise exception 'JURNAL_PARAMETER_TIDAK_VALID' using errcode = '22023';
  end if;

  if v_keterangan is not null and char_length(v_keterangan) > 200 then
    raise exception 'KETERANGAN_TIDAK_VALID' using errcode = '22023';
  end if;

  -- 0026: T13 (Tambah Modal -> 3-3010) & T14 (Penjualan Tunai -> 4-4010 /
  -- Lain-lain -> 4-4030) masuk whitelist; T0 tetap ditolak.
  if p_kejadian = 'T0' or p_kejadian not in (
    'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12',
    'T13', 'T14'
  ) then
    raise exception 'KEJADIAN_JURNAL_TIDAK_VALID' using errcode = '22023';
  end if;

  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) < 2 then
    raise exception 'JURNAL_BARIS_TIDAK_VALID' using errcode = '22023';
  end if;

  if not exists (select 1 from public.businesses where id = p_business_id) then
    raise exception 'BISNIS_TIDAK_DITEMUKAN' using errcode = '22023';
  end if;

  if p_reversi_dari_id is not null then
    select business_id into v_reversi_business
    from public.journal_entries
    where id = p_reversi_dari_id;

    if v_reversi_business is null or v_reversi_business <> p_business_id then
      raise exception 'REVERSI_JURNAL_TIDAK_VALID' using errcode = '22023';
    end if;

    select count(*)::int into v_reversi_count
    from public.journal_lines
    where entry_id = p_reversi_dari_id;

    if v_reversi_count <> jsonb_array_length(p_lines) then
      raise exception 'REVERSI_JURNAL_TIDAK_VALID' using errcode = '22023';
    end if;

    -- 0025 (Q1b): keterangan asli ikut ke entri reversi bila pemanggil tidak memberi keterangan.
    if v_keterangan is null then
      select keterangan into v_keterangan
      from public.journal_entries
      where id = p_reversi_dari_id;
    end if;
  end if;

  for v_line in select value from jsonb_array_elements(p_lines) loop
    select id into v_akun_id
    from public.accounts
    where business_id = p_business_id
      and kode = v_line->>'account_kode';

    if v_akun_id is null then
      raise exception 'AKUN_JURNAL_TIDAK_DITEMUKAN' using errcode = '22023';
    end if;

    v_debit := (v_line->>'debit')::bigint;
    v_kredit := (v_line->>'kredit')::bigint;

    if v_debit < 0 or v_kredit < 0 or (v_debit = 0 and v_kredit = 0) then
      raise exception 'JURNAL_BARIS_TIDAK_VALID' using errcode = '22023';
    end if;

    if p_reversi_dari_id is not null and not exists (
      select 1
      from public.journal_lines
      where entry_id = p_reversi_dari_id
        and account_id = v_akun_id
        and debit = v_kredit
        and kredit = v_debit
    ) then
      raise exception 'REVERSI_JURNAL_TIDAK_VALID' using errcode = '22023';
    end if;

    v_total_debit := v_total_debit + v_debit;
    v_total_kredit := v_total_kredit + v_kredit;
  end loop;

  if v_total_debit <> v_total_kredit then
    raise exception 'JURNAL_TIDAK_SEIMBANG' using errcode = '22023';
  end if;

  insert into public.journal_entries (
    business_id, kejadian, tanggal, order_id, reversi_dari_id, keterangan
  )
  values (
    p_business_id, p_kejadian, p_tanggal, p_order_id, p_reversi_dari_id, v_keterangan
  )
  returning id into v_entry_id;

  for v_line in select value from jsonb_array_elements(p_lines) loop
    select id into v_akun_id
    from public.accounts
    where business_id = p_business_id
      and kode = v_line->>'account_kode';

    insert into public.journal_lines (entry_id, business_id, account_id, tanggal, debit, kredit)
    values (
      v_entry_id,
      p_business_id,
      v_akun_id,
      p_tanggal,
      (v_line->>'debit')::bigint,
      (v_line->>'kredit')::bigint
    );
  end loop;

  return v_entry_id;
end;
$$;

revoke all on function public.post_journal(uuid, text, timestamptz, uuid, uuid, jsonb, text) from public;
revoke all on function public.post_journal(uuid, text, timestamptz, uuid, uuid, jsonb, text) from anon;
revoke all on function public.post_journal(uuid, text, timestamptz, uuid, uuid, jsonb, text) from authenticated;
revoke all on function public.post_journal(uuid, text, timestamptz, uuid, uuid, jsonb, text) from service_role;

-- ============ 5. catat_pemasukan (RPC baru; pola catat_pengeluaran 0025) ============
-- Kategori jurnal (ruling Q1): PENJUALAN_TUNAI -> T14 kredit 4-4010;
-- LAIN_LAIN -> T14 kredit 4-4030; TAMBAH_MODAL -> T13 kredit 3-3010.
-- Chip "Pelunasan COD / DP" BUKAN jalur ini — pemilih pesanan di UI
-- memakai record_payment yang sudah ada (tanpa duplikasi).
create or replace function public.catat_pemasukan(
  p_kategori text,
  p_jumlah bigint,
  p_sumber text,
  p_tanggal timestamptz,
  p_keterangan text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_business_id uuid;
  v_kategori text := upper(btrim(coalesce(p_kategori, '')));
  v_sumber text := upper(btrim(coalesce(p_sumber, '')));
  v_kejadian text;
  v_akun_pendapatan text;
  v_akun_lawan text;
  v_keterangan text := nullif(btrim(coalesce(p_keterangan, '')), '');
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  select b.id into v_business_id
  from public.businesses b
  where b.owner_id = v_uid;

  if v_business_id is null then
    raise exception 'USAHA_TIDAK_DITEMUKAN' using errcode = '42501';
  end if;

  if p_jumlah is null or p_jumlah <= 0 then
    raise exception 'JUMLAH_TIDAK_VALID' using errcode = '22023';
  end if;

  if v_keterangan is not null and char_length(v_keterangan) > 200 then
    raise exception 'KETERANGAN_TIDAK_VALID' using errcode = '22023';
  end if;

  v_kejadian := case v_kategori
    when 'PENJUALAN_TUNAI' then 'T14'
    when 'LAIN_LAIN' then 'T14'
    when 'TAMBAH_MODAL' then 'T13'
    else null
  end;

  v_akun_pendapatan := case v_kategori
    when 'PENJUALAN_TUNAI' then '4-4010'
    when 'LAIN_LAIN' then '4-4030'
    when 'TAMBAH_MODAL' then '3-3010'
    else null
  end;

  if v_akun_pendapatan is null then
    raise exception 'KATEGORI_TIDAK_VALID' using errcode = '22023';
  end if;

  v_akun_lawan := case v_sumber
    when 'KAS' then '1-1010'
    when 'BANK' then '1-1020'
    else null
  end;

  if v_akun_lawan is null then
    raise exception 'SUMBER_TIDAK_VALID' using errcode = '22023';
  end if;

  -- Akun lawan (Kas/Bank) wajib ada; akun tujuan divalidasi post_journal.
  if not exists (
    select 1 from public.accounts
    where business_id = v_business_id and kode = v_akun_lawan
  ) then
    raise exception 'SUMBER_TIDAK_VALID' using errcode = '22023';
  end if;

  return public.post_journal(
    v_business_id,
    v_kejadian,
    coalesce(p_tanggal, now()),
    null,
    null,
    jsonb_build_array(
      jsonb_build_object('account_kode', v_akun_lawan, 'debit', p_jumlah, 'kredit', 0),
      jsonb_build_object('account_kode', v_akun_pendapatan, 'debit', 0, 'kredit', p_jumlah)
    ),
    v_keterangan
  );
end;
$$;

revoke all on function public.catat_pemasukan(text, bigint, text, timestamptz, text) from public;
revoke all on function public.catat_pemasukan(text, bigint, text, timestamptz, text) from anon;
revoke all on function public.catat_pemasukan(text, bigint, text, timestamptz, text) from service_role;
grant execute on function public.catat_pemasukan(text, bigint, text, timestamptz, text) to authenticated;

-- ============ 6. v_pnl_bulan: pendapatan += 4-4030 (def 0015 + additive) ============
create or replace view public.v_pnl_bulan
with (security_invoker = true)
as
select
  s.business_id,
  s.bulan,
  s.pendapatan,
  s.hpp,
  s.beban,
  (s.pendapatan - s.hpp)::bigint as laba_kotor
from (
  select
    jl.business_id,
    date_trunc('month', jl.tanggal)::date as bulan,
    coalesce(sum(
      case when a.kode in ('4-4010', '4-4020', '4-4030') then jl.kredit - jl.debit else 0 end
    ), 0)::bigint as pendapatan,
    coalesce(sum(
      case when a.kode = '5-5010' then jl.debit - jl.kredit else 0 end
    ), 0)::bigint as hpp,
    coalesce(sum(
      case when a.kode like '6-%' then jl.debit - jl.kredit else 0 end
    ), 0)::bigint as beban
  from public.journal_lines jl
  join public.accounts a on a.id = jl.account_id
  group by jl.business_id, date_trunc('month', jl.tanggal)::date
) s;

revoke all on public.v_pnl_bulan from public, anon;
grant select on public.v_pnl_bulan to authenticated, service_role;
