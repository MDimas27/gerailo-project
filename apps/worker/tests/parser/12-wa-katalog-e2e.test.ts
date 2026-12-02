// Golden #12 — pesan WhatsApp dari katalog M9 → parseSmartPaste (tanpa AI).
// Membuktikan alur DoD "pesan via WA → Smart Paste → order" secara komposisi:
// teks yang ditulis halaman buyer (komposer packages/shared) WAJIB ter-parse
// pola. Kontrak: plans/W4-SLICE-B-KATALOG.md V2 + M9 doc golden test.
import { teksPesanKatalog } from "@gerailo/shared";
import { describe, expect, it } from "vitest";

import { parseSmartPaste } from "../../src/services/parser/index.js";
import { field, katalogSiti, PRODUK_SOSIS } from "./fixtures.js";

const teks = teksPesanKatalog({
  namaToko: "Toko Rena",
  produk: "Sosis",
  varian: "Pedas",
  qty: 2,
  linkKatalog: "https://gerailo.app/toko/toko-rena",
});

describe("golden #12 — pesan WA katalog M9 ter-parse", () => {
  it("komposer katalog → POLA, produk & qty benar, tanpa flag", () => {
    const hasil = parseSmartPaste(teks, katalogSiti);

    expect(hasil.sumber).toBe("POLA");
    expect(hasil.items).toHaveLength(1);
    expect(hasil.items[0]?.product_id).toBe(PRODUK_SOSIS);
    expect(hasil.items[0]?.qty).toEqual(field(2, "teks"));
    expect(hasil.total).toBe(150_000n);
    expect(hasil.flags).not.toContain("PRODUK_TIDAK_DITEMUKAN");
  });
});
