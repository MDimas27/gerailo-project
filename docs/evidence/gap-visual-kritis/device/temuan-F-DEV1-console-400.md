# Temuan F-DEV1 (pra-ada, di luar scope Q1) - Console 400 pada tab Piutang & UMP

- **Ditemukan**: verify device HP e8c955c3 (incognito) 17 Des 2026, checklist V10b.
- **Gejala**: 3x log error Chrome `Failed to load resource: the server responded with a
  status of 400` ke `https://<ref>.supabase.co/rest/v1/order_items?select=order_id,
  nama_produk,subtotal,products(foto_paths),orders!inner(business_id)&order_id=in.(...)&
  orders.business_id=eq.<business_id>` saat tab **Piutang & UMP** dibuka.
- **Akar masalah**: `apps/web/src/routes/reports-daily.tsx:107-111` (query `produkPiutang`)
  memilih kolom `nama_produk` dan `subtotal` yang TIDAK ADA di `order_items`. Kolom
  `order_items` aktual: `id, order_id, business_id, product_id, variant_id, qty,
  harga_satuan, created_at`.
- **Bukti REST staging** (JWT owner fixture, 17 Des 2026):
  - `order_items?select=*&limit=1` -> 200, keys di atas.
  - Query yang sama persis seperti `produkPiutang` -> **400** body
    `{"code":"42703","message":"column order_items.nama_produk does not exist"}`.
- **Asal**: `git log -L 105,112:apps/web/src/routes/reports-daily.tsx` -> baris
  diperkenalkan commit `1b65485` (11 Des 2026, G8h T3 piutang fidelity + produk info) -
  **PRA-ADA**, bukan regresi sesi GAP Visual Kritis (17 Des). `reports-daily.tsx` di luar
  scope Q1 (3 route: orders-detail, tab-piutang-ump, tab-rekap-harian).
- **Dampak UI**: info nama produk/foto pada kartu item piutang jatuh ke fallback
  `Order #<nomor>` (kartu tetap render); request diulang React Query (3 log).
- **Tindakan**: tidak diperbaiki di sesi ini (stop condition scope Q1). Catat BACKLOG
  perbaikan terpisah + RED-first. **Production gate T7 menunggu keputusan founder**:
  (a) perbaiki dulu lewat cycle terpisah, atau (b) ACC production T7 dengan catatan
  temuan pra-ada di luar scope. Checklist V10 ditandai `[~]` (guard badge Seimbang +
  bundle/cache OK; console belum 100% bersih).
