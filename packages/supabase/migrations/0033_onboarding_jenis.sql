-- 0033_onboarding_jenis.sql — W4-0033 Onboarding Cepat 3 Jenis Usaha.
-- ACC founder 16 Des 2026 (GATE PLAN: default 'campur' / "Keduanya" mengikuti Stitch
-- SSoT visual; whitelist 7 nilai = 3 baru + 4 legacy).
-- Additive function-only: create or replace create_business (signature 3-arg SAMA 0026).
-- Nol DDL tabel/kolom/enum/RLS; seed COA 20 + app_settings tetap; update jenis existing
-- lewat REST grant kolom (nama, jenis, metode_bayar) 0002:19 tidak berubah.
-- Nilai: produk / jasa / campur + legacy makanan / fashion / kerajinan / lainnya.

create or replace function public.create_business(
  p_nama text,
  p_jenis text,
  p_metode_bayar text default 'TRANSFER'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner_id uuid := auth.uid();
  v_business_id uuid;
  v_nama text := btrim(coalesce(p_nama, ''));
  v_jenis text := btrim(coalesce(p_jenis, ''));
  v_metode text := upper(btrim(coalesce(p_metode_bayar, 'TRANSFER')));
  v_account_count integer;
begin
  if v_owner_id is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  if char_length(v_nama) < 1 or char_length(v_nama) > 120 then
    raise exception 'NAMA_USAHA_TIDAK_VALID' using errcode = '22023';
  end if;

  if v_jenis not in (
    'produk',
    'jasa',
    'campur',
    'makanan',
    'fashion',
    'kerajinan',
    'lainnya'
  ) then
    raise exception 'JENIS_USAHA_TIDAK_VALID' using errcode = '22023';
  end if;

  if v_metode not in ('TRANSFER', 'COD', 'QRIS', 'LAINNYA') then
    raise exception 'METODE_BAYAR_TIDAK_VALID' using errcode = '22023';
  end if;

  insert into public.businesses (owner_id, nama, jenis, metode_bayar)
  values (v_owner_id, v_nama, v_jenis, v_metode)
  returning id into v_business_id;

  -- COA 20 akun (19 lama + 4-4030 Pendapatan lain-lain, 0026).
  insert into public.accounts (business_id, kode, nama, tipe)
  values
    (v_business_id, '1-1010', 'Kas', 'ASET'),
    (v_business_id, '1-1020', 'Bank / e-wallet', 'ASET'),
    (v_business_id, '1-1030', 'Piutang usaha', 'ASET'),
    (v_business_id, '1-1040', 'Persediaan barang', 'ASET'),
    (v_business_id, '2-2010', 'Uang muka pelanggan', 'LIABILITAS'),
    (v_business_id, '2-2020', 'Utang supplier', 'LIABILITAS'),
    (v_business_id, '2-2030', 'Utang biaya / kurir', 'LIABILITAS'),
    (v_business_id, '2-2040', 'Utang pajak (cadangan)', 'LIABILITAS'),
    (v_business_id, '3-3010', 'Modal pemilik', 'EKUITAS'),
    (v_business_id, '3-3020', 'Prive', 'EKUITAS'),
    (v_business_id, '3-3030', 'Laba (tutup tahun)', 'EKUITAS'),
    (v_business_id, '4-4010', 'Pendapatan penjualan', 'PENDAPATAN'),
    (v_business_id, '4-4020', 'Pendapatan ongkir', 'PENDAPATAN'),
    (v_business_id, '4-4030', 'Pendapatan lain-lain', 'PENDAPATAN'),
    (v_business_id, '5-5010', 'HPP', 'HPP'),
    (v_business_id, '6-6010', 'Beban pengiriman', 'BEBAN'),
    (v_business_id, '6-6020', 'Beban bahan baku / produksi', 'BEBAN'),
    (v_business_id, '6-6030', 'Beban promosi / iklan', 'BEBAN'),
    (v_business_id, '6-6040', 'Beban operasional lain', 'BEBAN'),
    (v_business_id, '6-6050', 'Beban platform / fee gateway', 'BEBAN');

  select count(*) into v_account_count
  from public.accounts
  where business_id = v_business_id;

  if v_account_count <> 20 then
    raise exception 'SEED_COA_GAGAL' using errcode = 'P0001';
  end if;

  insert into public.app_settings (business_id)
  values (v_business_id);

  return v_business_id;
end;
$$;

-- Hanya pengguna login yang boleh membuat usaha; anon tidak (persis 0026).
revoke all on function public.create_business(text, text, text) from public;
revoke all on function public.create_business(text, text, text) from anon;
revoke all on function public.create_business(text, text, text) from service_role;
grant execute on function public.create_business(text, text, text) to authenticated;

comment on function public.create_business(text, text, text) is
  'Membuat usaha + seed 20 COA + app_settings atomik; p_jenis whitelist 0033: produk/jasa/campur + legacy makanan/fashion/kerajinan/lainnya (JENIS_USAHA_TIDAK_VALID 22023).';
