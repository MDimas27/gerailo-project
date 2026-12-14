import { z } from "zod";

// M1 — validasi form auth (klien). Server tetap otoritas (Supabase Auth).
export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email wajib diisi")
  .max(254, "Email terlalu panjang")
  .email("Format email tidak valid");

export const loginSchema = z.object({
  email: emailSchema,
});

export type LoginInput = z.infer<typeof loginSchema>;
