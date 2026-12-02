// Kompresi gambar sisi klien (Blueprint: "dikompresi sisi klien"; ACC iii).
// Lapis 1 = logika murni yang diuji unit; lapis 2 = bucket native (mime + 1 MB).
// Re-encode canvas → WebP juga membuang EXIF (lokasi/GPS) — diuji via smoke.
export const BATAS_BYTE = 1_048_576;
export const MIME_DIIZINKAN = ["image/jpeg", "image/png", "image/webp"] as const;
const SISI_MAKS = 1200;

/** Validasi tipe & ukuran (lapis UI). Berkas kosong ditolak. */
export function tipeUkuranValid(berkas: { type: string; size: number }): boolean {
  return (
    (MIME_DIIZINKAN as readonly string[]).includes(berkas.type) &&
    berkas.size > 0 &&
    berkas.size <= BATAS_BYTE
  );
}

/** Menurunkan dimensi agar sisi terpanjang ≤1200 — tanpa upscale. */
export function ukuranTarget(lebar: number, tinggi: number): { w: number; h: number } {
  const sisi = Math.max(lebar, tinggi);

  if (sisi <= SISI_MAKS) {
    return { w: lebar, h: tinggi };
  }

  const rasio = SISI_MAKS / sisi;
  return { w: Math.round(lebar * rasio), h: Math.round(tinggi * rasio) };
}

/** Re-encode ke WebP (payload kecil + EXIF hilang). Dipakai UI upload; runtime browser. */
export async function kompresiGambarKeWebp(berkas: File): Promise<Blob> {
  const bitmap = await createImageBitmap(berkas);
  const { w, h } = ukuranTarget(bitmap.width, bitmap.height);
  const kanvas = document.createElement("canvas");
  kanvas.width = w;
  kanvas.height = h;

  const konteks = kanvas.getContext("2d");
  if (!konteks) {
    throw new Error("KANVAS_TIDAK_TERSEDIA");
  }

  konteks.drawImage(bitmap, 0, 0, w, h);

  const blob = await new Promise<Blob | null>((selesai) => {
    kanvas.toBlob(selesai, "image/webp", 0.85);
  });

  if (!blob) {
    throw new Error("KOMPRESI_GAGAL");
  }

  return blob;
}
