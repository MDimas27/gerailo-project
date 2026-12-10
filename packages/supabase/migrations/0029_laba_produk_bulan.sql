-- 0029 - view laba per produk bulanan (tab Laba Rugi 0029 — additive).
-- Kontrak: plans/W4-0029-TAB-KEUANGAN.md — GATE PREP Q2 ACC (10 Des) +
-- GATE PLAN N1 (re-ship anti-HPP-dobel: harga_beli dari movement KELUAR
-- TERAKHIR — unique index 0011:9 membuat KELUAR kedua mustahil struktural,
-- pick terakhir = satu-satunya) + N3 (bulan WIB).
-- Perluasan §Views DATA-MODEL: per-produk tidak bisa dari journal_lines
-- (T3 tidak menyimpan product_id) — pendapatan dari order_items, HPP dari
-- snapshot stock_movements KELUAR (HARD-RULES §4), nama dari products.
-- Pengakuan (pgTAP-tested): order status DIKIRIM/SELESAI DENGAN retur
-- tersaring secara movement (MASUK retur = movement terakhir -> keluar);
-- BATAL pra-kirim tersaring via status; gagal-kirim tersaring meski status
-- dipaksa DIKIRIM. Layanan tanpa movement = HPP 0 (0012: hpp_rata_rata > 0).
-- Tanggal pengakuan = tanggal T2 terakhir per order (timestamptz) -> bulan
-- WIB `YYYY-MM` (at time zone 'Asia/Jakarta') — delta vs v_pnl_bulan (UTC)
-- dinyatakan; utang penyatuan WIB = backlog Track B (N3).
-- Σ pendapatan produk = subtotal items TANPA ongkir (ongkir tidak beraerasi
-- ke produk; P&L jurnal tetap v_pnl_bulan) — dinyatakan. T14 penjualan tunai
-- (0026, tanpa order_id) tidak masuk view — dinyatakan.
create or replace view public.v_laba_produk_bulan
with (security_invoker = true)
as
select
  o.business_id,
  to_char(t.tanggal_t2 at time zone 'Asia/Jakarta', 'YYYY-MM') as bulan,
  oi.product_id,
  p.nama as nama_produk,
  sum(oi.qty)::bigint as qty,
  sum(oi.qty::bigint * oi.harga_satuan)::bigint as pendapatan,
  coalesce(sum(h.hpp_terakhir), 0)::bigint as hpp,
  (sum(oi.qty::bigint * oi.harga_satuan) - coalesce(sum(h.hpp_terakhir), 0))::bigint as laba
from public.orders o
join public.order_items oi
  on oi.order_id = o.id
join public.products p
  on p.id = oi.product_id
join lateral (
  -- tanggal pengakuan = T2 terakhir (DESC; T2 lama boleh ter-reversi pada
  -- kasus gagal-kirim — inclusion tetap ditentukan status + movement)
  select je.tanggal as tanggal_t2
  from public.journal_entries je
  where je.order_id = o.id
    and je.kejadian = 'T2'
  order by je.tanggal desc, je.id desc
  limit 1
) t on true
left join lateral (
  -- HPP per produk = oi.qty x harga_beli movement KELUAR TERAKHIR (N1 —
  -- bukan Sigma semua KELUAR; unique index 0011:9 menegakkan satu KELUAR
  -- per (order, produk) sehingga pick terakhir = satu-satunya)
  select ((-sm.qty)::bigint * sm.harga_beli) as hpp_terakhir
  from public.stock_movements sm
  where sm.order_id = o.id
    and sm.product_id = oi.product_id
    and sm.jenis = 'KELUAR'
  order by sm.created_at desc, sm.id desc
  limit 1
) h on true
where o.status in ('DIKIRIM', 'SELESAI')
  -- retur tersaring secara movement (bukan status saja): gagal-kirim dengan
  -- MASUK retur sebagai movement TERAKHIR keluar — meski status dipaksa
  -- DIKIRIM (pgTAP P5b); re-ship (KELUAR setelah retur) tetap dihitung
  -- (pgTAP P9a/P9b — unique index menegakkan strukturnya)
  and not exists (
    select 1
    from public.stock_movements m
    where m.order_id = o.id
      and m.jenis = 'MASUK'
      and not exists (
        select 1
        from public.stock_movements k2
        where k2.order_id = o.id
          and k2.jenis = 'KELUAR'
          and k2.created_at > m.created_at
      )
  )
group by o.business_id, bulan, oi.product_id, p.nama;

revoke all on public.v_laba_produk_bulan from public, anon;
grant select on public.v_laba_produk_bulan to authenticated, service_role;
