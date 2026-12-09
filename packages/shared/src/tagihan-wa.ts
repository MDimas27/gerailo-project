/**
 * Template WhatsApp Tagihan Pelanggan (G8d/C7) — data nyata tanpa karangan:
 * nama pelanggan, nomor order, sisa tagihan (formatRupiah). Tautan reuse
 * normalisasi `tautanWaKatalog` (#108). Tanpa tautan buyer (v_piutang_ump
 * tidak memuat token). "Kirim Pengingat WA" hanya bila due_date ada (v-6).
 */
import { formatRupiah } from "./money.js";
import { tautanWaKatalog } from "./katalog-wa.js";

export type DataTagihanWa = {
  namaPelanggan: string | null;
  nomorOrder: string;
  sisa: bigint;
};

export type DataPengingatWa = DataTagihanWa & {
  /** Tanggal jatuh tempo (WIB) — wajib ada untuk pengingat. */
  jatuhTempo: string;
};

function sapaan(namaPelanggan: string | null): string {
  const nama = (namaPelanggan ?? "").trim();
  return nama.length > 0 ? nama : "Kak";
}

export function templateTagihWa(data: DataTagihanWa): string {
  return `Assalamualaikum ${sapaan(data.namaPelanggan)}, pesanan ${
    data.nomorOrder
  } masih menyisakan tagihan ${formatRupiah(data.sisa)}. Mohon info pembayaran ya — terima kasih.`;
}

export function templatePengingatWa(data: DataPengingatWa): string {
  return `Assalamualaikum ${sapaan(data.namaPelanggan)}, mengingatkan tagihan pesanan ${
    data.nomorOrder
  } — jatuh tempo ${data.jatuhTempo}, sisa ${formatRupiah(data.sisa)}. Mohon dibayar hari ini ya — terima kasih.`;
}

export function tautanWaPelanggan(nomor: string, teks: string): string | null {
  return tautanWaKatalog(nomor, teks);
}
