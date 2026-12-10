// Test helper tab Laba Rugi 0029 — daftar "Paling Menguntungkan Bulan Ini"
// dari v_laba_produk_bulan. Unit label JUJUR: "Terjual N" TANPA satuan
// (kolom satuan tidak ada di products — ruling Q5-i; "12 proyek" desain =
// gap data dinyatakan). Margin % = reuse formatPersenLabaKotor (G8d).
// Sumber: design/stitch/tab_laba_rugi/code.html (STEP 0 §3b).
import { describe, expect, it } from "vitest";

import {
  labelQtyTerjual,
  urutkanProdukTeruntung,
  type BarisLabaProduk,
} from "./laba-produk.js";

const baris = (over: Partial<BarisLabaProduk>): BarisLabaProduk => ({
  nama: "Produk",
  qty: 1n,
  pendapatan: 100000n,
  laba: 0n,
  ...over,
});

describe("labelQtyTerjual (0029 — tanpa satuan, ruling Q5-i)", () => {
  it('"Terjual 34" (desain: "Terjual 34 pcs" — unit pcs digugurkan jujur)', () => {
    expect(labelQtyTerjual(34n)).toBe("Terjual 34");
  });

  it("qty 1 → tetap jamak netral (Terjual 1)", () => {
    expect(labelQtyTerjual(1n)).toBe("Terjual 1");
  });

  it("layanan (jasa) sama tanpa unit — bukan '12 proyek'", () => {
    expect(labelQtyTerjual(12n)).toBe("Terjual 12");
  });
});

describe("urutkanProdukTeruntung (sort laba desc — desain Paling Menguntungkan)", () => {
  it("laba besar di atas; tidak memutasi array asal", () => {
    const rows = [
      baris({ nama: "C", laba: 890000n }),
      baris({ nama: "A", laba: 1428000n }),
      baris({ nama: "B", laba: 1150000n }),
    ];
    const hasil = urutkanProdukTeruntung(rows);
    expect(hasil.map((r) => r.nama)).toEqual(["A", "B", "C"]);
    expect(rows[0]?.nama).toBe("C"); // asal tidak berubah
  });

  it("laba negatif tetap tampil (jujur), dipindah ke bawah", () => {
    const rows = [
      baris({ nama: "rugi", laba: -50000n }),
      baris({ nama: "untung", laba: 5000n }),
    ];
    expect(urutkanProdukTeruntung(rows).map((r) => r.nama)).toEqual(["untung", "rugi"]);
  });

  it("laba sama → urutan asal dipertahankan (sort stabil)", () => {
    const rows = [
      baris({ nama: "pertama", laba: 1000n }),
      baris({ nama: "kedua", laba: 1000n }),
    ];
    expect(urutkanProdukTeruntung(rows).map((r) => r.nama)).toEqual(["pertama", "kedua"]);
  });

  it("kosong → []", () => {
    expect(urutkanProdukTeruntung([])).toEqual([]);
  });
});
