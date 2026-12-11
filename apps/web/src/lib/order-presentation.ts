import type { PaymentJenis, PaymentKanal } from "@gerailo/shared";

import type { OrderStatus } from "@/hooks/use-orders";

export type WorkLane = "BARU" | "DIPROSES" | "SIAP_DIKIRIM" | "SELESAI";

export type OrderView = {
  status: OrderStatus;
  sisa: bigint;
  sudah_dibayar: bigint;
  metode_bayar: string | string[];
};

export type AksiUtama = {
  kind: "KONFIRMASI" | "BAYAR" | "SIAP_DIKIRIM" | "KIRIM" | "TERIMA" | "TIDAK_ADA";
  label: string;
  bantuan: string;
};

export type RingkasanOrder = {
  label: string;
  lane: WorkLane;
  laneLabel: string;
  pembayaran: "Belum dibayar" | "DP diterima" | "Lunas";
  aksi: AksiUtama;
};

export type PembayaranEfektif = {
  jenis: PaymentJenis;
  kanal: PaymentKanal;
};

export function labelStatus(status: OrderStatus): string {
  switch (status) {
    case "DRAFT":
      return "Menunggu konfirmasi";
    case "DIKONFIRMASI":
    case "DP_DITERIMA":
      return "Pesanan dikonfirmasi";
    case "SIAP_DIKIRIM":
      return "Siap dikirim";
    case "DIKIRIM":
      return "Dalam pengiriman";
    case "SELESAI":
      return "Selesai";
    case "BATAL":
      return "Dibatalkan";
  }
}

export function workLane(status: OrderStatus): WorkLane {
  if (status === "DRAFT") {
    return "BARU";
  }
  if (status === "SIAP_DIKIRIM") {
    return "SIAP_DIKIRIM";
  }
  if (status === "SELESAI" || status === "BATAL") {
    return "SELESAI";
  }
  return "DIPROSES";
}

export function labelWorkLane(lane: WorkLane): string {
  switch (lane) {
    case "BARU":
      return "Pesanan Baru";
    case "DIPROSES":
      return "Diproses";
    case "SIAP_DIKIRIM":
      return "Siap Dikirim";
    case "SELESAI":
      return "Selesai";
  }
}

/**
 * Langkah operasional 1-4 (turunan status existing, bukan state baru) — G8h D3.
 * 1=Pesanan masuk/konfirmasi, 2=Siapkan & Kemas, 3=Kirim, 4=Selesai.
 * BATAL = null (tanpa mengarang langkah).
 */
export function langkahOperasional(status: OrderStatus): 1 | 2 | 3 | 4 | null {
  switch (status) {
    case "DRAFT":
    case "DIKONFIRMASI":
      return 1;
    case "DP_DITERIMA":
    case "SIAP_DIKIRIM":
      return 2;
    case "DIKIRIM":
      return 3;
    case "SELESAI":
      return 4;
    case "BATAL":
      return null;
  }
}

export function labelPembayaran(order: OrderView): RingkasanOrder["pembayaran"] {
  if (order.sisa <= 0n) {
    return "Lunas";
  }
  return order.sudah_dibayar > 0n ? "DP diterima" : "Belum dibayar";
}

/** Filter daftar pesanan: semua lane atau salah satu lane. */
export type FilterLane = WorkLane | "SEMUA";

export type BarisCari = {
  nomor: string;
  nama_pelanggan?: string | null;
  telepon_pelanggan?: string | null;
};

/** Cari pesanan berdasarkan nomor, nama pelanggan, atau nomor telepon. */
export function cocokCari(order: BarisCari, kataKunci: string): boolean {
  const kunci = kataKunci.trim().toLowerCase();

  if (!kunci) {
    return true;
  }

  const nomor = order.nomor.toLowerCase();
  const nama = (order.nama_pelanggan ?? "").toLowerCase();
  const telepon = (order.telepon_pelanggan ?? "").replace(/\D/g, "");
  const kunciAngka = kunci.replace(/\D/g, "");
  const kunciNormal = kunciAngka.startsWith("0")
    ? `62${kunciAngka.slice(1)}`
    : kunciAngka;

  return (
    nomor.includes(kunci) ||
    nama.includes(kunci) ||
    (kunciAngka.length >= 3 &&
      (telepon.includes(kunciAngka) || telepon.includes(kunciNormal)))
  );
}

/** Saring daftar pesanan berdasarkan lane kerja + kata kunci (tanpa query DB). */
export function saringPesanan<T extends BarisCari & { status: OrderStatus }>(
  daftar: T[],
  filter: { lane: FilterLane; kataKunci?: string },
): T[] {
  return daftar.filter(
    (order) =>
      (filter.lane === "SEMUA" || workLane(order.status) === filter.lane) &&
      cocokCari(order, filter.kataKunci ?? ""),
  );
}

export type VarianBadgeStatus =
  | "success"
  | "warning"
  | "danger"
  | "neutral"
  | "info";

/** Warna badge per status — tiap tahap proses punya warna berbeda. */
export function variantStatus(status: OrderStatus): VarianBadgeStatus {
  switch (status) {
    case "DRAFT":
      return "warning";
    case "DIKONFIRMASI":
    case "DP_DITERIMA":
    case "SIAP_DIKIRIM":
    case "DIKIRIM":
      return "info";
    case "SELESAI":
      return "success";
    case "BATAL":
      return "danger";
  }
}

function aksi(
  kind: AksiUtama["kind"],
  label: string,
  bantuan: string,
): AksiUtama {
  return { kind, label, bantuan };
}

export function adalahCod(metode_bayar: string | string[]): boolean {
  return Array.isArray(metode_bayar)
    ? metode_bayar.includes("COD")
    : metode_bayar === "COD";
}

function isCod(order: OrderView): boolean {
  return adalahCod(order.metode_bayar);
}

export function nextAction(order: OrderView): AksiUtama {
  switch (order.status) {
    case "DRAFT":
      return aksi(
        "KONFIRMASI",
        "Periksa & konfirmasi",
        "Cek produk, harga, dan data pelanggan sebelum menyetujui pesanan.",
      );
    case "DIKONFIRMASI":
      if (order.sisa === 0n) {
        return aksi(
          "SIAP_DIKIRIM",
          "Tandai siap dikirim",
          "Pembayaran sudah lunas. Pesanan bisa mulai disiapkan.",
        );
      }
      if (isCod(order)) {
        return aksi(
          "SIAP_DIKIRIM",
          "Tandai siap dikirim",
          "Pesanan COD dibayar saat diterima, jadi langsung disiapkan saja.",
        );
      }
      return aksi(
        "BAYAR",
        "Catat pembayaran",
        "Catat uang yang sudah diterima. DP dan pelunasan sebagian diperbolehkan.",
      );
    case "DP_DITERIMA":
      if (order.sisa === 0n) {
        return aksi(
          "SIAP_DIKIRIM",
          "Tandai siap dikirim",
          "Pembayaran sudah lunas. Pesanan bisa mulai disiapkan.",
        );
      }
      return aksi(
        "BAYAR",
        "Catat pelunasan",
        `Masih ada sisa tagihan. Catat pembayaran sampai sisa menjadi Rp0.`,
      );
    case "SIAP_DIKIRIM":
      return aksi(
        "KIRIM",
        "Tandai dikirim",
        "Isi kurir dan nomor resi bila tersedia, lalu tandai paket dikirim.",
      );
    case "DIKIRIM":
      if (order.sisa > 0n) {
        return isCod(order)
          ? aksi(
              "BAYAR",
              "Catat COD diterima",
              "Catat uang COD yang diterima saat pesanan diserahkan.",
            )
          : aksi(
              "BAYAR",
              "Catat pelunasan",
              "Pesanan sedang dikirim dan belum lunas. Catat sisa pembayarannya.",
            );
      }
      return aksi(
        "TERIMA",
        "Tandai diterima/selesai",
        "Pesanan lunas dan sedang dikirim. Tandai selesai setelah diterima pembeli.",
      );
    case "SELESAI":
    case "BATAL":
      return aksi("TIDAK_ADA", "Tidak ada aksi", "Pesanan sudah di kondisi akhir.");
  }
}

export function pembayaranEfektif(
  order: OrderView,
  pilihan: PembayaranEfektif,
): PembayaranEfektif {
  if (nextAction(order).kind !== "BAYAR") {
    return pilihan;
  }

  if (isCod(order)) {
    return { jenis: "COD", kanal: "COD" };
  }

  if (order.status === "DIKIRIM" || order.status === "DP_DITERIMA") {
    return {
      jenis: "PELUNASAN",
      kanal: pilihan.kanal === "COD" ? "MANUAL" : pilihan.kanal,
    };
  }

  return pilihan;
}

export function ringkasOrder(order: OrderView): RingkasanOrder {
  const lane = workLane(order.status);

  return {
    label: labelStatus(order.status),
    lane,
    laneLabel: labelWorkLane(lane),
    pembayaran: labelPembayaran(order),
    aksi: nextAction(order),
  };
}
