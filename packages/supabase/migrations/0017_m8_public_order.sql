-- Migrasi 0017 (M8 P0): halaman pembeli publik ber-token.
-- Sumber: docs/DATA-MODEL.md §M8, docs/API-CONTRACTS.md §E, rules/00 §13.
-- Kebijakan: halaman buyer TANPA telepon/alamat penuh/HPP; token ≥128-bit dari
-- trigger DB (sudah ada di 0003); satu-satunya jalur data buyer = get_public_order;
-- label terkonfirmasi hanya setelah record_payment (laporan buyer = P1, 0018).
-- TANPA jurnal/stok/uang baru — additive-only.

-- ============ 1. Identitas toko (dipakai halaman pembeli M8 + katalog M9) ============
create table public.store_profiles (
  business_id uuid primary key
    references public.businesses (id) on delete cascade,
  nama_toko text not null,
  logo_path text,
  kontak text,
  alamat_singkat text,
  slug text unique,
  katalog_aktif boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint store_profiles_slug_format
    check (slug is null or slug ~ '^[a-z0-9][a-z0-9-]{1,48}$')
);

create trigger store_profiles_set_updated_at
before update on public.store_profiles
for each row execute function public.set_updated_at();

-- ============ 2. Rekening instruksi pembayaran (M8) ============
create table public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null
    references public.businesses (id) on delete cascade,
  bank text not null,
  nomor_rekening text not null,
  atas_nama text not null,
  aktif boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index bank_accounts_business_idx
  on public.bank_accounts (business_id) where aktif;

create trigger bank_accounts_set_updated_at
before update on public.bank_accounts
for each row execute function public.set_updated_at();

-- ============ 3. RLS deny-by-default + policy owner ============
alter table public.store_profiles enable row level security;
alter table public.bank_accounts enable row level security;

create policy store_profiles_select_own
on public.store_profiles for select to authenticated
using (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
);

create policy store_profiles_insert_own
on public.store_profiles for insert to authenticated
with check (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
);

create policy store_profiles_update_own
on public.store_profiles for update to authenticated
using (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
)
with check (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
);

create policy bank_accounts_select_own
on public.bank_accounts for select to authenticated
using (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
);

create policy bank_accounts_insert_own
on public.bank_accounts for insert to authenticated
with check (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
);

create policy bank_accounts_update_own
on public.bank_accounts for update to authenticated
using (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
)
with check (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
);

grant select, insert, update on public.store_profiles, public.bank_accounts
  to authenticated;
-- anon/service_role TANPA grant akses tabel — baca publik hanya via RPC.

-- ============ 4. RPC publik: get_public_order (satu-satunya jalur buyer) ============
-- Masking telepon: 6281312345678 → 0813-****-5678; format aneh/pendek → ****.
create or replace function public._mask_telepon(p_telepon text)
returns text
language plpgsql
stable
set search_path = public
as $$
declare
  v_lokal text;
begin
  if p_telepon is null or p_telepon !~ '^628[0-9]{7,15}$' then
    return '****';
  end if;

  v_lokal := '0' || substring(p_telepon from 3);
  return format('%s-****-%s', substring(v_lokal from 1 for 4), right(v_lokal, 4));
end;
$$;

create or replace function public.get_public_order(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_business public.businesses%rowtype;
  v_profile public.store_profiles%rowtype;
  v_total bigint;
  v_dibayar bigint;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32}$' then
    return null;
  end if;

  select * into v_order
  from public.orders
  where share_token = p_token;

  if not found then
    return null;
  end if;

  select * into v_business
  from public.businesses
  where id = v_order.business_id;

  select * into v_profile
  from public.store_profiles
  where business_id = v_order.business_id;

  select coalesce(sum(oi.qty::bigint * oi.harga_satuan), 0)::bigint + v_order.ongkir
  into v_total
  from public.order_items oi
  where oi.order_id = v_order.id;

  select coalesce(sum(pm.jumlah), 0)::bigint
  into v_dibayar
  from public.payments pm
  where pm.order_id = v_order.id;

  return jsonb_strip_nulls(
    jsonb_build_object(
      'nomor', v_order.nomor,
      'status', v_order.status,
      'created_at', v_order.created_at,
      'metode_bayar', to_jsonb(v_order.metode_bayar),
      'ongkir', v_order.ongkir,
      'total', v_total,
      'dp_dibayar', v_dibayar,
      'sisa', v_total - v_dibayar,
      'due_date', v_order.due_date,
      'kurir_nama', v_order.kurir_nama,
      'nomor_resi', v_order.nomor_resi,
      'nama_toko', coalesce(v_profile.nama_toko, v_business.nama),
      'kontak', v_profile.kontak,
      'logo_path', v_profile.logo_path,
      'telepon_masked', (
        select public._mask_telepon(c.telepon)
        from public.customers c
        where c.id = v_order.customer_id
      ),
      'items', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'nama', coalesce(v.nama, p.nama),
              'qty', oi.qty,
              'harga_satuan', oi.harga_satuan
            )
            order by oi.created_at
          ),
          '[]'::jsonb
        )
        from public.order_items oi
        join public.products p on p.id = oi.product_id
        left join public.product_variants v on v.id = oi.variant_id
        where oi.order_id = v_order.id
      ),
      'rekening', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'bank', ba.bank,
              'nomor_rekening', ba.nomor_rekening,
              'atas_nama', ba.atas_nama
            )
            order by ba.created_at
          ),
          '[]'::jsonb
        )
        from public.bank_accounts ba
        where ba.business_id = v_order.business_id
          and ba.aktif
      )
    )
  );
end;
$$;

-- ============ 5. RPC owner: rotate_share_token (link lama mati) ============
create or replace function public.rotate_share_token(p_order_id uuid)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_owner uuid;
  v_token_baru text;
begin
  if p_order_id is null then
    raise exception 'ORDER_TIDAK_DITEMUKAN' using errcode = '22023';
  end if;

  select b.owner_id into v_owner
  from public.orders o
  join public.businesses b on b.id = o.business_id
  where o.id = p_order_id;

  if v_owner is null or v_owner <> auth.uid() then
    raise exception 'ORDER_TIDAK_DITEMUKAN' using errcode = '22023';
  end if;

  v_token_baru := encode(gen_random_bytes(16), 'hex');

  update public.orders
  set share_token = v_token_baru
  where id = p_order_id;

  return v_token_baru;
end;
$$;

-- ============ 6. Grant/REVOKE ============
revoke all on function public._mask_telepon(text)
  from public, anon, authenticated, service_role;
revoke all on function public.get_public_order(text)
  from public, service_role;
-- Halaman publik dipanggil Worker dengan anon key (tanpa JWT buyer);
-- authenticated juga boleh (preview seller) — token = capability, read-only.
grant execute on function public.get_public_order(text) to anon, authenticated;

revoke all on function public.rotate_share_token(uuid)
  from public, anon, service_role;
grant execute on function public.rotate_share_token(uuid) to authenticated;

comment on function public.get_public_order(text) is
  'M8: data halaman pembeli publik by token — hanya kolom aman (masking PII, tanpa HPP); token salah = kosong.';
comment on function public.rotate_share_token(uuid) is
  'M8: rotasi token halaman pembeli — guard owner; token lama mati (404).';
