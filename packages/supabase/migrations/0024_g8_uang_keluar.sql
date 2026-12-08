-- 0024_g8_uang_keluar.sql — G8 Catat Pengeluaran + reversi koreksi.
-- ACC founder 8 Des 2026 (amendemen freeze); kontrak: plans/W4-G8-UANG-KELUAR.md
-- (C1–C4, K1–K2) + docs/ACCOUNTING-RULES.md (T9, COA BEBAN 6-6010..6-6050)
-- + rules/01 §2/§4/§8 + HARD-RULES #1/#2.
-- Additive: 2 fungsi + grant/revoke. TIDAK menyentuh post_journal/_post_payment,
-- TIDAK menambah kolom/tabel/enum. Jurnal tetap immutable (koreksi = reversi).
-- K1: TANPA p_catatan (tabel jurnal tidak punya kolom keterangan -> backlog).

-- ============ 1. Catat pengeluaran (T9: debit BEBAN pilihan, kredit Kas/Bank) ============
create or replace function public.catat_pengeluaran(
  p_beban_kode text,
  p_jumlah bigint,
  p_sumber text,
  p_tanggal timestamptz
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

  -- C1: kategori = 5 akun BEBAN existing, mapping 1:1 (tanpa akun baru).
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

  -- Satu-satunya jalur posting: post_journal (HARD-RULES #1; assertion
  -- debit=kredit + trigger DEFERRED di engine).
  return public.post_journal(
    v_business_id,
    'T9',
    coalesce(p_tanggal, now()),
    null,
    null,
    jsonb_build_array(
      jsonb_build_object('account_kode', v_beban, 'debit', p_jumlah, 'kredit', 0),
      jsonb_build_object('account_kode', v_akun_lawan, 'debit', 0, 'kredit', p_jumlah)
    )
  );
end;
$$;

-- ============ 2. Reversi pengeluaran (koreksi; jurnal immutable) ============
-- C2: post_journal TIDAK mencegah reversi ganda -> guard "belum direversi" di sini
-- (RED-tested di packages/supabase/tests/0024_g8_uang_keluar_test.sql #22).
create or replace function public.reversi_pengeluaran(p_entry_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_business_id uuid;
  v_entry_business uuid;
  v_kejadian text;
  v_sudah integer;
  v_lines jsonb;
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

  if p_entry_id is null then
    raise exception 'REVERSI_TIDAK_VALID' using errcode = '22023';
  end if;

  select business_id, kejadian into v_entry_business, v_kejadian
  from public.journal_entries
  where id = p_entry_id;

  if v_entry_business is null
     or v_entry_business <> v_business_id
     or v_kejadian <> 'T9' then
    raise exception 'REVERSI_TIDAK_VALID' using errcode = '22023';
  end if;

  select count(*)::integer into v_sudah
  from public.journal_entries
  where reversi_dari_id = p_entry_id;

  if v_sudah > 0 then
    raise exception 'SUDAH_DIREVERSI' using errcode = '22023';
  end if;

  select jsonb_agg(jsonb_build_object(
    'account_kode', a.kode,
    'debit', l.kredit,
    'kredit', l.debit
  ))
  into v_lines
  from public.journal_lines l
  join public.accounts a on a.id = l.account_id
  where l.entry_id = p_entry_id;

  return public.post_journal(
    v_business_id,
    'T9',
    now(),
    null,
    p_entry_id,
    v_lines
  );
end;
$$;

-- ============ 3. Grant/revoke (K2: default privileges #89/#90) ============
revoke all on function public.catat_pengeluaran(text, bigint, text, timestamptz) from public;
revoke all on function public.catat_pengeluaran(text, bigint, text, timestamptz) from anon;
revoke all on function public.catat_pengeluaran(text, bigint, text, timestamptz) from service_role;
grant execute on function public.catat_pengeluaran(text, bigint, text, timestamptz) to authenticated;

revoke all on function public.reversi_pengeluaran(uuid) from public;
revoke all on function public.reversi_pengeluaran(uuid) from anon;
revoke all on function public.reversi_pengeluaran(uuid) from service_role;
grant execute on function public.reversi_pengeluaran(uuid) to authenticated;
