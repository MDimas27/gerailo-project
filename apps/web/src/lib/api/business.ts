import { supabase } from "@/lib/supabase";

export type BuatUsahaInput = {
  nama: string;
  jenis: string;
  metodeBayar?: "TRANSFER" | "COD" | "QRIS" | "LAINNYA";
};

/** Wrapper RPC create_business (0033): p_jenis divalidasi whitelist di server. */
export async function buatUsaha(input: BuatUsahaInput): Promise<string> {
  const { data, error } = await supabase.rpc("create_business", {
    p_nama: input.nama,
    p_jenis: input.jenis,
    p_metode_bayar: input.metodeBayar ?? "TRANSFER",
  });

  if (error) throw error;
  if (!data || typeof data !== "string") {
    throw new Error("GAGAL_MEMBUAT_USAHA");
  }
  return data;
}
