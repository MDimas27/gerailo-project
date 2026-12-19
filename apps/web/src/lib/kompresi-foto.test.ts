import { describe, expect, it } from "vitest";

import {
  BATAS_BYTE_FOTO,
  MIME_FOTO,
  kualitasFotoTurun,
  pesanValidasiFoto,
  ukuranFotoTarget,
} from "./kompresi-foto.js";

// Golden WO-18 — helper kompresi foto Work Order (lapis murni; canvas diuji
// via smoke unggah foto). Bucket privat work-order-photos: 1 MB, jpeg/png/webp.
describe("kompresi-foto — validasi & target ukuran", () => {
  it("menerima jpeg/png/webp sampai tepat 1 MB", () => {
    expect(BATAS_BYTE_FOTO).toBe(1_048_576);
    expect(MIME_FOTO).toEqual(["image/jpeg", "image/png", "image/webp"]);
    for (const type of MIME_FOTO) {
      expect(pesanValidasiFoto({ type, size: 1024 })).toBeNull();
      expect(pesanValidasiFoto({ type, size: BATAS_BYTE_FOTO })).toBeNull();
    }
  });

  it("menolak MIME salah, >1 MB, dan berkas kosong dengan pesan jujur", () => {
    expect(pesanValidasiFoto({ type: "image/gif", size: 10 })).toBe(
      "Format foto harus JPG, PNG, atau WebP.",
    );
    expect(pesanValidasiFoto({ type: "image/jpeg", size: BATAS_BYTE_FOTO + 1 })).toBe(
      "Ukuran foto melebihi 1 MB.",
    );
    expect(pesanValidasiFoto({ type: "image/png", size: 0 })).toBe("Berkas kosong.");
  });

  it("target ukuran maks sisi 1280 tanpa upscale", () => {
    expect(ukuranFotoTarget(2560, 1440)).toEqual({ w: 1280, h: 720 });
    expect(ukuranFotoTarget(600, 800)).toEqual({ w: 600, h: 800 });
  });

  it("kualitas kompresi turun bertahap dan tetap dibatasi 0.3..0.9", () => {
    const k0 = kualitasFotoTurun(0);
    const k1 = kualitasFotoTurun(1);
    const k2 = kualitasFotoTurun(2);
    const kTerakhir = kualitasFotoTurun(99);

    expect(k0).toBeLessThanOrEqual(0.9);
    expect(k0).toBeGreaterThan(k1);
    expect(k1).toBeGreaterThan(k2);
    expect(kTerakhir).toBeGreaterThanOrEqual(0.3);
  });
});
