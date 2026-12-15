-- 0030_onboarding_step.sql — M1 Extended E1: kolom businesses.onboarding_step
-- + RPC set_onboarding_step (ACC GATE PLAN 15 Des: C6; keputusan pengikat
-- 0 = belum mulai, 1 = onboarding cepat selesai, 2 = wizard legacy selesai).
-- Additive murni: nol tabel baru, nol jurnal/uang, RPC droppable (forward-only).
-- Grants kolom: TIDAK ditambah — satu-satunya jalur tulis = RPC (owner guard).

-- ============ 1. Kolom onboarding_step (smallint 0..2, default 0) ============
alter table public.businesses
  add column if not exists onboarding_step smallint not null default 0;

alter table public.businesses
  drop constraint if exists businesses_onboarding_step_check;

alter table public.businesses
  add constraint businesses_onboarding_step_check
  check (onboarding_step between 0 and 2);

comment on column public.businesses.onboarding_step is
  'M1 extended: 0=belum mulai, 1=onboarding cepat selesai, 2=wizard legacy selesai';

-- ============ 2. Backfill idempotent ============
-- Bisnis yang sudah selesai via wizard lama → 2 (legacy done); belum → 0.
update public.businesses
set onboarding_step = 2
where onboarding_selesai = true
  and onboarding_step = 0;

-- ============ 3. RPC set_onboarding_step (guard owner) ============
create or replace function public.set_onboarding_step(
  p_business_id uuid,
  p_step integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  if p_step is null or p_step < 0 or p_step > 2 then
    raise exception 'STEP_TIDAK_VALID' using errcode = '22023';
  end if;

  update public.businesses
     set onboarding_step = p_step,
         onboarding_selesai = (p_step >= 1)
   where id = p_business_id
     and owner_id = v_uid;

  if not found then
    raise exception 'USAHA_TIDAK_DITEMUKAN' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.set_onboarding_step(uuid, integer)
from public, anon, service_role;
grant execute on function public.set_onboarding_step(uuid, integer)
to authenticated;

comment on function public.set_onboarding_step(uuid, integer) is
  'M1 extended: set onboarding_step (0..2) + onboarding_selesai=(step>=1); guard owner (IDOR ditolak 42501).';
