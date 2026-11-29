/**
 * Schema identitas toko & rekening (M8 — onboarding langkah opsional +
 * Pengaturan). Kolom target: `store_profiles` + `bank_accounts` (migrasi 0017).
 * Tulis via supabase-js dengan RLS owner — tanpa RPC baru (pola API-CONTRACTS §C).
 */
import { z } from "zod";

const kosongAtauTeks = (maks: number) =>
  z.string().trim().max(maks).optional().or(z.literal(""));

export const identitasTokoFormSchema = z
  .object({
    nama_toko: z.string().trim().min(1, "Nama toko wajib diisi").max(60, "Nama toko maksimal 60 karakter"),
    kontak: kosongAtauTeks(40),
    alamat_singkat: kosongAtauTeks(120),
    bank: kosongAtauTeks(30),
    nomor_rekening: kosongAtauTeks(30),
    atas_nama: kosongAtauTeks(60),
  })
  .superRefine((nilai, ctx) => {
    const bankDiisi = (nilai.bank ?? "") !== "";
    const nomorDiisi = (nilai.nomor_rekening ?? "") !== "";
    const namaDiisi = (nilai.atas_nama ?? "") !== "";

    if (bankDiisi || nomorDiisi || namaDiisi) {
      if (!bankDiisi || !nomorDiisi || !namaDiisi) {
        ctx.addIssue({
          code: "custom",
          path: ["bank"],
          message: "Lengkapi bank, nomor rekening, dan atas nama — atau kosongkan semuanya.",
        });
        return;
      }

      if (!/^\d{4,30}$/.test(nilai.nomor_rekening ?? "")) {
        ctx.addIssue({
          code: "custom",
          path: ["nomor_rekening"],
          message: "Nomor rekening hanya angka (4–30 digit).",
        });
      }
    }
  });

export type IdentitasTokoForm = z.infer<typeof identitasTokoFormSchema>;

/**
 * Schema tambah rekening baru (Pengaturan M8 — Task 10).
 * Bank/nomor/atas_nama wajib; nomor hanya angka 4–30 digit (kolom dipakai
 * tombol "Salin nomor" di halaman pembeli).
 */
export const rekeningFormSchema = z.object({
  bank: z
    .string()
    .trim()
    .min(1, "Nama bank wajib diisi")
    .max(30, "Nama bank maksimal 30 karakter"),
  nomor_rekening: z
    .string()
    .trim()
    .regex(/^\d{4,30}$/, "Nomor rekening hanya angka (4–30 digit)"),
  atas_nama: z
    .string()
    .trim()
    .min(1, "Atas nama wajib diisi")
    .max(60, "Atas nama maksimal 60 karakter"),
});

export type RekeningForm = z.infer<typeof rekeningFormSchema>;

/** Bentuk siap-kirim ke Supabase (rekening = null bila dilewati). */
export function susunIdentitasToko(input: IdentitasTokoForm): {
  nama_toko: string;
  kontak: string | null;
  alamat_singkat: string | null;
  rekening: { bank: string; nomor_rekening: string; atas_nama: string } | null;
} {
  const rekening =
    (input.bank ?? "") !== "" &&
    (input.nomor_rekening ?? "") !== "" &&
    (input.atas_nama ?? "") !== ""
      ? {
          bank: input.bank ?? "",
          nomor_rekening: input.nomor_rekening ?? "",
          atas_nama: input.atas_nama ?? "",
        }
      : null;

  return {
    nama_toko: input.nama_toko,
    kontak: (input.kontak ?? "") === "" ? null : input.kontak ?? null,
    alamat_singkat:
      (input.alamat_singkat ?? "") === "" ? null : input.alamat_singkat ?? null,
    rekening,
  };
}
