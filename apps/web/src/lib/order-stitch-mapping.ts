import { tahapanBuyer, type TahapBuyer } from "@gerailo/shared";

import type { OrderStatus } from "@/hooks/use-orders";

export type OrderStepperView = {
  status: OrderStatus;
  sudah_dibayar: string | bigint | number;
  sisa: string | bigint | number;
};

/**
 * Stepper seller detail order — REUSE kanonik `tahapanBuyer` (5 tahap buyer,
 * UI-UX §8.3: Pesanan dibuat → Pembayaran → Diproses → Dikirim → Selesai).
 *
 * Keputusan: tidak menambah langkah/label baru untuk tampilan Stitch
 * ("DP Masuk"/"Pelunasan"/"Kemas" sudah termodelkan sebagai detail tahap
 * "Pembayaran" = "Sisa Rp…"/"Lunas" + tahap "Siap dikirim"). DRAFT/BATAL
 * bukan alur kerja → stepper disembunyikan (null), sesuai UI-UX §4.1.
 */
export function stepperSellerDetail(order: OrderStepperView): TahapBuyer[] | null {
  if (order.status === "DRAFT" || order.status === "BATAL") {
    return null;
  }

  return tahapanBuyer(order.status, order.sudah_dibayar, order.sisa);
}
