import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";

export function useBusinesses(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ["businesses"],
    enabled: options.enabled ?? true,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("businesses")
        .select("id,nama,jenis,metode_bayar,onboarding_selesai,onboarding_step")
        .order("created_at", { ascending: true });

      if (error) {
        throw error;
      }

      return data;
    },
  });
}
