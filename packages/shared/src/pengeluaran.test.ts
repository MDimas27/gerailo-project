// Golden test G8 — kategori & sumber pengeluaran + schema form + tanggal C3.
// Kontrak: plans/W4-G8-UANG-KELUAR.md C1/C3 + migrasi 0024 (whitelist RPC).
// Fixture diturunkan dari docs: COA 0001:179–183 (5 akun BEBAN) + rules/00 §7.
import { describe, expect, it } from "vitest";

import {
  CHIP_KATEGORI_PENGELUARAN,
  CHIP_QUICK,
  KATEGORI_PENGELUARAN,
  SUMBER_PENGELUARAN,
  labelRiwayatKas,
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

describe("CHIP_KATEGORI_PENGELUARAN (7 chip desain → 5 akun existing, keputusan (c))", () => {
  it("7 chip; setiap akun ∈ whitelist 5 akun; kelima akun terwakili (COA 0001:179–183)", () => {
    expect(CHIP_KATEGORI_PENGELUARAN).toHaveLength(7);
    const whitelist = new Set(KATEGORI_PENGELUARAN.map((k) => k.kode));
    for (const chip of CHIP_KATEGORI_PENGELUARAN) {
      expect(whitelist.has(chip.akun)).toBe(true);
    }
    const dipakai = [...new Set(CHIP_KATEGORI_PENGELUARAN.map((c) => c.akun))].sort();
    expect(dipakai).toEqual(["6-6010", "6-6020", "6-6030", "6-6040", "6-6050"]);
  });

  it("mapping desain: Ongkir→6-6010, Bahan Baku & Kemasan→6-6020, Promosi→6-6030, Listrik & Lain-lain→6-6040, Platform/Fee→6-6050", () => {
    const akun = Object.fromEntries(
      CHIP_KATEGORI_PENGELUARAN.map((c) => [c.chip, c.akun]),
    );
    expect(akun).toMatchObject({
      "Bahan Baku": "6-6020",
      "Kemasan & Kardus": "6-6020",
      "Ongkir & Kurir": "6-6010",
      "Listrik & Gas": "6-6040",
      "Lain-lain": "6-6040",
      "Promosi/Iklan": "6-6030",
      "Platform/Fee": "6-6050",
    });
  });

  it("setiap chip punya label + emoji (mikrocopy desain)", () => {
    for (const chip of CHIP_KATEGORI_PENGELUARAN) {
      expect(chip.chip.length).toBeGreaterThan(0);
      expect(chip.emoji.length).toBeGreaterThan(0);
    }
  });
});

describe("CHIP_QUICK (quick chips modal +Rp50/100/250/500rb)", () => {
  it("4 nilai bigint sesuai desain — tanpa Number()", () => {
    expect(CHIP_QUICK).toHaveLength(4);
    expect(CHIP_QUICK).toEqual([50000n, 100000n, 250000n, 500000n]);
    const hasil = 25000n + CHIP_QUICK[1]!;
    expect(typeof hasil).toBe("bigint");
    expect(hasil).toBe(125000n);
  });
});

describe("labelRiwayatKas (N1 — label jujur, tanpa karangan)", () => {
  it("entri hasil reversi → 'Reversi pengeluaran' (bukan Pengeluaran / kode T9)", () => {
    expect(
      labelRiwayatKas({
        arah: "masuk",
        akunNama: "Kas Tunai",
        kejadian: "T9",
        reversiDariId: "0f0f0f0f-0000-0000-0000-000000000000",
      }),
    ).toBe("Reversi pengeluaran");
  });

  it("entri ber-order → 'Pesanan <orders.nomor>'", () => {
    expect(
      labelRiwayatKas({
        arah: "masuk",
        akunNama: "Kas Tunai",
        kejadian: "T1",
        orderNomor: "ORD-20261208-001",
      }),
    ).toBe("Pesanan ORD-20261208-001");
  });

  it("pengeluaran polos (T9 tanpa order/reversi) → 'Pengeluaran'", () => {
    expect(
      labelRiwayatKas({ arah: "keluar", akunNama: "Kas Tunai", kejadian: "T9" }),
    ).toBe("Pengeluaran");
  });

  it("entri kas non-T9 tanpa order → 'Jurnal kas' (fallback netral)", () => {
    expect(
      labelRiwayatKas({ arah: "keluar", akunNama: "Kas Tunai", kejadian: "T11" }),
    ).toBe("Jurnal kas");
  });
});

describe("pengeluaranFormSchema — keterangan (0025)", () => {
  const valid = {
    beban_kode: "6-6040",
    sumber: "KAS",
    jumlah: 25000n,
    tanggal: "2026-12-08",
  } as const;

  it("keterangan opsional (tanpa keterangan valid)", () => {
    const hasil = pengeluaranFormSchema.safeParse(valid);
    expect(hasil.success).toBe(true);
    expect(hasil.success ? hasil.data.keterangan : null).toBeUndefined();
  });

  it("keterangan di-trim", () => {
    const hasil = pengeluaranFormSchema.safeParse({
      ...valid,
      keterangan: "  Beli cabai rawit 5kg  ",
    });
    expect(hasil.success).toBe(true);
    expect(hasil.success ? hasil.data.keterangan : null).toBe("Beli cabai rawit 5kg");
  });

  it("keterangan hanya-spasi -> undefined (NULL di DB)", () => {
    const hasil = pengeluaranFormSchema.safeParse({ ...valid, keterangan: "   " });
    expect(hasil.success).toBe(true);
    expect(hasil.success ? hasil.data.keterangan : null).toBeUndefined();
  });

  it("batas 200 karakter: 200 diterima, 201 ditolak", () => {
    const pas = pengeluaranFormSchema.safeParse({
      ...valid,
      keterangan: "a".repeat(200),
    });
    const lebih = pengeluaranFormSchema.safeParse({
      ...valid,
      keterangan: "a".repeat(201),
    });
    expect(pas.success).toBe(true);
    expect(lebih.success).toBe(false);
  });
});

describe("labelRiwayatKas — prioritas keterangan (N2 0025)", () => {
  const dasar = { arah: "keluar" as const, akunNama: "Kas Tunai", kejadian: "T9" };

  it("reversi > keterangan: entri reversi tetap 'Reversi pengeluaran'", () => {
    expect(
      labelRiwayatKas({
        ...dasar,
        arah: "masuk",
        reversiDariId: "0f0f0f0f-0000-0000-0000-000000000000",
        keterangan: "Beli cabai rawit 5kg",
      }),
    ).toBe("Reversi pengeluaran");
  });

  it("Pesanan > keterangan: entri ber-order tetap 'Pesanan <nomor>'", () => {
    expect(
      labelRiwayatKas({
        ...dasar,
        arah: "masuk",
        kejadian: "T1",
        orderNomor: "ORD-20261208-001",
        keterangan: "DP pelanggan",
      }),
    ).toBe("Pesanan ORD-20261208-001");
  });

  it("keterangan menimpa fallback: T9 'Beli cabai rawit 5kg'", () => {
    expect(
      labelRiwayatKas({ ...dasar, keterangan: "Beli cabai rawit 5kg" }),
    ).toBe("Beli cabai rawit 5kg");
  });

  it("tanpa keterangan: T9 tetap 'Pengeluaran'", () => {
    expect(labelRiwayatKas(dasar)).toBe("Pengeluaran");
  });

  it("keterangan kosong/spasi -> fallback", () => {
    expect(labelRiwayatKas({ ...dasar, keterangan: "   " })).toBe("Pengeluaran");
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
