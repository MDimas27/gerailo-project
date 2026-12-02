import { z } from "zod";

// Validasi form profil usaha (Slice A). Sumber kebenaran batas = DB:
// - businesses.nama 1–120 & jenis 1–60 (0001:17-20)
// - businesses.metode_bayar 4 nilai (0001:22-23)
// - store_profiles.deskripsi_singkat ≤200 (CHECK 0020)
// CHECK DB tetap penjaga terakhir; schema ini mencegah submit tidak valid.
export const batasDeskripsi = 200;

export const profilUsahaSchema = z.object({
  nama: z.string().trim().min(1).max(120),
  jenis: z.string().trim().min(1).max(60),
  metode_bayar: z.enum(["TRANSFER", "COD", "QRIS", "LAINNYA"]),
  deskripsi_singkat: z.string().max(batasDeskripsi).default(""),
});

export type ProfilUsahaInput = z.infer<typeof profilUsahaSchema>;
