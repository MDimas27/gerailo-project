import { describe, expect, it } from "vitest";
import {
  templateKonfirmasiBayar,
  templateKonfirmasiPesanan,
  templateUpdateWa,
  type DataTemplateUpdate,
} from "./wa-update.js";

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

describe("template konfirmasi bayar buyer (satu ketukan)", () => {
  it("W8: memuat nomor pesanan + nominal terformat money.ts", () => {
    const hasil = templateKonfirmasiBayar({ nomor: "ORD-20261130-003", jumlah: "65000" });

    expect(hasil).toContain("ORD-20261130-003");
    expect(hasil).toContain("Rp65.000");
    expect(hasil).not.toContain("65000");
  });

  it("W9: menerima bigint dan tetap tanpa PII/rekening", () => {
    const hasil = templateKonfirmasiBayar({ nomor: "ORD-1", jumlah: 100000n });

    expect(hasil).toContain("Rp100.000");
    expect(hasil).not.toMatch(/0\d{8,}/);
    expect(hasil).not.toMatch(/alamat|rekening|hpp/i);
  });
});

describe("template konfirmasi pesanan (buyer→seller, berisi detail)", () => {
  it("W10: memuat nama toko, ringkasan item, total terformat, dan tautan", () => {
    const t = templateKonfirmasiPesanan(
      {
        nomor: "ORD-20261130-004",
        toko: "Toko Maju",
        items: [
          { nama: "Sosis", qty: 2 },
          { nama: "Kue", qty: 1 },
        ],
        total: "165000",
        shareToken: "abc123",
      },
      "https://staging.contoh",
    );

    expect(t).toContain("Toko Maju");
    expect(t).toContain("2× Sosis");
    expect(t).toContain("Rp165.000");
    expect(t).toContain("https://staging.contoh/t/abc123");
  });

  it("W11: item banyak diringkas + tanpa PII/rekening", () => {
    const items = Array.from({ length: 5 }, (_, i) => ({ nama: `Item ${i + 1}`, qty: 1 }));
    const t = templateKonfirmasiPesanan(
      { nomor: "ORD-1", items, total: "100000", shareToken: "x" },
      "https://s",
    );

    expect(t).toContain("+2 lainnya");
    expect(t).not.toMatch(/0\d{8,}|alamat|rekening/i);
  });

  it("W12: konfirmasi transfer menyertakan tautan bila shareToken diberi", () => {
    const t = templateKonfirmasiBayar(
      { nomor: "ORD-1", jumlah: "65000", shareToken: "abc" },
      "https://s",
    );

    expect(t).toContain("https://s/t/abc");
  });
});
