/**
 * Fase 7 Work Order — template WhatsApp jasa (4 template; reminder = BACKLOG).
 *
 * Sumber kontrak: plans/W4-WORK-ORDER.md §2.8 (ACC GATE PLAN 19 Des 2026) +
 * Blueprint v2.9. Seluruh template mengarah ke tautan pelacakan publik
 * `/t/{shareToken}` (baseUrl = parameter, tanpa hardcode domain), nominal uang
 * selalu lewat money.ts. Template TIDAK PERNAH memuat nomor telepon penuh,
 * alamat lengkap, HPP, `material_cost`, atau `technician_fee`.
 */
import { formatRupiah, parseRupiah, type MoneyInput } from "./money.js";

export type DataWorkWaDasar = {
  nomor: string;
  judul: string;
  shareToken: string;
};

export type DataWaWorkDijadwalkan = DataWorkWaDasar & {
  targetDate?: string | null;
  targetTime?: string | null;
  teknisiNama?: string | null;
};

export type DataWaWorkPenawaran = DataWorkWaDasar & {
  estimasiTotal: MoneyInput;
  estimasiDurasi?: string | null;
  targetDate?: string | null;
  targetTime?: string | null;
};

export type DataWaWorkProgres = DataWorkWaDasar & {
  checklistSelesai: number;
  checklistTotal: number;
};

export type DataWaWorkSelesai = DataWorkWaDasar & {
  receivedBy?: string | null;
  completedAt?: string | null;
  sisaTagihan: MoneyInput;
};

const BULAN_INDO = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function tautanPublik(baseUrl: string, shareToken: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/t/${shareToken}`;
}

/** Format `YYYY-MM-DD` → `21 Des 2026`; input lain dikembalikan apa adanya. */
function formatTanggal(iso: string): string {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!cocok) {
    return iso.trim();
  }
  const tahun = cocok[1];
  const bulan = BULAN_INDO[Number(cocok[2]) - 1];
  const tanggal = Number(cocok[3]);
  if (!bulan || !Number.isFinite(tanggal)) {
    return iso.trim();
  }
  return `${tanggal} ${bulan} ${tahun}`;
}

/** Jadwal ditetapkan (status `scheduled`) → nomor, judul, jadwal, teknisi, link. */
export function waWorkDijadwalkan(
  data: DataWaWorkDijadwalkan,
  baseUrl: string,
): string {
  const jadwalBagian: string[] = [];
  if (data.targetDate) {
    jadwalBagian.push(`tanggal ${formatTanggal(data.targetDate)}`);
  }
  if (data.targetTime) {
    jadwalBagian.push(`pukul ${data.targetTime.slice(0, 5)}`);
  }
  const jadwal = jadwalBagian.length > 0 ? ` Jadwal: ${jadwalBagian.join(", ")}.` : "";
  const teknisi = data.teknisiNama ? ` Teknisi: ${data.teknisiNama}.` : "";

  return `Halo, pekerjaan ${data.judul} (${data.nomor}) sudah dijadwalkan.${jadwal}${teknisi} Pantau progres: ${tautanPublik(baseUrl, data.shareToken)}`;
}

/** Penawaran (status `survey`, estimasi siap) → estimasi total Rupiah + DP + link. */
export function waWorkPenawaran(
  data: DataWaWorkPenawaran,
  baseUrl: string,
): string {
  const durasi = data.estimasiDurasi ? ` Estimasi pengerjaan: ${data.estimasiDurasi}.` : "";
  const rencana = data.targetDate
    ? ` Rencana mulai: ${formatTanggal(data.targetDate)}${data.targetTime ? ` pukul ${data.targetTime.slice(0, 5)}` : ""}.`
    : "";

  return `Halo, berikut penawaran untuk ${data.judul} (${data.nomor}). Estimasi total: ${formatRupiah(data.estimasiTotal)}.${durasi}${rencana} DP diperlukan untuk mengunci jadwal. Detail penawaran: ${tautanPublik(baseUrl, data.shareToken)}`;
}

/** Progres lapangan (checklist/foto terbaru) → jumlah checklist selesai/total + link. */
export function waWorkProgres(data: DataWaWorkProgres, baseUrl: string): string {
  return `Progres ${data.judul} (${data.nomor}): ${data.checklistSelesai}/${data.checklistTotal} checklist selesai. Foto lapangan terbaru tersedia di: ${tautanPublik(baseUrl, data.shareToken)}`;
}

/** Selesai & serah terima → penerima, stempel waktu, sisa tagihan/lunas, link. */
export function waWorkSelesai(data: DataWaWorkSelesai, baseUrl: string): string {
  const penerima = data.receivedBy ? ` dan sudah diserahkan kepada ${data.receivedBy}` : "";
  const waktu = data.completedAt ? ` pada ${data.completedAt}` : "";
  const sisa = parseRupiah(data.sisaTagihan);
  const statusBayar =
    sisa <= 0n
      ? " Pembayaran lunas."
      : ` Sisa tagihan: ${formatRupiah(data.sisaTagihan)}.`;

  return `${data.judul} (${data.nomor}) selesai${penerima}${waktu}. Bukti foto tersedia di: ${tautanPublik(baseUrl, data.shareToken)}.${statusBayar}`;
}
