-- 0022 - Task ④ billing langganan (slice launch: aktivasi manual kohort).
-- Tabel app_admins (guard RPC admin) + subscriptions (riwayat, satu baris aktif
-- per business). TANPA gateway/invoice; TANPA pemblokiran fitur (soft).
-- Kontrak: plans/W4-BILLING.md (ACC founder 3 Des, 5/5 gate).

create table public.app_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.app_admins enable row level security;
-- Tidak ada akses klien langsung; hanya SECURITY DEFINER yang membaca.
revoke all on public.app_admins from public, anon, authenticated;

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  paket text not null default 'STARTER' check (paket in ('STARTER')),
  status text not null check (status in ('TRIAL', 'AKTIF', 'SELESAI', 'DIBATALKAN')),
  mulai timestamptz not null default now(),
  berakhir timestamptz not null,
  catatan text,
  dibuat_oleh uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint subscriptions_berakhir_after_mulai check (berakhir > mulai)
);

-- Satu langganan aktif/trial per usaha (riwayat SELESAI/DIBATALKAN boleh banyak).
create unique index subscriptions_satu_aktif_per_business
  on public.subscriptions (business_id)
  where status in ('TRIAL', 'AKTIF');

alter table public.subscriptions enable row level security;

create or replace function public.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.app_admins a where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_app_admin() from public, anon;
grant execute on function public.is_app_admin() to authenticated;

-- Pemilik melihat langganan usahanya; admin melihat semua (UI admin).
create policy subscriptions_select_owner_or_admin
on public.subscriptions
for select
using (
  exists (
    select 1
    from public.businesses b
    where b.id = subscriptions.business_id
      and b.owner_id = (select auth.uid())
  )
  or public.is_app_admin()
);

revoke all on public.subscriptions from public, anon, authenticated;
grant select on public.subscriptions to authenticated;

create or replace function public.admin_aktifkan_langganan(
  p_business_id uuid,
  p_status text,
  p_durasi_hari integer,
  p_catatan text default null
)
returns public.subscriptions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin uuid := auth.uid();
  v_row public.subscriptions;
begin
  if v_admin is null or not public.is_app_admin() then
    raise exception 'BUKAN_ADMIN' using errcode = '42501';
  end if;

  if p_status is null or p_status not in ('TRIAL', 'AKTIF') then
    raise exception 'STATUS_TIDAK_SAH' using errcode = '22023';
  end if;

  if p_durasi_hari is null or p_durasi_hari < 1 or p_durasi_hari > 366 then
    raise exception 'DURASI_TIDAK_SAH' using errcode = '22023';
  end if;

  if not exists (select 1 from public.businesses b where b.id = p_business_id) then
    raise exception 'BISNIS_TIDAK_ADA' using errcode = 'P0002';
  end if;

  select * into v_row
  from public.subscriptions s
  where s.business_id = p_business_id
    and s.status in ('TRIAL', 'AKTIF')
  limit 1;

  if found then
    update public.subscriptions s
    set status = p_status,
        berakhir = greatest(s.berakhir, now()) + make_interval(days => p_durasi_hari),
        catatan = coalesce(p_catatan, s.catatan),
        dibuat_oleh = v_admin
    where s.id = v_row.id
    returning * into v_row;
  else
    insert into public.subscriptions
      (business_id, paket, status, mulai, berakhir, catatan, dibuat_oleh)
    values
      (p_business_id, 'STARTER', p_status, now(),
       now() + make_interval(days => p_durasi_hari), p_catatan, v_admin)
    returning * into v_row;
  end if;

  return v_row;
end;
$$;

revoke all on function public.admin_aktifkan_langganan(uuid, text, integer, text)
  from public, anon;
grant execute on function public.admin_aktifkan_langganan(uuid, text, integer, text)
  to authenticated;

create or replace function public.admin_daftar_pelanggan()
returns table (
  business_id uuid,
  nama text,
  jenis text,
  langganan_status text,
  langganan_berakhir timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_app_admin() then
    raise exception 'BUKAN_ADMIN' using errcode = '42501';
  end if;

  return query
    select b.id, b.nama, b.jenis, s.status, s.berakhir
    from public.businesses b
    left join lateral (
      select s.status, s.berakhir
      from public.subscriptions s
      where s.business_id = b.id
        and s.status in ('TRIAL', 'AKTIF')
      order by s.berakhir desc
      limit 1
    ) s on true
    order by b.created_at desc;
end;
$$;

revoke all on function public.admin_daftar_pelanggan() from public, anon;
grant execute on function public.admin_daftar_pelanggan() to authenticated;
