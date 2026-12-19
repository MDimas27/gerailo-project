-- 0034_business_members.sql — Fase 7 Work Order: enum work_role + tabel business_members.
-- Kontrak: plans/W4-WORK-ORDER.md (ACC GATE PLAN 19 Des 2026) + Blueprint v2.9.
-- Additive: menambah enum/table/trigger/helper/RLS baru; TIDAK mengubah policy/grant
-- tabel existing (keputusan Q2a). Backfill owner existing + trigger owner bisnis baru.
begin;

-- ============ 1. Enum work_role ============
create type public.work_role as enum ('owner', 'admin', 'technician');

-- ============ 2. Tabel business_members ============
create table public.business_members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  nama text null check (nama is null or char_length(btrim(nama)) between 1 and 120),
  role public.work_role not null default 'technician',
  invited_at timestamptz null,
  accepted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_members_business_user_key unique (business_id, user_id),
  constraint business_members_id_business_key unique (id, business_id)
);

create index business_members_business_role_idx
on public.business_members (business_id, role);

create index business_members_user_idx
on public.business_members (user_id);

create trigger business_members_set_updated_at
before update on public.business_members
for each row execute function public.set_updated_at();

-- ============ 3. Backfill owner existing ============
insert into public.business_members (business_id, user_id, role, accepted_at)
select b.id, b.owner_id, 'owner'::public.work_role, now()
from public.businesses b
on conflict (business_id, user_id) do nothing;

-- ============ 4. Trigger: bisnis baru otomatis punya member owner ============
create or replace function public._work_add_owner_member()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.business_members (business_id, user_id, role, accepted_at)
  values (new.id, new.owner_id, 'owner', now())
  on conflict (business_id, user_id) do nothing;
  return new;
end;
$$;

revoke all on function public._work_add_owner_member()
  from public, anon, authenticated, service_role;

drop trigger if exists businesses_add_owner_member on public.businesses;
create trigger businesses_add_owner_member
after insert on public.businesses
for each row execute function public._work_add_owner_member();

-- ============ 5. Guard owner terakhir (turun role / hapus) ============
-- Saat bisnis/auth user di-cascade delete, baris businesses sudah tidak ada → izinkan.
create or replace function public._work_guard_last_owner()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_owner_hilang boolean := false;
begin
  if tg_op = 'DELETE' then
    v_owner_hilang := (old.role = 'owner');
  else
    v_owner_hilang := (old.role = 'owner' and new.role <> 'owner');
  end if;

  if v_owner_hilang
     and exists (select 1 from public.businesses b where b.id = old.business_id)
     and not exists (
       select 1
       from public.business_members m
       where m.business_id = old.business_id
         and m.id <> old.id
         and m.role = 'owner'
     )
  then
    raise exception 'OWNER_TERAKHIR' using errcode = '22023';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public._work_guard_last_owner()
  from public, anon, authenticated, service_role;

drop trigger if exists business_members_guard_last_owner on public.business_members;
create trigger business_members_guard_last_owner
before update or delete on public.business_members
for each row execute function public._work_guard_last_owner();

-- ============ 6. Helper role Work Order: owner/admin usaha ============
-- Fallback businesses.owner_id menjaga owner existing selalu lolos (fail-safe).
create or replace function public._work_is_owner_admin(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.businesses b
    where b.id = p_business_id
      and b.owner_id = auth.uid()
  )
  or exists (
    select 1
    from public.business_members m
    where m.business_id = p_business_id
      and m.user_id = auth.uid()
      and m.role in ('owner'::public.work_role, 'admin'::public.work_role)
  );
$$;

revoke all on function public._work_is_owner_admin(uuid)
  from public, anon, service_role;
grant execute on function public._work_is_owner_admin(uuid) to authenticated;

-- ============ 7. RLS deny-by-default: per role ============
alter table public.business_members enable row level security;

create policy business_members_select_own_or_admin
on public.business_members
for select
to authenticated
using (
  user_id = (select auth.uid())
  or public._work_is_owner_admin(business_id)
);

create policy business_members_insert_admin
on public.business_members
for insert
to authenticated
with check (public._work_is_owner_admin(business_id));

create policy business_members_update_admin
on public.business_members
for update
to authenticated
using (public._work_is_owner_admin(business_id))
with check (public._work_is_owner_admin(business_id));

create policy business_members_delete_admin
on public.business_members
for delete
to authenticated
using (public._work_is_owner_admin(business_id));

grant select, insert, update, delete on public.business_members to authenticated;
revoke all on table public.business_members from public, anon, service_role;

comment on table public.business_members is
  'Fase 7 Work Order: anggota usaha + role (owner/admin/technician); RLS per role; owner existing di-backfill.';
comment on function public._work_is_owner_admin(uuid) is
  'Helper RLS Work Order: true bila auth.uid() owner usaha (fallback) atau anggota role owner/admin.';

commit;
