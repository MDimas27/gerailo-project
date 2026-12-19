import { describe, expect, it } from "vitest";
import * as workOrderWa from "./work-order-wa.js";
import {
  waWorkDijadwalkan,
  waWorkPenawaran,
  waWorkProgres,
  waWorkSelesai,
} from "./work-order-wa.js";

/**
 * Golden test T5.1 — 4 template WA jasa Work Order (Fase 7, Blueprint v2.9).
 *
 * Fixture Siti (dikunci di plan ACC): nomor WRK-20261221-001, judul "Servis AC
 * Siti", token `wrk_` + 32 hex, teknisi Budi, penerima Ibu Ratna, estimasi total
 * 500.000, sisa tagihan 400.000. Seluruh template mengarah `/t/{shareToken}`
 * (baseUrl = parameter, tanpa hardcode domain), uang via money.ts, dan TIDAK
 * PERNAH memuat telepon penuh/alamat/HPP/material_cost/technician_fee.
 * Reminder H-1/pelunasan = BACKLOG (tidak boleh ada fungsi reminder).
 */

const BASE = "https://gerailo-staging.mdimas-jobs.workers.dev";
const TOKEN = "wrk_0123456789abcdef0123456789abcdef";
const LINK = `${BASE}/t/${TOKEN}`;

const DASAR = {
  nomor: "WRK-20261221-001",
  judul: "Servis AC Siti",
  shareToken: TOKEN,
};

const PII_DAN_HPP = /(?:\+62|\b08)[0-9\s-]{7,}|alamat|hpp|material_cost|technician_fee|harga beli|upah teknisi/i;

describe("work-order-wa.ts — 4 template WA jasa Work Order", () => {
  it("WO-17a: waWorkDijadwalkan memuat nomor, judul, jadwal, teknisi, link", () => {
    const teks = waWorkDijadwalkan(
      {
        ...DASAR,
        targetDate: "2026-12-21",
        targetTime: "10:00",
        teknisiNama: "Budi",
      },
      BASE,
    );

    expect(teks).toContain(DASAR.nomor);
    expect(teks).toContain(DASAR.judul);
    expect(teks).toContain("21 Des 2026");
    expect(teks).toContain("10:00");
    expect(teks).toContain("Budi");
    expect(teks).toContain(LINK);
  });

  it("WO-17b: waWorkPenawaran memuat estimasi total format Rupiah + DP + link", () => {
    const teks = waWorkPenawaran(
      {
        ...DASAR,
        estimasiTotal: "500000",
        estimasiDurasi: "2 hari",
        targetDate: "2026-12-21",
      },
      BASE,
    );

    expect(teks).toContain(DASAR.nomor);
    expect(teks).toContain(DASAR.judul);
    expect(teks).toContain("Rp500.000");
    expect(teks).not.toContain("500000");
    expect(teks).toMatch(/DP/i);
    expect(teks).toContain("2 hari");
    expect(teks).toContain(LINK);
  });

  it("WO-17c: waWorkProgres memuat checklist selesai/total + foto + link", () => {
    const teks = waWorkProgres(
      { ...DASAR, checklistSelesai: 1, checklistTotal: 2 },
      BASE,
    );

    expect(teks).toContain(DASAR.nomor);
    expect(teks).toContain(DASAR.judul);
    expect(teks).toContain("1/2");
    expect(teks).toMatch(/foto/i);
    expect(teks).toContain(LINK);
  });

  it("WO-17d: waWorkSelesai memuat penerima, stempel waktu, sisa tagihan, link", () => {
    const teks = waWorkSelesai(
      {
        ...DASAR,
        receivedBy: "Ibu Ratna",
        completedAt: "21 Des 2026 14:30",
        sisaTagihan: "400000",
      },
      BASE,
    );

    expect(teks).toContain(DASAR.nomor);
    expect(teks).toContain(DASAR.judul);
    expect(teks).toContain("Ibu Ratna");
    expect(teks).toContain("21 Des 2026 14:30");
    expect(teks).toContain("Rp400.000");
    expect(teks).not.toContain("400000");
    expect(teks).toContain(LINK);
  });

  it("WO-17d2: waWorkSelesai dengan sisa 0 menyatakan lunas (tanpa Rp0)", () => {
    const teks = waWorkSelesai(
      {
        ...DASAR,
        receivedBy: "Ibu Ratna",
        completedAt: "21 Des 2026 14:30",
        sisaTagihan: 0n,
      },
      BASE,
    );

    expect(teks).toMatch(/lunas/i);
    expect(teks).not.toContain("Rp0");
  });

  it("WO-17e: semua template tidak pernah memuat telepon penuh, alamat, HPP, material_cost, technician_fee", () => {
    const varian = [
      waWorkDijadwalkan(
        { ...DASAR, targetDate: "2026-12-21", targetTime: "10:00", teknisiNama: "Budi" },
        BASE,
      ),
      waWorkPenawaran(
        { ...DASAR, estimasiTotal: "500000", estimasiDurasi: "2 hari", targetDate: "2026-12-21" },
        BASE,
      ),
      waWorkProgres({ ...DASAR, checklistSelesai: 1, checklistTotal: 2 }, BASE),
      waWorkSelesai(
        { ...DASAR, receivedBy: "Ibu Ratna", completedAt: "21 Des 2026 14:30", sisaTagihan: "400000" },
        BASE,
      ),
    ];

    for (const teks of varian) {
      expect(teks).not.toMatch(PII_DAN_HPP);
    }
  });

  it("WO-17f: reminder H-1/pelunasan BACKLOG — hanya 4 template diekspor", () => {
    const fungsi = Object.entries(workOrderWa).filter(
      ([, v]) => typeof v === "function",
    );

    expect(fungsi.map(([k]) => k).sort()).toEqual([
      "waWorkDijadwalkan",
      "waWorkPenawaran",
      "waWorkProgres",
      "waWorkSelesai",
    ]);
    expect(fungsi.some(([k]) => /reminder|ingat|tagih/i.test(k))).toBe(false);
  });

  it("WO-17g: baseUrl adalah parameter — trailing slash aman, tanpa domain hardcode", () => {
    const staging = waWorkProgres(
      { ...DASAR, checklistSelesai: 0, checklistTotal: 2 },
      "https://gerailo-staging.contoh.dev",
    );
    const produksi = waWorkProgres(
      { ...DASAR, checklistSelesai: 0, checklistTotal: 2 },
      "https://gerailo-production.contoh.dev/",
    );

    expect(staging).toContain(`https://gerailo-staging.contoh.dev/t/${TOKEN}`);
    expect(produksi).toContain(`https://gerailo-production.contoh.dev/t/${TOKEN}`);
    expect(produksi).not.toContain("//t/");
  });
});
