-- 0037_work_order_jurnal.sql — Fase 7 Work Order: jurnal Tj1–Tj5, post_journal 8-arg
-- (drop overload 7-arg; arg ke-8 work_order_id), helper _journal_work_event,
-- reversal koreksi mundur (Tj2/Tj3), RPC submit_completion_proof, mark_completed,
-- record_work_payment, get_public_work_order, dan penggantian
-- update_work_progress untuk transisi completed -> in_progress (koreksi mundur).
-- Kontrak: plans/W4-WORK-ORDER.md (ACC GATE PLAN 19 Des 2026, 5 keputusan teknis ACC)
-- + Blueprint v2.9 + docs/ACCOUNTING-RULES.md §Work Order (Tj1–Tj5).
-- Jurnal tetap immutable: tidak ada UPDATE/DELETE journal_entries/journal_lines.
begin;

-- ============ 1. journal_entries.work_order_id + index ============
alter table public.journal_entries
  add column work_order_id uuid null
  references public.work_orders (id) on delete restrict;

create index journal_entries_work_order_idx
on public.journal_entries (business_id, work_order_id, kejadian);

-- ============ 2. CHECK kejadian: + Tj1..Tj5 ============
alter table public.journal_entries
  drop constraint if exists journal_entries_kejadian_check;

alter table public.journal_entries
  add constraint journal_entries_kejadian_check
  check (kejadian in (
    'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12',
    'T13', 'T14',
    'Tj1', 'Tj2', 'Tj3', 'Tj4', 'Tj5'
  ));

-- ============ 3. post_journal 8-arg (drop overload 7-arg; pola 0025) ============
drop function if exists public.post_journal(
  uuid, text, timestamptz, uuid, uuid, jsonb, text
);

create or replace function public.post_journal(
  p_business_id uuid,
  p_kejadian text,
  p_tanggal timestamptz,
  p_order_id uuid,
  p_reversi_dari_id uuid,
  p_lines jsonb,
  p_keterangan text default null,
  p_work_order_id uuid default null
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
  v_reversi_work_order uuid;
  v_reversi_count integer;
  v_keterangan text := nullif(btrim(coalesce(p_keterangan, '')), '');
begin
  if p_business_id is null or p_tanggal is null then
    raise exception 'JURNAL_PARAMETER_TIDAK_VALID' using errcode = '22023';
  end if;

  if v_keterangan is not null and char_length(v_keterangan) > 200 then
    raise exception 'KETERANGAN_TIDAK_VALID' using errcode = '22023';
  end if;

  -- 0037: T13/T14 tetap; Tj1..Tj5 ditambahkan; T0 tetap ditolak.
  if p_kejadian = 'T0' or p_kejadian not in (
    'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12',
    'T13', 'T14',
    'Tj1', 'Tj2', 'Tj3', 'Tj4', 'Tj5'
  ) then
    raise exception 'KEJADIAN_JURNAL_TIDAK_VALID' using errcode = '22023';
  end if;

  -- Event Tj* wajib membawa work_order_id milik business; event T* tidak boleh.
  if p_kejadian in ('Tj1', 'Tj2', 'Tj3', 'Tj4', 'Tj5') then
    if p_work_order_id is null then
      raise exception 'WORK_ORDER_TIDAK_DITEMUKAN' using errcode = '22023';
    end if;
    if p_order_id is not null then
      raise exception 'JURNAL_PARAMETER_TIDAK_VALID' using errcode = '22023';
    end if;
    if not exists (
      select 1 from public.work_orders wo
      where wo.id = p_work_order_id
        and wo.business_id = p_business_id
    ) then
      raise exception 'WORK_ORDER_TIDAK_DITEMUKAN' using errcode = '22023';
    end if;
  elsif p_work_order_id is not null then
    raise exception 'JURNAL_PARAMETER_TIDAK_VALID' using errcode = '22023';
  end if;

  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) < 2 then
    raise exception 'JURNAL_BARIS_TIDAK_VALID' using errcode = '22023';
  end if;

  if not exists (select 1 from public.businesses where id = p_business_id) then
    raise exception 'BISNIS_TIDAK_DITEMUKAN' using errcode = '22023';
  end if;

  if p_reversi_dari_id is not null then
    select business_id, work_order_id into v_reversi_business, v_reversi_work_order
    from public.journal_entries
    where id = p_reversi_dari_id;

    if v_reversi_business is null or v_reversi_business <> p_business_id then
      raise exception 'REVERSI_JURNAL_TIDAK_VALID' using errcode = '22023';
    end if;

    if v_reversi_work_order is not null
       and p_work_order_id is distinct from v_reversi_work_order then
      raise exception 'REVERSI_JURNAL_TIDAK_VALID' using errcode = '22023';
    end if;

    select count(*)::int into v_reversi_count
    from public.journal_lines
    where entry_id = p_reversi_dari_id;

    if v_reversi_count <> jsonb_array_length(p_lines) then
      raise exception 'REVERSI_JURNAL_TIDAK_VALID' using errcode = '22023';
    end if;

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
    business_id, kejadian, tanggal, order_id, reversi_dari_id, keterangan, work_order_id
  )
  values (
    p_business_id, p_kejadian, p_tanggal, p_order_id, p_reversi_dari_id, v_keterangan,
    p_work_order_id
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

revoke all on function public.post_journal(
  uuid, text, timestamptz, uuid, uuid, jsonb, text, uuid
) from public;
revoke all on function public.post_journal(
  uuid, text, timestamptz, uuid, uuid, jsonb, text, uuid
) from anon;
revoke all on function public.post_journal(
  uuid, text, timestamptz, uuid, uuid, jsonb, text, uuid
) from authenticated;
revoke all on function public.post_journal(
  uuid, text, timestamptz, uuid, uuid, jsonb, text, uuid
) from service_role;

-- ============ 4. Helper _journal_work_event — template Tj1..Tj5 ============
create or replace function public._journal_work_event(
  p_business_id uuid,
  p_kejadian text,
  p_tanggal timestamptz,
  p_work_order_id uuid,
  p_konteks jsonb,
  p_reversi_dari_id uuid default null,
  p_keterangan text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_lines jsonb := '[]'::jsonb;
  v_jumlah bigint;
  v_total bigint;
  v_dp bigint;
  v_sisa bigint;
  v_material bigint;
  v_fee bigint;
  v_beban text;
  v_sumber text;
  v_kas_bank text;
  v_ket text := nullif(btrim(coalesce(p_keterangan, '')), '');
  v_konteks jsonb := coalesce(p_konteks, '{}'::jsonb);
begin
  if p_kejadian not in ('Tj1', 'Tj2', 'Tj3', 'Tj4', 'Tj5') then
    raise exception 'KEJADIAN_JURNAL_TIDAK_VALID' using errcode = '22023';
  end if;

  if v_ket is not null and char_length(v_ket) > 200 then
    raise exception 'KETERANGAN_TIDAK_VALID' using errcode = '22023';
  end if;

  case p_kejadian
    when 'Tj1' then
      if v_konteks->>'jumlah' is null then
        raise exception 'JURNAL_TEMPLATE_TIDAK_VALID' using errcode = '22023';
      end if;
      v_jumlah := (v_konteks->>'jumlah')::bigint;
      if v_jumlah <= 0 then
        raise exception 'JURNAL_TEMPLATE_TIDAK_VALID' using errcode = '22023';
      end if;
      v_sumber := upper(coalesce(v_konteks->>'sumber', 'KAS'));
      if v_sumber not in ('KAS', 'BANK') then
        raise exception 'SUMBER_TIDAK_VALID' using errcode = '22023';
      end if;
      v_kas_bank := case v_sumber when 'KAS' then '1-1010' else '1-1020' end;
      v_lines := jsonb_build_array(
        jsonb_build_object('account_kode', v_kas_bank, 'debit', v_jumlah, 'kredit', 0::bigint),
        jsonb_build_object('account_kode', '2-2010', 'debit', 0::bigint, 'kredit', v_jumlah)
      );

    when 'Tj2' then
      if v_konteks->>'estimated_total' is null then
        raise exception 'JURNAL_TEMPLATE_TIDAK_VALID' using errcode = '22023';
      end if;
      v_total := (v_konteks->>'estimated_total')::bigint;
      v_dp := coalesce((v_konteks->>'dp_received')::bigint, 0);
      if v_total <= 0 or v_dp < 0 or v_dp > v_total then
        raise exception 'JURNAL_TEMPLATE_TIDAK_VALID' using errcode = '22023';
      end if;
      v_sisa := v_total - v_dp;
      if v_dp > 0 then
        v_lines := v_lines || jsonb_build_array(
          jsonb_build_object('account_kode', '2-2010', 'debit', v_dp, 'kredit', 0::bigint)
        );
      end if;
      if v_sisa > 0 then
        v_lines := v_lines || jsonb_build_array(
          jsonb_build_object('account_kode', '1-1030', 'debit', v_sisa, 'kredit', 0::bigint)
        );
      end if;
      v_lines := v_lines || jsonb_build_array(
        jsonb_build_object('account_kode', '4-4010', 'debit', 0::bigint, 'kredit', v_total)
      );

    when 'Tj3' then
      v_material := coalesce((v_konteks->>'material_cost')::bigint, 0);
      v_fee := coalesce((v_konteks->>'technician_fee')::bigint, 0);
      if v_material < 0 or v_fee < 0 or (v_material + v_fee) <= 0 then
        raise exception 'JURNAL_TEMPLATE_TIDAK_VALID' using errcode = '22023';
      end if;
      v_total := v_material + v_fee;
      v_lines := jsonb_build_array(
        jsonb_build_object('account_kode', '5-5010', 'debit', v_total, 'kredit', 0::bigint)
      );
      if v_material > 0 then
        v_lines := v_lines || jsonb_build_array(
          jsonb_build_object('account_kode', '1-1040', 'debit', 0::bigint, 'kredit', v_material)
        );
      end if;
      if v_fee > 0 then
        v_lines := v_lines || jsonb_build_array(
          jsonb_build_object('account_kode', '6-6020', 'debit', 0::bigint, 'kredit', v_fee)
        );
      end if;

    when 'Tj4' then
      if v_konteks->>'jumlah' is null then
        raise exception 'JURNAL_TEMPLATE_TIDAK_VALID' using errcode = '22023';
      end if;
      v_jumlah := (v_konteks->>'jumlah')::bigint;
      if v_jumlah <= 0 then
        raise exception 'JURNAL_TEMPLATE_TIDAK_VALID' using errcode = '22023';
      end if;
      v_sumber := upper(coalesce(v_konteks->>'sumber', 'KAS'));
      if v_sumber not in ('KAS', 'BANK') then
        raise exception 'SUMBER_TIDAK_VALID' using errcode = '22023';
      end if;
      v_kas_bank := case v_sumber when 'KAS' then '1-1010' else '1-1020' end;
      v_lines := jsonb_build_array(
        jsonb_build_object('account_kode', v_kas_bank, 'debit', v_jumlah, 'kredit', 0::bigint),
        jsonb_build_object('account_kode', '1-1030', 'debit', 0::bigint, 'kredit', v_jumlah)
      );

    when 'Tj5' then
      if v_konteks->>'jumlah' is null then
        raise exception 'JURNAL_TEMPLATE_TIDAK_VALID' using errcode = '22023';
      end if;
      v_jumlah := (v_konteks->>'jumlah')::bigint;
      if v_jumlah <= 0 then
        raise exception 'JURNAL_TEMPLATE_TIDAK_VALID' using errcode = '22023';
      end if;
      v_beban := v_konteks->>'beban_kode';
      if v_beban is null or v_beban not in ('5-5010', '6-6040') then
        raise exception 'BEBAN_TIDAK_VALID' using errcode = '22023';
      end if;
      v_sumber := upper(coalesce(v_konteks->>'sumber', 'KAS'));
      v_kas_bank := case v_sumber
        when 'KAS' then '1-1010'
        when 'BANK' then '1-1020'
        when 'UTANG_SUPPLIER' then '2-2020'
        else null
      end;
      if v_kas_bank is null then
        raise exception 'SUMBER_TIDAK_VALID' using errcode = '22023';
      end if;
      v_lines := jsonb_build_array(
        jsonb_build_object('account_kode', v_beban, 'debit', v_jumlah, 'kredit', 0::bigint),
        jsonb_build_object('account_kode', v_kas_bank, 'debit', 0::bigint, 'kredit', v_jumlah)
      );
  end case;

  return public.post_journal(
    p_business_id,
    p_kejadian,
    p_tanggal,
    null::uuid,
    p_reversi_dari_id,
    v_lines,
    v_ket,
    p_work_order_id
  );
end;
$$;

revoke all on function public._journal_work_event(
  uuid, text, timestamptz, uuid, jsonb, uuid, text
) from public, anon, authenticated, service_role;

-- ============ 5. Helper reversal entri Work Order (guard double reversal) ============
create or replace function public._work_reverse_entry(
  p_entry_id uuid,
  p_tanggal timestamptz,
  p_work_order_id uuid,
  p_keterangan text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_business uuid;
  v_kejadian text;
  v_work_order uuid;
  v_lines jsonb := '[]'::jsonb;
  v_line record;
  v_ket text := nullif(btrim(coalesce(p_keterangan, '')), '');
begin
  select business_id, kejadian, work_order_id
  into v_business, v_kejadian, v_work_order
  from public.journal_entries
  where id = p_entry_id;

  if v_business is null then
    raise exception 'JURNAL_ASAL_TIDAK_DITEMUKAN' using errcode = '22023';
  end if;
  if v_work_order is null or v_work_order <> p_work_order_id then
    raise exception 'REVERSI_JURNAL_TIDAK_VALID' using errcode = '22023';
  end if;
  if v_kejadian not in ('Tj2', 'Tj3') then
    raise exception 'REVERSI_JURNAL_TIDAK_VALID' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.journal_entries
    where reversi_dari_id = p_entry_id
  ) then
    raise exception 'SUDAH_DIREVERSI' using errcode = '22023';
  end if;

  for v_line in
    select a.kode, jl.debit, jl.kredit
    from public.journal_lines jl
    join public.accounts a on a.id = jl.account_id
    where jl.entry_id = p_entry_id
  loop
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object(
        'account_kode', v_line.kode,
        'debit', v_line.kredit,
        'kredit', v_line.debit
      )
    );
  end loop;

  if jsonb_array_length(v_lines) < 2 then
    raise exception 'REVERSI_JURNAL_TIDAK_VALID' using errcode = '22023';
  end if;

  return public.post_journal(
    v_business,
    v_kejadian,
    p_tanggal,
    null::uuid,
    p_entry_id,
    v_lines,
    v_ket,
    p_work_order_id
  );
end;
$$;

revoke all on function public._work_reverse_entry(uuid, timestamptz, uuid, text)
  from public, anon, authenticated, service_role;

-- ============ 6. Helper catat expense Work Order (Tj5) ============
create or replace function public._work_insert_expense(
  p_work_order_id uuid,
  p_business_id uuid,
  p_jumlah bigint,
  p_beban_kode text,
  p_sumber text,
  p_keterangan text,
  p_recorded_by uuid,
  p_tanggal timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_payment_id uuid;
  v_entry_id uuid;
  v_nomor text;
  v_ket text := nullif(btrim(coalesce(p_keterangan, '')), '');
  v_jurnal_ket text;
begin
  if p_jumlah is null or p_jumlah <= 0 then
    raise exception 'JUMLAH_TIDAK_VALID' using errcode = '22023';
  end if;
  if p_beban_kode is null or p_beban_kode not in ('5-5010', '6-6040') then
    raise exception 'BEBAN_TIDAK_VALID' using errcode = '22023';
  end if;
  if p_sumber is null or p_sumber not in ('KAS', 'BANK', 'UTANG_SUPPLIER') then
    raise exception 'SUMBER_TIDAK_VALID' using errcode = '22023';
  end if;
  if v_ket is not null and char_length(v_ket) > 200 then
    raise exception 'KETERANGAN_TIDAK_VALID' using errcode = '22023';
  end if;

  select w.nomor into v_nomor
  from public.work_orders w
  where w.id = p_work_order_id
    and w.business_id = p_business_id;
  if v_nomor is null then
    raise exception 'WORK_ORDER_TIDAK_DITEMUKAN' using errcode = 'P0002';
  end if;

  insert into public.work_payments (
    work_order_id, type, amount, method, sumber, beban_kode, keterangan,
    received_at, recorded_by
  )
  values (
    p_work_order_id, 'expense', p_jumlah, null, p_sumber, p_beban_kode, v_ket,
    p_tanggal, p_recorded_by
  )
  returning id into v_payment_id;

  v_jurnal_ket := left(format('Work Order %s: %s', v_nomor, coalesce(v_ket, 'biaya')), 200);

  v_entry_id := public._journal_work_event(
    p_business_id,
    'Tj5',
    p_tanggal,
    p_work_order_id,
    jsonb_build_object(
      'jumlah', p_jumlah,
      'beban_kode', p_beban_kode,
      'sumber', p_sumber
    ),
    null::uuid,
    v_jurnal_ket
  );

  return jsonb_build_object(
    'payment_id', v_payment_id,
    'journal_entry_id', v_entry_id
  );
end;
$$;

revoke all on function public._work_insert_expense(
  uuid, uuid, bigint, text, text, text, uuid, timestamptz
) from public, anon, authenticated, service_role;

-- ============ 7. Helper refresh cache pembayaran (single source work_payments) ============
create or replace function public._work_refresh_payment_cache(p_work_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_est bigint;
  v_dp bigint;
  v_paid bigint;
  v_status public.payment_status;
begin
  select w.estimated_total, w.payment_status
  into v_est, v_status
  from public.work_orders w
  where w.id = p_work_order_id;
  if v_est is null then
    raise exception 'WORK_ORDER_TIDAK_DITEMUKAN' using errcode = 'P0002';
  end if;

  select
    coalesce(sum(case when wp.type = 'dp' then wp.amount else 0 end), 0)::bigint,
    coalesce(sum(case when wp.type in ('dp', 'payment') then wp.amount else 0 end), 0)::bigint
  into v_dp, v_paid
  from public.work_payments wp
  where wp.work_order_id = p_work_order_id;

  if v_paid >= v_est then
    v_status := 'paid'::public.payment_status;
  elsif v_paid > 0 then
    v_status := 'dp_received'::public.payment_status;
  end if;

  update public.work_orders
  set dp_received = v_dp,
      payment_status = v_status
  where id = p_work_order_id;

  return jsonb_build_object(
    'dp_received', v_dp::text,
    'payment_status', v_status::text,
    'sisa_tagihan', greatest(v_est - v_paid, 0)::text
  );
end;
$$;

revoke all on function public._work_refresh_payment_cache(uuid)
  from public, anon, authenticated, service_role;

-- ============ 8. Helper koreksi mundur: reverse Tj2/Tj3 aktif + buka completed ============
create or replace function public._work_reverse_completion(p_work_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_business uuid;
  v_status public.work_order_status;
  v_nomor text;
  v_now timestamptz := now();
  v_rec record;
  v_reversal uuid;
  v_entries jsonb := '[]'::jsonb;
  v_count integer := 0;
begin
  select w.business_id, w.status, w.nomor
  into v_business, v_status, v_nomor
  from public.work_orders w
  where w.id = p_work_order_id
  for update;

  if v_business is null then
    raise exception 'WORK_ORDER_TIDAK_DITEMUKAN' using errcode = 'P0002';
  end if;
  if v_status <> 'completed'::public.work_order_status then
    raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
  end if;

  for v_rec in
    select je.id, je.kejadian
    from public.journal_entries je
    where je.business_id = v_business
      and je.work_order_id = p_work_order_id
      and je.kejadian in ('Tj2', 'Tj3')
      and je.reversi_dari_id is null
      and not exists (
        select 1 from public.journal_entries r
        where r.reversi_dari_id = je.id
      )
    order by je.created_at, je.id
  loop
    v_reversal := public._work_reverse_entry(
      v_rec.id,
      v_now,
      p_work_order_id,
      format('Koreksi mundur Work Order %s (%s)', v_nomor, v_rec.kejadian)
    );
    v_entries := v_entries || jsonb_build_array(
      jsonb_build_object(
        'original_entry_id', v_rec.id,
        'reversal_entry_id', v_reversal,
        'kejadian', v_rec.kejadian
      )
    );
    v_count := v_count + 1;
  end loop;

  if v_count = 0 then
    raise exception 'JURNAL_TIDAK_DITEMUKAN' using errcode = '22023';
  end if;

  update public.work_orders
  set status = 'in_progress'::public.work_order_status,
      completed_at = null,
      completed_by = null
  where id = p_work_order_id;

  return jsonb_build_object(
    'status', 'in_progress',
    'reversed', v_entries
  );
end;
$$;

revoke all on function public._work_reverse_completion(uuid)
  from public, anon, authenticated, service_role;

-- ============ 9. RPC submit_completion_proof ============
create or replace function public.submit_completion_proof(
  p_work_order_id uuid,
  p_received_by text,
  p_biaya_tambahan jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_business uuid;
  v_status public.work_order_status;
  v_proof_submitted timestamptz;
  v_is_admin boolean;
  v_is_tech boolean;
  v_received text := btrim(coalesce(p_received_by, ''));
  v_now timestamptz := now();
  v_item jsonb;
  v_amt_txt text;
  v_amt bigint;
  v_beban text;
  v_sumber text;
  v_ket text;
  v_created jsonb := '[]'::jsonb;
  v_hasil jsonb;
begin
  if v_uid is null then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;

  select w.business_id, w.status, w.proof_submitted_at
  into v_business, v_status, v_proof_submitted
  from public.work_orders w
  where w.id = p_work_order_id
  for update;

  if v_business is null then
    raise exception 'WORK_ORDER_TIDAK_DITEMUKAN' using errcode = 'P0002';
  end if;

  v_is_admin := public._work_is_owner_admin(v_business);
  v_is_tech := public._work_is_assigned_technician(p_work_order_id);
  if not v_is_admin and not v_is_tech then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;

  if v_status <> 'in_progress'::public.work_order_status then
    raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
  end if;
  if v_proof_submitted is not null then
    raise exception 'BUKTI_SUDAH_DIKIRIM' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.work_photos ph
    where ph.work_order_id = p_work_order_id
      and ph.type = 'after'::public.photo_type
  ) then
    raise exception 'FOTO_AFTER_WAJIB' using errcode = '22023';
  end if;
  if char_length(v_received) < 1 or char_length(v_received) > 120 then
    raise exception 'NAMA_PENERIMA_WAJIB' using errcode = '22023';
  end if;

  if p_biaya_tambahan is not null and p_biaya_tambahan <> 'null'::jsonb then
    if jsonb_typeof(p_biaya_tambahan) <> 'array' then
      raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
    end if;
    for v_item in select value from jsonb_array_elements(p_biaya_tambahan) loop
      if jsonb_typeof(v_item) <> 'object' then
        raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
      end if;
      v_amt_txt := btrim(coalesce(v_item->>'amount', ''));
      if v_amt_txt !~ '^[1-9][0-9]*$' then
        raise exception 'JUMLAH_TIDAK_VALID' using errcode = '22023';
      end if;
      v_amt := v_amt_txt::bigint;
      v_beban := v_item->>'beban_kode';
      v_sumber := upper(btrim(coalesce(v_item->>'sumber', '')));
      v_ket := nullif(btrim(coalesce(v_item->>'keterangan', '')), '');
      v_hasil := public._work_insert_expense(
        p_work_order_id, v_business, v_amt, v_beban, v_sumber, v_ket, v_uid, v_now
      );
      v_created := v_created || jsonb_build_array(v_hasil);
    end loop;
  end if;

  update public.work_orders
  set proof_submitted_at = v_now,
      proof_submitted_by = v_uid,
      received_by = v_received,
      received_at = v_now
  where id = p_work_order_id;

  return jsonb_build_object(
    'proof_submitted_at', v_now,
    'proof_submitted_by', v_uid,
    'received_by', v_received,
    'received_at', v_now,
    'status', 'in_progress',
    'biaya_tambahan', v_created
  );
end;
$$;

revoke all on function public.submit_completion_proof(uuid, text, jsonb)
  from public, anon, service_role;
grant execute on function public.submit_completion_proof(uuid, text, jsonb)
  to authenticated;

-- ============ 10. RPC mark_completed (Owner/Admin only -> Tj2 + Tj3) ============
create or replace function public.mark_completed(p_work_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_business uuid;
  v_status public.work_order_status;
  v_nomor text;
  v_est bigint;
  v_dp bigint;
  v_material bigint;
  v_fee bigint;
  v_proof timestamptz;
  v_now timestamptz := now();
  v_tj2 uuid;
  v_tj3 uuid := null;
begin
  if v_uid is null then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;

  select w.business_id, w.status, w.nomor, w.estimated_total, w.dp_received,
         w.material_cost, w.technician_fee, w.proof_submitted_at
  into v_business, v_status, v_nomor, v_est, v_dp, v_material, v_fee, v_proof
  from public.work_orders w
  where w.id = p_work_order_id
  for update;

  if v_business is null then
    raise exception 'WORK_ORDER_TIDAK_DITEMUKAN' using errcode = 'P0002';
  end if;
  if not public._work_is_owner_admin(v_business) then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;
  if v_status <> 'in_progress'::public.work_order_status then
    raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
  end if;
  if v_proof is null then
    raise exception 'BUKTI_BELUM_DIKIRIM' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.work_photos ph
    where ph.work_order_id = p_work_order_id
      and ph.type = 'after'::public.photo_type
  ) then
    raise exception 'FOTO_AFTER_WAJIB' using errcode = '22023';
  end if;
  if exists (
    select 1
    from public.journal_entries je
    where je.business_id = v_business
      and je.work_order_id = p_work_order_id
      and je.kejadian in ('Tj2', 'Tj3')
      and je.reversi_dari_id is null
      and not exists (
        select 1 from public.journal_entries r
        where r.reversi_dari_id = je.id
      )
  ) then
    raise exception 'JURNAL_SUDAH_ADA' using errcode = '22023';
  end if;

  v_tj2 := public._journal_work_event(
    v_business,
    'Tj2',
    v_now,
    p_work_order_id,
    jsonb_build_object('estimated_total', v_est, 'dp_received', v_dp),
    null::uuid,
    format('Selesai Work Order %s', v_nomor)
  );

  if v_material + v_fee > 0 then
    v_tj3 := public._journal_work_event(
      v_business,
      'Tj3',
      v_now,
      p_work_order_id,
      jsonb_build_object('material_cost', v_material, 'technician_fee', v_fee),
      null::uuid,
      format('HPP Work Order %s', v_nomor)
    );
  end if;

  update public.work_orders
  set status = 'completed'::public.work_order_status,
      completed_at = v_now,
      completed_by = v_uid
  where id = p_work_order_id;

  return jsonb_build_object(
    'status', 'completed',
    'completed_at', v_now,
    'completed_by', v_uid,
    'tj2_entry_id', v_tj2,
    'tj3_entry_id', v_tj3
  );
end;
$$;

revoke all on function public.mark_completed(uuid)
  from public, anon, service_role;
grant execute on function public.mark_completed(uuid)
  to authenticated;

-- ============ 11. RPC record_work_payment (dp/payment/expense + cache + Tj1/Tj4/Tj5) ============
create or replace function public.record_work_payment(
  p_work_order_id uuid,
  p_tipe text,
  p_jumlah bigint,
  p_sumber text default 'KAS',
  p_metode text default 'TRANSFER',
  p_beban_kode text default null,
  p_keterangan text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_business uuid;
  v_status public.work_order_status;
  v_est bigint;
  v_tipe text := lower(btrim(coalesce(p_tipe, '')));
  v_jumlah bigint := p_jumlah;
  v_sumber text := upper(btrim(coalesce(p_sumber, '')));
  v_metode text := upper(btrim(coalesce(p_metode, '')));
  v_beban text := nullif(btrim(coalesce(p_beban_kode, '')), '');
  v_ket text := nullif(btrim(coalesce(p_keterangan, '')), '');
  v_now timestamptz := now();
  v_payment_id uuid;
  v_entry_id uuid;
  v_cache jsonb;
  v_dp_sum bigint;
  v_paid_sum bigint;
  v_remaining bigint;
  v_hasil jsonb;
begin
  if v_uid is null then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;

  select w.business_id, w.status, w.estimated_total
  into v_business, v_status, v_est
  from public.work_orders w
  where w.id = p_work_order_id
  for update;

  if v_business is null then
    raise exception 'WORK_ORDER_TIDAK_DITEMUKAN' using errcode = 'P0002';
  end if;
  if not public._work_is_owner_admin(v_business) then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;

  if v_tipe not in ('dp', 'payment', 'expense') then
    raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
  end if;
  if v_jumlah is null or v_jumlah <= 0 then
    raise exception 'JUMLAH_TIDAK_VALID' using errcode = '22023';
  end if;
  if v_ket is not null and char_length(v_ket) > 200 then
    raise exception 'KETERANGAN_TIDAK_VALID' using errcode = '22023';
  end if;

  if v_tipe = 'expense' then
    v_hasil := public._work_insert_expense(
      p_work_order_id, v_business, v_jumlah, v_beban, v_sumber, v_ket, v_uid, v_now
    );
    v_cache := public._work_refresh_payment_cache(p_work_order_id);
    return jsonb_build_object(
      'id', v_hasil->>'payment_id',
      'tipe', 'expense',
      'jumlah', v_jumlah::text,
      'dp_received', v_cache->>'dp_received',
      'payment_status', v_cache->>'payment_status',
      'sisa_tagihan', v_cache->>'sisa_tagihan',
      'journal_entry_id', v_hasil->>'journal_entry_id'
    );
  end if;

  if v_sumber not in ('KAS', 'BANK') then
    raise exception 'SUMBER_TIDAK_VALID' using errcode = '22023';
  end if;
  if v_beban is not null then
    raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
  end if;
  if v_metode not in ('TRANSFER', 'COD', 'QRIS', 'LAINNYA') then
    raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
  end if;

  if v_tipe = 'dp' then
    if v_status = 'completed'::public.work_order_status then
      raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
    end if;
    select coalesce(sum(wp.amount), 0)::bigint into v_dp_sum
    from public.work_payments wp
    where wp.work_order_id = p_work_order_id
      and wp.type = 'dp';
    if v_dp_sum + v_jumlah > v_est then
      raise exception 'KELEBIHAN_BAYAR' using errcode = '22023';
    end if;

    insert into public.work_payments (
      work_order_id, type, amount, method, sumber, beban_kode, keterangan,
      received_at, recorded_by
    )
    values (
      p_work_order_id, 'dp', v_jumlah, v_metode, v_sumber, null, v_ket,
      v_now, v_uid
    )
    returning id into v_payment_id;

    v_entry_id := public._journal_work_event(
      v_business,
      'Tj1',
      v_now,
      p_work_order_id,
      jsonb_build_object('jumlah', v_jumlah, 'sumber', v_sumber),
      null::uuid,
      left(format('DP Work Order: %s', coalesce(v_ket, 'DP')), 200)
    );

  elsif v_tipe = 'payment' then
    if v_status <> 'completed'::public.work_order_status then
      raise exception 'BELUM_SELESAI' using errcode = '22023';
    end if;
    select coalesce(sum(case when wp.type in ('dp', 'payment') then wp.amount else 0 end), 0)::bigint
    into v_paid_sum
    from public.work_payments wp
    where wp.work_order_id = p_work_order_id;
    v_remaining := v_est - v_paid_sum;
    if v_remaining <= 0 or v_jumlah > v_remaining then
      raise exception 'KELEBIHAN_BAYAR' using errcode = '22023';
    end if;

    insert into public.work_payments (
      work_order_id, type, amount, method, sumber, beban_kode, keterangan,
      received_at, recorded_by
    )
    values (
      p_work_order_id, 'payment', v_jumlah, v_metode, v_sumber, null, v_ket,
      v_now, v_uid
    )
    returning id into v_payment_id;

    v_entry_id := public._journal_work_event(
      v_business,
      'Tj4',
      v_now,
      p_work_order_id,
      jsonb_build_object('jumlah', v_jumlah, 'sumber', v_sumber),
      null::uuid,
      left(format('Pelunasan Work Order: %s', coalesce(v_ket, 'Pelunasan')), 200)
    );
  end if;

  v_cache := public._work_refresh_payment_cache(p_work_order_id);

  return jsonb_build_object(
    'id', v_payment_id,
    'tipe', v_tipe,
    'jumlah', v_jumlah::text,
    'dp_received', v_cache->>'dp_received',
    'payment_status', v_cache->>'payment_status',
    'sisa_tagihan', v_cache->>'sisa_tagihan',
    'journal_entry_id', v_entry_id
  );
end;
$$;

revoke all on function public.record_work_payment(
  uuid, text, bigint, text, text, text, text
) from public, anon, service_role;
grant execute on function public.record_work_payment(
  uuid, text, bigint, text, text, text, text
) to authenticated;

-- ============ 12. RPC get_public_work_order (publik, masking, 404 parity) ============
create or replace function public.get_public_work_order(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_wo public.work_orders%rowtype;
  v_teknisi text;
  v_paid bigint;
  v_sisa bigint;
begin
  if p_token is null or p_token !~ '^wrk_[0-9a-f]{32}$' then
    return null;
  end if;

  select * into v_wo
  from public.work_orders
  where share_token = p_token;

  if not found then
    return null;
  end if;

  select m.nama into v_teknisi
  from public.business_members m
  where m.id = v_wo.assigned_technician_id;

  select coalesce(sum(wp.amount), 0)::bigint into v_paid
  from public.work_payments wp
  where wp.work_order_id = v_wo.id
    and wp.type in ('dp', 'payment');

  v_sisa := greatest(v_wo.estimated_total - v_paid, 0);

  return jsonb_build_object(
    'nomor', v_wo.nomor,
    'title', v_wo.title,
    'description', v_wo.description,
    'status', v_wo.status,
    'target_date', v_wo.target_date,
    'target_time', v_wo.target_time,
    'teknisi_nama', v_teknisi,
    'pic_name', v_wo.pic_name,
    'pic_phone', public._mask_telepon(v_wo.pic_phone),
    'estimated_total', v_wo.estimated_total::text,
    'sisa_tagihan', v_sisa::text,
    'progress_note', v_wo.progress_note,
    'proof_submitted_at', v_wo.proof_submitted_at,
    'received_by', v_wo.received_by,
    'received_at', v_wo.received_at,
    'completed_at', v_wo.completed_at,
    'checklist', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'title', c.title,
          'is_done', c.is_done,
          'order_index', c.order_index
        ) order by c.order_index, c.created_at
      )
      from public.work_checklists c
      where c.work_order_id = v_wo.id
    ), '[]'::jsonb),
    'photos', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'type', ph.type,
          'caption', ph.caption,
          'uploaded_at', ph.uploaded_at,
          'storage_path', ph.storage_path
        ) order by ph.uploaded_at, ph.id
      )
      from public.work_photos ph
      where ph.work_order_id = v_wo.id
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.get_public_work_order(text)
  from public, service_role;
grant execute on function public.get_public_work_order(text)
  to anon, authenticated;

-- ============ 13. update_work_progress — tambah koreksi mundur completed -> in_progress ============
create or replace function public.update_work_progress(
  p_work_order_id uuid,
  p_status text default null,
  p_progress_note text default null,
  p_checklist jsonb default null,
  p_photos jsonb default null,
  p_target_date date default null,
  p_target_time time default null,
  p_payment_status text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_business uuid;
  v_status public.work_order_status;
  v_is_admin boolean;
  v_is_tech boolean;
  v_new_status public.work_order_status := null;
  v_new_payment public.payment_status := null;
  v_note text;
  v_op jsonb;
  v_action text;
  v_title text;
  v_item_id uuid;
  v_order integer;
  v_custom boolean;
  v_done boolean;
  v_photo jsonb;
  v_type_text text;
  v_type public.photo_type;
  v_path text;
  v_caption text;
  v_parts text[];
  v_paid bigint;
begin
  if v_uid is null then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;

  select business_id, status into v_business, v_status
  from public.work_orders
  where id = p_work_order_id
  for update;

  if v_business is null then
    raise exception 'WORK_ORDER_TIDAK_DITEMUKAN' using errcode = 'P0002';
  end if;

  v_is_admin := public._work_is_owner_admin(v_business);
  v_is_tech := public._work_is_assigned_technician(p_work_order_id);

  if not v_is_admin and not v_is_tech then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;

  if not v_is_admin then
    if p_target_date is not null or p_target_time is not null
       or p_payment_status is not null then
      raise exception 'AKSES_DITOLAK' using errcode = '42501';
    end if;
  end if;

  -- Koreksi mundur Owner/Admin dari completed -> in_progress (+ reversal Tj2/Tj3).
  if v_status = 'completed'::public.work_order_status then
    if not v_is_admin then
      raise exception 'AKSES_DITOLAK' using errcode = '42501';
    end if;
    if p_status is distinct from 'in_progress' then
      raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
    end if;
    perform public._work_reverse_completion(p_work_order_id);
    v_status := 'in_progress'::public.work_order_status;
  end if;

  if p_status is not null then
    if p_status not in ('survey', 'scheduled', 'in_progress', 'completed') then
      raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
    end if;

    if v_is_admin then
      if p_status = 'completed' then
        raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
      end if;
      if not (
        (v_status = 'scheduled'::public.work_order_status
          and p_status in ('scheduled', 'in_progress'))
        or (v_status = 'in_progress'::public.work_order_status
          and p_status in ('scheduled', 'in_progress'))
        or (v_status = 'survey'::public.work_order_status and p_status = 'survey')
      ) then
        raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
      end if;
    else
      if p_status <> 'in_progress' then
        raise exception 'AKSES_DITOLAK' using errcode = '42501';
      end if;
      if v_status not in ('scheduled'::public.work_order_status, 'in_progress'::public.work_order_status) then
        raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
      end if;
    end if;

    v_new_status := p_status::public.work_order_status;
  end if;

  if p_progress_note is not null then
    v_note := nullif(btrim(p_progress_note), '');
    if char_length(coalesce(v_note, '')) > 500 then
      raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
    end if;
  end if;

  if p_payment_status is not null then
    if p_payment_status not in ('pending', 'unpaid') then
      raise exception 'STATUS_PEMBAYARAN_TIDAK_VALID' using errcode = '22023';
    end if;
    select coalesce(sum(wp.amount), 0)::bigint into v_paid
    from public.work_payments wp
    where wp.work_order_id = p_work_order_id
      and wp.type in ('dp', 'payment');
    if v_paid <> 0 then
      raise exception 'STATUS_PEMBAYARAN_TIDAK_VALID' using errcode = '22023';
    end if;
    v_new_payment := p_payment_status::public.payment_status;
  end if;

  if p_checklist is not null and p_checklist <> 'null'::jsonb then
    if jsonb_typeof(p_checklist) <> 'array' then
      raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
    end if;

    for v_op in select value from jsonb_array_elements(p_checklist) loop
      if jsonb_typeof(v_op) <> 'object' then
        raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
      end if;
      v_action := v_op->>'action';
      if v_action is null then
        raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
      end if;

      if v_action = 'add' then
        v_title := btrim(coalesce(v_op->>'title', ''));
        if char_length(v_title) < 1 or char_length(v_title) > 160 then
          raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
        end if;
        v_custom := true;
        if v_op ? 'is_custom' and v_op->'is_custom' <> 'null'::jsonb then
          if jsonb_typeof(v_op->'is_custom') <> 'boolean' then
            raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
          end if;
          v_custom := (v_op->>'is_custom')::boolean;
        end if;
        select coalesce(max(c.order_index) + 1, 0) into v_order
        from public.work_checklists c
        where c.work_order_id = p_work_order_id;
        insert into public.work_checklists (work_order_id, title, is_custom, order_index)
        values (p_work_order_id, v_title, v_custom, v_order);

      elsif v_action in ('toggle', 'rename', 'delete') then
        if v_op->>'id' is null then
          raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
        end if;
        select c.id into v_item_id
        from public.work_checklists c
        where c.id::text = (v_op->>'id')
          and c.work_order_id = p_work_order_id;
        if v_item_id is null then
          raise exception 'CHECKLIST_TIDAK_DITEMUKAN' using errcode = '22023';
        end if;

        if v_action = 'toggle' then
          if v_op->'is_done' is null or jsonb_typeof(v_op->'is_done') <> 'boolean' then
            raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
          end if;
          v_done := (v_op->>'is_done')::boolean;
          update public.work_checklists
          set is_done = v_done,
              done_at = case when v_done then now() else null end,
              done_by = case when v_done then v_uid else null end
          where id = v_item_id;

        elsif v_action = 'rename' then
          v_title := btrim(coalesce(v_op->>'title', ''));
          if char_length(v_title) < 1 or char_length(v_title) > 160 then
            raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
          end if;
          update public.work_checklists set title = v_title where id = v_item_id;

        else
          delete from public.work_checklists where id = v_item_id;
        end if;

      else
        raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
      end if;
    end loop;
  end if;

  if p_photos is not null and p_photos <> 'null'::jsonb then
    if jsonb_typeof(p_photos) <> 'array' then
      raise exception 'FOTO_TIDAK_VALID' using errcode = '22023';
    end if;

    for v_photo in select value from jsonb_array_elements(p_photos) loop
      if jsonb_typeof(v_photo) <> 'object' then
        raise exception 'FOTO_TIDAK_VALID' using errcode = '22023';
      end if;
      v_type_text := v_photo->>'type';
      if v_type_text is null or v_type_text not in ('before', 'progress', 'after') then
        raise exception 'FOTO_TIDAK_VALID' using errcode = '22023';
      end if;
      v_type := v_type_text::public.photo_type;

      v_path := v_photo->>'storage_path';
      if v_path is null or char_length(v_path) > 300 then
        raise exception 'FOTO_TIDAK_VALID' using errcode = '22023';
      end if;
      v_parts := string_to_array(v_path, '/');
      if array_length(v_parts, 1) <> 3 then
        raise exception 'PATH_FOTO_TIDAK_VALID' using errcode = '22023';
      end if;
      if v_parts[1] <> v_business::text or v_parts[2] <> p_work_order_id::text then
        raise exception 'PATH_FOTO_TIDAK_VALID' using errcode = '22023';
      end if;
      if v_parts[3] !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$' then
        raise exception 'PATH_FOTO_TIDAK_VALID' using errcode = '22023';
      end if;

      v_caption := nullif(btrim(coalesce(v_photo->>'caption', '')), '');
      if v_caption is not null and char_length(v_caption) > 200 then
        raise exception 'FOTO_TIDAK_VALID' using errcode = '22023';
      end if;

      insert into public.work_photos (
        work_order_id, type, storage_path, caption, uploaded_by
      )
      values (p_work_order_id, v_type, v_path, v_caption, v_uid);
    end loop;
  end if;

  update public.work_orders
  set status = coalesce(v_new_status, status),
      progress_note = case when p_progress_note is not null then v_note else progress_note end,
      target_date = case when p_target_date is not null then p_target_date else target_date end,
      target_time = case when p_target_time is not null then p_target_time else target_time end,
      payment_status = coalesce(v_new_payment, payment_status)
  where id = p_work_order_id;

  return jsonb_build_object(
    'id', p_work_order_id,
    'status', (select wo.status::text from public.work_orders wo where wo.id = p_work_order_id),
    'progress_note', (select wo.progress_note from public.work_orders wo where wo.id = p_work_order_id),
    'proof_submitted_at', (select wo.proof_submitted_at from public.work_orders wo where wo.id = p_work_order_id),
    'completed_at', (select wo.completed_at from public.work_orders wo where wo.id = p_work_order_id),
    'checklist', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', c.id, 'title', c.title, 'is_custom', c.is_custom,
          'order_index', c.order_index, 'is_done', c.is_done,
          'done_at', c.done_at, 'done_by', c.done_by
        ) order by c.order_index, c.created_at
      )
      from public.work_checklists c
      where c.work_order_id = p_work_order_id
    ), '[]'::jsonb),
    'photos', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', ph.id, 'type', ph.type, 'storage_path', ph.storage_path,
          'caption', ph.caption, 'uploaded_at', ph.uploaded_at,
          'uploaded_by', ph.uploaded_by
        ) order by ph.uploaded_at, ph.id
      )
      from public.work_photos ph
      where ph.work_order_id = p_work_order_id
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.update_work_progress(
  uuid, text, text, jsonb, jsonb, date, time, text
) from public, anon, service_role;
grant execute on function public.update_work_progress(
  uuid, text, text, jsonb, jsonb, date, time, text
) to authenticated;

comment on function public._journal_work_event(uuid, text, timestamptz, uuid, jsonb, uuid, text) is
  'Fase 7 Work Order: builder lines jurnal Tj1–Tj5 lalu post_journal 8-arg (internal).';
comment on function public.record_work_payment(uuid, text, bigint, text, text, text, text) is
  'Fase 7 Work Order: single source pembayaran via work_payments (dp/payment/expense) + cache + Tj1/Tj4/Tj5.';
comment on function public.get_public_work_order(text) is
  'Fase 7 Work Order: halaman publik by share_token wrk_; masking PII; tanpa HPP/alamat/keuangan internal.';

commit;
