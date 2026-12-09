// Bukti transaksi 0028 — lampiran bukti jurnal kas keluar/masuk.
// Tanpa RPC dan tanpa endpoint Worker (ACC GATE PREP Q5): tabel
// `journal_bukti` + bucket privat `bukti-transaksi` via supabase-js dengan
// RLS owner; viewing = createSignedUrl client-side TTL 10 menit (N3, pola
// use-qris — re-fetch saat kedaluwarsa lewat staleTime < TTL).
// N1: path = {business_id}/{entry_id}/{uuid}.{ext} — nama asli dari user
// TIDAK pernah tersimpan. N2: hapus = delete object + delete baris; ganti =
// hapus-lama + upload-baru (unique entry_id menegakkan).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { pathBukti, validasiFileBukti } from "@gerailo/shared";

import { supabase } from "@/lib/supabase";

const BUCKET = "bukti-transaksi";
const TTL_DETIK = 10 * 60;

export type BuktiRow = {
  id: string;
  business_id: string;
  entry_id: string;
  bukti_path: string;
  dibuat_pada: string;
};

/** Pesan galat klien (eksak shared bukti.ts — bucket tetap menegakkan Q3b). */
export function validasiBerkasBukti(berkas: File): string | null {
  return validasiFileBukti(berkas.size, berkas.type).alasan;
}

/** Bukti per entri jurnal — untuk chip "Bukti terlampir" di Riwayat Kas. */
export function useBuktiByEntries(businessId: string | null, entryIds: string[]) {
  const kunci = entryIds.slice().sort().join(",");
  return useQuery({
    queryKey: ["journal-bukti", businessId, kunci],
    enabled: Boolean(businessId) && entryIds.length > 0,
    queryFn: async (): Promise<Map<string, BuktiRow>> => {
      const { data, error } = await supabase
        .from("journal_bukti")
        .select("id,business_id,entry_id,bukti_path,dibuat_pada")
        .in("entry_id", entryIds);

      if (error) {
        throw error;
      }

      const peta = new Map<string, BuktiRow>();
      for (const row of data as BuktiRow[]) {
        peta.set(row.entry_id, row);
      }
      return peta;
    },
  });
}

/** Signed URL TTL 10 mnt (N3) — staleTime 9 mnt = re-fetch sebelum kedaluwarsa. */
export function useUrlBukti(path: string | null) {
  return useQuery({
    queryKey: ["bukti-transaksi-url", path],
    enabled: Boolean(path),
    staleTime: 9 * 60_000,
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(path as string, TTL_DETIK);

      if (error || !data?.signedUrl) {
        return null;
      }

      return data.signedUrl;
    },
  });
}

/**
 * Lampir bukti SETELAH entri tersimpan: upload storage → insert baris.
 * Alur dua-fase (ACC GATE PREP): gagal di sini = pesan jujur, entry tetap sah.
 */
export function useLampirBukti() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      businessId,
      entryId,
      berkas,
    }: {
      businessId: string;
      entryId: string;
      berkas: File;
    }) => {
      const pesan = validasiBerkasBukti(berkas);
      if (pesan) {
        throw new Error(pesan);
      }

      const path = pathBukti(businessId, entryId, berkas.type);
      const { error: unggahError } = await supabase.storage
        .from(BUCKET)
        .upload(path, berkas, { contentType: berkas.type, upsert: false });

      if (unggahError) {
        throw new Error("Pengeluaran tersimpan, tetapi bukti gagal diunggah. Coba lagi nanti.");
      }

      const { error: simpanError } = await supabase
        .from("journal_bukti")
        .insert({ business_id: businessId, entry_id: entryId, bukti_path: path });

      if (simpanError) {
        await supabase.storage.from(BUCKET).remove([path]);
        if (`${simpanError.code ?? ""}`.startsWith("23505")) {
          throw new Error("Entri ini sudah punya bukti. Muat ulang halaman.");
        }
        throw new Error("Pengeluaran tersimpan, tetapi bukti gagal dilampirkan.");
      }

      return { entryId };
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["journal-bukti"] });
    },
  });
}

/** N2 — hapus bukti: delete object + delete baris (owner-only via RLS). */
export function useHapusBukti() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (bukti: BuktiRow) => {
      const { error } = await supabase
        .from("journal_bukti")
        .delete()
        .eq("id", bukti.id);

      if (error) {
        throw error;
      }

      await supabase.storage.from(BUCKET).remove([bukti.bukti_path]);
      return { entryId: bukti.entry_id };
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["journal-bukti"] });
    },
  });
}
