// Helper media katalog (Slice A; dipakai ulang slice B untuk foto produk & og:image).
// DB menyimpan PATH saja (binding a, pola qris-seller): URL dibangun dari env —
// tahan perubahan domain/project.
export const BUCKET_GAMBAR = "katalog-media";

/** Membangun URL Storage publik dari path relatif. Menolak URL absolut & path kosong.
 *  `bucket` opsional supaya komponen upload reusable (Slice B: foto produk). */
export function urlGambarPublik(path: string, bucket: string = BUCKET_GAMBAR): string {
  const bersih = path.trim().replace(/^\/+/, "");

  if (bersih === "" || /^[a-z][a-z0-9+.-]*:\/\//i.test(bersih) || bersih.includes("..")) {
    throw new Error("PATH_GAMBAR_TIDAK_VALID");
  }

  const dasar = (import.meta.env.VITE_SUPABASE_URL ?? "").replace(/\/+$/, "");
  return `${dasar}/storage/v1/object/public/${bucket}/${bersih}`;
}
