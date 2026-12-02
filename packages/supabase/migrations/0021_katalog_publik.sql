-- 0021_katalog_publik.sql — Katalog publik M9 Fase 1: RPC get_public_catalog(p_slug)
-- ACC PLAN plans/W4-SLICE-B-KATALOG.md (Q2: {toko, produk[]}; pin search_path;
-- varian = LABEL; 404 parity; key anon; TANPA HPP/stok_min/alias/angka stok).
-- Additive murni: nol tabel/kolom baru; nol jurnal/uang; RPC droppable (forward-only).

create or replace function public.get_public_catalog(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select case
    when v_profile.business_id is null then null
    else jsonb_build_object(
      'toko', jsonb_build_object(
        'nama_toko', v_profile.nama_toko,
        'logo_path', v_profile.logo_path,
        'deskripsi_singkat', v_profile.deskripsi_singkat,
        'kontak', v_profile.kontak,
        'alamat_singkat', v_profile.alamat_singkat,
        'slug', v_profile.slug
      ),
      'produk', coalesce(
        (
          select jsonb_agg(
            jsonb_build_object(
              'id', p.id,
              'nama', p.nama,
              'foto_paths', to_jsonb(p.foto_paths),
              'deskripsi_singkat', p.deskripsi_singkat,
              'kategori', p.kategori,
              'harga_jual', p.harga_jual,
              'harga_promo', p.harga_promo,
              -- Varian = LABEL saja (ACC Q2.1): tanpa qty/angka stok/selisih harga.
              'varian', coalesce(
                (
                  select jsonb_agg(v.nama order by v.created_at)
                  from public.product_variants v
                  where v.product_id = p.id
                    and v.aktif
                ),
                '[]'::jsonb
              ),
              -- Chip ketersediaan: status SAJA, tanpa angka (rules/00 §14).
              'status_stok', case
                when m.saldo is null then null
                when m.saldo <= 0 then 'Habis'
                when m.saldo <= p.stok_min then 'Menipis'
                else 'Tersedia'
              end
            )
            order by p.created_at
          )
          from public.products p
          left join lateral (
            select sum(sm.qty)::bigint as saldo
            from public.stock_movements sm
            where sm.product_id = p.id
          ) m on true
          where p.business_id = v_profile.business_id
            and p.aktif
            and p.tampil_katalog
        ),
        '[]'::jsonb
      )
    )
  end
  from public.store_profiles v_profile
  where v_profile.slug = p_slug
    and v_profile.katalog_aktif
  limit 1;
$$;

comment on function public.get_public_catalog(text) is
  'Katalog publik M9 Fase 1: {toko, produk[]} — hanya produk aktif+tampil_katalog, tanpa HPP/stok_min/alias/angka stok; slug salah/katalog mati = NULL.';

-- Least privilege (pola 0019:84-86 + LESSONS #74): RPC satu-satunya pintu publik.
revoke all on function public.get_public_catalog(text)
  from public, authenticated, service_role;
grant execute on function public.get_public_catalog(text) to anon, authenticated;
