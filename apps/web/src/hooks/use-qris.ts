// QRIS seller (opsional) — upload/ganti/nonaktif/hapus di Pengaturan.
// Tanpa RPC tulis: tabel `payment_qris` + Storage bucket privat `qris-seller`
// via RLS owner (prefix business_id/...). Uang/jurnal tidak tersentuh.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePrimaryBusiness } from "@/hooks/use-primary-business";
import { supabase } from "@/lib/supabase";

const BUCKET = "qris-seller";
const MAKS_BYTE = 1_048_576; // 1 MB (sama dengan file_size_limit bucket)
const TIPE_DIIZINKAN = ["image/jpeg", "image/png"];

export type QrisRecord = {
  id: string;
  business_id: string;
  image_path: string;
  aktif: boolean;
};

export function validasiBerkasQris(berkas: File): string | null {
  if (!TIPE_DIIZINKAN.includes(berkas.type)) {
    return "Format harus JPG atau PNG.";
  }

  if (berkas.size > MAKS_BYTE) {
    return "Ukuran maksimal 1 MB.";
  }

  return null;
}

export function useQris() {
  const { business } = usePrimaryBusiness();
  const businessId = business?.id ?? null;

  return useQuery({
    queryKey: ["payment-qris", businessId],
    enabled: Boolean(businessId),
    queryFn: async (): Promise<QrisRecord | null> => {
      const { data, error } = await supabase
        .from("payment_qris")
        .select("id,business_id,image_path,aktif")
        .eq("business_id", businessId as string)
        .maybeSingle();

      if (error) {
        throw error;
      }

      return (data as QrisRecord | null) ?? null;
    },
  });
}

/** Signed URL 10 menit untuk pratinjau owner (pola bukti pembayaran M4). */
export function useUrlQris(path: string | null) {
  return useQuery({
    queryKey: ["payment-qris-url", path],
    enabled: Boolean(path),
    staleTime: 9 * 60_000,
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(path as string, 10 * 60);

      if (error || !data?.signedUrl) {
        return null;
      }

      return data.signedUrl;
    },
  });
}

function akhiran(berkas: File): string {
  return berkas.type === "image/png" ? "png" : "jpg";
}

export function useUnggahQris() {
  const { business } = usePrimaryBusiness();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      berkas,
      lama,
    }: {
      berkas: File;
      lama: QrisRecord | null;
    }) => {
      const pesan = validasiBerkasQris(berkas);

      if (pesan) {
        throw new Error(pesan);
      }

      const businessId = business?.id;

      if (!businessId) {
        throw new Error("Usaha belum termuat. Coba lagi.");
      }

      const path = `${businessId}/qris-${Date.now()}.${akhiran(berkas)}`;
      const { error: unggahError } = await supabase.storage
        .from(BUCKET)
        .upload(path, berkas, { contentType: berkas.type, upsert: false });

      if (unggahError) {
        throw new Error("Gagal mengunggah QRIS. Coba lagi.");
      }

      const { error: simpanError } = await supabase
        .from("payment_qris")
        .upsert(
          { business_id: businessId, image_path: path, aktif: true },
          { onConflict: "business_id" },
        );

      if (simpanError) {
        // Bersihkan objek yatim agar bucket tidak menyimpan file tanpa baris.
        await supabase.storage.from(BUCKET).remove([path]);
        throw new Error("Gagal menyimpan QRIS. Coba lagi.");
      }

      if (lama && lama.image_path !== path) {
        await supabase.storage.from(BUCKET).remove([lama.image_path]);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["payment-qris"] });
    },
  });
}

export function useToggleQris() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, aktif }: { id: string; aktif: boolean }) => {
      const { error } = await supabase
        .from("payment_qris")
        .update({ aktif })
        .eq("id", id);

      if (error) {
        throw error;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["payment-qris"] });
    },
  });
}

export function useHapusQris() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (qris: QrisRecord) => {
      const { error } = await supabase
        .from("payment_qris")
        .delete()
        .eq("id", qris.id);

      if (error) {
        throw error;
      }

      await supabase.storage.from(BUCKET).remove([qris.image_path]);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["payment-qris"] });
    },
  });
}
