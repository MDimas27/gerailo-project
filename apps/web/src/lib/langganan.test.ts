// Golden test ④ billing: formatter langganan (slice launch, soft tanpa blokir).
// Kontrak: plans/W4-BILLING.md §3b (8 test, definisi kanonik).
import { describe, expect, it } from "vitest";
import {
  LABEL_STATUS,
  formatBerakhir,
  hariTersisa,
  labelStatus,
  ringkasLangganan,
  validasiDurasi,
  type StatusLangganan,
} from "./langganan.js";

const statusSemua: StatusLangganan[] = ["TRIAL", "AKTIF", "SELESAI", "DIBATALKAN"];

describe("langganan — label status", () => {
  it("label status sesuai definisi kanonik", () => {
    expect(labelStatus("TRIAL")).toBe("Trial");
    expect(labelStatus("AKTIF")).toBe("Aktif");
    expect(labelStatus("SELESAI")).toBe("Selesai");
    expect(labelStatus("DIBATALKAN")).toBe("Dibatalkan");
    expect(statusSemua.every((s) => LABEL_STATUS[s].length > 0)).toBe(true);
  });
});

describe("langganan — hari tersisa", () => {
  it("hari tersisa normal (bulat ke atas)", () => {
    expect(hariTersisa("2026-12-06T00:00:00Z", new Date("2026-12-03T00:00:00Z"))).toBe(3);
  });

  it("berakhir di masa lalu → 0", () => {
    expect(hariTersisa("2026-12-01T00:00:00Z", new Date("2026-12-03T00:00:00Z"))).toBe(0);
  });

  it("sisa setengah hari → 1", () => {
    expect(hariTersisa("2026-12-03T12:00:00Z", new Date("2026-12-03T00:00:00Z"))).toBe(1);
  });
});

describe("langganan — format & ringkasan", () => {
  it("formatBerakhir memakai WIB (bukan UTC)", () => {
    expect(formatBerakhir("2026-12-17T16:59:00Z")).toBe("17 Des 2026");
    expect(formatBerakhir("2026-12-17T17:30:00Z")).toBe("18 Des 2026");
  });

  it("tanpa langganan → Belum aktif; trial menampilkan sisa hari + tanggal WIB", () => {
    expect(ringkasLangganan(null).label).toBe("Belum aktif");
    const r = ringkasLangganan(
      { status: "TRIAL", berakhir: "2026-12-17T00:00:00Z" },
      new Date("2026-12-03T00:00:00Z"),
    );
    expect(r.label).toBe("Trial");
    expect(r.keterangan).toContain("14 hari lagi");
    expect(r.keterangan).toContain("17 Des 2026");
  });
});

describe("langganan — validasi & guard soft", () => {
  it("durasi valid 1–366, tidak sah lainnya", () => {
    expect(validasiDurasi("14").valid).toBe(true);
    expect(validasiDurasi("1").valid).toBe(true);
    expect(validasiDurasi("366").valid).toBe(true);
    expect(validasiDurasi("0").valid).toBe(false);
    expect(validasiDurasi("367").valid).toBe(false);
    expect(validasiDurasi("abc").valid).toBe(false);
  });

  it("guard soft: modul TIDAK mengekspor fungsi pemblokir fitur", async () => {
    const modul = await import("./langganan.js");
    const adaBlokir = Object.keys(modul).some((k) => /blokir|block/i.test(k));
    expect(adaBlokir).toBe(false);
  });
});
