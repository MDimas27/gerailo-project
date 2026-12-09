// Test template WA Tagihan Pelanggan (G8d/C7) — data nyata tanpa karangan;
// tautan reuse normalisasi `tautanWaKatalog` (#108); tanpa tautan buyer (v_piutang_ump
// tanpa token). Mask PII di evidence: nomor telepon/nama TIDAK dicetak di log smoke.
import { describe, expect, it } from "vitest";

import {
  tautanWaPelanggan,
  templatePengingatWa,
  templateTagihWa,
} from "./tagihan-wa.js";

describe("templateTagihWa (C7)", () => {
  it("memuat nama, nomor order, dan sisa (formatRupiah)", () => {
    const teks = templateTagihWa({
      namaPelanggan: "Bu Siti",
      nomorOrder: "ORD-20261209-001",
      sisa: 5000n,
    });
    expect(teks).toContain("Bu Siti");
    expect(teks).toContain("ORD-20261209-001");
    expect(teks).toContain("Rp5.000");
  });

  it("nama null -> sapaan netral (tanpa karangan)", () => {
    const teks = templateTagihWa({
      namaPelanggan: null,
      nomorOrder: "ORD-20261209-002",
      sisa: 1200n,
    });
    expect(teks).toContain("ORD-20261209-002");
    expect(teks).toContain("Kak");
    expect(teks).not.toContain("null");
  });
});

describe("templatePengingatWa (C7 — hanya bila due_date ada)", () => {
  it("memuat nomor, sisa, dan jatuh tempo", () => {
    const teks = templatePengingatWa({
      namaPelanggan: "Bu Rina",
      nomorOrder: "ORD-20261209-003",
      sisa: 3000n,
      jatuhTempo: "2026-12-08",
    });
    expect(teks).toContain("ORD-20261209-003");
    expect(teks).toContain("Rp3.000");
    expect(teks).toContain("2026-12-08");
  });
});

describe("tautanWaPelanggan (reuse normalisasi #108)", () => {
  it("0812… -> wa.me/62812… dengan teks ter-encode", () => {
    const tautan = tautanWaPelanggan("0812-3456-7890", "hai");
    expect(tautan).toContain("https://wa.me/6281234567890");
  });

  it("telepon tidak valid (<8 digit) -> null (tombol nonaktif)", () => {
    expect(tautanWaPelanggan("12345", "hai")).toBeNull();
  });
});
