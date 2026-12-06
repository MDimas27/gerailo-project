import { describe, expect, it } from "vitest";

import type { OrderStatus } from "@/hooks/use-orders";

import { stepperSellerDetail } from "./order-stitch-mapping";

// Fixture: stepper 5 tahap KANONIK `tahapanBuyer` (packages/shared/src/
// buyer-status.ts — UI-UX §8.3 + review founder 30 Nov: Pesanan dibuat →
// Pembayaran → Diproses → Dikirim → Selesai) + aturan seller UI-UX §4.1
// (badge pembayaran terpisah dari pemenuhan; DRAFT/BATAL bukan alur).
// Stepper Stitch "DP Masuk/Pelunasan" = detail di dalam tahap "Pembayaran"
// (sudah dimodelkan "Sisa Rp…/Lunas") — TIDAK menambah langkah/label baru.
function order(status: OrderStatus, dibayar: string, sisa: string) {
  return { status, sudah_dibayar: dibayar, sisa };
}

describe("stepperSellerDetail", () => {
  it("#7 DIKONFIRMASI belum bayar → Pembayaran aktif, langkah lain menunggu", () => {
    const tahap = stepperSellerDetail(order("DIKONFIRMASI", "0", "315000"));
    expect(tahap).not.toBeNull();
    expect(tahap!.map((t) => t.label)).toEqual([
      "Pesanan dibuat",
      "Menunggu pembayaran",
      "Diproses",
      "Dikirim",
      "Selesai",
    ]);
    expect(tahap![1]!.status).toBe("aktif");
    expect(tahap![2]!.status).toBe("menunggu");
  });

  it("#8 DP diterima → Pembayaran selesai dengan detail sisa, Diproses aktif", () => {
    const tahap = stepperSellerDetail(order("DP_DITERIMA", "50000", "265000"));
    expect(tahap![1]!.status).toBe("selesai");
    expect(tahap![1]!.detail).toContain("Sisa");
    expect(tahap![2]!.status).toBe("aktif");
  });

  it("#9 lunas (sisa 0) → Pembayaran 'Lunas', Diproses aktif", () => {
    const tahap = stepperSellerDetail(order("DIKONFIRMASI", "315000", "0"));
    expect(tahap![1]!.status).toBe("selesai");
    expect(tahap![1]!.detail).toBe("Lunas");
    expect(tahap![2]!.status).toBe("aktif");
  });

  it("#10 SIAP_DIKIRIM → kirim aktif; DIKIRIM → kirim aktif; SELESAI → semua selesai", () => {
    const siap = stepperSellerDetail(order("SIAP_DIKIRIM", "315000", "0"));
    expect(siap![3]!.label).toBe("Siap dikirim");
    expect(siap![3]!.status).toBe("aktif");

    const dikirim = stepperSellerDetail(order("DIKIRIM", "315000", "0"));
    expect(dikirim![3]!.status).toBe("aktif");

    const selesai = stepperSellerDetail(order("SELESAI", "315000", "0"));
    expect(selesai!.every((t) => t.status === "selesai")).toBe(true);
  });

  it("#11 DRAFT dan BATAL → stepper tidak tampil (null)", () => {
    expect(stepperSellerDetail(order("DRAFT", "0", "315000"))).toBeNull();
    expect(stepperSellerDetail(order("BATAL", "0", "315000"))).toBeNull();
  });
});
