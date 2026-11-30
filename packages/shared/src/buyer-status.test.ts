// Golden test buyer-status (M8): mapping 9 langkah UI-UX §8.3 + masking PII +
// panel DP "Menunggu pelunasan". Fixture diturunkan dari docs, bukan dari kode.
import { describe, expect, it } from "vitest";

import {
  chipStatusBuyer,
  formatTanggalBuyer,
  maskTelepon,
  panelPembayaranBuyer,
  tahapanBuyer,
  timelineBuyer,
} from "./buyer-status.js";

describe("maskTelepon (aturan rules/00 §13 — tanpa telepon penuh)", () => {
  it("6281312345678 → 0813-****-5678", () => {
    expect(maskTelepon("6281312345678")).toBe("0813-****-5678");
  });

  it("nomor pendek/aneh → full mask ****", () => {
    expect(maskTelepon("62812")).toBe("****");
  });

  it("null/teks kosong → ****", () => {
    expect(maskTelepon(null)).toBe("****");
    expect(maskTelepon("")).toBe("****");
  });
});

describe("chipStatusBuyer (mapping docs/MODULES/M8 §mapping status buyer)", () => {
  it("kondisi 1: DRAFT/DIKONFIRMASI tanpa bayar → Menunggu pembayaran", () => {
    expect(chipStatusBuyer("DRAFT", "0")).toBe("Menunggu pembayaran");
    expect(chipStatusBuyer("DIKONFIRMASI", "0")).toBe("Menunggu pembayaran");
  });

  it("DP_DITERIMA → Pembayaran dikonfirmasi (HANYA setelah record_payment)", () => {
    expect(chipStatusBuyer("DP_DITERIMA", "100000")).toBe(
      "Pembayaran dikonfirmasi",
    );
  });

  it("sudah bayar (DIKONFIRMASI dengan DP > 0) → Sedang diproses", () => {
    expect(chipStatusBuyer("DIKONFIRMASI", "165000")).toBe("Sedang diproses");
  });

  it("SIAP_DIKIRIM → Siap dikirim", () => {
    expect(chipStatusBuyer("SIAP_DIKIRIM", "100000")).toBe("Siap dikirim");
  });

  it("DIKIRIM → Dalam pengiriman", () => {
    expect(chipStatusBuyer("DIKIRIM", "65000")).toBe("Dalam pengiriman");
  });

  it("SELESAI → Terkirim · Pesanan selesai", () => {
    expect(chipStatusBuyer("SELESAI", "0")).toBe("Terkirim · Pesanan selesai");
  });

  it("BATAL → Pesanan dibatalkan", () => {
    expect(chipStatusBuyer("BATAL", "0")).toBe("Pesanan dibatalkan");
  });
});

describe("timelineBuyer (9 langkah UI-UX §8.3, TURUNAN dari status + payments)", () => {
  it("kondisi 1: pesanan dibuat + menunggu pembayaran (langkah 1,2)", () => {
    expect(aktifLangkah(timelineBuyer("DIKONFIRMASI", "0", "165000"))).toEqual([
      1, 2,
    ]);
  });

  it("DP tercatat: 1 dibuat, 4 dikonfirmasi, 5 diproses (tanpa 2,3)", () => {
    expect(
      aktifLangkah(timelineBuyer("DP_DITERIMA", "100000", "65000")),
    ).toEqual([1, 4, 5]);
  });

  it("SIAP_DIKIRIM: 1,4,5,6", () => {
    expect(
      aktifLangkah(timelineBuyer("SIAP_DIKIRIM", "165000", "0")),
    ).toEqual([1, 4, 5, 6]);
  });

  it("DIKIRIM: 1,4,5,6,7", () => {
    expect(aktifLangkah(timelineBuyer("DIKIRIM", "165000", "0"))).toEqual([
      1, 4, 5, 6, 7,
    ]);
  });

  it("SELESAI: 1,4,5,6,7,8 (Terkirim · Selesai)", () => {
    expect(aktifLangkah(timelineBuyer("SELESAI", "165000", "0"))).toEqual([
      1, 4, 5, 6, 7, 8,
    ]);
  });

  it("BATAL: 1,9", () => {
    expect(aktifLangkah(timelineBuyer("BATAL", "0", "165000"))).toEqual([1, 9]);
  });

  // --- P1: laporan bayar buyer (payment_reports DILAPORKAN) ---
  it("laporan DILAPORKAN → langkah 3 Menunggu konfirmasi (langkah 2 hilang)", () => {
    expect(
      aktifLangkah(timelineBuyer("DIKONFIRMASI", "0", "165000", true)),
    ).toEqual([1, 3]);
  });

  it("laporan hilang setelah pembayaran terkonfirmasi (record_payment)", () => {
    expect(
      aktifLangkah(timelineBuyer("DP_DITERIMA", "100000", "65000", true)),
    ).toEqual([1, 4, 5]);
  });

  it("laporan DITOLAK → kembali ke Menunggu pembayaran (langkah 2)", () => {
    expect(
      aktifLangkah(timelineBuyer("DIKONFIRMASI", "0", "165000", false)),
    ).toEqual([1, 2]);
  });

  it("total 9 langkah dengan label eksplisit", () => {
    const langkah = timelineBuyer("DIKIRIM", "165000", "0");

    expect(langkah.map((l) => l.label)).toEqual([
      "Pesanan dibuat",
      "Menunggu pembayaran",
      "Menunggu konfirmasi",
      "Pembayaran dikonfirmasi",
      "Sedang diproses",
      "Siap dikirim",
      "Dalam pengiriman",
      "Terkirim · Pesanan selesai",
      "Pesanan dibatalkan",
    ]);
  });
});

describe("panelPembayaranBuyer (panel sisa DP + jatuh tempo)", () => {
  it("DP diterima sisa > 0 → panel tampil + chip Menunggu pelunasan", () => {
    expect(panelPembayaranBuyer("100000", "65000")).toEqual({
      tampilPanelDp: true,
      chipJatuhTempo: "Menunggu pelunasan",
    });
  });

  it("lunas (sisa 0) → panel tidak tampil", () => {
    expect(panelPembayaranBuyer("165000", "0")).toEqual({
      tampilPanelDp: false,
      chipJatuhTempo: null,
    });
  });

  it("belum bayar sama sekali → instruksi bayar, bukan panel DP", () => {
    expect(panelPembayaranBuyer("0", "165000")).toEqual({
      tampilPanelDp: false,
      chipJatuhTempo: null,
    });
  });

  it("BATAL DP belum lunas → panel sisa tampil (reminder UMP/refund)", () => {
    expect(panelPembayaranBuyer("100000", "65000")).toEqual({
      tampilPanelDp: true,
      chipJatuhTempo: "Menunggu pelunasan",
    });
  });
});

describe("formatTanggalBuyer (WIB, docs: jatuh tempo due_date)", () => {
  it("ISO UTC 00:00 → tanggal WIB benar", () => {
    expect(formatTanggalBuyer("2026-12-03T00:00:00+00:00")).toBe("3 Des 2026");
  });

  it("ISO UTC 20:00 → tetap tanggal WIB keesokan hari", () => {
    expect(formatTanggalBuyer("2026-12-02T20:00:00+00:00")).toBe("3 Des 2026");
  });

  it("null/invalid → null", () => {
    expect(formatTanggalBuyer(null)).toBe(null);
    expect(formatTanggalBuyer("bukan-tanggal")).toBe(null);
  });
});

function aktifLangkah(
  langkah: ReturnType<typeof timelineBuyer>,
): number[] {
  return langkah.filter((l) => l.aktif).map((l) => l.id);
}

describe("tahapanBuyer — stepper ala marketplace (M8 review 30 Nov)", () => {
  const status5 = (t: ReturnType<typeof tahapanBuyer>) => t.map((x) => x.status);

  it("T1: belum bayar → tahap 2 aktif 'Menunggu pembayaran'", () => {
    const t = tahapanBuyer("DIKONFIRMASI", "0", "165000");
    expect(t).toHaveLength(5);
    expect(t[1]!.label).toBe("Menunggu pembayaran");
    expect(t[1]!.status).toBe("aktif");
    expect(status5(t)).toEqual(["selesai", "aktif", "menunggu", "menunggu", "menunggu"]);
  });

  it("T2: ada laporan buyer → tahap 2 'Menunggu konfirmasi'", () => {
    const t = tahapanBuyer("DIKONFIRMASI", "0", "165000", true);
    expect(t[1]!.label).toBe("Menunggu konfirmasi");
    expect(t[1]!.detail).toContain("memeriksa");
  });

  it("T3: DP → tahap bayar selesai + sisa terformat, tahap proses aktif", () => {
    const t = tahapanBuyer("DP_DITERIMA", "100000", "65000");
    expect(t[1]!.status).toBe("selesai");
    expect(t[1]!.detail).toBe("Sisa Rp65.000");
    expect(t[2]!.status).toBe("aktif");
  });

  it("T4: SIAP_DIKIRIM → tahap kirim aktif, tanpa angka membingungkan", () => {
    const t = tahapanBuyer("SIAP_DIKIRIM", "100000", "65000");
    expect(t[3]!.label).toBe("Siap dikirim");
    expect(t[3]!.status).toBe("aktif");
    expect(t.every((x) => !/^\d+$/.test(x.label))).toBe(true);
  });

  it("T5: DIKIRIM → detail kurir + resi", () => {
    const t = tahapanBuyer("DIKIRIM", "100000", "65000", false, { kurir: "J&T", resi: "JP 123/456" });
    expect(t[3]!.label).toBe("Dalam pengiriman");
    expect(t[3]!.detail).toContain("J&T");
    expect(t[3]!.detail).toContain("JP 123/456");
  });

  it("T6: SELESAI → semua tahap selesai", () => {
    const t = tahapanBuyer("SELESAI", "165000", "0");
    expect(status5(t)).toEqual(["selesai", "selesai", "selesai", "selesai", "selesai"]);
  });

  it("T7: BATAL → tidak ada tahap aktif", () => {
    const t = tahapanBuyer("BATAL", "100000", "65000");
    expect(t.every((x) => x.status !== "aktif")).toBe(true);
  });

  it("T8: detail tidak memuat PII (telepon/alamat)", () => {
    const t = tahapanBuyer("DIKIRIM", "100000", "65000", false, { kurir: "J&T", resi: "JP1" });
    const teksDetail = t.map((x) => x.detail ?? "").join(" ");
    expect(teksDetail).not.toMatch(/0\d{8,}|alamat/i);
  });
});
