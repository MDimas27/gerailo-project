import { describe, expect, it } from "vitest";

import {
  BATAS_BYTE,
  MIME_DIIZINKAN,
  tipeUkuranValid,
  ukuranTarget,
} from "./kompresi-gambar.js";

// Fixture: ACC (iii) bucket 1 MB jpeg/png/webp + Blueprint "dikompresi sisi klien".
// Re-encode canvas (EXIF hilang) diuji via smoke — modul ini hanya logika murni.
describe("validasi berkas gambar", () => {
  it("menerima jpeg/png/webp tepat di batas 1 MB", () => {
    expect(BATAS_BYTE).toBe(1_048_576);
    expect(MIME_DIIZINKAN).toEqual(["image/jpeg", "image/png", "image/webp"]);
    for (const type of MIME_DIIZINKAN) {
      expect(tipeUkuranValid({ type, size: 1024 })).toBe(true);
      expect(tipeUkuranValid({ type, size: BATAS_BYTE })).toBe(true);
    }
  });

  it("menolak >1 MB, MIME salah, dan berkas kosong", () => {
    expect(tipeUkuranValid({ type: "image/jpeg", size: BATAS_BYTE + 1 })).toBe(false);
    expect(tipeUkuranValid({ type: "image/gif", size: 10 })).toBe(false);
    expect(tipeUkuranValid({ type: "application/pdf", size: 10 })).toBe(false);
    expect(tipeUkuranValid({ type: "image/png", size: 0 })).toBe(false);
  });
});

describe("ukuranTarget — skala maksimum 1200px tanpa upscale", () => {
  it("mengecilkan sisi terpanjang ke 1200", () => {
    expect(ukuranTarget(2400, 800)).toEqual({ w: 1200, h: 400 });
    expect(ukuranTarget(600, 1800)).toEqual({ w: 400, h: 1200 });
  });

  it("tidak memperbesar gambar kecil (no-upscale)", () => {
    expect(ukuranTarget(800, 600)).toEqual({ w: 800, h: 600 });
    expect(ukuranTarget(1200, 1200)).toEqual({ w: 1200, h: 1200 });
  });
});
