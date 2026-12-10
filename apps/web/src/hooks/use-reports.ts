import { useQuery } from "@tanstack/react-query";

import {
  nilaiPersediaan,
  parseRupiah,
  type PnlBulan,
} from "@gerailo/shared";

import { parseSaldo } from "@gerailo/shared";
import { supabase } from "@/lib/supabase";
import { jumlahPendapatanHariIni, rentangHariWib } from "@/lib/beranda";

export function bulanBerjalan(): string {
  const sekarang = new Date();
  return `${sekarang.getFullYear()}-${String(sekarang.getMonth() + 1).padStart(2, "0")}`;
}

export type PnlBulanRow = PnlBulan & { bulan: string };

type RawPnl = {
  business_id: string;
  bulan: string;
  pendapatan: string | number;
  hpp: string | number;
  beban: string | number;
  laba_kotor: string | number;
};

export type RekapHarianRow = {
  tanggal: string;
  pendapatan: bigint;
  hpp: bigint;
  laba_kotor: bigint;
  kas_masuk: bigint;
  piutang: bigint;
  uang_muka: bigint;
  beban: bigint;
};

export type ArusKasRow = {
  tanggal: string;
  akun_kode: string;
  akun_nama: string;
  masuk: bigint;
  keluar: bigint;
};

export type PiutangUmpRow = {
  order_id: string;
  nomor: string;
  status: string;
  customer_nama: string | null;
  customer_telepon: string | null;
  total: bigint;
  piutang: bigint;
  uang_muka: bigint;
  created_at: string;
};

export type PersediaanBarisUi = {
  product_id: string;
  nama: string;
  saldo: bigint;
  hpp_rata_rata: bigint;
};

export function usePnlBulan(businessId: string | null | undefined) {
  return useQuery({
    queryKey: ["pnl-bulan", businessId],
    enabled: Boolean(businessId),
    queryFn: async (): Promise<PnlBulanRow[]> => {
      if (!businessId) {
        return [];
      }

      const { data, error } = await supabase
        .from("v_pnl_bulan")
        .select("business_id,bulan,pendapatan,hpp,beban,laba_kotor")
        .eq("business_id", businessId)
        .order("bulan", { ascending: false });

      if (error) {
        throw error;
      }

      return ((data ?? []) as unknown as RawPnl[]).map((row) => ({
        bulan: row.bulan,
        pendapatan: parseRupiah(row.pendapatan ?? "0"),
        hpp: parseRupiah(row.hpp ?? "0"),
        beban: parseRupiah(row.beban ?? "0"),
        laba_kotor: parseRupiah(row.laba_kotor ?? "0"),
      }));
    },
  });
}

export function useRekapHarian(businessId: string | null | undefined) {  return useQuery({
    queryKey: ["rekap-harian", businessId],
    enabled: Boolean(businessId),
    queryFn: async (): Promise<RekapHarianRow[]> => {
      if (!businessId) {
        return [];
      }

      const { data, error } = await supabase
        .from("v_rekap_harian")
        .select(
          "business_id,tanggal,pendapatan,hpp,laba_kotor,kas_masuk,piutang,uang_muka,beban",
        )
        .eq("business_id", businessId)
        .order("tanggal", { ascending: false });

      if (error) {
        throw error;
      }

      return ((data ?? []) as unknown as Record<string, string | number | null>[])
        .map((row) => ({
          tanggal: String(row.tanggal ?? ""),
          pendapatan: parseRupiah(row.pendapatan ?? "0"),
          hpp: parseRupiah(row.hpp ?? "0"),
          laba_kotor: parseRupiah(row.laba_kotor ?? "0"),
          kas_masuk: parseRupiah(row.kas_masuk ?? "0"),
          piutang: parseRupiah(row.piutang ?? "0"),
          uang_muka: parseRupiah(row.uang_muka ?? "0"),
          beban: parseRupiah(row.beban ?? "0"),
        }));
    },
  });
}

/**
 * Pendapatan HARI INI menurut batas tanggal WIB (bukan UTC).
 * Rumus akun identik `v_rekap_harian` (4-4010/4-4020, kredit − debit; reversi negatif).
 * Catatan: view rekap mengelompokkan tanggal UTC; query ini memakai rentang WIB eksak
 * tanpa migrasi (keputusan PLAN G2 §3; perbaikan view = backlog forward-only).
 */
export function usePendapatanHariIni(businessId: string | null | undefined) {
  return useQuery({
    queryKey: ["pendapatan-hari-ini", businessId],
    enabled: Boolean(businessId),
    queryFn: async (): Promise<bigint> => {
      if (!businessId) {
        return 0n;
      }

      const { mulai, selesai } = rentangHariWib(new Date());

      const akunRes = await supabase
        .from("accounts")
        .select("id,kode")
        .eq("business_id", businessId)
        .in("kode", ["4-4010", "4-4020"]);

      if (akunRes.error) {
        throw akunRes.error;
      }

      const akun = (akunRes.data ?? []) as { id: string; kode: string }[];
      if (akun.length === 0) {
        return 0n;
      }

      const kodeById = new Map(akun.map((satu) => [satu.id, satu.kode]));
      const jlRes = await supabase
        .from("journal_lines")
        .select("account_id,debit,kredit")
        .eq("business_id", businessId)
        .in(
          "account_id",
          akun.map((satu) => satu.id),
        )
        .gte("tanggal", mulai.toISOString())
        .lt("tanggal", selesai.toISOString());

      if (jlRes.error) {
        throw jlRes.error;
      }

      const baris = (
        (jlRes.data ?? []) as { account_id: string; debit: string | number; kredit: string | number }[]
      ).map((row) => ({
        akun_kode: kodeById.get(row.account_id) ?? "",
        debit: parseRupiah(row.debit ?? "0"),
        kredit: parseRupiah(row.kredit ?? "0"),
      }));

      return jumlahPendapatanHariIni(baris);
    },
  });
}

export function useArusKas(businessId: string | null | undefined) {
  return useQuery({
    queryKey: ["arus-kas", businessId],
    enabled: Boolean(businessId),
    queryFn: async (): Promise<ArusKasRow[]> => {
      if (!businessId) {
        return [];
      }

      const { data, error } = await supabase
        .from("v_arus_kas")
        .select("business_id,tanggal,akun_kode,akun_nama,masuk,keluar")
        .eq("business_id", businessId)
        .order("tanggal", { ascending: false });

      if (error) {
        throw error;
      }

      return ((data ?? []) as unknown as Record<string, string | number | null>[])
        .map((row) => ({
          tanggal: String(row.tanggal ?? ""),
          akun_kode: String(row.akun_kode ?? ""),
          akun_nama: String(row.akun_nama ?? ""),
          masuk: parseRupiah(row.masuk ?? "0"),
          keluar: parseRupiah(row.keluar ?? "0"),
        }));
    },
  });
}

/** Baris Riwayat Kas Terbaru (G8b/G8c) — read-only journal_lines kas/bank (1-1010/1-1020). */
export type RiwayatKasRow = {
  id: string;
  /** 0028: id entri jurnal — kunci chip "Bukti terlampir". */
  entryId: string;
  tanggal: string;
  arah: "masuk" | "keluar";
  jumlah: bigint;
  akunNama: string;
  kejadian: string;
  orderNomor: string | null;
  reversiDariId: string | null;
  /** 0025: catatan pengeluaran (journal_entries.keterangan). */
  keterangan: string | null;
  /** 0026 (N2): kode akun lawan (counterpart) — membedakan kategori T13/T14. */
  akunLawanKode: string | null;
  /** 0029: id order bila ber-order — tombol "Lihat pesanan" di bottom-sheet. */
  orderId: string | null;
};

export type KasRentang = { mulai: string; selesai: string };

export type KasRentangRingkas = {
  masuk: bigint;
  keluar: bigint;
  nMasuk: number;
  nKeluar: number;
};

type RawRiwayatKas = {
  id: string;
  entry_id: string;
  tanggal: string;
  debit: string | number | null;
  kredit: string | number | null;
  accounts?: { kode: string; nama: string } | null;
  journal_entries?: {
    kejadian: string;
    reversi_dari_id: string | null;
    keterangan: string | null;
    order_id: string | null;
    orders?: { nomor: string } | null;
  } | null;
};

/**
 * G8c — kartu Uang Masuk/Keluar: Σ `journal_lines` kas/bank dalam RENTANG WIB
 * EKSAK (dihitung klien; bukan `v_arus_kas` yang berbasis tanggal UTC —
 * jebakan #92/#94). Formula yang SAMA dideklarasikan di smoke (CEK7).
 */
export function useKasRentangWib(
  businessId: string | null | undefined,
  rentang: KasRentang,
) {
  return useQuery({
    queryKey: ["kas-rentang", businessId, rentang.mulai, rentang.selesai],
    enabled: Boolean(businessId && rentang.mulai && rentang.selesai),
    queryFn: async (): Promise<KasRentangRingkas> => {
      if (!businessId) {
        return { masuk: 0n, keluar: 0n, nMasuk: 0, nKeluar: 0 };
      }

      const { data, error } = await supabase
        .from("journal_lines")
        .select("debit,kredit,accounts(kode)")
        .eq("business_id", businessId)
        .in("accounts.kode", ["1-1010", "1-1020"])
        .gte("tanggal", rentang.mulai)
        .lt("tanggal", rentang.selesai);

      if (error) {
        throw error;
      }

      let masuk = 0n;
      let keluar = 0n;
      let nMasuk = 0;
      let nKeluar = 0;
      for (const row of (data ?? []) as unknown as RawRiwayatKas[]) {
        const kode = row.accounts?.kode ?? "";
        if (kode !== "1-1010" && kode !== "1-1020") {
          continue;
        }
        const debit = parseRupiah(row.debit ?? "0");
        const kredit = parseRupiah(row.kredit ?? "0");
        if (debit > kredit) {
          masuk += debit - kredit;
          nMasuk += 1;
        } else if (kredit > debit) {
          keluar += kredit - debit;
          nKeluar += 1;
        }
      }

      return { masuk, keluar, nMasuk, nKeluar };
    },
  });
}

/**
 * 5 transaksi kas/bank terbaru DALAM RENTANG WIB (G8c — ikut chips periode).
 * Filter `accounts!inner` + `in` menyaring baris kas/bank di server; fallback
 * filter klien menjaga bila embedded filter tidak diterapkan PostgREST.
 */
export function useRiwayatKas(
  businessId: string | null | undefined,
  rentang: KasRentang,
) {
  return useQuery({
    queryKey: ["riwayat-kas", businessId, rentang.mulai, rentang.selesai],
    enabled: Boolean(businessId && rentang.mulai && rentang.selesai),
    queryFn: async (): Promise<RiwayatKasRow[]> => {
      if (!businessId) {
        return [];
      }

      const { data, error } = await supabase
        .from("journal_lines")
        .select(
          "id,entry_id,tanggal,debit,kredit,accounts(kode,nama),journal_entries(kejadian,reversi_dari_id,keterangan,order_id,orders(nomor))",
        )
        .eq("business_id", businessId)
        .in("accounts.kode", ["1-1010", "1-1020"])
        .gte("tanggal", rentang.mulai)
        .lt("tanggal", rentang.selesai)
        .order("tanggal", { ascending: false })
        .limit(20);

      if (error) {
        throw error;
      }

      const semuanya = (data ?? []) as unknown as RawRiwayatKas[];
      const terpilih = semuanya
        .filter((row) => {
          const kode = row.accounts?.kode ?? "";
          return kode === "1-1010" || kode === "1-1020";
        })
        .slice(0, 5);

      // 0026 (N2): akun lawan (counterpart) tiap entri — read-only; bila
      // fetch kedua gagal, fallback tetap jalan (akunLawanKode null).
      const entryIds = terpilih.map((row) => row.entry_id);
      const lawanById = new Map<string, string>();
      if (entryIds.length > 0) {
        const lawanRes = await supabase
          .from("journal_lines")
          .select("entry_id,accounts(kode)")
          .eq("business_id", businessId)
          .in("entry_id", entryIds);
        if (!lawanRes.error) {
          for (const baris of (lawanRes.data ?? []) as unknown as {
            entry_id: string;
            accounts?: { kode: string } | null;
          }[]) {
            const kode = baris.accounts?.kode ?? "";
            if (kode && kode !== "1-1010" && kode !== "1-1020") {
              lawanById.set(baris.entry_id, kode);
            }
          }
        }
      }

      return terpilih
        .map((row) => {
          const debit = parseRupiah(row.debit ?? "0");
          const kredit = parseRupiah(row.kredit ?? "0");
          return {
            id: row.id,
            entryId: row.entry_id,
            tanggal: row.tanggal,
            arah: debit > kredit ? ("masuk" as const) : ("keluar" as const),
            jumlah: debit > kredit ? debit : kredit,
            akunNama: row.accounts?.nama ?? "",
            kejadian: row.journal_entries?.kejadian ?? "",
            orderNomor: row.journal_entries?.orders?.nomor ?? null,
            orderId: row.journal_entries?.order_id ?? null,
            reversiDariId: row.journal_entries?.reversi_dari_id ?? null,
            keterangan: row.journal_entries?.keterangan ?? null,
            akunLawanKode: lawanById.get(row.entry_id) ?? null,
          };
        });
    },
  });
}

/** Jumlah transaksi kas/bank bulan berjalan (sub-label kartu Inflow/Outflow). */
export function useSaldoAkun(businessId: string | null | undefined) {
  return useQuery({
    queryKey: ["saldo-akun", businessId],
    enabled: Boolean(businessId),
    queryFn: async (): Promise<SaldoAkunRow[]> => {
      if (!businessId) {
        return [];
      }

      const { data, error } = await supabase
        .from("v_saldo_akun")
        .select("akun_kode,akun_nama,saldo")
        .eq("business_id", businessId)
        .order("akun_kode");

      if (error) {
        throw error;
      }

      return ((data ?? []) as unknown as Record<string, string | number | null>[])
        .map((row) => ({
          akun_kode: String(row.akun_kode ?? ""),
          akun_nama: String(row.akun_nama ?? ""),
          // N1: saldo bisa negatif — parseSaldo negatif aman (tanpa lempar).
          saldo: parseSaldo(row.saldo == null ? "0" : String(row.saldo)),
        }));
    },
  });
}

export type SaldoAkunRow = {
  akun_kode: string;
  akun_nama: string;
  saldo: bigint;
};

export function usePiutangUmp(businessId: string | null | undefined) {
  return useQuery({
    queryKey: ["piutang-ump", businessId],
    enabled: Boolean(businessId),
    queryFn: async (): Promise<PiutangUmpRow[]> => {
      if (!businessId) {
        return [];
      }

      const { data, error } = await supabase
        .from("v_piutang_ump")
        .select(
          "business_id,order_id,nomor,status,created_at,customer_nama,customer_telepon,total,piutang,uang_muka",
        )
        .eq("business_id", businessId)
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      return ((data ?? []) as unknown as Record<string, string | number | null>[])
        .map((row) => ({
          order_id: String(row.order_id),
          nomor: String(row.nomor),
          status: String(row.status),
          customer_nama:
            row.customer_nama === null ? null : String(row.customer_nama),
          customer_telepon:
            row.customer_telepon === null
              ? null
              : String(row.customer_telepon),
          total: parseRupiah(row.total ?? "0"),
          piutang: parseRupiah(row.piutang ?? "0"),
          uang_muka: parseRupiah(row.uang_muka ?? "0"),
          created_at: String(row.created_at),
        }));
    },
  });
}

/** `orders.due_date` + `metode_bayar` untuk item Piutang 0029 (N2 — label
 * "Jatuh Tempo Hari Ini" + filter COD dari kolom nyata text[] — #24/#50). */
export function useDueDateOrders(
  businessId: string | null | undefined,
  orderIds: string[],
) {
  const kunci = [...orderIds].sort().join(",");
  return useQuery({
    queryKey: ["due-date-orders", businessId, kunci],
    enabled: Boolean(businessId && orderIds.length > 0),
    queryFn: async (): Promise<
      { id: string; due_date: string | null; metode_bayar: string[] }[]
    > => {
      if (!businessId || orderIds.length === 0) {
        return [];
      }

      const { data, error } = await supabase
        .from("orders")
        .select("id,due_date,metode_bayar")
        .eq("business_id", businessId)
        .in("id", orderIds);

      if (error) {
        throw error;
      }

      return (data ?? []) as unknown as {
        id: string;
        due_date: string | null;
        metode_bayar: string[];
      }[];
    },
  });
}

export function usePersediaan(businessId: string | null | undefined) {
  return useQuery({
    queryKey: ["persediaan", businessId],
    enabled: Boolean(businessId),
    queryFn: async () => {
      if (!businessId) {
        return { baris: [] as PersediaanBarisUi[], nilai: 0n, unitTanpaHarga: 0 };
      }

      const [produkRes, saldoRes] = await Promise.all([
        supabase
          .from("products")
          .select("id,nama,hpp_rata_rata")
          .eq("business_id", businessId)
          .eq("aktif", true)
          .order("nama"),
        supabase
          .from("v_stock_balance")
          .select("product_id,saldo")
          .eq("business_id", businessId),
      ]);

      if (produkRes.error) {
        throw produkRes.error;
      }

      if (saldoRes.error) {
        throw saldoRes.error;
      }

      const saldo = new Map(
        ((saldoRes.data ?? []) as { product_id: string; saldo: string | number }[]).map(
          (row) => [row.product_id, parseRupiah(row.saldo ?? "0")],
        ),
      );

      const baris: PersediaanBarisUi[] = (
        (produkRes.data ?? []) as { id: string; nama: string; hpp_rata_rata: string | number }[]
      ).map((produk) => ({
        product_id: produk.id,
        nama: produk.nama,
        saldo: saldo.get(produk.id) ?? 0n,
        hpp_rata_rata: parseRupiah(produk.hpp_rata_rata ?? "0"),
      }));

      const agregat = nilaiPersediaan(
        baris.map((row) => ({
          saldo: row.saldo,
          hpp_rata_rata: row.hpp_rata_rata,
        })),
      );

      return { baris, ...agregat };
    },
  });
}
