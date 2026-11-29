-- Migrasi 0018 (M8 P1): laporan pembayaran dari buyer (payment_reports).
-- Sumber: docs/DATA-MODEL.md §payment_reports, docs/API-CONTRACTS.md §A/§E,
-- rules/00 §13 — SATU-SATUNYA jalur tulis publik: insert HANYA via RPC by token;
-- laporan TIDAK PERNAH menulis payments/jurnal/orders.status (uang tetap HANYA
-- lewat record_payment seller). Additive-only.

-- ============ 1. Tabel payment_reports ============
create table public.payment_reports (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  order_id uuid not null,
  jumlah bigint not null check (jumlah > 0),
  tanggal timestamptz not null default now(),
  catatan text not null check (char_length(catatan) <= 500),
  url_bukti text,
  status text not null default 'DILAPORKAN'
    check (status in ('DILAPORKAN', 'KONFIRMASI', 'DITOLAK')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payment_reports_order_fkey
    foreign key (order_id, business_id)
    references public.orders (id, business_id) on delete cascade
);

create index payment_reports_business_created_idx
  on public.payment_reports (business_id, created_at desc);
create index payment_reports_order_status_idx
  on public.payment_reports (order_id, status);

create trigger payment_reports_set_updated_at
before update on public.payment_reports
for each row execute function public.set_updated_at();

-- ============ 2. RLS deny-by-default + policy owner (SELECT saja) ============
-- INSERT/UPDATE/DELETE TANPA policy & TANPA grant: tulis hanya lewat RPC
-- SECURITY DEFINER (anon via token, seller via resolve).
alter table public.payment_reports enable row level security;

create policy payment_reports_select_own
on public.payment_reports for select to authenticated
using (
  business_id in (
    select b.id from public.businesses b where b.owner_id = auth.uid()
  )
);

grant select on public.payment_reports to authenticated;
-- anon/service_role TANPA grant apa pun pada tabel.

-- ============ 3. RPC publik: add_payment_report (by token) ============
create or replace function public.add_payment_report(
  p_token text,
  p_jumlah bigint,
  p_catatan text,
  p_tanggal timestamptz default null,
  p_url_bukti text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_business_id uuid;
  v_report_id uuid;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32}$' then
    raise exception 'ORDER_TIDAK_DITEMUKAN' using errcode = '22023';
  end if;

  if p_jumlah is null or p_jumlah <= 0 then
    raise exception 'JUMLAH_TIDAK_VALID' using errcode = '22023';
  end if;

  if p_catatan is null or btrim(p_catatan) = '' then
    raise exception 'CATATAN_WAJIB' using errcode = '22023';
  end if;

  if char_length(btrim(p_catatan)) > 500 then
    raise exception 'CATATAN_TERLALU_PANJANG' using errcode = '22023';
  end if;

  select o.id, o.business_id
  into v_order_id, v_business_id
  from public.orders o
  where o.share_token = p_token;

  if v_order_id is null then
    raise exception 'ORDER_TIDAK_DITEMUKAN' using errcode = '22023';
  end if;

  -- Laporan HANYA insert ke tabel staging ini. TIDAK ada penulisan ke
  -- payments/journal/orders.status di sini — uang tetap lewat record_payment.
  insert into public.payment_reports (
    business_id, order_id, jumlah, tanggal, catatan, url_bukti, status
  )
  values (
    v_business_id,
    v_order_id,
    p_jumlah,
    coalesce(p_tanggal, now()),
    btrim(p_catatan),
    p_url_bukti,
    'DILAPORKAN'
  )
  returning id into v_report_id;

  return v_report_id;
end;
$$;

-- ============ 4. RPC owner: resolve_payment_report (sekali-putus) ============
create or replace function public.resolve_payment_report(
  p_report_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_status text := upper(btrim(coalesce(p_status, '')));
  v_status_kini text;
begin
  if v_status not in ('KONFIRMASI', 'DITOLAK') then
    raise exception 'STATUS_TIDAK_VALID' using errcode = '22023';
  end if;

  select b.owner_id, pr.status
  into v_owner, v_status_kini
  from public.payment_reports pr
  join public.businesses b on b.id = pr.business_id
  where pr.id = p_report_id;

  if v_owner is null then
    raise exception 'LAPORAN_TIDAK_DITEMUKAN' using errcode = '22023';
  end if;

  if v_owner <> auth.uid() then
    raise exception 'LAPORAN_TIDAK_DITEMUKAN' using errcode = '22023';
  end if;

  if v_status_kini <> 'DILAPORKAN' then
    raise exception 'LAPORAN_SUDAH_DIPUTUS' using errcode = '22023';
  end if;

  -- Uang TIDAK dicatat di sini: konfirmasi uang tetap lewat record_payment.
  update public.payment_reports
  set status = v_status
  where id = p_report_id;
end;
$$;

-- ============ 5. get_public_order + laporan_pending (turunan buyer) ============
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
      ),
      'laporan_pending', (
        exists (
          select 1
          from public.payment_reports pr
          where pr.order_id = v_order.id
            and pr.status = 'DILAPORKAN'
        )
      )
    )
  );
end;
$$;

-- ============ 6. Grant/REVOKE ============
revoke all on function public.add_payment_report(text, bigint, text, timestamptz, text)
  from public, authenticated, service_role;
-- Buyer memanggil via Worker (anon, tanpa JWT) — rate limit di Worker.
grant execute on function public.add_payment_report(text, bigint, text, timestamptz, text)
  to anon, authenticated;

revoke all on function public.resolve_payment_report(uuid, text)
  from public, anon, service_role;
grant execute on function public.resolve_payment_report(uuid, text) to authenticated;

comment on table public.payment_reports is
  'M8 P1: laporan pembayaran buyer (staging) — insert hanya via add_payment_report by token; TIDAK PERNAH menulis payments/jurnal/orders.status.';
comment on function public.add_payment_report(text, bigint, text, timestamptz, text) is
  'M8 P1: lapor pembayaran buyer by token → DILAPORKAN; tulis publik satu-satunya (rules/00 §13).';
comment on function public.resolve_payment_report(uuid, text) is
  'M8 P1: seller memutuskan laporan (KONFIRMASI/DITOLAK) — sekali-putus; uang tetap via record_payment.';
