import { describe, expect, it } from "vitest";

import { batasDeskripsi, profilUsahaSchema } from "./profil-usaha.js";

// Fixture dari dokumen: ACC PREP (i) deskripsi ≤200 dua-lapis; kolom businesses
// 0001 (nama 1–120, jenis 1–60, metode_bayar 4 nilai); Blueprint Business Profile.
const dasar = {
  nama: "Warung Siti",
  jenis: "makanan",
  metode_bayar: "TRANSFER" as const,
  deskripsi_singkat: "",
};

describe("profilUsahaSchema", () => {
  it("menerima data valid dan keempat metode_bayar", () => {
    expect(batasDeskripsi).toBe(200);
    for (const metode of ["TRANSFER", "COD", "QRIS", "LAINNYA"]) {
      const hasil = profilUsahaSchema.safeParse({ ...dasar, metode_bayar: metode });
      expect(hasil.success, `metode ${metode}`).toBe(true);
    }
    expect(profilUsahaSchema.safeParse(dasar).success).toBe(true);
  });

  it("nama 1–120 (trim) dan jenis 1–60", () => {
    expect(profilUsahaSchema.safeParse({ ...dasar, nama: "   " }).success).toBe(false);
    expect(profilUsahaSchema.safeParse({ ...dasar, nama: "x".repeat(120) }).success).toBe(true);
    expect(profilUsahaSchema.safeParse({ ...dasar, nama: "x".repeat(121) }).success).toBe(false);
    expect(profilUsahaSchema.safeParse({ ...dasar, jenis: "x".repeat(60) }).success).toBe(true);
    expect(profilUsahaSchema.safeParse({ ...dasar, jenis: "x".repeat(61) }).success).toBe(false);
  });

  it("boundary deskripsi 200 diterima / 201 ditolak / kosong OK", () => {
    expect(
      profilUsahaSchema.safeParse({ ...dasar, deskripsi_singkat: "x".repeat(200) }).success,
    ).toBe(true);
    expect(
      profilUsahaSchema.safeParse({ ...dasar, deskripsi_singkat: "x".repeat(201) }).success,
    ).toBe(false);
    expect(profilUsahaSchema.safeParse({ ...dasar, deskripsi_singkat: "" }).success).toBe(true);
  });

  it("metode_bayar di luar 4 nilai ditolak", () => {
    expect(profilUsahaSchema.safeParse({ ...dasar, metode_bayar: "BITCOIN" }).success).toBe(false);
  });
});
