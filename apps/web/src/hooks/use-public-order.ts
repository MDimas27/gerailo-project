// Hook halaman pembeli publik (M8): fetch Worker TANPA JWT via TanStack Query.
// 404 = tautan salah/rotasi (bukan error); retry dimatikan agar cepat keputusan.
import { useQuery } from "@tanstack/react-query";

import type { BuyerOrderStatus } from "@gerailo/shared";

const workerUrl = import.meta.env.VITE_WORKER_URL?.replace(/\/$/, "") ?? "";

export type PublicOrderItem = {
  nama: string;
  qty: number;
  // BIGINT di dalam jsonb PostgREST = number JSON; kolom int8 = string.
  harga_satuan: string | number;
};

export type PublicOrderRekening = {
  bank: string;
  nomor_rekening: string;
  atas_nama: string;
};

/** Payload RPC `get_public_order` — HANYA kolom aman (masking di server). */
export type PublicOrder = {
  nomor: string;
  status: BuyerOrderStatus;
  created_at?: string;
  metode_bayar?: string[];
  ongkir?: string | number;
  total?: string | number;
  dp_dibayar?: string | number;
  sisa?: string | number;
  due_date?: string | null;
  kurir_nama?: string | null;
  nomor_resi?: string | null;
  nama_toko?: string;
  kontak?: string | null;
  telepon_masked?: string | null;
  items?: PublicOrderItem[];
  rekening?: PublicOrderRekening[];
};

export function usePublicOrder(token: string) {
  return useQuery({
    queryKey: ["public-order", token],
    queryFn: async (): Promise<PublicOrder | null> => {
      const respons = await fetch(
        `${workerUrl}/api/public/order/${encodeURIComponent(token)}`,
        { headers: { Accept: "application/json" } },
      );

      if (respons.status === 404) {
        return null;
      }

      if (!respons.ok) {
        throw new Error("GAGAL_MEMUAT");
      }

      return (await respons.json()) as PublicOrder;
    },
    enabled: /^[0-9a-f]{32}$/.test(token),
    retry: false,
  });
}
