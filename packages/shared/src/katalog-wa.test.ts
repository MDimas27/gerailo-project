// Golden test komposer pesan WhatsApp katalog (M9 Fase 1) — komposer di
// packages/shared dipakai halaman buyer DAN diverifikasi ter-parse M3
// (apps/worker/tests/parser/12-*). Kontrak: plans/W4-SLICE-B-KATALOG.md V1 +
// M9 doc (teks terstruktur: produk, varian, qty, sumber katalog) + golden #11.
import { describe, expect, it } from "vitest";

import { tautanWaKatalog, teksPesanKatalog } from "./katalog-wa.js";

describe("teksPesanKatalog", () => {
  it("format terstruktur lengkap dengan varian", () => {
    const teks = teksPesanKatalog({
      namaToko: "Toko Rena",
      produk: "Sosis",
      varian: "Pedas",
      qty: 2,
      linkKatalog: "https://gerailo.app/toko/toko-rena",
    });

    expect(teks).toBe(
      [
        "Pesanan dari katalog Toko Rena",
        "Produk: Sosis",
        "Varian: Pedas",
        "Qty: 2",
        "Sumber: https://gerailo.app/toko/toko-rena",
      ].join("\n"),
    );
  });

  it("tanpa varian → baris Varian tidak ditulis", () => {
    const teks = teksPesanKatalog({
      namaToko: "Toko Rena",
      produk: "Sosis",
      qty: 1,
      linkKatalog: "https://gerailo.app/toko/toko-rena",
    });

    expect(teks).not.toContain("Varian:");
    expect(teks).toContain("Produk: Sosis");
  });

  it("qty default 1 bila tidak diisi", () => {
    const teks = teksPesanKatalog({
      namaToko: "Toko Rena",
      produk: "Sosis",
      linkKatalog: "https://gerailo.app/toko/toko-rena",
    });

    expect(teks).toContain("Qty: 1");
  });

  it("qty eksplisit dipakai", () => {
    const teks = teksPesanKatalog({
      namaToko: "Toko Rena",
      produk: "Sosis",
      qty: 3,
      linkKatalog: "https://gerailo.app/toko/toko-rena",
    });

    expect(teks).toContain("Qty: 3");
  });
});

describe("tautanWaKatalog", () => {
  it("hanya digit nomor + teks ter-encode (wa.me)", () => {
    const link = tautanWaKatalog("+62 812-3456-7890", "Halo Toko");

    expect(link).toBe("https://wa.me/6281234567890?text=Halo%20Toko");
  });

  it("nomor format lokal 08… dinormalisasi ke 62 (bug device 8 Des)", () => {
    const link = tautanWaKatalog("0812-9999-8888", "Halo Toko");

    expect(link).toBe("https://wa.me/6281299998888?text=Halo%20Toko");
  });

  it("nomor tanpa awalan (812…) diberi prefiks 62", () => {
    const link = tautanWaKatalog("812-9999-8888", "Halo");

    expect(link).toBe("https://wa.me/6281299998888?text=Halo");
  });

  it("nomor 62… tidak diubah", () => {
    expect(tautanWaKatalog("6281200000001", "Halo")).toBe(
      "https://wa.me/6281200000001?text=Halo",
    );
  });

  it("nomor tanpa digit → null (tombol nonaktif)", () => {
    expect(tautanWaKatalog("", "Halo")).toBeNull();
    expect(tautanWaKatalog("abc", "Halo")).toBeNull();
  });
});
