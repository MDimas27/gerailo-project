/**
 * Modul mapping status buyer M8 (Smart Transaction Page).
 *
 * Sumber kontrak: docs/UI-UX.md §8.3 (timeline 9 langkah — TURUNAN dari status
 * internal + payments; SATU nilai enum opsional SIAP_DIKIRIM), docs/MODULES/
 * M8-SMART-TRANSACTION-PAGE.md (tabel mapping), rules/00 §13 (masking PII).
 *
 * Aturan besi:
 * - Label "terkonfirmasi" HANYA setelah `record_payment` seller (dp_dibayar > 0) —
 *   laporan buyer (P1) tidak pernah mengubah status transaksi.
 * - Uang BIGINT string dari supabase-js — dihitung via money.ts, tanpa Number().
 * - Masking telepon identik dengan `public._mask_telepon` (migrasi 0017).
 */
import { formatRupiah, parseRupiah } from "./money.js";

export type BuyerOrderStatus =
  | "DRAFT"
  | "DIKONFIRMASI"
  | "DP_DITERIMA"
  | "SIAP_DIKIRIM"
  | "DIKIRIM"
  | "SELESAI"
  | "BATAL";

export type LangkahBuyer = {
  id: number;
  label: string;
  aktif: boolean;
};

export type PanelPembayaranBuyer = {
  tampilPanelDp: boolean;
  chipJatuhTempo: "Menunggu pelunasan" | null;
};

const LABEL_LANGKAH = [
  "Pesanan dibuat",
  "Menunggu pembayaran",
  "Menunggu konfirmasi",
  "Pembayaran dikonfirmasi",
  "Sedang diproses",
  "Siap dikirim",
  "Dalam pengiriman",
  "Terkirim · Pesanan selesai",
  "Pesanan dibatalkan",
] as const;

const PATTERN_TELEPON_NORMAL = /^628[0-9]{7,15}$/;

/** Masking telepon pembeli: 6281312345678 → 0813-****-5678; aneh/pendek → ****. */
export function maskTelepon(telepon: string | null | undefined): string {
  if (!telepon || !PATTERN_TELEPON_NORMAL.test(telepon)) {
    return "****";
  }

  const lokal = `0${telepon.slice(2)}`;

  return `${lokal.slice(0, 4)}-****-${lokal.slice(-4)}`;
}

/**
 * Chip status utama di halaman buyer — satu-satunya tempat teks status.
 * DP_DITERIMA dan "sudah bayar" dibedakan: DP parsial = "Pembayaran dikonfirmasi"
 * (kondisi 2), lunas penuh pada DIKONFIRMASI = "Sedang diproses".
 */
export function chipStatusBuyer(
  status: BuyerOrderStatus,
  dpDibayar: string | bigint | number,
): string {
  const dibayar = parseRupiah(dpDibayar);

  switch (status) {
    case "DRAFT":
    case "DIKONFIRMASI":
      return dibayar > 0n ? "Sedang diproses" : "Menunggu pembayaran";
    case "DP_DITERIMA":
      return "Pembayaran dikonfirmasi";
    case "SIAP_DIKIRIM":
      return "Siap dikirim";
    case "DIKIRIM":
      return "Dalam pengiriman";
    case "SELESAI":
      return "Terkirim · Pesanan selesai";
    case "BATAL":
      return "Pesanan dibatalkan";
  }
}

/**
 * Timeline 9 langkah (UI-UX §8.3) — `aktif` = langkah sudah/sedang berjalan.
 * `adaLaporan` (P1): buyer melaporkan pembayaran → langkah 3 "Menunggu
 * konfirmasi" aktif (langsung 2 hilang) sampai seller memutuskan / uang
 * terkonfirmasi via record_payment.
 */
export function timelineBuyer(
  status: BuyerOrderStatus,
  dpDibayar: string | bigint | number,
  sisa: string | bigint | number,
  adaLaporan = false,
): LangkahBuyer[] {
  const dibayar = parseRupiah(dpDibayar);
  const sisanya = parseRupiah(sisa);
  const sudahBayar = dibayar > 0n;
  const lunas = sisanya <= 0n;
  const menungguBayar =
    status === "DRAFT" || (status === "DIKONFIRMASI" && !sudahBayar);

  const aktif: boolean[] = [
    true, // 1 Pesanan dibuat — selalu
    menungguBayar && !adaLaporan,
    adaLaporan && !sudahBayar && status !== "BATAL" && status !== "SELESAI",
    sudahBayar, // 4 Pembayaran dikonfirmasi — HANYA record_payment
    sudahBayar &&
      (status === "DIKONFIRMASI" ||
        status === "DP_DITERIMA" ||
        status === "SIAP_DIKIRIM" ||
        status === "DIKIRIM" ||
        status === "SELESAI"),
    status === "SIAP_DIKIRIM" ||
      status === "DIKIRIM" ||
      status === "SELESAI",
    status === "DIKIRIM" || status === "SELESAI",
    status === "SELESAI",
    status === "BATAL",
  ];

  // BATAL lunas penuh tidak menampilkan langkah pembayaran tertahan.
  if (status === "BATAL" && lunas) {
    aktif[3] = false;
  }

  return LABEL_LANGKAH.map((label, index) => ({
    id: index + 1,
    label,
    aktif: aktif[index] ?? false,
  }));
}

/** Tahap stepper ala marketplace — status visual per tahap. */
export type StatusTahap = "selesai" | "aktif" | "menunggu";

export type TahapBuyer = {
  kunci: "dibuat" | "bayar" | "proses" | "kirim" | "selesai";
  label: string;
  detail: string | null;
  status: StatusTahap;
};

/**
 * Stepper 5 tahap untuk halaman buyer (review founder 30 Nov 2026):
 * Pesanan dibuat → Pembayaran → Diproses → Dikirim → Selesai.
 * Menggantikan timeline bernomor 1–9 yang membingungkan (nomor tidak berurutan
 * karena langkah kondisional dihapus). TANPA angka; label + detail informatif.
 * Detail hanya berisi kurir/resi/sisa — tidak pernah PII (rules/00 §13).
 */
export function tahapanBuyer(
  status: BuyerOrderStatus,
  dpDibayar: string | bigint | number,
  sisa: string | bigint | number,
  adaLaporan = false,
  info: { kurir?: string | null; resi?: string | null } = {},
): TahapBuyer[] {
  const dibayar = parseRupiah(dpDibayar);
  const sisanya = parseRupiah(sisa);
  const sudahBayar = dibayar > 0n;

  const tahap: TahapBuyer[] = [
    { kunci: "dibuat", label: "Pesanan dibuat", detail: null, status: "selesai" },
    { kunci: "bayar", label: "Pembayaran", detail: null, status: "menunggu" },
    { kunci: "proses", label: "Diproses", detail: null, status: "menunggu" },
    { kunci: "kirim", label: "Dikirim", detail: null, status: "menunggu" },
    { kunci: "selesai", label: "Selesai", detail: null, status: "menunggu" },
  ];

  if (status === "BATAL") {
    return tahap;
  }

  if (!sudahBayar) {
    tahap[1] = {
      kunci: "bayar",
      label: adaLaporan ? "Menunggu konfirmasi" : "Menunggu pembayaran",
      detail: adaLaporan ? "Toko memeriksa pembayaranmu" : null,
      status: "aktif",
    };
    return tahap;
  }

  tahap[1] = {
    kunci: "bayar",
    label: "Pembayaran dikonfirmasi",
    detail: sisanya > 0n ? `Sisa ${formatRupiah(sisanya)}` : "Lunas",
    status: "selesai",
  };

  if (status === "DIKONFIRMASI" || status === "DP_DITERIMA") {
    tahap[2] = {
      kunci: "proses",
      label: "Diproses",
      detail: "Barang disiapkan toko",
      status: "aktif",
    };
    return tahap;
  }

  tahap[2] = { kunci: "proses", label: "Diproses", detail: null, status: "selesai" };

  if (status === "SIAP_DIKIRIM") {
    tahap[3] = {
      kunci: "kirim",
      label: "Siap dikirim",
      detail: "Menunggu diserahkan ke kurir",
      status: "aktif",
    };
    return tahap;
  }

  if (status === "DIKIRIM") {
    const bagian = [info.kurir, info.resi ? `resi ${info.resi}` : null]
      .filter(Boolean)
      .join(" · ");

    tahap[3] = {
      kunci: "kirim",
      label: "Dalam pengiriman",
      detail: bagian || null,
      status: "aktif",
    };
    return tahap;
  }

  tahap[3] = { kunci: "kirim", label: "Dikirim", detail: null, status: "selesai" };
  tahap[4] = {
    kunci: "selesai",
    label: "Selesai",
    detail: "Pesanan selesai — terima kasih",
    status: "selesai",
  };
  return tahap;
}

/**
 * Panel DP (kondisi 2 docs/UI-UX §8.4): tampil hanya bila sudah ada pembayaran
 * terkonfirmasi dan masih ada sisa (termasuk BATAL DP belum lunas — reminder UMP).
 */export function panelPembayaranBuyer(
  dpDibayar: string | bigint | number,
  sisa: string | bigint | number,
): PanelPembayaranBuyer {
  const dibayar = parseRupiah(dpDibayar);
  const sisanya = parseRupiah(sisa);
  const tampil = dibayar > 0n && sisanya > 0n;

  return {
    tampilPanelDp: tampil,
    chipJatuhTempo: tampil ? "Menunggu pelunasan" : null,
  };
}

const FORMAT_TANGGAL = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

/** due_date ISO → "3 Des 2026" (WIB); null/invalid → null. */
export function formatTanggalBuyer(
  iso: string | null | undefined,
): string | null {
  if (!iso) {
    return null;
  }

  const tanggal = new Date(iso);

  if (Number.isNaN(tanggal.getTime())) {
    return null;
  }

  return FORMAT_TANGGAL.format(tanggal);
}
