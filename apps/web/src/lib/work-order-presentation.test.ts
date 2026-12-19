import { describe, expect, it } from "vitest";

import {
  WO_LABEL_PAYMENT,
  WO_LABEL_STATUS,
  WO_STATUS_URUT,
  formatNominalWork,
  labelPaymentWorkOrder,
  labelStatusWorkOrder,
  labelTipeWork,
  persenChecklistWork,
  sisaTagihanWork,
  tahapanWorkOrder,
} from "./work-order-presentation.js";

// Golden WO-18 — helper presentasi Work Order (Fase 7): label resmi 4 status,
// 4 label payment, stepper urut 4 tahap, format Rupiah via money.ts (tanpa
// Number() di komponen).
describe("work-order-presentation — label & stepper", () => {
  it("WO-18a: 4 status resmi + urutan stepper tetap", () => {
    expect(WO_STATUS_URUT).toEqual(["survey", "scheduled", "in_progress", "completed"]);
    expect(WO_LABEL_STATUS).toEqual({
      survey: "Survei",
      scheduled: "Dijadwalkan",
      in_progress: "Sedang Dikerjakan",
      completed: "Selesai",
    });
    expect(labelStatusWorkOrder("survey")).toBe("Survei");
    expect(labelStatusWorkOrder("scheduled")).toBe("Dijadwalkan");
    expect(labelStatusWorkOrder("in_progress")).toBe("Sedang Dikerjakan");
    expect(labelStatusWorkOrder("completed")).toBe("Selesai");
  });

  it("WO-18b: 4 label payment resmi + fallback status tak dikenal", () => {
    expect(WO_LABEL_PAYMENT).toEqual({
      unpaid: "Belum Bayar",
      pending: "Bayar Nanti",
      dp_received: "DP Diterima",
      paid: "Lunas",
    });
    expect(labelPaymentWorkOrder("unpaid")).toBe("Belum Bayar");
    expect(labelPaymentWorkOrder("dp_received")).toBe("DP Diterima");
    expect(labelPaymentWorkOrder("paid")).toBe("Lunas");
    expect(labelPaymentWorkOrder("entah")).toBe("entah");
  });

  it("WO-18c: stepper 4 tahap — selesai sebelum aktif, aktif pada status berjalan", () => {
    const tahap = tahapanWorkOrder("in_progress");

    expect(tahap.map((t) => t.key)).toEqual(WO_STATUS_URUT);
    expect(tahap.map((t) => t.aktif)).toEqual([false, false, true, false]);
    expect(tahap.map((t) => t.selesai)).toEqual([true, true, false, false]);
    expect(tahapanWorkOrder("survey").map((t) => t.aktif)).toEqual([true, false, false, false]);
    expect(tahapanWorkOrder("completed").map((t) => t.selesai)).toEqual([true, true, true, false]);
  });

  it("WO-18d: nominal via money.ts (Rp500.000) — string & bigint", () => {
    expect(formatNominalWork("500000")).toBe("Rp500.000");
    expect(formatNominalWork(100000n)).toBe("Rp100.000");
    expect(formatNominalWork("0")).toBe("Rp0");
  });

  it("WO-18e: sisa tagihan = total - dibayar, clamp 0 (overpay aman)", () => {
    expect(sisaTagihanWork("500000", "100000")).toBe("Rp400.000");
    expect(sisaTagihanWork(500000n, 500000n)).toBe("Rp0");
    expect(sisaTagihanWork("100000", "250000")).toBe("Rp0");
  });

  it("WO-18f: label tipe pembayaran + persen checklist", () => {
    expect(labelTipeWork("dp")).toBe("DP");
    expect(labelTipeWork("payment")).toBe("Pelunasan");
    expect(labelTipeWork("expense")).toBe("Biaya Operasional");

    expect(persenChecklistWork([])).toBe(0);
    expect(persenChecklistWork([{ is_done: true }, { is_done: false }])).toBe(50);
    expect(persenChecklistWork([{ is_done: true }, { is_done: true }])).toBe(100);
  });
});
