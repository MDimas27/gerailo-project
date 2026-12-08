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

const KODE_KATEGORI = KATEGORI_PENGELUARAN.map((k) => k.kode) as [
  KodeKategoriPengeluaran,
  ...KodeKategoriPengeluaran[],
];

const KODE_SUMBER = SUMBER_PENGELUARAN.map((s) => s.kode) as [
  KodeSumberPengeluaran,
  ...KodeSumberPengeluaran[],
];

/** Validasi form klien — cermin whitelist RPC `catat_pengeluaran` (0024).
 *  `jumlah` sudah bigint (parse Rupiah HANYA via money.ts di UI). */
export const pengeluaranFormSchema = z.object({
  beban_kode: z.enum(KODE_KATEGORI, { message: "Kategori pengeluaran tidak dikenal." }),
  sumber: z.enum(KODE_SUMBER, { message: "Sumber dana tidak dikenal." }),
  jumlah: z.bigint().positive("Nominal pengeluaran harus lebih dari 0."),
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid."),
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
