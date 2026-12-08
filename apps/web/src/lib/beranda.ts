// Beranda operational — logika murni (G2 W4-G2-BERANDA §3).
// Definisi bucket DIBEKUKAN di PLAN; batas "hari ini" = tanggal transaksi WIB.
// Angka pendapatan memakai rumus akun identik v_rekap_harian (satu sumber rumus).
export type StatusOrder =
  | "DRAFT"
  | "DIKONFIRMASI"
  | "DP_DITERIMA"
  | "SIAP_DIKIRIM"
  | "DIKIRIM"
  | "SELESAI"
  | "BATAL";

export type PembayaranRingkas = {
  id: string;
  jenis: string;
  jumlah: bigint;
  created_at: string;
};

export type OrderRingkas = {
  id: string;
  nomor: string;
  status: StatusOrder;
  created_at: string;
  total: bigint;
  sudah_dibayar: bigint;
  nama_pelanggan: string;
  adaLaporanPending: boolean;
  payments?: PembayaranRingkas[];
};

export type BarisJurnal = { akun_kode: string; debit: bigint; kredit: bigint };

const AKUN_PENDAPATAN = ["4-4010", "4-4020"];

const STATUS_AKTIF: readonly StatusOrder[] = [
  "DRAFT",
  "DIKONFIRMASI",
  "DP_DITERIMA",
  "SIAP_DIKIRIM",
  "DIKIRIM",
];

const STATUS_LUNAS_BELUM_KIRIM: readonly StatusOrder[] = ["DIKONFIRMASI", "DP_DITERIMA"];

export type JenisTugas = "konfirmasi" | "bukti" | "pelunasan" | "siap-kirim";
export type TugasBeranda = { jenis: JenisTugas; order: OrderRingkas };

export type BucketBeranda = {
  pesananMasukHariIni: number;
  tungguBayar: bigint;
  perluKirim: number;
  perluDitangani: TugasBeranda[];
  totalPerluDitangani: number;
};

export type AktivitasBeranda = {
  id: string;
  judul: string;
  keterangan: string;
  waktu: string;
  jenis: "order" | "pembayaran";
};

/** Tanggal (YYYY-MM-DD) menurut zona waktu Asia/Jakarta — bukan UTC. */
export function tanggalWib(waktu: string | Date): string {
  const d = typeof waktu === "string" ? new Date(waktu) : waktu;
  if (Number.isNaN(d.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function hariIniWib(sekarang: Date = new Date()): string {
  return tanggalWib(sekarang);
}

/** Rentang [00:00 WIB, 24:00 WIB) dalam instant UTC - eksak, tanpa asumsi sesi. */
export function rentangHariWib(sekarang: Date): { mulai: Date; selesai: Date } {
  const bagian = tanggalWib(sekarang).split("-").map(Number);
  const tahun = bagian[0] ?? 1970;
  const bulan = bagian[1] ?? 1;
  const hari = bagian[2] ?? 1;
  // 00:00 WIB (UTC+7) = tengah malam UTC - 7 jam.
  const mulaiMs = Date.UTC(tahun, bulan - 1, hari) - 7 * 60 * 60 * 1000;
  return { mulai: new Date(mulaiMs), selesai: new Date(mulaiMs + 24 * 60 * 60 * 1000) };
}

export type JenisRentangChips = "BULAN_INI" | "7_HARI" | "HARI_INI" | "PILIH_TANGGAL";

/**
 * Rentang chips periode Keuangan (G8c) — SEMUA rentang WIB eksak (pola
 * `rentangHariWib`). Dipakai kartu Uang Masuk/Keluar + Riwayat Kas agar TIDAK
 * memakai `v_arus_kas` (view berbasis tanggal UTC — jebakan #92/#94):
 * - BULAN_INI: [1 <bulan> 00:00 WIB, 1 <bulan+1> 00:00 WIB)
 * - 7_HARI:    [hari−6 00:00 WIB, besok 00:00 WIB)
 * - HARI_INI:  [00:00 WIB, 24:00 WIB) — identik `rentangHariWib`
 * - PILIH_TANGGAL: harian tanggal WIB terpilih (opsional; default hari ini)
 */
export function rentangChipsWib(
  jenis: JenisRentangChips,
  sekarang: Date = new Date(),
  tanggal?: string,
): { mulai: Date; selesai: Date } {
  const bagian = tanggalWib(sekarang).split("-").map(Number);
  const tahun = bagian[0] ?? 1970;
  const bulan = bagian[1] ?? 1;
  const hari = bagian[2] ?? 1;

  if (jenis === "HARI_INI") {
    return rentangHariWib(sekarang);
  }

  if (jenis === "BULAN_INI") {
    const mulaiMs = Date.UTC(tahun, bulan - 1, 1) - 7 * 60 * 60 * 1000;
    const selesaiMs = Date.UTC(tahun, bulan, 1) - 7 * 60 * 60 * 1000;
    return { mulai: new Date(mulaiMs), selesai: new Date(selesaiMs) };
  }

  if (jenis === "7_HARI") {
    const mulaiMs = Date.UTC(tahun, bulan - 1, hari - 6) - 7 * 60 * 60 * 1000;
    const selesaiMs = Date.UTC(tahun, bulan - 1, hari + 1) - 7 * 60 * 60 * 1000;
    return { mulai: new Date(mulaiMs), selesai: new Date(selesaiMs) };
  }

  const [ty, tm, td] = (tanggal ?? tanggalWib(sekarang)).split("-").map(Number);
  const mulaiMs = Date.UTC(ty ?? tahun, (tm ?? bulan) - 1, td ?? hari) - 7 * 60 * 60 * 1000;
  return { mulai: new Date(mulaiMs), selesai: new Date(mulaiMs + 24 * 60 * 60 * 1000) };
}

function lunas(order: OrderRingkas): boolean {
  return order.total > 0n && order.sudah_dibayar >= order.total;
}

function sisaBayar(order: OrderRingkas): bigint {
  const sisa = order.total - order.sudah_dibayar;
  return sisa > 0n ? sisa : 0n;
}

export function bucketBeranda(orders: OrderRingkas[], sekarang: Date): BucketBeranda {
  const hariIni = hariIniWib(sekarang);

  const pesananMasukHariIni = orders.filter(
    (order) => order.status !== "BATAL" && tanggalWib(order.created_at) === hariIni,
  ).length;

  let tungguBayar = 0n;
  for (const order of orders) {
    if (!STATUS_AKTIF.includes(order.status)) {
      continue;
    }
    tungguBayar += sisaBayar(order);
  }

  const perluKirim = orders.filter(
    (order) => STATUS_LUNAS_BELUM_KIRIM.includes(order.status) && lunas(order),
  ).length;

  const tugas: TugasBeranda[] = [];
  for (const order of orders) {
    if (order.status === "BATAL" || order.status === "SELESAI") {
      continue;
    }
    if (order.status === "DRAFT") {
      tugas.push({ jenis: "konfirmasi", order });
    } else if (order.adaLaporanPending) {
      tugas.push({ jenis: "bukti", order });
    } else if (order.status === "DP_DITERIMA" && sisaBayar(order) > 0n) {
      tugas.push({ jenis: "pelunasan", order });
    } else if (STATUS_LUNAS_BELUM_KIRIM.includes(order.status) && lunas(order)) {
      tugas.push({ jenis: "siap-kirim", order });
    }
  }

  const urutan: Record<JenisTugas, number> = {
    konfirmasi: 0,
    bukti: 1,
    pelunasan: 2,
    "siap-kirim": 3,
  };
  tugas.sort(
    (a, b) => urutan[a.jenis] - urutan[b.jenis] || b.order.created_at.localeCompare(a.order.created_at),
  );

  return {
    pesananMasukHariIni,
    tungguBayar,
    perluKirim,
    perluDitangani: tugas.slice(0, 3),
    totalPerluDitangani: tugas.length,
  };
}

/** Σ (kredit − debit) akun pendapatan — rumus identik v_rekap_harian; reversi = negatif. */
export function jumlahPendapatanHariIni(baris: BarisJurnal[]): bigint {
  let total = 0n;
  for (const satu of baris) {
    if (!AKUN_PENDAPATAN.includes(satu.akun_kode)) {
      continue;
    }
    total += satu.kredit - satu.debit;
  }
  return total;
}

export function aktivitasTerkini(orders: OrderRingkas[], maks = 5): AktivitasBeranda[] {
  const peristiwa: AktivitasBeranda[] = [];

  for (const order of orders) {
    peristiwa.push({
      id: `order-${order.id}`,
      judul: "Pesanan baru",
      keterangan: `${order.nama_pelanggan} · ${order.nomor}`,
      waktu: order.created_at,
      jenis: "order",
    });
    for (const bayar of order.payments ?? []) {
      peristiwa.push({
        id: `bayar-${bayar.id}`,
        judul: `Pembayaran ${bayar.jenis.toLowerCase()}`,
        keterangan: `${order.nama_pelanggan} · ${order.nomor}`,
        waktu: bayar.created_at,
        jenis: "pembayaran",
      });
    }
  }

  return peristiwa
    .sort((a, b) => b.waktu.localeCompare(a.waktu) || a.id.localeCompare(b.id))
    .slice(0, maks);
}
