-- 0023 - Trial 14 hari otomatis (launch-gate, ACC founder 6 Des).
-- `trial_start()` TANPA parameter: business selalu diturunkan dari auth.uid()
-- (IDOR tertutup by construction — syarat pengikat, catat di API-CONTRACTS/AGENTS).
-- Hanya untuk business yang BELUM punya baris `subscriptions` sama sekali;
-- selain itu exception `SUDAH_PUNYA_LANGGANAN`/`BISNIS_TIDAK_ADA`.
-- Paket STARTER, status TRIAL (existing 0022 — TANPA enum baru), durasi 14 hari
-- konstanta server-side (`now()`), `dibuat_oleh` = pemanggil.
-- TIDAK menyentuh jurnal/core posting; TRIAL→PAID = Track B (RPC 0022 utuh).

create or replace function public.trial_start()
returns public.subscriptions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_business uuid;
  v_row public.subscriptions;
begin
  if v_user is null then
    raise exception 'AUTH_DIBUTUHKAN' using errcode = '42501';
  end if;

  select b.id into v_business
  from public.businesses b
  where b.owner_id = v_user
  limit 1;

  if v_business is null then
    raise exception 'BISNIS_TIDAK_ADA' using errcode = 'P0002';
  end if;

  if exists (
    select 1 from public.subscriptions s
    where s.business_id = v_business
  ) then
    raise exception 'SUDAH_PUNYA_LANGGANAN' using errcode = 'P0002';
  end if;

  insert into public.subscriptions
    (business_id, paket, status, mulai, berakhir, dibuat_oleh)
  values
    (v_business, 'STARTER', 'TRIAL', now(),
     now() + make_interval(days => 14), v_user)
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.trial_start() from public, anon;
grant execute on function public.trial_start() to authenticated;
