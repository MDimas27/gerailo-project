import { useQuery } from "@tanstack/react-query";

import { moneyAdd, parseRupiah } from "@gerailo/shared";

import { supabase } from "@/lib/supabase";

export type OrderStatus =
  | "DRAFT"
  | "DIKONFIRMASI"
  | "DP_DITERIMA"
  | "SIAP_DIKIRIM"
  | "DIKIRIM"
  | "SELESAI"
  | "BATAL";

export type OrderItem = {
  id: string;
  product_id: string;
  qty: number;
  harga_satuan: bigint;
  subtotal: bigint;
  /** Task 11 UI-STITCH-1: kolom dari join order_items→products (SELECT-only). */
  nama_produk: string | null;
  foto_paths: string[];
  /** Saldo stok dari view v_stock_balance (SELECT-only, ACC founder 6 Des). */
  saldo_stok: bigint | null;
};

export type OrderPayment = {
  id: string;
  jenis: string;
  jumlah: bigint;
  kanal: string;
  bukti_path: string | null;
  created_at: string;
};

export type OrderRecord = {
  id: string;
  nomor: string;
  share_token: string;
  status: OrderStatus;
  created_at: string;
  due_date: string | null;
  customer_id: string;
  nama_pelanggan: string;
  telepon_pelanggan: string;
  /** Task 11 UI-STITCH-1: dari kolom customers.alamat (tabel sudah di-query). */
  alamat_pelanggan: string | null;
  ongkir: bigint;
  dp: bigint;
  kurir_nama: string | null;
  nomor_resi: string | null;
  total: bigint;
  sudah_dibayar: bigint;
  metode_bayar: string | string[];
  items: OrderItem[];
  payments: OrderPayment[];
  /** P1: laporan bayar buyer yang masih DILAPORKAN. */
  laporan: OrderLaporan[];
  /** P1: turunan `laporan` — true bila ada laporan berstatus DILAPORKAN. */
  adaLaporanPending: boolean;
};

type RawOrder = {
  id: string;
  nomor: string;
  share_token: string;
  status: OrderStatus;
  created_at: string;
  due_date: string | null;
  customer_id: string;
  ongkir: string | number;
  dp: string | number;
  kurir_nama: string | null;
  nomor_resi: string | null;
  metode_bayar: string | string[];
};

type RawCustomer = {
  id: string;
  nama: string;
  telepon: string;
  alamat?: string | null;
};

type RawItem = {
  id: string;
  order_id: string;
  product_id: string;
  qty: number;
  harga_satuan: string | number;
  products?: { nama?: string | null; foto_paths?: string[] | null } | null;
};

type RawSaldo = {
  product_id: string;
  saldo: string | number;
};

type RawPayment = {
  id: string;
  order_id: string;
  jenis: string;
  jumlah: string | number;
  kanal: string;
  bukti_path: string | null;
  created_at: string;
};

type RawLaporan = {
  id: string;
  order_id: string;
  jumlah: string | number;
  catatan: string;
  tanggal: string;
  status: string;
};

export type OrderLaporan = {
  id: string;
  jumlah: bigint;
  catatan: string;
  tanggal: string;
  status: string;
};

function assemble(
  orders: RawOrder[],
  customers: RawCustomer[],
  items: RawItem[],
  payments: RawPayment[],
  laporan: RawLaporan[] = [],
  saldo: RawSaldo[] = [],
): OrderRecord[] {
  const customerMap = new Map(customers.map((customer) => [customer.id, customer]));
  const saldoMap = new Map(
    saldo.map((baris) => [baris.product_id, parseRupiah(baris.saldo)]),
  );

  return orders.map((order) => {
    const orderItems = items
      .filter((item) => item.order_id === order.id)
      .map((item) => {
        const harga_satuan = parseRupiah(item.harga_satuan);
        return {
          id: item.id,
          product_id: item.product_id,
          qty: item.qty,
          harga_satuan,
          subtotal: harga_satuan * BigInt(item.qty),
          nama_produk: item.products?.nama ?? null,
          foto_paths: item.products?.foto_paths ?? [],
          saldo_stok: saldoMap.get(item.product_id) ?? null,
        };
      });
    const orderPayments = payments
      .filter((payment) => payment.order_id === order.id)
      .map((payment) => ({
        id: payment.id,
        jenis: payment.jenis,
        jumlah: parseRupiah(payment.jumlah),
        kanal: payment.kanal,
        bukti_path: payment.bukti_path,
        created_at: payment.created_at,
      }));
    const ongkir = parseRupiah(order.ongkir);
    const customer = customerMap.get(order.customer_id);
    const laporanOrder = laporan
      .filter((satu) => satu.order_id === order.id)
      .map((satu) => ({
        id: satu.id,
        jumlah: parseRupiah(satu.jumlah),
        catatan: satu.catatan,
        tanggal: satu.tanggal,
        status: satu.status,
      }));

    return {
      id: order.id,
      nomor: order.nomor,
      share_token: order.share_token,
      status: order.status,
      created_at: order.created_at,
      due_date: order.due_date,
      customer_id: order.customer_id,
      nama_pelanggan: customer?.nama ?? "Pelanggan",
      telepon_pelanggan: customer?.telepon ?? "-",
      alamat_pelanggan: customer?.alamat ?? null,
      ongkir,
      dp: parseRupiah(order.dp),
      kurir_nama: order.kurir_nama,
      nomor_resi: order.nomor_resi,
      total: moneyAdd(ongkir, ...orderItems.map((item) => item.subtotal)),
      sudah_dibayar: moneyAdd(0n, ...orderPayments.map((payment) => payment.jumlah)),
      metode_bayar: order.metode_bayar,
      items: orderItems,
      payments: orderPayments,
      laporan: laporanOrder,
      adaLaporanPending: laporanOrder.some((satu) => satu.status === "DILAPORKAN"),
    };
  });
}

export function usePaymentProofUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ["payment-proof", path ?? null],
    enabled: Boolean(path),
    staleTime: 9 * 60 * 1000,
    queryFn: async () => {
      if (!path) {
        return null;
      }

      const { data, error } = await supabase.storage
        .from("bukti-pembayaran")
        .createSignedUrl(path, 10 * 60);

      if (error) {
        throw error;
      }

      return data.signedUrl;
    },
  });
}

type UseOrdersOptions = {
  status?: OrderStatus | "SEMUA";
  orderId?: string;
};

export function useOrders(
  businessId: string | null | undefined,
  options: UseOrdersOptions = {},
) {
  const { status = "SEMUA", orderId } = options;

  return useQuery({
    queryKey: ["orders", businessId, status, orderId ?? null],
    enabled: Boolean(businessId),
    queryFn: async (): Promise<OrderRecord[]> => {
      if (!businessId) {
        return [];
      }

      let orderQuery = supabase
        .from("orders")
        .select(
          "id,nomor,share_token,status,created_at,due_date,customer_id,ongkir,dp,metode_bayar,kurir_nama,nomor_resi",
        )
        .eq("business_id", businessId)
        .order("created_at", { ascending: false });

      if (status !== "SEMUA") {
        orderQuery = orderQuery.eq("status", status);
      }

      if (orderId) {
        orderQuery = orderQuery.eq("id", orderId);
      }

      const [
        ordersResult,
        customersResult,
        itemsResult,
        paymentsResult,
        laporanResult,
        saldoResult,
      ] = await Promise.all([
        orderQuery,
        supabase
          .from("customers")
          .select("id,nama,telepon,alamat")
          .eq("business_id", businessId),
        supabase
          .from("order_items")
          .select("id,order_id,product_id,qty,harga_satuan,products(nama,foto_paths)")
          .eq("business_id", businessId),
        supabase
          .from("payments")
          .select("id,order_id,jenis,jumlah,kanal,bukti_path,created_at")
          .eq("business_id", businessId),
        supabase
          .from("payment_reports")
          .select("id,order_id,jumlah,catatan,tanggal,status")
          .eq("business_id", businessId)
          .order("created_at", { ascending: false }),
        // Task 11 UI-STITCH-1: saldo stok seller-side (view existing M5,
        // SELECT-only, ACC founder 6 Des — untuk "Sisa stok" di detail order).
        supabase
          .from("v_stock_balance")
          .select("product_id,saldo")
          .eq("business_id", businessId),
      ]);

      if (ordersResult.error) {
        throw ordersResult.error;
      }
      if (customersResult.error) {
        throw customersResult.error;
      }
      if (itemsResult.error) {
        throw itemsResult.error;
      }
      if (paymentsResult.error) {
        throw paymentsResult.error;
      }
      if (laporanResult.error) {
        throw laporanResult.error;
      }
      if (saldoResult.error) {
        throw saldoResult.error;
      }

      return assemble(
        (ordersResult.data ?? []) as unknown as RawOrder[],
        (customersResult.data ?? []) as unknown as RawCustomer[],
        (itemsResult.data ?? []) as unknown as RawItem[],
        (paymentsResult.data ?? []) as unknown as RawPayment[],
        (laporanResult.data ?? []) as unknown as RawLaporan[],
        (saldoResult.data ?? []) as unknown as RawSaldo[],
      );
    },
  });
}
