import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";
import type { LanggananRingkas, StatusLangganan } from "@/lib/langganan";

export type AdminPelanggan = {
  business_id: string;
  nama: string;
  jenis: string;
  langganan_status: StatusLangganan | null;
  langganan_berakhir: string | null;
};

export function useIsAppAdmin() {
  return useQuery({
    queryKey: ["is-app-admin"],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await supabase.rpc("is_app_admin");
      if (error) {
        throw error;
      }
      return Boolean(data);
    },
  });
}

export function useAdminPelanggan(enabled: boolean) {
  return useQuery({
    queryKey: ["admin-pelanggan"],
    enabled,
    queryFn: async (): Promise<AdminPelanggan[]> => {
      const { data, error } = await supabase.rpc("admin_daftar_pelanggan");
      if (error) {
        throw error;
      }
      return (data ?? []) as AdminPelanggan[];
    },
  });
}

export function useAktifkanLangganan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      businessId: string;
      status: "TRIAL" | "AKTIF";
      durasi: number;
      catatan?: string;
    }) => {
      const { data, error } = await supabase.rpc("admin_aktifkan_langganan", {
        p_business_id: input.businessId,
        p_status: input.status,
        p_durasi_hari: input.durasi,
        p_catatan: input.catatan,
      });
      if (error) {
        throw error;
      }
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-pelanggan"] });
      void queryClient.invalidateQueries({ queryKey: ["langganan-saya"] });
    },
  });
}

export function useLanggananSaya(businessId: string | null | undefined) {
  return useQuery({
    queryKey: ["langganan-saya", businessId],
    enabled: Boolean(businessId),
    queryFn: async (): Promise<LanggananRingkas | null> => {
      const { data, error } = await supabase
        .from("subscriptions")
        .select("status,berakhir,paket")
        .eq("business_id", businessId ?? "")
        .in("status", ["TRIAL", "AKTIF"])
        .order("berakhir", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) {
        throw error;
      }
      return (data as LanggananRingkas | null) ?? null;
    },
  });
}
