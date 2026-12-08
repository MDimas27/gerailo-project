// Golden test G8 — kategori & sumber pengeluaran + schema form + tanggal C3.
// Kontrak: plans/W4-G8-UANG-KELUAR.md C1/C3 + migrasi 0024 (whitelist RPC).
// Fixture diturunkan dari docs: COA 0001:179–183 (5 akun BEBAN) + rules/00 §7.
import { describe, expect, it } from "vitest";

import {
  KATEGORI_PENGELUARAN,
  SUMBER_PENGELUARAN,
  pengeluaranFormSchema,
  tanggalPengeluaranIso,
} from "./pengeluaran.js";

describe("KATEGORI_PENGELUARAN", () => {
  it("mapping 1:1 ke 5 akun BEBAN existing (C1) tanpa akun baru", () => {
    expect(KATEGORI_PENGELUARAN.map((k) => k.kode)).toEqual([
      "6-6010",
      "6-6020",
      "6-6030",
      "6-6040",
      "6-6050",
    ]);
    expect(KATEGORI_PENGELUARAN.every((k) => k.label.length > 0)).toBe(true);
  });
});

describe("SUMBER_PENGELUARAN", () => {
  it("KAS -> 1-1010 dan BANK -> 1-1020 (COA kas/bank)", () => {
    expect(SUMBER_PENGELUARAN.map((s) => `${s.kode}:${s.akun}`)).toEqual([
      "KAS:1-1010",
      "BANK:1-1020",
    ]);
  });
});

describe("pengeluaranFormSchema", () => {
  const valid = {
    beban_kode: "6-6040",
    sumber: "KAS",
    jumlah: 25000n,
    tanggal: "2026-12-08",
  } as const;

  it("menerima input valid", () => {
    expect(pengeluaranFormSchema.safeParse(valid).success).toBe(true);
  });

  it("menolak jumlah 0 atau negatif (BIGINT > 0)", () => {
    expect(pengeluaranFormSchema.safeParse({ ...valid, jumlah: 0n }).success).toBe(false);
    expect(pengeluaranFormSchema.safeParse({ ...valid, jumlah: -1n }).success).toBe(false);
  });

  it("menolak kategori di luar 5 akun", () => {
    expect(pengeluaranFormSchema.safeParse({ ...valid, beban_kode: "6-9999" }).success).toBe(
      false,
    );
  });

  it("menolak sumber dana di luar KAS/BANK", () => {
    expect(pengeluaranFormSchema.safeParse({ ...valid, sumber: "EWALLET" }).success).toBe(
      false,
    );
  });

  it("menolak format tanggal selain YYYY-MM-DD", () => {
    expect(pengeluaranFormSchema.safeParse({ ...valid, tanggal: "08/12/2026" }).success).toBe(
      false,
    );
  });
});

describe("tanggalPengeluaranIso (C3: UTC vs rekap harian)", () => {
  it("hari ini (WIB) -> now() apa adanya", () => {
    const sekarang = new Date("2026-12-08T03:30:00.000Z"); // 10:30 WIB
    expect(tanggalPengeluaranIso("2026-12-08", sekarang)).toBe(sekarang.toISOString());
  });

  it("tanggal lampau -> 12:00 WIB (05:00 UTC) agar ::date tetap tanggal terpilih", () => {
    expect(tanggalPengeluaranIso("2026-12-01", new Date("2026-12-08T03:30:00.000Z"))).toBe(
      "2026-12-01T05:00:00.000Z",
    );
  });

  it("perbandingan hari memakai WIB (bukan UTC)", () => {
    // 23:30 WIB 8 Des = 16:30 UTC 8 Des -> masih 'hari ini' untuk tanggal 8 Des.
    const sekarang = new Date("2026-12-08T16:30:00.000Z");
    expect(tanggalPengeluaranIso("2026-12-08", sekarang)).toBe(sekarang.toISOString());
    expect(tanggalPengeluaranIso("2026-12-07", sekarang)).toBe(
      "2026-12-07T05:00:00.000Z",
    );
  });
});
