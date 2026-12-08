-- 0025_catatan_uang_keluar.sql — Catatan pengeluaran + guard DRAFT.
-- ACC founder 8 Des 2026 (GATE PREP/PLAN 0025; lurusan 1–2 + N1/N2).
-- Kontrak: plans/W4-0025-CATATAN-GUARD-DRAFT.md + rules/01 §1/§4 + HARD-RULES #1/#4.
-- Additive: kolom `journal_entries.keterangan` (nullable, CHECK ≤200) + fungsi BARU
-- (post_journal 7-arg, catat_pengeluaran 5-arg) + guard DRAFT di `_post_payment`.
-- Jurnal TETAP immutable (tidak ada UPDATE/DELETE; koreksi = reversi).
-- N1: signature beda = fungsi BARU -> deklarasi ulang security definer + search_path,
--     DROP overload lama (6-arg/4-arg; cegah exact-match lama = bug senyap),
--     REVOKE/GRANT ulang. _post_payment signature sama -> create or replace.
-- Q1b: reversi tanpa p_keterangan -> salin keterangan entri asli (di dalam post_journal).
-- Lurusan 1: `_post_payment` 0013:48 -> tolak ('DRAFT','SELESAI','BATAL').

-- ============ 1. Kolom keterangan (additive) + CHECK ≤200 (pola 0020) ============
alter table public.journal_entries
  add column if not exists keterangan text null;

alter table public.journal_entries
  drop constraint if exists journal_entries_keterangan_check;

alter table public.journal_entries
  add constraint journal_entries_keterangan_check
  check (keterangan is null or char_length(btrim(keterangan)) <= 200);

-- ============ 2. post_journal 7-arg (N1: fungsi baru, overload lama di-drop) ============
drop function if exists public.post_journal(uuid, text, timestamptz, uuid, uuid, jsonb);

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

  if p_kejadian = 'T0' or p_kejadian not in ('T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12') then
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

    -- Q1b: keterangan asli ikut ke entri reversi bila pemanggil tidak memberi keterangan.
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

-- ============ 3. catat_pengeluaran 5-arg (N1: overload 4-arg di-drop) ============
drop function if exists public.catat_pengeluaran(text, bigint, text, timestamptz);

create or replace function public.catat_pengeluaran(
  p_beban_kode text,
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
  v_beban text := upper(btrim(coalesce(p_beban_kode, '')));
  v_sumber text := upper(btrim(coalesce(p_sumber, '')));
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

  if v_beban not in ('6-6010', '6-6020', '6-6030', '6-6040', '6-6050') then
    raise exception 'BEBAN_TIDAK_VALID' using errcode = '22023';
  end if;

  v_akun_lawan := case v_sumber
    when 'KAS' then '1-1010'
    when 'BANK' then '1-1020'
    else null
  end;

  if v_akun_lawan is null then
    raise exception 'SUMBER_TIDAK_VALID' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.accounts
    where business_id = v_business_id and kode = v_beban
  ) then
    raise exception 'BEBAN_TIDAK_VALID' using errcode = '22023';
  end if;

  return public.post_journal(
    v_business_id,
    'T9',
    coalesce(p_tanggal, now()),
    null,
    null,
    jsonb_build_array(
      jsonb_build_object('account_kode', v_beban, 'debit', p_jumlah, 'kredit', 0),
      jsonb_build_object('account_kode', v_akun_lawan, 'debit', 0, 'kredit', p_jumlah)
    ),
    v_keterangan
  );
end;
$$;

revoke all on function public.catat_pengeluaran(text, bigint, text, timestamptz, text) from public;
revoke all on function public.catat_pengeluaran(text, bigint, text, timestamptz, text) from anon;
revoke all on function public.catat_pengeluaran(text, bigint, text, timestamptz, text) from service_role;
grant execute on function public.catat_pengeluaran(text, bigint, text, timestamptz, text) to authenticated;

-- ============ 4. Guard DRAFT di _post_payment (signature sama — create or replace) ============
create or replace function public._post_payment(
  p_order_id uuid,
  p_jenis text,
  p_jumlah bigint,
  p_kanal text,
  p_bukti_path text default null,
  p_biaya_gateway bigint default 0
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_jenis text := upper(btrim(coalesce(p_jenis, '')));
  v_kanal text := upper(btrim(coalesce(p_kanal, '')));
  v_status public.order_status;
  v_total bigint;
  v_sudah bigint;
  v_payment_id uuid;
  v_business_id uuid;
  v_tanggal timestamptz := now();
begin
  if p_jumlah is null or p_jumlah <= 0 then
    raise exception 'PEMBAYARAN_TIDAK_VALID' using errcode = '22023';
  end if;

  if v_jenis not in ('DP', 'PELUNASAN', 'COD') then
    raise exception 'JENIS_PEMBAYARAN_TIDAK_VALID' using errcode = '22023';
  end if;

  if v_kanal not in ('MANUAL', 'COD', 'QRIS', 'VA', 'E_WALLET', 'MIDTRANS', 'LAINNYA') then
    raise exception 'KANAL_PEMBAYARAN_TIDAK_VALID' using errcode = '22023';
  end if;

  if p_biaya_gateway is null or p_biaya_gateway < 0 then
    raise exception 'BIAYA_GATEWAY_TIDAK_VALID' using errcode = '22023';
  end if;

  select o.status, o.business_id into v_status, v_business_id
  from public.orders o
  where o.id = p_order_id;

  if v_status is null then
    raise exception 'ORDER_TIDAK_DITEMUKAN' using errcode = '22023';
  end if;

  -- 0025 (Lurusan 1): 0013:48 diperluas — DRAFT tidak boleh dibayar.
  if v_status in ('DRAFT', 'SELESAI', 'BATAL') then
    raise exception 'TRANSISI_TIDAK_VALID' using errcode = '22023';
  end if;

  if v_jenis = 'DP' and v_status in ('SIAP_DIKIRIM', 'DIKIRIM') then
    raise exception 'TRANSISI_TIDAK_VALID' using errcode = '22023';
  end if;

  if v_jenis = 'COD' and v_status <> 'DIKIRIM' then
    raise exception 'COD_HANYA_SAAT_KIRIM' using errcode = '22023';
  end if;

  v_total := public._order_total(p_order_id);

  select coalesce(sum(jumlah), 0)::bigint
  into v_sudah
  from public.payments
  where order_id = p_order_id;

  if p_jumlah > v_total - v_sudah then
    raise exception 'PEMBAYARAN_MELEBIHI_TOTAL' using errcode = '22023';
  end if;

  insert into public.payments (business_id, order_id, jenis, jumlah, kanal, bukti_path)
  select o.business_id, o.id, v_jenis, p_jumlah, v_kanal, p_bukti_path
  from public.orders o
  where o.id = p_order_id
  returning id into v_payment_id;

  if v_jenis = 'DP' then
    perform public._journal_event(
      v_business_id, 'T1', v_tanggal, p_order_id, p_jumlah,
      0::bigint, 0::bigint, 0::bigint, 0::bigint
    );
  elsif v_jenis = 'PELUNASAN' then
    if v_status in ('DIKIRIM', 'SELESAI') then
      perform public._journal_event(
        v_business_id, 'T4', v_tanggal, p_order_id, p_jumlah,
        0::bigint, 0::bigint, 0::bigint, 0::bigint
      );
    else
      perform public._journal_event(
        v_business_id, 'T1', v_tanggal, p_order_id, p_jumlah,
        0::bigint, 0::bigint, 0::bigint, 0::bigint
      );
    end if;
  end if;

  if p_biaya_gateway > 0 then
    perform public._journal_event(
      v_business_id, 'T12', v_tanggal, p_order_id, p_biaya_gateway,
      0::bigint, 0::bigint, 0::bigint, p_biaya_gateway
    );
  end if;

  if v_sudah + p_jumlah >= v_total then
    if v_jenis = 'COD' then
      update public.orders set status = 'SELESAI' where id = p_order_id;
    elsif v_status not in ('DIKIRIM', 'SIAP_DIKIRIM') then
      update public.orders set status = 'DP_DITERIMA' where id = p_order_id;
    end if;
  elsif v_status = 'DIKONFIRMASI' then
    update public.orders set status = 'DP_DITERIMA' where id = p_order_id;
  end if;

  return v_payment_id;
end;
$$;
