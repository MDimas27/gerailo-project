// Golden test 0028 — helper bukti transaksi (N1 nama file UUID; N2 hapus/ganti;
// limit 1 MB di config bucket Q3b; validator klien = lapisan kedua).
// Kontrak: plans/W4-0028-BUKTI.md matrix §4 (ACC GATE PREP Q1–Q5 + GATE PLAN
// N1–N3) + migrasi 0028 (CHECK bukti_path_pemilik = {business_id}/{entry_id})
// + mikrocopy desain (badge "Opsional"; kartu "Terlampir").
import { describe, expect, it } from "vitest";

import {
  MAKS_BUKTI,
  MIME_BUKTI,
  PESAN_FORMAT_BUKTI,
  PESAN_UKURAN_BUKTI,
  ekstensiDariMime,
  pathBukti,
  validasiFileBukti,
} from "./bukti.js";

describe("validasiFileBukti (Q3b — lapisan kedua; bucket tetap di config)", () => {
  it("menerima ukuran tepat 1 MB untuk 3 tipe diizinkan", () => {
    for (const mime of MIME_BUKTI) {
      const hasil = validasiFileBukti(MAKS_BUKTI, mime);
      expect(hasil.ok).toBe(true);
      expect(hasil.alasan).toBeNull();
    }
  });

  it("menolak ukuran > 1 MB dengan pesan eksak", () => {
    const hasil = validasiFileBukti(MAKS_BUKTI + 1, "image/jpeg");
    expect(hasil.ok).toBe(false);
    expect(hasil.alasan).toBe("Maksimal 1 MB");
  });

  it("menerima tipe jpg/png/webp; menolak tipe lain dengan pesan eksak", () => {
    expect(validasiFileBukti(1000, "image/jpeg").ok).toBe(true);
    expect(validasiFileBukti(1000, "image/png").ok).toBe(true);
    expect(validasiFileBukti(1000, "image/webp").ok).toBe(true);
    const gif = validasiFileBukti(1000, "image/gif");
    expect(gif.ok).toBe(false);
    expect(gif.alasan).toBe("Format harus JPG, PNG, atau WEBP");
    const pdf = validasiFileBukti(1000, "application/pdf");
    expect(pdf.ok).toBe(false);
    expect(pdf.alasan).toBe("Format harus JPG, PNG, atau WEBP");
  });

  it("menolak file kosong (0 B)", () => {
    const hasil = validasiFileBukti(0, "image/jpeg");
    expect(hasil.ok).toBe(false);
  });
});

describe("pathBukti (GATE PLAN N1 — nama asli user TIDAK pernah tersimpan)", () => {
  const bId = "11111111-1111-1111-1111-111111111111";
  const eId = "22222222-2222-2222-2222-222222222222";

  it("path = {business_id}/{entry_id}/{uuid}.{ext} (uuid dari generator, ekstensi dari mime)", () => {
    const jalur = pathBukti(bId, eId, "image/jpeg", () => "abc-123");
    expect(jalur).toBe(`${bId}/${eId}/abc-123.jpg`);
    expect(pathBukti(bId, eId, "image/png", () => "u2")).toBe(`${bId}/${eId}/u2.png`);
    expect(pathBukti(bId, eId, "image/webp", () => "u3")).toBe(`${bId}/${eId}/u3.webp`);
  });

  it("nama asli dari user tidak pernah masuk path (struk-ibu-dewi.jpg diabaikan)", () => {
    const jalur = pathBukti(bId, eId, "image/jpeg", () => "u4");
    expect(jalur).not.toContain("ibu");
    expect(jalur.split("/").length).toBe(3);
  });

  it("ekstensi asing ditolak (throws pesan format)", () => {
    expect(() => ekstensiDariMime("image/gif")).toThrow("Format harus JPG, PNG, atau WEBP");
  });
});

describe("konstanta bucket (Q3b — persis config bucket 0028)", () => {
  it("MAKS_BUKTI = 1.048.576 dan whitelist mime eksak", () => {
    expect(MAKS_BUKTI).toBe(1_048_576);
    expect(MIME_BUKTI).toEqual(["image/jpeg", "image/png", "image/webp"]);
    expect(PESAN_UKURAN_BUKTI).toBe("Maksimal 1 MB");
    expect(PESAN_FORMAT_BUKTI).toBe("Format harus JPG, PNG, atau WEBP");
  });
});
