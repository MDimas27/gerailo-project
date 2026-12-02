// Daftar foto produk katalog (M9 Fase 1) — maks 3 (CHECK 0002:31), kompres webp
// sisi klien, bucket publik `katalog-media` prefix {business_id}/produk/ (policy
// owner 0020). Path saja yang disimpan di products.foto_paths (binding Slice A).
import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";

import { BUCKET_GAMBAR, urlGambarPublik } from "@/lib/katalog-media";
import { kompresiGambarKeWebp, tipeUkuranValid } from "@/lib/kompresi-gambar";
import { supabase } from "@/lib/supabase";

type Props = {
  businessId: string;
  paths: string[];
  onChange: (paths: string[]) => void;
};

export function DaftarFotoProduk({ businessId, paths, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const slotKosong = 3 - paths.length;

  const unggah = async (berkas?: File) => {
    if (!berkas) {
      return;
    }

    if (!tipeUkuranValid(berkas)) {
      setGalat("Format harus JPG, PNG, atau WebP maksimal 1 MB.");
      return;
    }

    setSibuk(true);
    setGalat(null);

    try {
      const blob = await kompresiGambarKeWebp(berkas);
      const path = `${businessId}/produk/${crypto.randomUUID()}.webp`;

      const { error } = await supabase.storage
        .from(BUCKET_GAMBAR)
        .upload(path, blob, { contentType: "image/webp", upsert: false });

      if (error) {
        throw error;
      }

      onChange([...paths, path]);
    } catch {
      setGalat("Foto gagal diunggah. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  };

  const hapus = async (path: string) => {
    setSibuk(true);
    setGalat(null);

    try {
      // Objek Storage dihapus best-effort; path produk tetap harus hilang.
      await supabase.storage.from(BUCKET_GAMBAR).remove([path]);
    } catch {
      // best-effort
    }

    onChange(paths.filter((satu) => satu !== path));
    setSibuk(false);
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted">
        Maksimal 3 foto. Foto pertama tampil di katalog publik.
      </p>
      <div className="grid grid-cols-3 gap-2">
        {paths.map((path) => (
          <div
            className="relative aspect-square overflow-hidden rounded-lg border border-border bg-surface-container"
            key={path}
          >
            <img
              alt="Foto produk"
              className="h-full w-full object-cover"
              src={urlGambarPublik(path)}
            />
            <button
              aria-label="Hapus foto"
              className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-surface/90 text-danger shadow-sm"
              disabled={sibuk}
              onClick={() => void hapus(path)}
              type="button"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        ))}

        {slotKosong > 0 ? (
          <button
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border bg-surface text-xs font-medium text-muted disabled:opacity-60"
            disabled={sibuk}
            onClick={() => inputRef.current?.click()}
            type="button"
          >
            <ImagePlus className="h-5 w-5" aria-hidden />
            {sibuk ? "Mengunggah…" : "Tambah foto"}
          </button>
        ) : null}
      </div>
      <input
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => {
          void unggah(event.target.files?.[0]);
          event.target.value = "";
        }}
        ref={inputRef}
        type="file"
      />
      {galat ? (
        <p className="text-xs font-medium text-danger" role="alert">
          {galat}
        </p>
      ) : null}
    </div>
  );
}
