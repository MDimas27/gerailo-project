import { z } from "zod";

// M1 Extended E6 — Onboarding Cepat 30 Detik (SATU LAYAR, ACC C1).
// Desain: design/stitch/onboarding_cepat_30_detik/code.html.
// W4-0033 (ACC 16 Des): 3 jenis usaha (produk/jasa/campur), default 'campur' = "Keduanya"
// mengikuti Stitch SSoT visual; nilai dikirim ke RPC create_business (whitelist 0033).
export const jenisOnboardingCepat = [
  "produk",
  "jasa",
  "campur",
  "makanan",
  "fashion",
  "kerajinan",
  "lainnya",
] as const;
export type JenisOnboardingCepat = (typeof jenisOnboardingCepat)[number];

/** Normalisasi nomor WhatsApp Indonesia ke format internasional 62.
 *  Menerima 08xx / 8xx / +62 8xx / 62 8xx (spasi/tanda hubung diabaikan). */
export function normalisasiNomorWhatsapp(input: string): string | null {
  const digit = (input ?? "").replace(/\D/g, "");
  if (digit.length < 8) return null;
  if (digit.startsWith("62")) {
    const sisa = digit.slice(2);
    return /^[0-9]{8,13}$/.test(sisa) ? `62${sisa}` : null;
  }
  if (digit.startsWith("0")) {
    const sisa = digit.slice(1);
    return /^[0-9]{8,13}$/.test(sisa) ? `62${sisa}` : null;
  }
  if (digit.startsWith("8")) {
    return /^[0-9]{8,13}$/.test(digit) ? `62${digit}` : null;
  }
  return null;
}

/** Slug toko dari nama usaha (maks 49 karakter, format CHECK 0017:
 *  ^[a-z0-9][a-z0-9-]{1,48}$). Fallback "toko-baru" bila nama tanpa huruf/angka. */
export function slugDariNama(nama: string): string {
  const dasar = (nama ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 49)
    .replace(/-+$/g, "");
  if (dasar.length < 2) return "toko-baru";
  return dasar;
}

export const onboardingCepatSchema = z.object({
  nama_usaha: z
    .string()
    .trim()
    .min(1, "Nama usaha wajib diisi")
    .max(120, "Nama usaha maksimal 120 karakter"),
  whatsapp: z
    .string()
    .trim()
    .min(1, "Nomor WhatsApp wajib diisi")
    .superRefine((nilai, ctx) => {
      if (!normalisasiNomorWhatsapp(nilai)) {
        ctx.addIssue({
          code: "custom",
          message: "Nomor WhatsApp tidak valid (contoh 0812-3456-7890)",
        });
      }
    })
    .transform((nilai) => normalisasiNomorWhatsapp(nilai) ?? ""),
  jenis: z
    .enum(jenisOnboardingCepat, { error: "Pilihan jenis tidak didukung" })
    .default("campur"),
  contoh_order: z.boolean().default(false),
  slug: z
    .string()
    .regex(
      /^[a-z0-9][a-z0-9-]{1,48}$/,
      "Slug hanya huruf kecil, angka, dan tanda hubung (2–49 karakter)",
    )
    .optional(),
});

export type OnboardingCepatInput = z.infer<typeof onboardingCepatSchema>;
