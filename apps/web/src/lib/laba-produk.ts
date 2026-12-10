// Helper daftar "Paling Menguntungkan Bulan Ini" (tab Laba Rugi 0029) dari
// view v_laba_produk_bulan (0029). Unit label JUJUR: "Terjual N" TANPA
// satuan — kolom satuan tidak ada di products (ruling Q5-i; "12 proyek"
// desain = gap data dinyatakan + backlog). Margin % = reuse
// formatPersenLabaKotor (keuangan-ui.ts — G8d, guard pendapatan ≤ 0).
// Sumber desain: design/stitch/tab_laba_rugi/code.html (STEP 0 §3b).
export type BarisLabaProduk = {
  nama: string;
  qty: bigint;
  pendapatan: bigint;
  laba: bigint;
};

/** Label qty jujur tanpa satuan: "Terjual 34" (bukan "34 pcs/proyek"). */
export function labelQtyTerjual(qty: bigint): string {
  return `Terjual ${qty.toString()}`;
}

/**
 * Sort laba desc untuk daftar desain (sort stabil — laba sama urutan asal).
 * TIDAK memutasi array asal; laba negatif tetap tampil (jujur), turun ke bawah.
 */
export function urutkanProdukTeruntung(
  baris: BarisLabaProduk[],
): BarisLabaProduk[] {
  return [...baris].sort((a, b) => {
    if (a.laba < b.laba) return 1;
    if (a.laba > b.laba) return -1;
    return 0;
  });
}
