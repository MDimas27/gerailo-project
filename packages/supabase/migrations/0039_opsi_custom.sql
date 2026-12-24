-- 0039 - Track B-3 Partial: OPSI Custom (kuota AI + feature flags per paket)
-- Additive JSONB columns: subscriptions.metadata, app_settings.ai_quota_daily, app_settings.feature_flags
-- Update admin_aktifkan_langganan to populate metadata
-- Kontrak: plans/W4-TRACK-B3-PARTIAL.md (ACC founder 24 Des 2026)

-- 1. subscriptions.metadata (JSONB) — populated by admin_aktifkan_langganan
alter table public.subscriptions
  add column if not exists metadata jsonb not null default '{}'::jsonb;

comment on column public.subscriptions.metadata is
  'Konfigurasi opsional per paket: {paket, kuota_ai, features, berakhir}. Diisi otomatis oleh admin_aktifkan_langganan.';

-- 2. app_settings.ai_quota_daily (integer) — STARTER=0 default, Pro=konfigurasi via admin
alter table public.app_settings
  add column if not exists ai_quota_daily integer not null default 0 check (ai_quota_daily >= 0);

comment on column public.app_settings.ai_quota_daily is
  'Kuota AI harian per paket: STARTER=0, Pro=dikonfigurasi admin. Dipakai claim_ai_quota untuk guard.';

-- 3. app_settings.feature_flags (JSONB) — boolean flags
alter table public.app_settings
  add column if not exists feature_flags jsonb not null default '{"work_mode_enabled":false,"advanced_reports":false}'::jsonb;

comment on column public.app_settings.feature_flags is
  'Feature flags per paket: work_mode_enabled (Work Mode Fase 7), advanced_reports (laporan lanjutan). Boolean only.';

-- 4. Update admin_aktifkan_langganan to populate subscriptions.metadata
-- Drop old 4-parameter function first (different signature = separate function in PG)
drop function if exists public.admin_aktifkan_langganan(uuid, text, integer, text);

create or replace function public.admin_aktifkan_langganan(
  p_business_id uuid,
  p_status text,
  p_durasi_hari integer,
  p_catatan text default null,
  p_kuota_ai_daily integer default 0,
  p_feature_flags jsonb default '{"work_mode_enabled":false,"advanced_reports":false}'::jsonb
)
returns public.subscriptions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin uuid := auth.uid();
  v_row public.subscriptions;
  v_paket text := 'STARTER'; -- current only paket per 0022
  v_new_berakhir timestamptz;
  v_metadata jsonb;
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

  if p_kuota_ai_daily < 0 then
    raise exception 'KUOTA_AI_TIDAK_SAH' using errcode = '22023';
  end if;

  -- Validate feature_flags structure
  if p_feature_flags is null or jsonb_typeof(p_feature_flags) <> 'object' then
    raise exception 'FEATURE_FLAGS_TIDAK_SAH' using errcode = '22023';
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
    v_new_berakhir := greatest(v_row.berakhir, now()) + make_interval(days => p_durasi_hari);
    
    -- Build metadata JSONB
    v_metadata := jsonb_build_object(
      'paket', v_paket,
      'kuota_ai', p_kuota_ai_daily,
      'features', p_feature_flags,
      'berakhir', v_new_berakhir
    );
    
    update public.subscriptions s
    set status = p_status,
        berakhir = v_new_berakhir,
        catatan = coalesce(p_catatan, s.catatan),
        dibuat_oleh = v_admin,
        metadata = v_metadata
    where s.id = v_row.id
    returning * into v_row;
  else
    v_new_berakhir := now() + make_interval(days => p_durasi_hari);
    
    v_metadata := jsonb_build_object(
      'paket', v_paket,
      'kuota_ai', p_kuota_ai_daily,
      'features', p_feature_flags,
      'berakhir', v_new_berakhir
    );
    
    insert into public.subscriptions
      (business_id, paket, status, mulai, berakhir, catatan, dibuat_oleh, metadata)
    values
      (p_business_id, v_paket, p_status, now(), v_new_berakhir, p_catatan, v_admin, v_metadata)
    returning * into v_row;
  end if;

  -- Also update app_settings.ai_quota_daily and feature_flags for this business
  update public.app_settings
  set ai_quota_daily = p_kuota_ai_daily,
      feature_flags = p_feature_flags
  where business_id = p_business_id;

  return v_row;
end;
$$;

revoke all on function public.admin_aktifkan_langganan(uuid, text, integer, text, integer, jsonb)
  from public, anon;
grant execute on function public.admin_aktifkan_langganan(uuid, text, integer, text, integer, jsonb)
  to authenticated;