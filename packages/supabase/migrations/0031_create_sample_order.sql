-- 0031_create_sample_order.sql — M1 Extended E1: RPC contoh order untuk belajar.
-- ACC GATE PLAN 15 Des C4 (keputusan pengikat):
--  * create_sample_order() TANPA parameter; business dari auth.uid() (IDOR by construction).
--  * Order contoh = DRAFT murni, nomor SAMPLE-001 — TANPA jurnal/stok/payment.
--  * Dibuat lewat RPC existing: create_product + create_manual_order (single writer).
--  * Idempoten: bila SAMPLE-001 sudah ada → kembalikan id (tanpa DELETE).
--  * hapus_sample_order(order_id): HANYA DRAFT sample tanpa payment/jurnal/stock movement
--    (menghormati jurnal immutable + FK RESTRICT).
-- Tidak menyentuh _post_payment/post_journal; nol tabel/kolom/enum baru.

create or replace function public.create_sample_order()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_business_id uuid;
  v_product_id uuid;
  v_order_id uuid;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  -- Pemilihan bisnis disamakan PERSIS dengan create_manual_order (0006:35-37)
  -- supaya produk & order contoh selalu jatuh di bisnis yang sama (owner multi-usaha).
  select id into v_business_id
  from public.businesses
  where owner_id = v_uid
  limit 1;

  if v_business_id is null then
    raise exception 'USAHA_TIDAK_DITEMUKAN' using errcode = '42501';
  end if;

  -- Idempoten: kembalikan order contoh yang sudah ada (tanpa DELETE).
  select id into v_order_id
  from public.orders
  where business_id = v_business_id
    and nomor = 'SAMPLE-001';

  if v_order_id is not null then
    return v_order_id;
  end if;

  select id into v_product_id
  from public.products
  where business_id = v_business_id
    and nama = 'Contoh Produk'
  limit 1;

  if v_product_id is null then
    v_product_id := public.create_product(
      p_business_id => v_business_id,
      p_nama => 'Contoh Produk',
      p_harga_jual => 50000,
      p_stok_min => 0,
      p_aliases => '{}'::text[],
      p_stok_awal => 0,
      p_harga_beli => null
    );
  end if;

  v_order_id := public.create_manual_order(
    p_items => jsonb_build_array(
      jsonb_build_object('product_id', v_product_id, 'qty', 1, 'harga_satuan', 50000)
    ),
    p_ongkir => 0,
    p_dp => 0,
    p_nama => 'Pelanggan Contoh',
    p_telepon => '6280000000001',
    p_alamat => null,
    p_catatan => 'Contoh order untuk belajar (SAMPLE-001)',
    p_metode_bayar => array['COD']::text[],
    p_due_date => null
  );

  update public.orders
     set nomor = 'SAMPLE-001'
   where id = v_order_id;

  return v_order_id;
end;
$$;

create or replace function public.hapus_sample_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_order public.orders;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  select * into v_order
  from public.orders o
  where o.id = p_order_id
    and exists (
      select 1 from public.businesses b
      where b.id = o.business_id and b.owner_id = v_uid
    );

  if v_order.id is null then
    raise exception 'PESANAN_TIDAK_DITEMUKAN' using errcode = '42501';
  end if;

  if v_order.nomor <> 'SAMPLE-001' then
    raise exception 'HANYA_SAMPEL' using errcode = '22023';
  end if;

  if v_order.status <> 'DRAFT' then
    raise exception 'SAMPEL_TIDAK_DAPAT_DIHAPUS' using errcode = '22023';
  end if;

  if exists (select 1 from public.payments p where p.order_id = p_order_id)
     or exists (select 1 from public.journal_entries j where j.order_id = p_order_id)
     or exists (select 1 from public.stock_movements s where s.order_id = p_order_id)
  then
    raise exception 'SAMPEL_TIDAK_DAPAT_DIHAPUS' using errcode = '22023';
  end if;

  delete from public.orders where id = p_order_id;
end;
$$;

revoke all on function public.create_sample_order() from public, anon, service_role;
grant execute on function public.create_sample_order() to authenticated;

revoke all on function public.hapus_sample_order(uuid) from public, anon, service_role;
grant execute on function public.hapus_sample_order(uuid) to authenticated;

comment on function public.create_sample_order() is
  'M1 extended: buat order contoh DRAFT SAMPLE-001 (tanpa jurnal/stok/payment) via create_product + create_manual_order; idempoten; business dari auth.uid().';
comment on function public.hapus_sample_order(uuid) is
  'M1 extended: hapus HANYA order contoh DRAFT (SAMPLE-001) tanpa payment/jurnal/stock movement; guard owner.';
