-- 0035_work_order_core.sql — Fase 7 Work Order: enum work_order_status/payment_status/
-- photo_type, 4 tabel work (work_orders, work_checklists, work_photos, work_payments),
-- constraint/FK/index/trigger, helper role, RLS per role, bucket privat
-- work-order-photos + policy storage, RPC core: create_work_order, assign_technician,
-- rotate_work_share_token.
-- Kontrak: plans/W4-WORK-ORDER.md (ACC GATE PLAN 19 Des 2026) + Blueprint v2.9.
-- Additive: TIDAK mengubah policy/grant tabel existing. Jurnal Tj1–Tj5 (0037).
begin;

-- ============ 1. Enum tambahan ============
create type public.work_order_status as enum (
  'survey', 'scheduled', 'in_progress', 'completed'
);
create type public.payment_status as enum (
  'unpaid', 'dp_received', 'pending', 'paid'
);
create type public.photo_type as enum ('before', 'progress', 'after');

-- ============ 2. Tabel work_orders ============
create table public.work_orders (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete restrict,
  customer_id uuid null,
  nomor text not null,
  share_token text not null,
  status public.work_order_status not null default 'survey',
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text null check (description is null or char_length(description) <= 1000),
  location text null check (location is null or char_length(location) <= 300),
  pic_name text not null check (char_length(btrim(pic_name)) between 1 and 120),
  pic_phone text not null check (char_length(btrim(pic_phone)) between 6 and 30),
  assigned_technician_id uuid null,
  target_date date null,
  target_time time null,
  estimated_total bigint not null check (estimated_total > 0),
  material_cost bigint not null default 0 check (material_cost >= 0),
  technician_fee bigint not null default 0 check (technician_fee >= 0),
  dp_received bigint not null default 0
    check (dp_received >= 0 and dp_received <= estimated_total),
  payment_status public.payment_status not null default 'unpaid',
  progress_note text null check (progress_note is null or char_length(progress_note) <= 500),
  proof_submitted_at timestamptz null,
  proof_submitted_by uuid null references auth.users (id) on delete set null,
  received_by text null
    check (received_by is null or char_length(btrim(received_by)) between 1 and 120),
  received_at timestamptz null,
  completed_at timestamptz null,
  completed_by uuid null references auth.users (id) on delete set null,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint work_orders_business_nomor_key unique (business_id, nomor),
  constraint work_orders_share_token_key unique (share_token),
  constraint work_orders_nomor_format check (nomor ~ '^WRK-[0-9]{8}-[0-9]{3,}$'),
  constraint work_orders_share_token_format check (share_token ~ '^wrk_[0-9a-f]{32}$'),
  constraint work_orders_customer_fkey foreign key (customer_id, business_id)
    references public.customers (id, business_id) on delete restrict,
  constraint work_orders_technician_fkey foreign key (assigned_technician_id, business_id)
    references public.business_members (id, business_id) on delete restrict
);

create index work_orders_business_status_idx
on public.work_orders (business_id, status);

create index work_orders_business_target_idx
on public.work_orders (business_id, target_date, target_time);

create index work_orders_assigned_technician_idx
on public.work_orders (assigned_technician_id);

create index work_orders_business_created_idx
on public.work_orders (business_id, created_at desc);

create trigger work_orders_set_updated_at
before update on public.work_orders
for each row execute function public.set_updated_at();

-- Nomor WRK-YYYYMMDD-### (WIB) unik per usaha per hari + token 128-bit wrk_+32hex.
create or replace function public.set_work_order_nomor_token()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_tanggal text := to_char(now() at time zone 'Asia/Jakarta', 'YYYYMMDD');
  v_urutan integer;
begin
  perform pg_advisory_xact_lock(
    hashtextextended(new.business_id::text || v_tanggal, 0)
  );

  select count(*) + 1 into v_urutan
  from public.work_orders
  where business_id = new.business_id
    and nomor like 'WRK-' || v_tanggal || '-%';

  new.nomor := format('WRK-%s-%s', v_tanggal, lpad(v_urutan::text, 3, '0'));
  new.share_token := 'wrk_' || encode(gen_random_bytes(16), 'hex');
  return new;
end;
$$;

revoke all on function public.set_work_order_nomor_token()
  from public, anon, authenticated, service_role;

drop trigger if exists work_orders_set_nomor_token on public.work_orders;
create trigger work_orders_set_nomor_token
before insert on public.work_orders
for each row execute function public.set_work_order_nomor_token();

-- Guard: assigned_technician_id wajib anggota role technician di usaha yang sama.
create or replace function public._work_validate_technician_assignment()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.assigned_technician_id is not null then
    if not exists (
      select 1
      from public.business_members m
      where m.id = new.assigned_technician_id
        and m.business_id = new.business_id
        and m.role = 'technician'::public.work_role
    ) then
      raise exception 'TEKNISI_TIDAK_VALID' using errcode = '22023';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public._work_validate_technician_assignment()
  from public, anon, authenticated, service_role;

drop trigger if exists work_orders_validate_technician on public.work_orders;
create trigger work_orders_validate_technician
before insert or update of assigned_technician_id on public.work_orders
for each row execute function public._work_validate_technician_assignment();

-- ============ 3. Tabel work_checklists ============
create table public.work_checklists (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null references public.work_orders (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  is_custom boolean not null default false,
  order_index integer not null default 0 check (order_index >= 0),
  is_done boolean not null default false,
  done_at timestamptz null,
  done_by uuid null references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index work_checklists_order_idx
on public.work_checklists (work_order_id, order_index);

create trigger work_checklists_set_updated_at
before update on public.work_checklists
for each row execute function public.set_updated_at();

-- ============ 4. Tabel work_photos ============
create table public.work_photos (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null references public.work_orders (id) on delete cascade,
  type public.photo_type not null,
  storage_path text not null check (char_length(storage_path) <= 300),
  caption text null check (caption is null or char_length(caption) <= 200),
  uploaded_by uuid not null references auth.users (id),
  uploaded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index work_photos_order_type_idx
on public.work_photos (work_order_id, type);

-- Validasi path metadata foto: {business_id}/{work_order_id}/{uuid}.{ext}
create or replace function public._work_validate_photo_path()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_parts text[];
  v_business uuid;
  v_file text;
begin
  v_parts := string_to_array(new.storage_path, '/');
  if array_length(v_parts, 1) <> 3 then
    raise exception 'PATH_FOTO_TIDAK_VALID' using errcode = '22023';
  end if;

  select business_id into v_business
  from public.work_orders
  where id = new.work_order_id;
  if v_business is null then
    raise exception 'WORK_ORDER_TIDAK_DITEMUKAN' using errcode = 'P0002';
  end if;

  if v_parts[1] <> v_business::text or v_parts[2] <> new.work_order_id::text then
    raise exception 'PATH_FOTO_TIDAK_VALID' using errcode = '22023';
  end if;

  v_file := v_parts[3];
  if v_file !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$' then
    raise exception 'PATH_FOTO_TIDAK_VALID' using errcode = '22023';
  end if;

  return new;
end;
$$;

revoke all on function public._work_validate_photo_path()
  from public, anon, authenticated, service_role;

drop trigger if exists work_photos_validate_path on public.work_photos;
create trigger work_photos_validate_path
before insert or update of storage_path on public.work_photos
for each row execute function public._work_validate_photo_path();

-- ============ 5. Tabel work_payments ============
create table public.work_payments (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null references public.work_orders (id) on delete restrict,
  type text not null,
  amount bigint not null check (amount > 0),
  method text null check (method is null or method in ('TRANSFER', 'COD', 'QRIS', 'LAINNYA')),
  sumber text not null check (sumber in ('KAS', 'BANK', 'UTANG_SUPPLIER')),
  beban_kode text null check (beban_kode is null or beban_kode in ('5-5010', '6-6040')),
  keterangan text null check (keterangan is null or char_length(keterangan) <= 200),
  received_at timestamptz not null default now(),
  recorded_by uuid not null references auth.users (id),
  created_at timestamptz not null default now(),
  constraint work_payments_type_check check (type in ('dp', 'payment', 'expense')),
  constraint work_payments_komposisi_check check (
    (type = 'expense' and beban_kode is not null and method is null)
    or (
      type in ('dp', 'payment')
      and beban_kode is null
      and method is not null
      and sumber in ('KAS', 'BANK')
    )
  )
);

create index work_payments_order_type_idx
on public.work_payments (work_order_id, type);

create index work_payments_received_idx
on public.work_payments (received_at desc);

-- ============ 6. Helper role Work Order ============
create or replace function public._work_member_id(p_business_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select m.id
  from public.business_members m
  where m.business_id = p_business_id
    and m.user_id = auth.uid()
  limit 1;
$$;

revoke all on function public._work_member_id(uuid) from public, anon, service_role;
grant execute on function public._work_member_id(uuid) to authenticated;

create or replace function public._work_is_assigned_technician(p_work_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.work_orders wo
    join public.business_members m on m.id = wo.assigned_technician_id
    where wo.id = p_work_order_id
      and wo.business_id = m.business_id
      and m.user_id = auth.uid()
      and m.role = 'technician'::public.work_role
  );
$$;

revoke all on function public._work_is_assigned_technician(uuid)
  from public, anon, service_role;
grant execute on function public._work_is_assigned_technician(uuid) to authenticated;

create or replace function public._work_can_read_order(p_work_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.work_orders wo
    where wo.id = p_work_order_id
      and public._work_is_owner_admin(wo.business_id)
  )
  or public._work_is_assigned_technician(p_work_order_id);
$$;

revoke all on function public._work_can_read_order(uuid)
  from public, anon, service_role;
grant execute on function public._work_can_read_order(uuid) to authenticated;

-- ============ 7. RLS per role (tabel Work Order; tabel existing tidak disentuh) ============
alter table public.work_orders enable row level security;
alter table public.work_checklists enable row level security;
alter table public.work_photos enable row level security;
alter table public.work_payments enable row level security;

create policy work_orders_select_own
on public.work_orders
for select
to authenticated
using (
  public._work_is_owner_admin(business_id)
  or public._work_is_assigned_technician(id)
);

create policy work_orders_update_own
on public.work_orders
for update
to authenticated
using (
  public._work_is_owner_admin(business_id)
  or public._work_is_assigned_technician(id)
)
with check (
  public._work_is_owner_admin(business_id)
  or public._work_is_assigned_technician(id)
);

create policy work_checklists_select_own
on public.work_checklists
for select
to authenticated
using (public._work_can_read_order(work_order_id));

create policy work_photos_select_own
on public.work_photos
for select
to authenticated
using (public._work_can_read_order(work_order_id));

create policy work_payments_select_own
on public.work_payments
for select
to authenticated
using (
  exists (
    select 1
    from public.work_orders wo
    where wo.id = work_payments.work_order_id
      and public._work_is_owner_admin(wo.business_id)
  )
);

-- Tulis hanya lewat RPC SECURITY DEFINER; teknisi dibatasi kolom progress_note.
-- REVOKE juga dari authenticated (default privileges Supabase memberi grant tabel
-- pada tabel baru - #74) sebelum grant selektif.
revoke all on table public.work_orders from public, anon, authenticated, service_role;
revoke all on table public.work_checklists from public, anon, authenticated, service_role;
revoke all on table public.work_photos from public, anon, authenticated, service_role;
revoke all on table public.work_payments from public, anon, authenticated, service_role;

grant select on public.work_orders to authenticated;
grant update (progress_note) on public.work_orders to authenticated;
grant select on public.work_checklists to authenticated;
grant select on public.work_photos to authenticated;
grant select on public.work_payments to authenticated;

-- ============ 8. Bucket privat work-order-photos + policy storage ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'work-order-photos',
  'work-order-photos',
  false,
  1048576,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do nothing;

drop policy if exists work_order_photos_insert_own on storage.objects;
create policy work_order_photos_insert_own
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'work-order-photos'
  and (
    public._work_is_owner_admin((
      select b.id from public.businesses b
      where b.id::text = split_part(name, '/', 1)
    ))
    or public._work_is_assigned_technician((
      select wo.id from public.work_orders wo
      where wo.id::text = split_part(name, '/', 2)
        and wo.business_id::text = split_part(name, '/', 1)
    ))
  )
);

drop policy if exists work_order_photos_select_own on storage.objects;
create policy work_order_photos_select_own
on storage.objects
for select
to authenticated
using (
  bucket_id = 'work-order-photos'
  and (
    public._work_is_owner_admin((
      select b.id from public.businesses b
      where b.id::text = split_part(name, '/', 1)
    ))
    or public._work_is_assigned_technician((
      select wo.id from public.work_orders wo
      where wo.id::text = split_part(name, '/', 2)
        and wo.business_id::text = split_part(name, '/', 1)
    ))
  )
);

drop policy if exists work_order_photos_update_own on storage.objects;
create policy work_order_photos_update_own
on storage.objects
for update
to authenticated
using (
  bucket_id = 'work-order-photos'
  and public._work_is_owner_admin((
    select b.id from public.businesses b
    where b.id::text = split_part(name, '/', 1)
  ))
)
with check (
  bucket_id = 'work-order-photos'
  and public._work_is_owner_admin((
    select b.id from public.businesses b
    where b.id::text = split_part(name, '/', 1)
  ))
);

drop policy if exists work_order_photos_delete_own on storage.objects;
create policy work_order_photos_delete_own
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'work-order-photos'
  and public._work_is_owner_admin((
    select b.id from public.businesses b
    where b.id::text = split_part(name, '/', 1)
  ))
);

-- ============ 9. RPC Core: create_work_order ============
create or replace function public.create_work_order(
  p_business_id uuid,
  p_title text,
  p_description text,
  p_location text,
  p_pic_name text,
  p_pic_phone text,
  p_customer_id uuid,
  p_target_date date,
  p_target_time time,
  p_estimated_total bigint,
  p_material_cost bigint default 0,
  p_technician_fee bigint default 0,
  p_checklist jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_title text := btrim(coalesce(p_title, ''));
  v_pic_name text := btrim(coalesce(p_pic_name, ''));
  v_pic_phone text := btrim(coalesce(p_pic_phone, ''));
  v_description text := nullif(btrim(coalesce(p_description, '')), '');
  v_location text := nullif(btrim(coalesce(p_location, '')), '');
  v_material bigint := coalesce(p_material_cost, 0);
  v_fee bigint := coalesce(p_technician_fee, 0);
  v_id uuid;
  v_nomor text;
  v_token text;
  v_item jsonb;
  v_idx integer := 0;
  v_judul text;
  v_custom boolean;
begin
  if v_uid is null then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;

  if p_business_id is null or not public._work_is_owner_admin(p_business_id) then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;

  if char_length(v_title) < 1 or char_length(v_title) > 120 then
    raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
  end if;
  if char_length(v_pic_name) < 1 or char_length(v_pic_name) > 120 then
    raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
  end if;
  if char_length(v_pic_phone) < 6 or char_length(v_pic_phone) > 30 then
    raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
  end if;
  if v_description is not null and char_length(v_description) > 1000 then
    raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
  end if;
  if v_location is not null and char_length(v_location) > 300 then
    raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
  end if;
  if p_estimated_total is null or p_estimated_total <= 0 then
    raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
  end if;
  if v_material < 0 or v_fee < 0 then
    raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
  end if;

  if p_customer_id is not null then
    if not exists (
      select 1 from public.customers c
      where c.id = p_customer_id and c.business_id = p_business_id
    ) then
      raise exception 'PELANGGAN_TIDAK_VALID' using errcode = '22023';
    end if;
  end if;

  if p_checklist is not null and p_checklist <> 'null'::jsonb
     and jsonb_typeof(p_checklist) <> 'array' then
    raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
  end if;

  insert into public.work_orders (
    business_id, customer_id, title, description, location,
    pic_name, pic_phone, target_date, target_time,
    estimated_total, material_cost, technician_fee, created_by
  )
  values (
    p_business_id, p_customer_id, v_title, v_description, v_location,
    v_pic_name, v_pic_phone, p_target_date, p_target_time,
    p_estimated_total, v_material, v_fee, v_uid
  )
  returning id, nomor, share_token into v_id, v_nomor, v_token;

  if p_checklist is not null and p_checklist <> 'null'::jsonb then
    for v_item in select value from jsonb_array_elements(p_checklist) loop
      if jsonb_typeof(v_item) <> 'object' then
        raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
      end if;

      v_judul := btrim(coalesce(v_item->>'title', ''));
      if char_length(v_judul) < 1 or char_length(v_judul) > 160 then
        raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
      end if;

      v_custom := false;
      if v_item ? 'is_custom' and v_item->'is_custom' <> 'null'::jsonb then
        if jsonb_typeof(v_item->'is_custom') <> 'boolean' then
          raise exception 'CHECKLIST_TIDAK_VALID' using errcode = '22023';
        end if;
        v_custom := (v_item->>'is_custom')::boolean;
      end if;

      insert into public.work_checklists (work_order_id, title, is_custom, order_index)
      values (v_id, v_judul, v_custom, v_idx);
      v_idx := v_idx + 1;
    end loop;
  end if;

  return jsonb_build_object(
    'id', v_id,
    'nomor', v_nomor,
    'share_token', v_token,
    'status', 'survey',
    'estimated_total', p_estimated_total::text
  );
end;
$$;

revoke all on function public.create_work_order(
  uuid, text, text, text, text, text, uuid, date, time, bigint, bigint, bigint, jsonb
) from public, anon, service_role;
grant execute on function public.create_work_order(
  uuid, text, text, text, text, text, uuid, date, time, bigint, bigint, bigint, jsonb
) to authenticated;

-- ============ 10. RPC Core: assign_technician ============
create or replace function public.assign_technician(
  p_work_order_id uuid,
  p_technician_member_id uuid,
  p_target_date date,
  p_target_time time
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
  v_member_business uuid;
  v_member_role public.work_role;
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
  if not public._work_is_owner_admin(v_business) then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;
  if v_status not in ('survey'::public.work_order_status, 'scheduled'::public.work_order_status) then
    raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
  end if;
  if p_target_date is null or p_target_time is null then
    raise exception 'VALIDASI_TIDAK_VALID' using errcode = '22023';
  end if;

  select business_id, role into v_member_business, v_member_role
  from public.business_members
  where id = p_technician_member_id;

  if v_member_business is null
     or v_member_business <> v_business
     or v_member_role <> 'technician'::public.work_role then
    raise exception 'TEKNISI_TIDAK_VALID' using errcode = '22023';
  end if;

  update public.work_orders
  set assigned_technician_id = p_technician_member_id,
      target_date = p_target_date,
      target_time = p_target_time,
      status = 'scheduled'::public.work_order_status
  where id = p_work_order_id;

  return jsonb_build_object(
    'id', p_work_order_id,
    'status', 'scheduled',
    'assigned_technician_id', p_technician_member_id,
    'target_date', p_target_date,
    'target_time', p_target_time
  );
end;
$$;

revoke all on function public.assign_technician(uuid, uuid, date, time)
  from public, anon, service_role;
grant execute on function public.assign_technician(uuid, uuid, date, time)
  to authenticated;

-- ============ 11. RPC Core: rotate_work_share_token ============
create or replace function public.rotate_work_share_token(p_work_order_id uuid)
returns text
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_business uuid;
  v_new_token text;
begin
  if v_uid is null then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;

  select business_id into v_business
  from public.work_orders
  where id = p_work_order_id
  for update;

  if v_business is null then
    raise exception 'WORK_ORDER_TIDAK_DITEMUKAN' using errcode = 'P0002';
  end if;
  if not public._work_is_owner_admin(v_business) then
    raise exception 'AKSES_DITOLAK' using errcode = '42501';
  end if;

  v_new_token := 'wrk_' || encode(gen_random_bytes(16), 'hex');

  update public.work_orders
  set share_token = v_new_token
  where id = p_work_order_id;

  return v_new_token;
end;
$$;

revoke all on function public.rotate_work_share_token(uuid)
  from public, anon, service_role;
grant execute on function public.rotate_work_share_token(uuid)
  to authenticated;

comment on table public.work_orders is
  'Fase 7 Work Order: tabel baru terpisah dari orders; nomor WRK-YYYYMMDD-###, token wrk_ 128-bit.';
comment on table public.work_payments is
  'Fase 7 Work Order: single source of truth pembayaran Work Order (dp/payment/expense); cache di work_orders.';

commit;
