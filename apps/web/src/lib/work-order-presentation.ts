// Fase 7 Work Order — helper presentasi murni (label status, stepper 4 tahap,
// format nominal via money.ts). Tanpa Number() untuk uang; seluruh format
// BIGINT memakai @gerailo/shared (money.ts).
import { formatRupiah, parseRupiah, type MoneyInput } from "@gerailo/shared";

export const WO_STATUS_URUT = ["survey", "scheduled", "in_progress", "completed"] as const;

export type WoStatus = (typeof WO_STATUS_URUT)[number];
export type WoPaymentStatus = "unpaid" | "pending" | "dp_received" | "paid";

export const WO_LABEL_STATUS: Record<WoStatus, string> = {
  survey: "Survei",
  scheduled: "Dijadwalkan",
  in_progress: "Sedang Dikerjakan",
  completed: "Selesai",
};

export const WO_LABEL_PAYMENT: Record<WoPaymentStatus, string> = {
  unpaid: "Belum Bayar",
  pending: "Bayar Nanti",
  dp_received: "DP Diterima",
  paid: "Lunas",
};

export type TahapWorkOrder = {
  key: WoStatus;
  label: string;
  selesai: boolean;
  aktif: boolean;
};

export function labelStatusWorkOrder(status: string): string {
  return WO_LABEL_STATUS[status as WoStatus] ?? status;
}

export function labelPaymentWorkOrder(status: string): string {
  return WO_LABEL_PAYMENT[status as WoPaymentStatus] ?? status;
}

/** Stepper 4 tahap: tahap sebelum status aktif = selesai, status aktif = aktif. */
export function tahapanWorkOrder(status: string): TahapWorkOrder[] {
  const indeks = WO_STATUS_URUT.indexOf(status as WoStatus);

  return WO_STATUS_URUT.map((key, i) => ({
    key,
    label: WO_LABEL_STATUS[key],
    selesai: indeks >= 0 && i < indeks,
    aktif: indeks >= 0 && i === indeks,
  }));
}

export function formatNominalWork(nilai: MoneyInput): string {
  return formatRupiah(nilai);
}

/** Sisa tagihan = total estimasi - total dibayar, di-clamp minimal Rp0. */
export function sisaTagihanWork(estimatedTotal: MoneyInput, jumlahDibayar: MoneyInput): string {
  const sisa = parseRupiah(estimatedTotal) - parseRupiah(jumlahDibayar);
  return formatRupiah(sisa > 0n ? sisa : 0n);
}

export function labelTipeWork(tipe: string): string {
  if (tipe === "dp") return "DP";
  if (tipe === "payment") return "Pelunasan";
  if (tipe === "expense") return "Biaya Operasional";
  return tipe;
}

export function persenChecklistWork(items: { is_done: boolean }[]): number {
  if (items.length === 0) return 0;
  const selesai = items.filter((item) => item.is_done).length;
  return Math.round((selesai / items.length) * 100);
}
