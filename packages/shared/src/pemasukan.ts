/**
 * 0026 — kategori & sumber pemasukan + schema form + caption stok (migrasi 0026).
 * Peta kategori → backend (ruling Q1, ACC 9 Des): PENJUALAN_TUNAI → T14 kredit
 * 4-4010 · LAIN_LAIN → T14 kredit 4-4030 · TAMBAH_MODAL → T13 kredit 3-3010 ·
 * PELUNASAN_COD_DP → pemilih pesanan (record_payment existing — tanpa duplikasi).
 * Kontrak: plans/W4-0026-UANG-MASUK.md + docs/API-CONTRACTS.md (Pemasukan 0026)
 * + SSoT v2.4 (pengecualian pengakuan Penjualan Tunai + caption stok).
 */
import { z } from "zod";

import { CHIP_QUICK, tanggalPengeluaranIso } from "./pengeluaran.js";

export type KategoriPemasukan = {
  /** Kode dikirim ke RPC `catat_pemasukan` (p_kategori) — null untuk pemilih. */
  kode: "PENJUALAN_TUNAI" | "PELUNASAN_COD_DP" | "TAMBAH_MODAL" | "LAIN_LAIN";
  /** Mikrocopy desain eksak (code.html f6f855fa). */
  label: string;
  /** Kejadian jurnal — null bila jalur pemilih pelunasan. */
  kejadian: "T13" | "T14" | null;
  /** Akun kredit (COA 0026) — null bila jalur pemilih. */
  akun: "3-3010" | "4-4010" | "4-4030" | null;
  /** true = chip membuka pemilih pesanan (ruling Q1.4), bukan RPC jurnal. */
  pemilih: boolean;
};

export const KATEGORI_PEMASUKAN = [
  { kode: "PENJUALAN_TUNAI", label: "Penjualan Tunai", kejadian: "T14", akun: "4-4010", pemilih: false },
  { kode: "PELUNASAN_COD_DP", label: "Pelunasan COD / DP", kejadian: null, akun: null, pemilih: true },
  { kode: "TAMBAH_MODAL", label: "Tambah Modal", kejadian: "T13", akun: "3-3010", pemilih: false },
  { kode: "LAIN_LAIN", label: "Lain-lain", kejadian: "T14", akun: "4-4030", pemilih: false },
] as const satisfies readonly KategoriPemasukan[];

export type KodeKategoriPemasukan = (typeof KATEGORI_PEMASUKAN)[number]["kode"];

/**
 * Sumber dana = nama COA (pola F2 G8d — tanpa karangan; desain "BCA Bisnis"/
 * "Kas Tunai" adalah instance data toko, COA = sumber). Kartu TANPA saldo
 * (dropped → 0027).
 */
export const SUMBER_PEMASUKAN = [
  { kode: "KAS", label: "Kas", akun: "1-1010" },
  { kode: "BANK", label: "Bank / e-wallet", akun: "1-1020" },
] as const;

export type KodeSumberPemasukan = (typeof SUMBER_PEMASUKAN)[number]["kode"];

/** Quick chips modal "+Rp50/100/250/500rb" (desain; reuse G8 — BIGINT murni). */
export const CHIP_QUICK_MASUK = CHIP_QUICK;

/**
 * Ruling Q1.1b (ACC 9 Des): penjualan tunai barang fisik tidak membuat
 * movement stok → caption jujur wajib tampil di form (koreksi manual M5).
 * SSoT v2.4 butir (3).
 */
export const CAPTION_STOK_TIDAK_TERPOTONG = "Stok tidak terpotong — sesuaikan via menu Stok";

const KODE_KATEGORI_JURNAL = KATEGORI_PEMASUKAN
  .filter((k) => !k.pemilih)
  .map((k) => k.kode) as ["PENJUALAN_TUNAI", "TAMBAH_MODAL", "LAIN_LAIN"];

const KODE_SUMBER = SUMBER_PEMASUKAN.map((s) => s.kode) as [
  KodeSumberPemasukan,
  ...KodeSumberPemasukan[],
];

/**
 * Validasi form klien — cermin whitelist RPC `catat_pemasukan` (0026).
 * Schema HANYA untuk jalur jurnal (3 kategori); jalur pemilih pelunasan
 * TIDAK lewat schema ini (record_payment existing). `jumlah` sudah bigint
 * (parse Rupiah HANYA via money.ts di UI). Keterangan: opsional, trim, ≤200.
 */
export const pemasukanFormSchema = z.object({
  kategori: z.enum(KODE_KATEGORI_JURNAL, { message: "Kategori pemasukan tidak dikenal." }),
  sumber: z.enum(KODE_SUMBER, { message: "Sumber dana tidak dikenal." }),
  jumlah: z.bigint().positive("Nominal pemasukan harus lebih dari 0."),
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid."),
  keterangan: z
    .string()
    .trim()
    .max(200, "Catatan maksimal 200 karakter.")
    .optional()
    .transform((nilai) => (nilai && nilai.length > 0 ? nilai : undefined)),
});

export type PemasukanForm = z.infer<typeof pemasukanFormSchema>;

/**
 * Aturan C3 (UTC vs tanggal WIB) — reuse `tanggalPengeluaranIso` (G8, tanpa
 * duplikasi): hari ini (WIB) → now(); tanggal lampau → 12:00 WIB.
 */
export const tanggalPemasukanIso = tanggalPengeluaranIso;
