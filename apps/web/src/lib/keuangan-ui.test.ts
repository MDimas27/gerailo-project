// Test helper UI Keuangan G8d — waktu relatif WIB, persen laba kotor,
// mapping status pesanan (teks presentasi dari enum kanonik — tanpa enum baru).
// N3: edge pendapatan 0 (chip disembunyikan) + batas tengah malam WIB (#92/#94).
import { describe, expect, it } from "vitest";

import {
  formatPersenLabaKotor,
  labelStatusPesanan,
  waktuRelatifWib,
} from "./keuangan-ui.js";

describe("waktuRelatifWib (G8d)", () => {
  it("Hari Ini · HH:MM (kalender WIB)", () => {
    expect(
      waktuRelatifWib("2026-12-09T02:15:00Z", new Date("2026-12-09T03:00:00Z")),
    ).toBe("Hari Ini · 09:15");
  });

  it("Kemarin · HH:MM", () => {
    expect(
      waktuRelatifWib("2026-12-08T02:15:00Z", new Date("2026-12-09T03:00:00Z")),
    ).toBe("Kemarin · 09:15");
  });

  it("N3 — batas tengah malam WIB: 16:59Z = 23:59 WIB -> 'Kemarin' terhadap sekarang 00:00 WIB", () => {
    expect(
      waktuRelatifWib("2026-12-09T16:59:00Z", new Date("2026-12-09T17:00:00Z")),
    ).toBe("Kemarin · 23:59");
  });

  it("N3 — 17:00Z = 00:00 WIB -> 'Hari Ini'", () => {
    expect(
      waktuRelatifWib("2026-12-09T17:00:00Z", new Date("2026-12-09T17:00:00Z")),
    ).toBe("Hari Ini · 00:00");
  });

  it("selisih >2 hari -> 'DD MMM · HH:MM'", () => {
    expect(
      waktuRelatifWib("2026-12-01T08:30:00Z", new Date("2026-12-09T03:00:00Z")),
    ).toBe("01 Des · 15:30");
  });
});

describe("formatPersenLabaKotor (G8d)", () => {
  it("1 desimal: 36000/96000 -> '37,5%'", () => {
    expect(formatPersenLabaKotor(36000n, 96000n)).toBe("37,5%");
  });

  it("N3 — pendapatan 0 -> null (chip disembunyikan, bukan NaN/0%)", () => {
    expect(formatPersenLabaKotor(1000n, 0n)).toBeNull();
    expect(formatPersenLabaKotor(0n, 0n)).toBeNull();
  });

  it("laba kotor negatif -> '-12,5%'", () => {
    expect(formatPersenLabaKotor(-1000n, 8000n)).toBe("-12,5%");
  });

  it("trunc 1 desimal tanpa Number(): 1n/3n -> '33,3%'", () => {
    expect(formatPersenLabaKotor(1n, 3n)).toBe("33,3%");
  });
});

describe("labelStatusPesanan (teks presentasi dari enum kanonik)", () => {
  it("7 enum kanonik -> teks Indonesia", () => {
    expect(labelStatusPesanan("DRAFT")).toBe("Draf");
    expect(labelStatusPesanan("DIKONFIRMASI")).toBe("Dikonfirmasi");
    expect(labelStatusPesanan("DP_DITERIMA")).toBe("DP diterima");
    expect(labelStatusPesanan("SIAP_DIKIRIM")).toBe("Siap dikirim");
    expect(labelStatusPesanan("DIKIRIM")).toBe("Dikirim");
    expect(labelStatusPesanan("SELESAI")).toBe("Selesai");
    expect(labelStatusPesanan("BATAL")).toBe("Batal");
  });

  it("status di luar enum -> teks mentah (jujur)", () => {
    expect(labelStatusPesanan("STATUS_ANEH")).toBe("STATUS_ANEH");
  });
});
