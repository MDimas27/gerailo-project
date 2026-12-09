/**
 * G8 — kategori & sumber pengeluaran + schema form + aturan tanggal (migrasi 0024).
 * Mapping 1:1 ke COA BEBAN existing (C1 ACC 8 Des): `6-6010..6-6050`, tanpa akun
 * atau enum baru. Sumber dana -> akun kas/bank (COA 1-1010/1-1020).
 * Kontrak: plans/W4-G8-UANG-KELUAR.md + docs/API-CONTRACTS.md §B (Pengeluaran).
 */
import { z } from "zod";

export const KATEGORI_PENGELUARAN = [
  { kode: "6-6010", label: "Pengiriman" },
  { kode: "6-6020", label: "Bahan Baku & Kemasan" },
  { kode: "6-6030", label: "Promosi / Iklan" },
  { kode: "6-6040", label: "Operasional & Listrik" },
  { kode: "6-6050", label: "Platform / Fee" },
] as const;

export const SUMBER_PENGELUARAN = [
  { kode: "KAS", label: "Kas Tunai", akun: "1-1010" },
  { kode: "BANK", label: "Bank / e-wallet", akun: "1-1020" },
] as const;

export type KodeKategoriPengeluaran = (typeof KATEGORI_PENGELUARAN)[number]["kode"];
export type KodeSumberPengeluaran = (typeof SUMBER_PENGELUARAN)[number]["kode"];

/**
 * 7 chip kategori desain Stitch (G8b, ACC 8 Des — keputusan (c)): 5 chip desain
 * + Promosi/Iklan + Platform/Fee. Mapping banyak-ke-satu ke 5 akun BEBAN
 * existing (tanpa akun/enum baru); form tetap mengirim `beban_kode` (kode akun)
 * sehingga kontrak RPC `catat_pengeluaran` 0024 utuh.
 */
export const CHIP_KATEGORI_PENGELUARAN = [
  { chip: "Bahan Baku", emoji: "🌶️", akun: "6-6020" },
  { chip: "Kemasan & Kardus", emoji: "📦", akun: "6-6020" },
  { chip: "Ongkir & Kurir", emoji: "🛵", akun: "6-6010" },
  { chip: "Listrik & Gas", emoji: "⚡", akun: "6-6040" },
  { chip: "Lain-lain", emoji: "🛠️", akun: "6-6040" },
  { chip: "Promosi/Iklan", emoji: "📣", akun: "6-6030" },
  { chip: "Platform/Fee", emoji: "🧾", akun: "6-6050" },
] as const;

export type ChipKategoriPengeluaran = (typeof CHIP_KATEGORI_PENGELUARAN)[number];

/**
 * Quick chips modal "+Rp50/100/250/500rb" (desain). Nilai bigint — penambahan
 * ke nominal adalah aritmetika BIGINT murni (tanpa `Number()`); parse/format
 * tetap HANYA via `money.ts`.
 */
export const CHIP_QUICK = [50_000n, 100_000n, 250_000n, 500_000n] as const;

/** Baris kas/bank untuk "Riwayat Kas Terbaru" (read-only; jurnal immutable). */
export type BarisRiwayatKas = {
  arah: "masuk" | "keluar";
  akunNama: string;
  kejadian: string;
  orderNomor?: string | null;
  reversiDariId?: string | null;
  /** 0025: catatan pengeluaran dari `journal_entries.keterangan`. */
  keterangan?: string | null;
  /**
   * 0026 (N2): kode akun LAWAN (counterpart, read-only) — membedakan
   * kategori T14/T13 dari data jurnal: 3-3010 → Tambah Modal, 4-4010 →
   * Penjualan tunai, 4-4030 → Pendapatan lain. Tanpa counterpart →
   * fallback terakhir "Pemasukan" (dinyatakan, bukan karangan).
   */
  akunLawanKode?: string | null;
};

/** Peta fallback label dari akun lawan T13/T14 (nama akun = data nyata). */
const LABEL_AKUN_LAWAN_MASUK: Record<string, string> = {
  "3-3010": "Tambah Modal",
  "4-4010": "Penjualan tunai",
  "4-4030": "Pendapatan lain",
};

/**
 * Label riwayat kas — HANYA dari data nyata (N1 G8b + N2 0025 + N2 0026):
 * **prioritas: reversi → Pesanan (nomor) → keterangan → fallback akun lawan
 * (T13/T14) → fallback generik → "Jurnal kas"**. Reversi tetap prioritas
 * tertinggi walau entri asli punya keterangan (keterangan asli terbawa di
 * data entri reversi). Tanpa teks karangan.
 */
export function labelRiwayatKas(baris: BarisRiwayatKas): string {
  if (baris.reversiDariId) {
    return "Reversi pengeluaran";
  }
  if (baris.orderNomor) {
    return `Pesanan ${baris.orderNomor}`;
  }
  const keterangan = baris.keterangan?.trim();
  if (keterangan && keterangan.length > 0) {
    return keterangan;
  }
  if (baris.kejadian === "T13" || baris.kejadian === "T14") {
    const dariLawan = baris.akunLawanKode
      ? LABEL_AKUN_LAWAN_MASUK[baris.akunLawanKode]
      : undefined;
    if (dariLawan) {
      return dariLawan;
    }
    return "Pemasukan";
  }
  if (baris.kejadian === "T9") {
    return "Pengeluaran";
  }
  return "Jurnal kas";
}

const KODE_KATEGORI = KATEGORI_PENGELUARAN.map((k) => k.kode) as [
  KodeKategoriPengeluaran,
  ...KodeKategoriPengeluaran[],
];

const KODE_SUMBER = SUMBER_PENGELUARAN.map((s) => s.kode) as [
  KodeSumberPengeluaran,
  ...KodeSumberPengeluaran[],
];

/** Validasi form klien — cermin whitelist RPC `catat_pengeluaran` (0024/0025).
 *  `jumlah` sudah bigint (parse Rupiah HANYA via money.ts di UI).
 *  `keterangan` (0025): opsional, trim, ≤200; kosong → undefined (= NULL di DB). */
export const pengeluaranFormSchema = z.object({
  beban_kode: z.enum(KODE_KATEGORI, { message: "Kategori pengeluaran tidak dikenal." }),
  sumber: z.enum(KODE_SUMBER, { message: "Sumber dana tidak dikenal." }),
  jumlah: z.bigint().positive("Nominal pengeluaran harus lebih dari 0."),
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid."),
  keterangan: z
    .string()
    .trim()
    .max(200, "Catatan maksimal 200 karakter.")
    .optional()
    .transform((nilai) => (nilai && nilai.length > 0 ? nilai : undefined)),
});

export type PengeluaranForm = z.infer<typeof pengeluaranFormSchema>;

const TZ_WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Aturan C3 (UTC vs `v_rekap_harian`): `tanggal` form adalah tanggal WIB.
 * - Hari ini (WIB) -> kirim `now()` apa adanya.
 * - Tanggal lampau -> 12:00 WIB (05:00 UTC) agar `jl.tanggal::date` (UTC)
 *   TETAP tanggal terpilih, bukan H−1.
 */
export function tanggalPengeluaranIso(tanggal: string, sekarang: Date = new Date()): string {
  const [tahun = 0, bulan = 1, hari = 1] = tanggal.split("-").map(Number);
  const wib = new Date(sekarang.getTime() + TZ_WIB_OFFSET_MS);
  const samaHariWib =
    wib.getUTCFullYear() === tahun &&
    wib.getUTCMonth() + 1 === bulan &&
    wib.getUTCDate() === hari;

  if (samaHariWib) {
    return sekarang.toISOString();
  }

  return new Date(Date.UTC(tahun, bulan - 1, hari, 5, 0, 0)).toISOString();
}
