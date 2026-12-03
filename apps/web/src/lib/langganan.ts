// Billing langganan (Task ④) — logika tampilan murni. Slice launch = SOFT:
// modul ini TIDAK boleh punya fungsi pemblokir fitur (guard test §3b).
export type StatusLangganan = "TRIAL" | "AKTIF" | "SELESAI" | "DIBATALKAN";

export type LanggananRingkas = {
  status: StatusLangganan;
  berakhir: string;
  paket?: string;
};

export const LABEL_STATUS: Record<StatusLangganan, string> = {
  TRIAL: "Trial",
  AKTIF: "Aktif",
  SELESAI: "Selesai",
  DIBATALKAN: "Dibatalkan",
};

const BULAN_SINGKAT = [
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

export function labelStatus(status: StatusLangganan): string {
  return LABEL_STATUS[status];
}

/** Hari tersisa (bulat ke atas, minimum 0) menurut selisih waktu. */
export function hariTersisa(berakhir: string, sekarang: Date = new Date()): number {
  const akhir = new Date(berakhir).getTime();
  if (Number.isNaN(akhir)) {
    return 0;
  }
  const selisih = akhir - sekarang.getTime();
  if (selisih <= 0) {
    return 0;
  }
  return Math.ceil(selisih / (24 * 60 * 60 * 1000));
}

/** Tanggal berakhir menurut WIB, format "17 Des 2026". */
export function formatBerakhir(berakhir: string): string {
  const tgl = new Date(berakhir);
  if (Number.isNaN(tgl.getTime())) {
    return "-";
  }
  const bagian = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(tgl);
  const ambil = (jenis: string) => bagian.find((b) => b.type === jenis)?.value ?? "";
  const hari = Number(ambil("day"));
  const bulan = Number(ambil("month"));
  const tahun = ambil("year");
  return `${hari} ${BULAN_SINGKAT[bulan - 1] ?? "?"} ${tahun}`;
}

export function ringkasLangganan(
  langganan: LanggananRingkas | null | undefined,
  sekarang: Date = new Date(),
): { label: string; keterangan: string } {
  if (!langganan) {
    return {
      label: "Belum aktif",
      keterangan: "Langganan diaktifkan tim Gerailo pada fase pilot.",
    };
  }

  const sisa = hariTersisa(langganan.berakhir, sekarang);
  const tanggal = formatBerakhir(langganan.berakhir);
  const label = labelStatus(langganan.status);

  if (langganan.status === "TRIAL") {
    return {
      label,
      keterangan:
        sisa > 0 ? `${sisa} hari lagi · s.d. ${tanggal}` : `Berakhir ${tanggal}`,
    };
  }

  if (langganan.status === "AKTIF") {
    return {
      label,
      keterangan: sisa > 0 ? `s.d. ${tanggal} (${sisa} hari lagi)` : `s.d. ${tanggal}`,
    };
  }

  return { label, keterangan: `s.d. ${tanggal}` };
}

export function validasiDurasi(nilai: string): { valid: boolean; nilai: number } {
  const angka = Number(nilai);
  const valid = Number.isInteger(angka) && angka >= 1 && angka <= 366;
  return { valid, nilai: valid ? angka : 0 };
}
