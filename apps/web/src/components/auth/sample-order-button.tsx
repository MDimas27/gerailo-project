import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Sparkles, Trash2 } from "lucide-react";

import { supabase } from "@/lib/supabase";

// M1 Extended E8 — tombol "Muat Contoh Order untuk Belajar" (ACC C4):
// create_sample_order() → order DRAFT SAMPLE-001 tanpa jurnal; hapus hanya DRAFT sample.
// Pesan sukses = state React (bukan textContent=, pelajaran #123).
export function SampleOrderButton({ sampleId }: { sampleId: string | null }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);

  const muat = async () => {
    setBusy(true);
    setPesan(null);
    const { error } = await supabase.rpc("create_sample_order");
    if (error) {
      setPesan("Gagal memuat contoh order. Coba lagi.");
    } else {
      setPesan("Contoh order berhasil dimuat. Lihat di menu Pesanan.");
      try {
        await queryClient.invalidateQueries({ queryKey: ["orders"] });
      } catch {
        // abaikan
      }
    }
    setBusy(false);
  };

  const hapus = async () => {
    if (!sampleId) return;
    setBusy(true);
    setPesan(null);
    const { error } = await supabase.rpc("hapus_sample_order", { p_order_id: sampleId });
    if (error) {
      setPesan("Gagal menghapus contoh order. Coba lagi.");
    } else {
      setPesan("Contoh order dihapus.");
      try {
        await queryClient.invalidateQueries({ queryKey: ["orders"] });
      } catch {
        // abaikan
      }
    }
    setBusy(false);
  };

  return (
    <div className="space-y-2">
      {sampleId ? (
        <button
          type="button"
          data-m1="hapus-contoh"
          disabled={busy}
          onClick={() => void hapus()}
          className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-surface border border-border text-text-secondary text-xs font-bold disabled:opacity-60"
        >
          <Trash2 className="h-4 w-4" aria-hidden data-icon="delete" />
          <span>Hapus Contoh Order</span>
        </button>
      ) : (
        <button
          type="button"
          data-m1="muat-contoh"
          disabled={busy}
          onClick={() => void muat()}
          className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-secondary-container text-primary text-xs font-bold disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" aria-hidden data-icon="auto_awesome" />
          <span>Muat Contoh Order untuk Belajar</span>
        </button>
      )}
      {pesan ? (
        <p role="status" className="text-[11px] text-text-secondary">
          {pesan}
        </p>
      ) : null}
    </div>
  );
}
