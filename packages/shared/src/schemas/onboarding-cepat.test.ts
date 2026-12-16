// M1 Extended E5 — G8 schema onboarding cepat (design/stitch/onboarding_cepat_30_detik).
import { describe, expect, it } from "vitest";
import {
  onboardingCepatSchema,
  normalisasiNomorWhatsapp,
  slugDariNama,
} from "./onboarding-cepat";

describe("onboarding-cepat — G8 schema & helper", () => {
  it("nama usaha kosong / spasi ditolak", () => {
    const r = onboardingCepatSchema.safeParse({
      nama_usaha: "   ",
      whatsapp: "0812-3456-7890",
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0]?.message).toMatch(/wajib/i);
    }
  });

  it("nama usaha > 120 karakter ditolak", () => {
    const r = onboardingCepatSchema.safeParse({
      nama_usaha: "a".repeat(121),
      whatsapp: "0812-3456-7890",
    });
    expect(r.success).toBe(false);
  });

  it("nomor WA dinormalisasi ke 62 (format 08 / 8 / +62 / 62)", () => {
    expect(normalisasiNomorWhatsapp("0812-3456-7890")).toBe("6281234567890");
    expect(normalisasiNomorWhatsapp("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalisasiNomorWhatsapp("81234567890")).toBe("6281234567890");
    expect(normalisasiNomorWhatsapp("62 812-3456-7890")).toBe("6281234567890");
    expect(normalisasiNomorWhatsapp("12345")).toBeNull();
    expect(normalisasiNomorWhatsapp("0812")).toBeNull();
    expect(normalisasiNomorWhatsapp("")).toBeNull();
  });

  it("schema menerima WA valid dan mengeluarkan bentuk 62", () => {
    const r = onboardingCepatSchema.safeParse({
      nama_usaha: "Dapur Bu Rena",
      whatsapp: "0812-3456-7890",
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.whatsapp).toBe("6281234567890");
      expect(r.data.jenis).toBe("campur");
      expect(r.data.contoh_order).toBe(false);
    }
  });

  it("schema menolak WA tidak valid", () => {
    const r = onboardingCepatSchema.safeParse({
      nama_usaha: "Dapur Bu Rena",
      whatsapp: "12345",
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0]?.message).toMatch(/whatsapp|nomor/i);
    }
  });

  it("menerima jenis produk, jasa, campur (3 pilihan onboarding 0033)", () => {
    for (const jenis of ["produk", "jasa", "campur"] as const) {
      const r = onboardingCepatSchema.safeParse({
        nama_usaha: "Dapur Bu Rena",
        whatsapp: "0812-3456-7890",
        jenis,
      });
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.jenis).toBe(jenis);
    }
  });

  it("menerima jenis legacy (makanan, fashion, kerajinan, lainnya)", () => {
    for (const jenis of ["makanan", "fashion", "kerajinan", "lainnya"] as const) {
      const r = onboardingCepatSchema.safeParse({
        nama_usaha: "Dapur Bu Rena",
        whatsapp: "0812-3456-7890",
        jenis,
      });
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.jenis).toBe(jenis);
    }
  });

  it("menolak jenis di luar whitelist", () => {
    const r = onboardingCepatSchema.safeParse({
      nama_usaha: "Dapur Bu Rena",
      whatsapp: "0812-3456-7890",
      jenis: "ngawur",
    });
    expect(r.success).toBe(false);
  });

  it("checkbox contoh_order boolean (true diterima)", () => {
    const r = onboardingCepatSchema.safeParse({
      nama_usaha: "Dapur Bu Rena",
      whatsapp: "0812-3456-7890",
      contoh_order: true,
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.contoh_order).toBe(true);
  });

  it("slugDariNama: lowercase, strip simbol, fallback, maks 49 huruf", () => {
    expect(slugDariNama("Dapur Bu Rena!")).toBe("dapur-bu-rena");
    expect(slugDariNama("  Warung   Kopi  ")).toBe("warung-kopi");
    expect(slugDariNama("!!!")).toBe("toko-baru");
    const panjang = slugDariNama("a".repeat(80));
    expect(panjang.length).toBeLessThanOrEqual(49);
    expect(panjang).toMatch(/^[a-z0-9][a-z0-9-]{1,48}$/);
    expect(slugDariNama("Dapur Bu Rena!")).toMatch(/^[a-z0-9][a-z0-9-]{1,48}$/);
  });

  it("slug schema: valid diterima, format salah ditolak", () => {
    const ok = onboardingCepatSchema.safeParse({
      nama_usaha: "Dapur Bu Rena",
      whatsapp: "0812-3456-7890",
      slug: "dapur-bu-rena",
    });
    expect(ok.success).toBe(true);
    const bad = onboardingCepatSchema.safeParse({
      nama_usaha: "Dapur Bu Rena",
      whatsapp: "0812-3456-7890",
      slug: "Dapur Bu Rena!",
    });
    expect(bad.success).toBe(false);
  });
});
