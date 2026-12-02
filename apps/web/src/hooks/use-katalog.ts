// Hook katalog publik buyer (M9 Fase 1) — fetch relatif ke Worker
// `GET /api/public/catalog/:slug` (tanpa JWT). Data katalog TIDAK di-cache
// service worker (rules/00 §14); react-query in-memory saja (staleTime 0).
import { useQuery } from "@tanstack/react-query";

export type KatalogToko = {
  nama_toko: string;
  logo_path: string | null;
  deskripsi_singkat: string | null;
  kontak: string | null;
  alamat_singkat: string | null;
  slug: string;
};

export type StatusStok = "Tersedia" | "Menipis" | "Habis";

export type KatalogProduk = {
  id: string;
  nama: string;
  foto_paths: string[];
  deskripsi_singkat: string | null;
  kategori: string | null;
  /** BIGINT via JSON = number; format HANYA via `formatRupiah` (money.ts). */
  harga_jual: number | string;
  harga_promo: number | string | null;
  /** LABEL varian saja — tanpa angka stok/qty (ACC Q2.1). */
  varian: string[];
  status_stok: StatusStok | null;
};

export type KatalogPublik = { toko: KatalogToko; produk: KatalogProduk[] };

export const GRUP_TANPA_KATEGORI = "Lainnya";

export async function ambilKatalogPublik(
  slug: string,
): Promise<KatalogPublik | null> {
  const res = await fetch(`/api/public/catalog/${encodeURIComponent(slug)}`, {
    headers: { Accept: "application/json" },
  });

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    throw new Error(`KATALOG_GAGAL_${res.status}`);
  }

  return (await res.json()) as KatalogPublik;
}

export function useKatalog(slug: string | undefined) {
  return useQuery({
    queryKey: ["katalog-publik", slug],
    queryFn: () => ambilKatalogPublik(slug ?? ""),
    enabled: Boolean(slug),
    staleTime: 0,
    gcTime: 0,
    retry: 1,
  });
}

/** Kelompokkan produk per kategori (teks bebas); tanpa kategori → "Lainnya"
 *  (Blueprint §7.1). Urutan grup mengikuti kemunculan pertama; "Lainnya" akhir. */
export function kelompokiKategori(
  produk: KatalogProduk[],
): Array<{ kategori: string; items: KatalogProduk[] }> {
  const peta = new Map<string, KatalogProduk[]>();

  for (const item of produk) {
    const kategori = (item.kategori ?? "").trim() || GRUP_TANPA_KATEGORI;
    const isi = peta.get(kategori);

    if (isi) {
      isi.push(item);
    } else {
      peta.set(kategori, [item]);
    }
  }

  return [...peta.entries()]
    .sort(([a], [b]) =>
      a === GRUP_TANPA_KATEGORI ? 1 : b === GRUP_TANPA_KATEGORI ? -1 : 0,
    )
    .map(([kategori, items]) => ({ kategori, items }));
}
