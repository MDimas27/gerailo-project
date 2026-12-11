import { Link } from "react-router";
import {
  KONTEN_PRIVASI,
  KONTEN_SYARAT,
  TANGGAL_BERLAKU,
  TANGGAL_PERBARUAN,
  type BagianLegal,
} from "@/lib/legal-konten.js";

const HALAMAN = {
  privasi: {
    judul: "Kebijakan Privasi",
    bagian: KONTEN_PRIVASI,
    lainnya: { href: "/syarat", label: "Syarat Layanan" },
  },
  syarat: {
    judul: "Syarat Layanan",
    bagian: KONTEN_SYARAT,
    lainnya: { href: "/privasi", label: "Kebijakan Privasi" },
  },
} as const;

export function LegalPage({ route }: { route: keyof typeof HALAMAN }) {
  const { judul, bagian, lainnya } = HALAMAN[route];
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 py-10">
      <Link className="text-sm font-semibold text-primary" to="/">
        Kembali
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="font-headline-md font-semibold text-headline-md text-on-surface">{judul}</h1>
        <p className="font-body-sm text-body-sm text-text-secondary">
          Berlaku sejak {TANGGAL_BERLAKU} · Terakhir diperbarui: {TANGGAL_PERBARUAN}
        </p>
      </div>
      {bagian.map((b: BagianLegal) => (
        <section key={b.judul} className="flex flex-col gap-2">
          <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">{b.judul}</h2>
          {b.isi.map((p, i) => (
            <p key={`${b.judul}-${i}`} className="font-body-md leading-relaxed text-body-md text-text-secondary">
              {p}
            </p>
          ))}
        </section>
      ))}
      <p className="border-t border-border pt-4 font-body-md text-body-md text-text-secondary">
        Baca juga:{" "}
        <Link className="font-semibold text-primary" to={lainnya.href}>
          {lainnya.label}
        </Link>
      </p>
    </main>
  );
}

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-3 px-5 py-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-primary">
        404
      </p>
      <h1 className="font-headline-md font-semibold text-headline-md text-on-surface">Halaman tidak ditemukan</h1>
      <Link className="text-sm font-semibold text-primary" to="/">
        Kembali ke beranda
      </Link>
    </main>
  );
}
