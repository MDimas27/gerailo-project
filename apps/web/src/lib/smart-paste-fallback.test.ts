import { describe, expect, it } from "vitest";

import { perluBantuanAi } from "./smart-paste-fallback.js";
import type { ExtractionWire } from "./api.js";

function extraction(
  isi: Partial<Pick<ExtractionWire, "confidence" | "flags" | "items">>,
): ExtractionWire {
  return {
    sumber: "POLA",
    confidence: "TINGGI",
    pelanggan: {
      nama: { value: "Siti", source: "teks" },
      telepon: { value: null, source: "kosong" },
      alamat: { value: null, source: "kosong" },
    },
    items: [
      {
        product_id: "p1",
        nama_produk: { value: "Sosis", source: "katalog" },
        qty: { value: 1, source: "teks" },
        harga_satuan: { value: "75000", source: "katalog" },
        candidates: [],
      },
    ],
    ongkir: { value: "0", source: "kosong" },
    dp: { value: "0", source: "kosong" },
    metode_bayar: { value: null, source: "kosong" },
    total: "75000",
    flags: [],
    ...isi,
  } as unknown as ExtractionWire;
}

describe("perluBantuanAi — pola dulu, AI hanya saat perlu", () => {
  it("pesanan sederhana (item ketemu, akurasi TINGGI, tanpa flag) → TIDAK perlu AI", () => {
    expect(perluBantuanAi(extraction({}))).toBe(false);
  });

  it("tanpa item terdeteksi → perlu AI", () => {
    expect(perluBantuanAi(extraction({ items: [] }))).toBe(true);
  });

  it("akurasi RENDAH → perlu AI", () => {
    expect(perluBantuanAi(extraction({ confidence: "RENDAH" }))).toBe(true);
  });

  it("flag PRODUK_TIDAK_DITEMUKAN → perlu AI", () => {
    expect(
      perluBantuanAi(extraction({ flags: ["PRODUK_TIDAK_DITEMUKAN"] })),
    ).toBe(true);
  });

  it("akurasi SEDANG dengan item lengkap → tidak perlu AI", () => {
    expect(perluBantuanAi(extraction({ confidence: "SEDANG" }))).toBe(false);
  });
});
