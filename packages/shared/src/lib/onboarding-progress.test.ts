// M1 Extended E5 — G9 progres checklist empty state (design/stitch/empty_state_toko_baru).
import { describe, expect, it } from "vitest";
import {
  canSkip,
  getStepLabel,
  getStepStatus,
  isComplete,
  langkahChecklistProgresif,
  stepAktif,
} from "./onboarding-progress";

const kosong = { adaProduk: false, adaOrder: false, katalogAktif: false };

describe("onboarding-progress — G9 progres checklist", () => {
  it("belum ada apa-apa: step 1 aktif, 2/3 menunggu", () => {
    expect(getStepStatus(kosong, 1)).toBe("aktif");
    expect(getStepStatus(kosong, 2)).toBe("menunggu");
    expect(getStepStatus(kosong, 3)).toBe("menunggu");
    expect(stepAktif(kosong)).toBe(1);
    expect(isComplete(kosong)).toBe(false);
  });

  it("ada produk: step 1 selesai, step 2 aktif", () => {
    const p = { ...kosong, adaProduk: true };
    expect(getStepStatus(p, 1)).toBe("selesai");
    expect(getStepStatus(p, 2)).toBe("aktif");
    expect(getStepStatus(p, 3)).toBe("menunggu");
    expect(stepAktif(p)).toBe(2);
  });

  it("ada produk + order: step 3 aktif", () => {
    const p = { ...kosong, adaProduk: true, adaOrder: true };
    expect(getStepStatus(p, 1)).toBe("selesai");
    expect(getStepStatus(p, 2)).toBe("selesai");
    expect(getStepStatus(p, 3)).toBe("aktif");
    expect(stepAktif(p)).toBe(3);
  });

  it("semua selesai: complete, tanpa step aktif, tak bisa skip", () => {
    const p = { adaProduk: true, adaOrder: true, katalogAktif: true };
    expect(isComplete(p)).toBe(true);
    expect(stepAktif(p)).toBeNull();
    expect(canSkip(p)).toBe(false);
    expect(getStepStatus(p, 1)).toBe("selesai");
    expect(getStepStatus(p, 3)).toBe("selesai");
  });

  it("belum selesai: canSkip true", () => {
    expect(canSkip(kosong)).toBe(true);
  });

  it("label langkah sesuai desain dan tanpa kata Layanan", () => {
    expect(getStepLabel(1)).toBe("Tambah Produk Pertama");
    expect(getStepLabel(2)).toBe("Catat Order Pertama via Smart Paste");
    expect(getStepLabel(3)).toBe("Bagikan Link Katalog ke Bio / Status WA");
    for (const n of [1, 2, 3] as const) {
      expect(getStepLabel(n)).not.toMatch(/layanan/i);
    }
  });

  it("langkahChecklistProgresif mengembalikan 3 item berstatus", () => {
    const p = { ...kosong, adaProduk: true };
    const items = langkahChecklistProgresif(p);
    expect(items).toHaveLength(3);
    expect(items.map((i) => i.nomor)).toEqual([1, 2, 3]);
    expect(items.map((i) => i.status)).toEqual(["selesai", "aktif", "menunggu"]);
    expect(items.every((i) => i.judul.length > 0)).toBe(true);
  });
});
