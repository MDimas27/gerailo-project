// Golden test 0026 — kategori & sumber pemasukan + schema form + label riwayat.
// Kontrak: plans/W4-0026-UANG-MASUK.md matrix §5 (ACC GATE PREP 5 ruling +
// GATE PLAN N1-N4) + migrasi 0026 (whitelist RPC catat_pemasukan) + SSoT v2.4.
// Fixture diturunkan dari docs: COA 0026 (3-3010/4-4010/4-4030; akun lawan
// kas/bank) + mikrocopy desain catat_uang_masuk (f6f855fa) + rules/01 §5.
import { describe, expect, it } from "vitest";

import { labelRiwayatKas } from "./pengeluaran.js";
import {
  CHIP_QUICK_MASUK,
  KATEGORI_PEMASUKAN,
  SUMBER_PEMASUKAN,
  CAPTION_STOK_TIDAK_TERPOTONG,
  pemasukanFormSchema,
  tanggalPemasukanIso,
} from "./pemasukan.js";

describe("KATEGORI_PEMASUKAN (4 chip desain — mikrocopy eksak f6f855fa)", () => {
  it("4 chip; setiap chip punya kejadian + akun kredit atau jalur pemilih", () => {
    expect(KATEGORI_PEMASUKAN).toHaveLength(4);
    expect(KATEGORI_PEMASUKAN.map((k) => k.kode)).toEqual([
      "PENJUALAN_TUNAI",
      "PELUNASAN_COD_DP",
      "TAMBAH_MODAL",
      "LAIN_LAIN",
    ]);
  });

  it("peta kategori → backend (ruling Q1): T14-4-4010, T14-4-4030, T13-3-3010, pemilih record_payment", () => {
    const peta = Object.fromEntries(
      KATEGORI_PEMASUKAN.map((k) => [k.kode, { kejadian: k.kejadian, akun: k.akun, pemilih: k.pemilih }]),
    );
    expect(peta.PENJUALAN_TUNAI).toEqual({ kejadian: "T14", akun: "4-4010", pemilih: false });
    expect(peta.LAIN_LAIN).toEqual({ kejadian: "T14", akun: "4-4030", pemilih: false });
    expect(peta.TAMBAH_MODAL).toEqual({ kejadian: "T13", akun: "3-3010", pemilih: false });
    expect(peta.PELUNASAN_COD_DP).toEqual({ kejadian: null, akun: null, pemilih: true });
  });

  it("label chip = mikrocopy desain eksak", () => {
    const label = Object.fromEntries(KATEGORI_PEMASUKAN.map((k) => [k.kode, k.label]));
    expect(label).toMatchObject({
      PENJUALAN_TUNAI: "Penjualan Tunai",
      PELUNASAN_COD_DP: "Pelunasan COD / DP",
      TAMBAH_MODAL: "Tambah Modal",
      LAIN_LAIN: "Lain-lain",
    });
  });
});

describe("SUMBER_PEMASUKAN (label = nama COA — pola F2 G8d, tanpa karangan)", () => {
  it("KAS -> 1-1010 'Kas' dan BANK -> 1-1020 'Bank / e-wallet'", () => {
    expect(SUMBER_PEMASUKAN.map((s) => `${s.kode}:${s.akun}:${s.label}`)).toEqual([
      "KAS:1-1010:Kas",
      "BANK:1-1020:Bank / e-wallet",
    ]);
  });
});

describe("pemasukanFormSchema (jalur jurnal — 3 kategori non-pemilih)", () => {
  const valid = {
    kategori: "PENJUALAN_TUNAI",
    sumber: "KAS",
    jumlah: 65000n,
    tanggal: "2026-12-09",
  } as const;

  it("menerima input valid", () => {
    expect(pemasukanFormSchema.safeParse(valid).success).toBe(true);
  });

  it("menolak jumlah 0 atau negatif (BIGINT > 0)", () => {
    expect(pemasukanFormSchema.safeParse({ ...valid, jumlah: 0n }).success).toBe(false);
    expect(pemasukanFormSchema.safeParse({ ...valid, jumlah: -1n }).success).toBe(false);
  });

  it("menolak kategori di luar whitelist RPC (PELUNASAN_COD_DP bukan jalur jurnal)", () => {
    expect(
      pemasukanFormSchema.safeParse({ ...valid, kategori: "PELUNASAN_COD_DP" }).success,
    ).toBe(false);
    expect(pemasukanFormSchema.safeParse({ ...valid, kategori: "MODAL_LUAAR" }).success).toBe(
      false,
    );
  });

  it("menolak sumber di luar KAS/BANK", () => {
    expect(pemasukanFormSchema.safeParse({ ...valid, sumber: "EWALLET" }).success).toBe(false);
  });

  it("menolak format tanggal selain YYYY-MM-DD", () => {
    expect(pemasukanFormSchema.safeParse({ ...valid, tanggal: "09/12/2026" }).success).toBe(
      false,
    );
  });
});

describe("pemasukanFormSchema — keterangan (pola 0025)", () => {
  const valid = {
    kategori: "LAIN_LAIN",
    sumber: "BANK",
    jumlah: 70000n,
    tanggal: "2026-12-09",
  } as const;

  it("keterangan opsional (tanpa keterangan -> undefined = NULL di DB)", () => {
    const hasil = pemasukanFormSchema.safeParse(valid);
    expect(hasil.success).toBe(true);
    expect(hasil.success ? hasil.data.keterangan : null).toBeUndefined();
  });

  it("keterangan di-trim; hanya-spasi -> undefined", () => {
    const hasil = pemasukanFormSchema.safeParse({
      ...valid,
      keterangan: "  Donasi acara komunitas  ",
    });
    expect(hasil.success).toBe(true);
    expect(hasil.success ? hasil.data.keterangan : null).toBe("Donasi acara komunitas");

    const kosong = pemasukanFormSchema.safeParse({ ...valid, keterangan: "   " });
    expect(kosong.success ? kosong.data.keterangan : null).toBeUndefined();
  });

  it("batas 200 karakter: 200 diterima, 201 ditolak", () => {
    const pas = pemasukanFormSchema.safeParse({
      ...valid,
      keterangan: "a".repeat(200),
    });
    const lebih = pemasukanFormSchema.safeParse({
      ...valid,
      keterangan: "a".repeat(201),
    });
    expect(pas.success).toBe(true);
    expect(lebih.success).toBe(false);
  });
});

describe("CHIP_QUICK_MASUK (quick chips desain +Rp50/100/250/500rb — BIGINT)", () => {
  it("4 nilai bigint sesuai desain — tanpa Number()", () => {
    expect(CHIP_QUICK_MASUK).toEqual([50000n, 100000n, 250000n, 500000n]);
    const hasil = 0n + CHIP_QUICK_MASUK[2]!;
    expect(typeof hasil).toBe("bigint");
    expect(hasil).toBe(250000n);
  });
});

describe("CAPTION_STOK_TIDAK_TERPOTONG (ruling Q1.1b — caption jujur)", () => {
  it("teks caption eksak; hanya dipakai kategori Penjualan Tunai", () => {
    expect(CAPTION_STOK_TIDAK_TERPOTONG).toBe("Stok tidak terpotong — sesuaikan via menu Stok");
    expect(KATEGORI_PEMASUKAN.find((k) => k.kode === "PENJUALAN_TUNAI")?.akun).toBe("4-4010");
  });
});

describe("labelRiwayatKas — fallback akun lawan T13/T14 (N2 0026)", () => {
  const dasar = { arah: "masuk" as const, akunNama: "Kas", kejadian: "T14" };

  it("T14 + lawan 4-4010 -> 'Penjualan tunai' (nama akun = data nyata)", () => {
    expect(labelRiwayatKas({ ...dasar, akunLawanKode: "4-4010" })).toBe("Penjualan tunai");
  });

  it("T14 + lawan 4-4030 -> 'Pendapatan lain'", () => {
    expect(labelRiwayatKas({ ...dasar, akunLawanKode: "4-4030" })).toBe("Pendapatan lain");
  });

  it("T13 + lawan 3-3010 -> 'Tambah Modal'", () => {
    expect(
      labelRiwayatKas({ ...dasar, kejadian: "T13", akunLawanKode: "3-3010" }),
    ).toBe("Tambah Modal");
  });

  it("T14/T13 tanpa counterpart -> 'Pemasukan' generik (fallback terakhir, dinyatakan)", () => {
    expect(labelRiwayatKas({ ...dasar })).toBe("Pemasukan");
    expect(
      labelRiwayatKas({ ...dasar, kejadian: "T13", akunLawanKode: null }),
    ).toBe("Pemasukan");
  });

  it("keterangan tetap menimpa fallback akun lawan", () => {
    expect(
      labelRiwayatKas({ ...dasar, akunLawanKode: "4-4030", keterangan: "Donasi acara komunitas" }),
    ).toBe("Donasi acara komunitas");
  });

  it("prioritas tidak berubah: reversi > Pesanan > keterangan > fallback akun > 'Jurnal kas'", () => {
    expect(
      labelRiwayatKas({
        ...dasar,
        reversiDariId: "0f0f0f0f-0000-0000-0000-000000000000",
        akunLawanKode: "4-4010",
      }),
    ).toBe("Reversi pengeluaran");
    expect(
      labelRiwayatKas({
        ...dasar,
        orderNomor: "ORD-20261209-001",
        akunLawanKode: "4-4010",
      }),
    ).toBe("Pesanan ORD-20261209-001");
    // T9/lain tanpa lawan -> fallback lama tetap.
    expect(
      labelRiwayatKas({ arah: "keluar", akunNama: "Kas Tunai", kejadian: "T9" }),
    ).toBe("Pengeluaran");
    expect(
      labelRiwayatKas({ arah: "keluar", akunNama: "Kas Tunai", kejadian: "T11" }),
    ).toBe("Jurnal kas");
  });
});

describe("tanggalPemasukanIso (reuse C3 — tanpa duplikasi)", () => {
  it("hari ini (WIB) -> now(); tanggal lampau -> 12:00 WIB", () => {
    const sekarang = new Date("2026-12-09T03:30:00.000Z"); // 10:30 WIB
    expect(tanggalPemasukanIso("2026-12-09", sekarang)).toBe(sekarang.toISOString());
    expect(tanggalPemasukanIso("2026-12-01", sekarang)).toBe("2026-12-01T05:00:00.000Z");
  });
});
