import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { urlGambarPublik } from "@/lib/katalog-media";
import { tipeUkuranValid } from "@/lib/kompresi-gambar";

// Kartu upload gambar reusable (Slice A: logo toko; Slice B: foto produk 1–3).
// Parametrizable via `bucket` (pembekuan #5) — tidak hardcode store_profiles.
type Props = {
  judul: string;
  deskripsi?: string;
  bucket: string;
  path: string | null;
  altGambar: string;
  onUnggah: (berkas: File) => Promise<void>;
  onHapus: () => Promise<void>;
  galatEksternal?: string | null;
};

export function KartuUploadGambar({
  judul,
  deskripsi,
  bucket,
  path,
  altGambar,
  onUnggah,
  onHapus,
  galatEksternal,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);
  const [gagalMuat, setGagalMuat] = useState<string | null>(null);

  const pilih = async (berkas?: File) => {
    if (!berkas) return;

    // Lapis UI (lapis 2 = bucket native: mime + 1 MB).
    if (!tipeUkuranValid(berkas)) {
      setPesan("Format harus JPG, PNG, atau WebP maksimal 1 MB.");
      return;
    }

    setSibuk(true);
    setPesan(null);
    try {
      await onUnggah(berkas);
      setPesan("Logo tersimpan.");
    } catch (error) {
      setPesan(error instanceof Error ? error.message : "Gagal mengunggah gambar.");
    } finally {
      setSibuk(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const hapus = async () => {
    if (!window.confirm("Hapus logo toko?")) return;
    setSibuk(true);
    setPesan(null);
    try {
      await onHapus();
      setPesan("Logo dihapus.");
    } catch (error) {
      setPesan(error instanceof Error ? error.message : "Gagal menghapus gambar.");
    } finally {
      setSibuk(false);
    }
  };

  const galat = pesan ?? galatEksternal ?? null;

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-sm font-semibold text-ink">{judul}</p>
        {deskripsi ? <p className="mt-0.5 text-xs text-muted">{deskripsi}</p> : null}
      </div>

      <div className="flex items-center gap-3">
        {path && gagalMuat !== path ? (
          <img
            alt={altGambar}
            className="size-16 rounded-full border border-border object-cover"
            onError={() => setGagalMuat(path)}
            src={urlGambarPublik(path, bucket)}
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-16 items-center justify-center rounded-full bg-primary-soft text-lg font-semibold text-primary"
          >
            <ImagePlus className="size-6" />
          </span>
        )}

        <input
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => void pilih(event.target.files?.[0])}
          ref={inputRef}
          type="file"
        />
        <Button
          disabled={sibuk}
          size="sm"
          type="button"
          variant="secondary"
          onClick={() => inputRef.current?.click()}
        >
          {path ? "Ganti gambar" : "Unggah gambar"}
        </Button>
        {path ? (
          <Button
            aria-label="Hapus logo"
            disabled={sibuk}
            size="sm"
            type="button"
            variant="ghost"
            onClick={() => void hapus()}
          >
            <Trash2 aria-hidden="true" className="size-4" />
            Hapus
          </Button>
        ) : null}
      </div>

      {galat ? (
        <p className="text-sm font-medium text-danger" role="alert">
          {galat}
        </p>
      ) : null}
    </div>
  );
}
