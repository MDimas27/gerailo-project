import { describe, expect, it } from "vitest";
import { tautanLacak } from "./kurir.js";

/**
 * Golden test M8 P1 — resi sebagai tautan lacak kurir.
 *
 * Fixture diturunkan dari dokumen (ACC founder Gate PREP/PLAN), bukan kode:
 * 8 kurir, alias resmi EKSAK case-insensitive (tanpa fuzzy), trim + spasi ganda
 * dinormalisasi, resi selalu encodeURIComponent, kurir tak dikenal → null.
 * JNE: deep-link GET tidak tersedia (HTTP 404 saat verifikasi 30 Nov 2026) →
 * null (teks biasa) + backlog — sesuai stop condition kontrak.
 */

const RESI = "JP123";

const KASUS_URL: Array<[string, string]> = [
  // J&T
  ["J&T", `https://jet.co.id/track?awb=${RESI}`],
  ["j&t", `https://jet.co.id/track?awb=${RESI}`],
  ["J&T Express", `https://jet.co.id/track?awb=${RESI}`],
  ["jnt", `https://jet.co.id/track?awb=${RESI}`],
  // SiCepat
  ["SiCepat", `https://www.sicepat.com/checkAwb?awb=${RESI}`],
  ["sicepat", `https://www.sicepat.com/checkAwb?awb=${RESI}`],
  // Anteraja
  ["anteraja", `https://anteraja.id/tracking?awb=${RESI}`],
  ["ANTERAJA", `https://anteraja.id/tracking?awb=${RESI}`],
  // Pos Indonesia
  ["pos indonesia", `https://www.posindonesia.co.id/id/tracking?awb=${RESI}`],
  // Ninja Xpress
  ["ninja xpress", `https://www.ninjaxpress.co/id-id/tracking?tracking_number=${RESI}`],
  // Shopee Express (SPX)
  ["shopee express", `https://spx.co.id/track?awb=${RESI}`],
  ["spx", `https://spx.co.id/track?awb=${RESI}`],
  // Lion Parcel
  ["lion parcel", `https://lionparcel.com/track?awb=${RESI}`],
  ["lionparcel", `https://lionparcel.com/track?awb=${RESI}`],
];

describe("kurir.ts — tautan lacak (M8 P1)", () => {
  it("K1: alias resmi eksak case-insensitive → URL lacak kurir", () => {
    for (const [kurir, url] of KASUS_URL) {
      expect(tautanLacak(kurir, RESI), `alias ${kurir}`).toBe(url);
    }
  });

  it("K1b: JNE dikenali tetapi tanpa deep-link GET → null (tampil teks biasa)", () => {
    expect(tautanLacak("JNE", RESI)).toBeNull();
    expect(tautanLacak("jne", RESI)).toBeNull();
  });

  it("K2: trim dan spasi ganda pada nama kurir tetap dikenali", () => {
    expect(tautanLacak("  sicepat  ", RESI)).toBe(
      `https://www.sicepat.com/checkAwb?awb=${RESI}`,
    );
    expect(tautanLacak("Pos   Indonesia", RESI)).toBe(
      `https://www.posindonesia.co.id/id/tracking?awb=${RESI}`,
    );
  });

  it("K3: salah ketik BUKAN alias (tanpa fuzzy) → null", () => {
    for (const salah of ["anteroja", "j n e", "jne express", "j,t", "sicepat ekspres", "lion"]) {
      expect(tautanLacak(salah, RESI), `salah ketik ${salah}`).toBeNull();
    }
  });

  it("K4: nomor resi selalu di-encode (spasi, garis miring, karakter unicode)", () => {
    expect(tautanLacak("J&T", "JP 123/456")).toBe(
      "https://jet.co.id/track?awb=JP%20123%2F456",
    );
    expect(tautanLacak("spx", "rési#1")).toBe(
      "https://spx.co.id/track?awb=r%C3%A9si%231",
    );
  });

  it("K5: kurir/resi kosong atau whitespace → null", () => {
    expect(tautanLacak(null, RESI)).toBeNull();
    expect(tautanLacak(undefined, RESI)).toBeNull();
    expect(tautanLacak("", RESI)).toBeNull();
    expect(tautanLacak("J&T", "")).toBeNull();
    expect(tautanLacak("J&T", "   ")).toBeNull();
  });

  it("K6: URL hanya memuat nomor resi — tanpa PII lain", () => {
    const url = tautanLacak("anteraja", "JP123")!;

    expect(url).not.toMatch(/0\d{8,}/); // nomor telepon
    expect(url).not.toMatch(/alamat|telp|telepon|hp/i);
    expect(url.split("awb=")[1]).toBe("JP123");
  });
});
