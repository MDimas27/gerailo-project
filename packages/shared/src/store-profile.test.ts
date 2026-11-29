// Golden test schema identitas toko & rekening (M8 onboarding opsional).
// Sumber: docs/MODULES/M8 (identitas toko = wizard M1 langkah opsional),
// migrasi 0017 (kolom store_profiles/bank_accounts, slug regex di DB).
import { describe, expect, it } from "vitest";

import {
  identitasTokoFormSchema,
  rekeningFormSchema,
  susunIdentitasToko,
} from "./store-profile.js";

describe("identitasTokoFormSchema", () => {
  it("nama_toko saja sudah cukup (rekening boleh dilewati)", () => {
    const hasil = identitasTokoFormSchema.safeParse({
      nama_toko: "Warung Sosis A",
      kontak: "",
      alamat_singkat: "",
      bank: "",
      nomor_rekening: "",
      atas_nama: "",
    });

    expect(hasil.success).toBe(true);
    if (hasil.success) {
      expect(susunIdentitasToko(hasil.data).rekening).toBeNull();
    }
  });

  it("rekening lengkap ikut tersimpan", () => {
    const hasil = identitasTokoFormSchema.safeParse({
      nama_toko: "Warung Sosis A",
      kontak: "0812-9999-8888",
      alamat_singkat: "Jl. Sosis 1",
      bank: "BCA",
      nomor_rekening: "1234567890",
      atas_nama: "Warung Sosis A",
    });

    expect(hasil.success).toBe(true);
    if (hasil.success) {
      expect(susunIdentitasToko(hasil.data).rekening).toEqual({
        bank: "BCA",
        nomor_rekening: "1234567890",
        atas_nama: "Warung Sosis A",
      });
    }
  });

  it("rekening parsial (tanpa nomor) ditolak — all-or-nothing", () => {
    const hasil = identitasTokoFormSchema.safeParse({
      nama_toko: "Warung Sosis A",
      kontak: "",
      alamat_singkat: "",
      bank: "BCA",
      nomor_rekening: "",
      atas_nama: "",
    });

    expect(hasil.success).toBe(false);
  });

  it("nomor rekening non-angka ditolak (kolom DB dipakai salin + transfer)", () => {
    const hasil = identitasTokoFormSchema.safeParse({
      nama_toko: "Warung Sosis A",
      kontak: "",
      alamat_singkat: "",
      bank: "BCA",
      nomor_rekening: "1234-567-890",
      atas_nama: "Warung Sosis A",
    });

    expect(hasil.success).toBe(false);
  });

  it("nama_toko kosong ditolak", () => {
    const hasil = identitasTokoFormSchema.safeParse({
      nama_toko: "   ",
      kontak: "",
      alamat_singkat: "",
      bank: "",
      nomor_rekening: "",
      atas_nama: "",
    });

    expect(hasil.success).toBe(false);
  });
});

describe("rekeningFormSchema (Pengaturan — tambah rekening baru)", () => {
  it("rekening lengkap diterima (trim)", () => {
    const hasil = rekeningFormSchema.safeParse({
      bank: " BRI ",
      nomor_rekening: " 0987654321 ",
      atas_nama: " Warung Sosis A ",
    });

    expect(hasil.success).toBe(true);
    if (hasil.success) {
      expect(hasil.data).toEqual({
        bank: "BRI",
        nomor_rekening: "0987654321",
        atas_nama: "Warung Sosis A",
      });
    }
  });

  it("field kosong ditolak", () => {
    expect(
      rekeningFormSchema.safeParse({
        bank: "",
        nomor_rekening: "1234567890",
        atas_nama: "A",
      }).success,
    ).toBe(false);
  });

  it("nomor rekening non-angka ditolak", () => {
    expect(
      rekeningFormSchema.safeParse({
        bank: "BCA",
        nomor_rekening: "abc-123",
        atas_nama: "A",
      }).success,
    ).toBe(false);
  });
});
