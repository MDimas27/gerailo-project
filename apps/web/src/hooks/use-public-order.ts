// Hook halaman pembeli publik (M8): fetch Worker TANPA JWT via TanStack Query.
// 404 = tautan salah/rotasi (bukan error); retry dimatikan agar cepat keputusan.
import { useQuery } from "@tanstack/react-query";

import type { BuyerOrderStatus } from "@gerailo/shared";

import { workerBaseUrl } from "@/lib/worker-url.js";

const workerUrl = workerBaseUrl;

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
  /** P1: ada laporan bayar buyer yang masih DILAPORKAN (menunggu seller). */
  laporan_pending?: boolean;
};

export async function kirimLaporanPembayaran(
  token: string,
  jumlah: string,
  catatan: string,
): Promise<{ id: string; status: string }> {
  const respons = await fetch(
    `${workerUrl}/api/public/order/${encodeURIComponent(token)}/payment-report`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jumlah, catatan }),
    },
  );

  const json = (await respons.json()) as { error?: string; status?: string };

  if (respons.status === 404) {
    throw new Error("PESANAN_TIDAK_DITEMUKAN");
  }

  if (respons.status === 429) {
    throw new Error("TERLALU_SERING");
  }

  if (!respons.ok || json.error) {
    throw new Error(json.error ?? "LAPOR_GAGAL");
  }

  return { id: "", status: json.status ?? "DILAPORKAN" };
}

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

/**
 * QRIS seller (E1): Worker hanya mengembalikan signed URL bila QR aktif.
 * 404 = tidak ada/nonaktif → null (blok QR disembunyikan, halaman tetap jalan).
 * TTL URL 10 menit; staleTime < TTL agar halaman yang lama terbuka me-refresh
 * URL sebelum kedaluwarsa (N2).
 */
export function useQrisPublik(token: string) {
  return useQuery({
    queryKey: ["public-qris", token],
    queryFn: async (): Promise<string | null> => {
      const respons = await fetch(
        `${workerUrl}/api/public/order/${encodeURIComponent(token)}/qris`,
        { headers: { Accept: "application/json" }, cache: "no-store" },
      );

      if (respons.status === 404) {
        return null;
      }

      if (!respons.ok) {
        return null;
      }

      const data = (await respons.json()) as { url?: string };
      return data.url ?? null;
    },
    enabled: /^[0-9a-f]{32}$/.test(token),
    retry: false,
    staleTime: 9 * 60_000,
    refetchOnWindowFocus: true,
  });
}
