// Hook Pengaturan identitas toko (M8 Task 10) — akses via supabase-js dengan
// RLS owner (pola API-CONTRACTS §C, TANPA RPC baru); tabel 0017 (profil toko).
// 0018 = payment_reports (bukan di hook ini). Slice A menambah logo_path &
// deskripsi_singkat (0020) — key ["store-profile", businessId] tunggal.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";

export type ProfilToko = {
  business_id: string;
  nama_toko: string;
  kontak: string | null;
  alamat_singkat: string | null;
  logo_path: string | null;
  deskripsi_singkat: string | null;
  /** M9 Fase 1 — identitas katalog publik. */
  slug: string | null;
  katalog_aktif: boolean;
};

export type RekeningToko = {
  id: string;
  bank: string;
  nomor_rekening: string;
  atas_nama: string;
  aktif: boolean;
};

export function useProfilToko() {
  const { business } = usePrimaryBusiness();
  const businessId = business?.id ?? null;

  return useQuery({
    queryKey: ["store-profile", businessId],
    enabled: Boolean(businessId),
    queryFn: async (): Promise<{
      profil: ProfilToko | null;
      rekening: RekeningToko[];
    }> => {
      const [profilRes, rekeningRes] = await Promise.all([
        supabase
          .from("store_profiles")
          .select("business_id,nama_toko,kontak,alamat_singkat,logo_path,deskripsi_singkat,slug,katalog_aktif")
          .eq("business_id", businessId!)
          .maybeSingle(),
        supabase
          .from("bank_accounts")
          .select("id,bank,nomor_rekening,atas_nama,aktif")
          .eq("business_id", businessId!)
          .order("created_at"),
      ]);

      if (profilRes.error) {
        throw profilRes.error;
      }

      if (rekeningRes.error) {
        throw rekeningRes.error;
      }

      return {
        profil: (profilRes.data ?? null) as ProfilToko | null,
        rekening: (rekeningRes.data ?? []) as RekeningToko[],
      };
    },
  });
}

function kunciQuery(businessId: string | null) {
  return ["store-profile", businessId];
}

/** Upsert profil toko (RLS owner). */
export function useSimpanProfilToko() {
  const { business } = usePrimaryBusiness();
  const businessId = business?.id ?? null;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { nama_toko: string; kontak: string | null; alamat_singkat: string | null }) => {
      const { error } = await supabase
        .from("store_profiles")
        .upsert(
          {
            business_id: businessId!,
            nama_toko: input.nama_toko,
            kontak: input.kontak,
            alamat_singkat: input.alamat_singkat,
          },
          { onConflict: "business_id" },
        );

      if (error) {
        throw error;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kunciQuery(businessId) });
    },
  });
}

/** Tambah rekening baru (RLS owner, INSERT langsung — pola §C produk). */
export function useTambahRekening() {
  const { business } = usePrimaryBusiness();
  const businessId = business?.id ?? null;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      bank: string;
      nomor_rekening: string;
      atas_nama: string;
    }) => {
      const { error } = await supabase.from("bank_accounts").insert({
        business_id: businessId!,
        bank: input.bank,
        nomor_rekening: input.nomor_rekening,
        atas_nama: input.atas_nama,
        aktif: true,
      });

      if (error) {
        throw error;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kunciQuery(businessId) });
    },
  });
}

/** Nonaktifkan/aktifkan rekening (aktif=false, bukan hapus — riwayat aman). */
export function useToggleRekening() {
  const { business } = usePrimaryBusiness();
  const businessId = business?.id ?? null;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { id: string; aktif: boolean }) => {
      const { error } = await supabase
        .from("bank_accounts")
        .update({ aktif: input.aktif })
        .eq("id", input.id);

      if (error) {
        throw error;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kunciQuery(businessId) });
    },
  });
}
