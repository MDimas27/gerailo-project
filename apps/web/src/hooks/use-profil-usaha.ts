// Hook mutasi profil usaha (Slice A) — RLS owner, TANPA RPC (pola use-store-profile).
// Query tetap memakai key existing: `useBusinesses` (["businesses"]) dan `useProfilToko`
// (["store-profile", businessId]) — satu keluarga data, tanpa key duplikat (pembekuan #4).
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";
import { BUCKET_GAMBAR } from "@/lib/katalog-media";
import { kompresiGambarKeWebp } from "@/lib/kompresi-gambar";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";

function kunciProfil(businessId: string | null) {
  return ["store-profile", businessId];
}

/** UPDATE businesses (nama/jenis/metode_bayar) — grant kolom 0002 (P7). */
export function useSimpanProfilUsaha() {
  const { business } = usePrimaryBusiness();
  const businessId = business?.id ?? null;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { nama: string; jenis: string; metode_bayar: string }) => {
      if (!businessId) throw new Error("USAHA_TIDAK_DITEMUKAN");
      const { error } = await supabase
        .from("businesses")
        .update({
          nama: input.nama.trim(),
          jenis: input.jenis.trim(),
          metode_bayar: input.metode_bayar,
        })
        .eq("id", businessId);

      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["businesses"] }),
        queryClient.invalidateQueries({ queryKey: kunciProfil(businessId) }),
      ]);
    },
  });
}

/** UPDATE-only store_profiles.deskripsi_singkat (baris dijamin backfill 0020). */
export function useSimpanDeskripsiToko() {
  const { business } = usePrimaryBusiness();
  const businessId = business?.id ?? null;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (deskripsi: string) => {
      if (!businessId) throw new Error("USAHA_TIDAK_DITEMUKAN");
      const { error } = await supabase
        .from("store_profiles")
        .update({ deskripsi_singkat: deskripsi.trim() === "" ? null : deskripsi.trim() })
        .eq("business_id", businessId);

      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kunciProfil(businessId) });
    },
  });
}

async function pathLogoLama(businessId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("store_profiles")
    .select("logo_path")
    .eq("business_id", businessId)
    .maybeSingle();

  if (error) throw error;
  return data?.logo_path ?? null;
}

/** Kompres → unggah ke bucket publik → set logo_path (path saja). */
export function useUnggahLogo() {
  const { business } = usePrimaryBusiness();
  const businessId = business?.id ?? null;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (berkas: File) => {
      if (!businessId) throw new Error("USAHA_TIDAK_DITEMUKAN");
      const blob = await kompresiGambarKeWebp(berkas);
      const path = `${businessId}/${crypto.randomUUID()}.webp`;

      const unggah = await supabase.storage
        .from(BUCKET_GAMBAR)
        .upload(path, blob, { contentType: "image/webp", upsert: false });
      if (unggah.error) throw unggah.error;

      const lama = await pathLogoLama(businessId);

      const { error } = await supabase
        .from("store_profiles")
        .update({ logo_path: path })
        .eq("business_id", businessId);
      if (error) throw error;

      if (lama && lama !== path) {
        await supabase.storage.from(BUCKET_GAMBAR).remove([lama]);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kunciProfil(businessId) });
    },
  });
}

/** Hapus objek + null-kan kolom; gagal hapus objek tidak menggagalkan reset kolom. */
export function useHapusLogo() {  const { business } = usePrimaryBusiness();
  const businessId = business?.id ?? null;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!businessId) throw new Error("USAHA_TIDAK_DITEMUKAN");
      const lama = await pathLogoLama(businessId);

      const { error } = await supabase
        .from("store_profiles")
        .update({ logo_path: null })
        .eq("business_id", businessId);
      if (error) throw error;

      if (lama) {
        await supabase.storage.from(BUCKET_GAMBAR).remove([lama]);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kunciProfil(businessId) });
    },
  });
}

// M9 Fase 1 — identitas katalog publik: slug (CHECK 0017:21) + katalog_aktif.
// UPDATE-only (baris dijamin backfill 0020); unique slug dilaporkan ke UI.
export function useSimpanKatalogToko() {
  const { business } = usePrimaryBusiness();
  const businessId = business?.id ?? null;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { slug: string; katalog_aktif: boolean }) => {
      if (!businessId) throw new Error("USAHA_TIDAK_DITEMUKAN");
      const { error } = await supabase
        .from("store_profiles")
        .update({
          slug: input.slug.trim(),
          katalog_aktif: input.katalog_aktif,
        })
        .eq("business_id", businessId);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kunciProfil(businessId) });
    },
  });
}
