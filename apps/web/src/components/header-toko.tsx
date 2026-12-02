import type { ReactNode } from "react";
import { useState } from "react";
import { LogOut, Settings } from "lucide-react";
import { Link } from "react-router";

import { urlGambarPublik } from "@/lib/katalog-media";
import { useBusinesses } from "@/hooks/use-businesses";
import { useProfilToko } from "@/hooks/use-store-profile";
import { useAuth } from "@/lib/auth";

// Header konsisten gaya Stitch untuk 4 layar utama seller (ACC: G3 cakupan
// 4 halaman). Presentasional murni: nama toko dari `useBusinesses()` (hook
// existing) dan Keluar dari `useAuth()` — TANPA fetch/RPC baru (N1).
// Chip "Buka"/notifikasi sengaja belum ada (butuh data baru → slice G1).
export function HeaderToko({
  judul,
  deskripsi,
  kembali,
  aksi,
}: {
  judul: string;
  deskripsi?: string;
  kembali?: { to: string; label: string };
  aksi?: ReactNode;
}) {
  const { signOut } = useAuth();
  const businesses = useBusinesses();
  const profil = useProfilToko();
  const namaToko = businesses.data?.[0]?.nama?.trim() ?? "";
  const inisial = namaToko.slice(0, 2).toUpperCase() || "G";
  const logoPath = profil.data?.profil?.logo_path ?? null;
  // Fallback: logo hilang/URL rusak → avatar inisial (pembekuan ACC #3).
  const [gagalLogo, setGagalLogo] = useState<string | null>(null);

  return (
    <header className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        {kembali ? (
          <Link className="text-xs font-semibold text-primary" to={kembali.to}>
            {kembali.label}
          </Link>
        ) : (
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">
            Gerailo
          </p>
        )}

        <div className="flex min-w-0 items-center gap-2">
          <span className="max-w-[8.5rem] truncate text-xs text-muted">
            {namaToko || "Toko"}
          </span>
          {logoPath && gagalLogo !== logoPath ? (
            <img
              alt="Logo toko"
              className="size-8 shrink-0 rounded-full border border-border object-cover"
              onError={() => setGagalLogo(logoPath)}
              src={urlGambarPublik(logoPath)}
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary"
            >
              {inisial}
            </span>
          )}
          <Link
            aria-label="Pengaturan"
            className="flex size-9 shrink-0 items-center justify-center rounded-control border border-border bg-surface text-ink"
            to="/settings"
          >
            <Settings aria-hidden="true" className="size-4" />
          </Link>
          <button
            className="flex min-h-9 shrink-0 items-center gap-1 rounded-control border border-border bg-surface px-2 text-xs font-semibold text-ink"
            onClick={() => {
              void signOut();
            }}
            type="button"
          >
            <LogOut aria-hidden="true" className="size-3.5" />
            Keluar
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-ink">{judul}</h1>
        {deskripsi ? <p className="text-sm text-muted">{deskripsi}</p> : null}
      </div>

      {aksi ? <div className="flex flex-wrap items-center justify-end gap-2">{aksi}</div> : null}
    </header>
  );
}
