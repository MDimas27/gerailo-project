/**
 * M8 P1 — template "Bagikan update" WhatsApp per status.
 *
 * Sumber kontrak: docs/MODULES/M8-SMART-TRANSACTION-PAGE.md §Mapping status +
 * ACC founder Gate PREP/PLAN: 7 status internal + "Menunggu konfirmasi"
 * (laporan buyer) + fallback generik; `baseUrl` adalah PARAMETER (tanpa hardcode
 * domain); uang via money.ts ("Rp65.000", bukan "65000"); setiap template selalu
 * memuat tautan /t/:token; DIKIRIM memuat tautan lacak bila kurir dikenal.
 *
 * Aturan besi: template TIDAK PERNAH memuat telepon, alamat, nomor rekening,
 * atau HPP/harga beli (rules/00 §13).
 */
import { tautanLacak } from "./kurir.js";
import { formatRupiah, moneySubtract, parseRupiah, type MoneyInput } from "./money.js";

export type DataTemplateUpdate = {
  /** Status internal order (`order_status`) — boleh nilai tak dikenal (fallback). */
  status: string;
  nomor: string;
  shareToken: string;
  total?: MoneyInput;
  sudahDibayar?: MoneyInput;
  kurirNama?: string | null;
  nomorResi?: string | null;
  /** Buyer sudah melaporkan pembayaran (status DILAPORKAN) — seller memeriksa. */
  adaLaporanPending?: boolean;
  jumlahLaporan?: MoneyInput | null;
};

function tautanBuyer(baseUrl: string, shareToken: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/t/${shareToken}`;
}

/** Pesan buyer → seller saat menekan "Saya sudah transfer" (satu ketukan). */
export type DataKonfirmasiBayar = {
  nomor: string;
  jumlah: MoneyInput;
  shareToken?: string;
};

export function templateKonfirmasiBayar(
  data: DataKonfirmasiBayar,
  baseUrl?: string,
): string {
  const tautan =
    data.shareToken && baseUrl
      ? ` Detail: ${tautanBuyer(baseUrl, data.shareToken)}.`
      : "";

  return `Halo, saya sudah transfer untuk pesanan ${data.nomor} sebesar ${formatRupiah(
    data.jumlah,
  )}. Mohon dicek dan dikonfirmasi.${tautan} Terima kasih.`;
}

/** Pesan buyer → seller untuk "Konfirmasi via WhatsApp" — dengan detail pesanan. */
export type DataKonfirmasiPesanan = {
  nomor: string;
  toko?: string | null;
  items: { nama: string; qty: number }[];
  total: MoneyInput;
  shareToken: string;
};

export function templateKonfirmasiPesanan(
  data: DataKonfirmasiPesanan,
  baseUrl: string,
): string {
  const maks = 3;
  const ringkas = data.items
    .slice(0, maks)
    .map((item) => `${item.qty}× ${item.nama}`)
    .join(", ");
  const sisa = data.items.length - maks;
  const rincian = ringkas
    ? `: ${ringkas}${sisa > 0 ? `, +${sisa} lainnya` : ""}`
    : "";

  return `Halo${data.toko ? ` ${data.toko}` : ""}, saya mau konfirmasi pesanan ${data.nomor}${rincian} — total ${formatRupiah(
    data.total,
  )}. Detail: ${tautanBuyer(baseUrl, data.shareToken)}`;
}

/** Template WhatsApp yang siap dipakai di `wa.me`/`api.whatsapp.com/send?text=`. */
export function templateUpdateWa(
  data: DataTemplateUpdate,
  baseUrl: string,
): string {
  const link = tautanBuyer(baseUrl, data.shareToken);

  if (data.adaLaporanPending) {
    const jumlah =
      data.jumlahLaporan != null
        ? ` sebesar ${formatRupiah(data.jumlahLaporan)}`
        : "";

    return `Laporan pembayaran pesanan ${data.nomor}${jumlah} sedang kami periksa ✓ Pantau status: ${link}`;
  }

  const sudah = parseRupiah(data.sudahDibayar ?? "0");

  switch (data.status) {
    case "DRAFT":
      return `Pesanan ${data.nomor} sudah dicatat. Detail: ${link}`;
    case "DIKONFIRMASI":
      return sudah > 0n
        ? `Pembayaran pesanan ${data.nomor} diterima ✓ Pantau status: ${link}`
        : `Pesanan ${data.nomor} terkonfirmasi! Detail & cara bayar: ${link}`;
    case "DP_DITERIMA": {
      const sisa = moneySubtract(data.total ?? "0", sudah);
      return `Pembayaran pesanan ${data.nomor} diterima ✓ Sisa ${formatRupiah(
        sisa,
      )} — pantau status: ${link}`;
    }
    case "SIAP_DIKIRIM":
      return `Pesanan ${data.nomor} sedang disiapkan — pantau status: ${link}`;
    case "DIKIRIM": {
      const kurir = data.kurirNama ? ` via ${data.kurirNama}` : "";
      const resi = data.nomorResi ? ` resi ${data.nomorResi}` : "";
      const lacak = tautanLacak(data.kurirNama, data.nomorResi);
      const tautanLacakTeks = lacak ? ` — lacak: ${lacak}` : "";

      return `Pesanan ${data.nomor} dikirim${kurir}${resi}${tautanLacakTeks}. Pantau di: ${link}`;
    }
    case "SELESAI":
      return `Pesanan ${data.nomor} selesai — terima kasih! ${link}`;
    case "BATAL":
      return `Pesanan ${data.nomor} dibatalkan. ${link}`;
    default:
      return `Ada pembaruan untuk pesanan ${data.nomor}. Lihat detail: ${link}`;
  }
}
