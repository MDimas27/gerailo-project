// Fase 7 Work Order — kompresi foto lapangan sisi klien sebelum unggah ke
// bucket privat `work-order-photos` (batas bucket 1 MB, jpeg/png/webp).
// Lapis 1 = fungsi murni teruji unit; lapis 2 = re-encode canvas ke WebP
// (menghapus EXIF lokasi/GPS) dengan penurunan kualitas bertahap.
export const BATAS_BYTE_FOTO = 1_048_576;
export const MIME_FOTO = ["image/jpeg", "image/png", "image/webp"] as const;
const SISI_MAKS_FOTO = 1280;
const KUALITAS_AWAL = 0.85;
const KUALITAS_MIN = 0.3;

/** Validasi berkas final (sebelum upload). null = valid. */
export function pesanValidasiFoto(berkas: { type: string; size: number }): string | null {
  if (!berkas || berkas.size <= 0) {
    return "Berkas kosong.";
  }
  if (!(MIME_FOTO as readonly string[]).includes(berkas.type)) {
    return "Format foto harus JPG, PNG, atau WebP.";
  }
  if (berkas.size > BATAS_BYTE_FOTO) {
    return "Ukuran foto melebihi 1 MB.";
  }
  return null;
}

/** Dimensi target: sisi terpanjang ≤1280 — tanpa upscale. */
export function ukuranFotoTarget(lebar: number, tinggi: number): { w: number; h: number } {
  const sisi = Math.max(lebar, tinggi);
  if (sisi <= SISI_MAKS_FOTO) {
    return { w: lebar, h: tinggi };
  }
  const rasio = SISI_MAKS_FOTO / sisi;
  return { w: Math.round(lebar * rasio), h: Math.round(tinggi * rasio) };
}

/** Kualitas WebP menurun bertahap per percobaan (0.85 → 0.3). */
export function kualitasFotoTurun(percobaan: number): number {
  const nilai = KUALITAS_AWAL - Math.max(0, percobaan) * 0.15;
  return Math.max(KUALITAS_MIN, Math.round(nilai * 100) / 100);
}

/**
 * Kompresi berkas gambar menjadi WebP ≤1 MB (runtime browser). Menolak dengan
 * pesan jujur bila format salah/kosong atau tetap melebihi batas.
 */
export async function kompresiFotoWork(berkas: File): Promise<Blob> {
  if (!berkas || berkas.size <= 0) {
    throw new Error("Berkas kosong.");
  }
  if (!(MIME_FOTO as readonly string[]).includes(berkas.type)) {
    throw new Error("Format foto harus JPG, PNG, atau WebP.");
  }

  const bitmap = await createImageBitmap(berkas);
  const { w, h } = ukuranFotoTarget(bitmap.width, bitmap.height);
  const kanvas = document.createElement("canvas");
  kanvas.width = w;
  kanvas.height = h;
  const konteks = kanvas.getContext("2d");
  if (!konteks) {
    throw new Error("KANVAS_TIDAK_TERSEDIA");
  }
  konteks.drawImage(bitmap, 0, 0, w, h);

  let terakhir: Blob | null = null;
  for (let percobaan = 0; percobaan < 5; percobaan += 1) {
    const blob = await new Promise<Blob | null>((selesai) => {
      kanvas.toBlob(selesai, "image/webp", kualitasFotoTurun(percobaan));
    });
    if (!blob) {
      continue;
    }
    terakhir = blob;
    if (blob.size <= BATAS_BYTE_FOTO) {
      return blob;
    }
  }

  if (terakhir) {
    throw new Error("Foto tetap melebihi 1 MB setelah dikompresi. Gunakan foto lain.");
  }
  throw new Error("KOMPRESI_GAGAL");
}
