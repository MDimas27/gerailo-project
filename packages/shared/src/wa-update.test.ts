import { describe, expect, it } from "vitest";
import { templateUpdateWa, type DataTemplateUpdate } from "./wa-update.js";

/**
 * Golden test M8 P1 — template "Bagikan update" WhatsApp per status.
 *
 * Fixture diturunkan dari dokumen (docs/MODULES/M8-SMART-TRANSACTION-PAGE.md
 * §Mapping status + ACC founder Gate PREP/PLAN), bukan kode:
 * 7 status internal + "Menunggu konfirmasi" (laporan buyer) + fallback generik;
 * baseUrl = parameter (tanpa hardcode domain); uang via money.ts ("Rp65.000",
 * bukan "65000"); selalu memuat tautan /t/:token; tanpa telepon/alamat/rekening.
 */

const BASE = "https://gerailo-staging.mdimas-jobs.workers.dev";
const DASAR: DataTemplateUpdate = {
  status: "DRAFT",
  nomor: "ORD-20261130-001",
  shareToken: "abc123",
  total: "165000",
  sudahDibayar: "0",
};

function teks(ubah: Partial<DataTemplateUpdate>, baseUrl = BASE): string {
  return templateUpdateWa({ ...DASAR, ...ubah }, baseUrl);
}

const LINK = `${BASE}/t/abc123`;

describe("wa-update.ts — template update WhatsApp (M8 P1)", () => {
  it("W1: 7 status internal selalu memuat nomor + tautan /t/:token", () => {
    const statuses = ["DRAFT", "DIKONFIRMASI", "DP_DITERIMA", "SIAP_DIKIRIM", "DIKIRIM", "SELESAI", "BATAL"];

    for (const status of statuses) {
      const hasil = teks({ status, sudahDibayar: status === "DRAFT" ? "0" : "100000" });

      expect(hasil, `status ${status}`).toContain(DASAR.nomor);
      expect(hasil, `status ${status}`).toContain(LINK);
    }
  });

  it("W1b: laporan buyer pending → 'sedang kami periksa' + tautan", () => {
    const hasil = teks({ status: "DIKONFIRMASI", adaLaporanPending: true, jumlahLaporan: "50000" });

    expect(hasil).toContain("sedang kami periksa");
    expect(hasil).toContain(LINK);
    expect(hasil).toContain("Rp50.000");
  });

  it("W2: sisa DP diformat via money.ts — bukan angka mentah", () => {
    const hasil = teks({ status: "DP_DITERIMA", total: "165000", sudahDibayar: "100000" });

    expect(hasil).toContain("Rp65.000");
    expect(hasil).not.toContain("65000");
  });

  it("W3: DIKIRIM dengan kurir dikenal memuat URL lacak (resi ter-encode)", () => {
    const hasil = teks({
      status: "DIKIRIM",
      kurirNama: "J&T",
      nomorResi: "JP 123/456",
    });

    expect(hasil).toContain("https://jet.co.id/track?awb=JP%20123%2F456");
    expect(hasil).toContain(LINK);
  });

  it("W4: DIKIRIM dengan kurir tak dikenal → nama kurir + resi, tanpa URL lacak", () => {
    const hasil = teks({
      status: "DIKIRIM",
      kurirNama: "Kurir Lokal",
      nomorResi: "KL-77",
    });

    expect(hasil).toContain("Kurir Lokal");
    expect(hasil).toContain("KL-77");
    expect(hasil).not.toContain("lacak:");
  });

  it("W5: status tak dikenal → fallback generik dengan tautan (tidak kosong/error)", () => {
    const hasil = teks({ status: "XYZ_TIDAK_DIKENAL" });

    expect(hasil.length).toBeGreaterThan(0);
    expect(hasil).toContain(DASAR.nomor);
    expect(hasil).toContain(LINK);
  });

  it("W6: tidak pernah memuat telepon, alamat, rekening, atau HPP", () => {
    const varian = [
      teks({ status: "DRAFT" }),
      teks({ status: "DIKONFIRMASI" }),
      teks({ status: "DP_DITERIMA" }),
      teks({ status: "SIAP_DIKIRIM" }),
      teks({ status: "DIKIRIM", kurirNama: "J&T", nomorResi: "JP1" }),
      teks({ status: "SELESAI" }),
      teks({ status: "BATAL" }),
      teks({ adaLaporanPending: true, jumlahLaporan: "50000" }),
      teks({ status: "XYZ_TIDAK_DIKENAL" }),
    ];

    for (const hasil of varian) {
      expect(hasil).not.toMatch(/0\d{8,}/);
      expect(hasil).not.toMatch(/alamat|rekening|hpp|harga beli/i);
    }
  });

  it("W7: baseUrl adalah parameter — staging vs produksi, trailing slash aman", () => {
    const staging = teks({}, "https://gerailo-staging.contoh.dev");
    const produksi = teks({}, "https://gerailo-production.contoh.dev/");

    expect(staging).toContain("https://gerailo-staging.contoh.dev/t/abc123");
    expect(produksi).toContain("https://gerailo-production.contoh.dev/t/abc123");
    expect(produksi).not.toContain("//t/abc123");
  });
});
