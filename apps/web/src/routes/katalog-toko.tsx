// Halaman katalog publik buyer (M9 Fase 1) — /toko/:slug, TANPA login.
// Kontrak: docs/UI-UX.md §9 + rules/00 §14 + plans/W4-SLICE-B-KATALOG.md:
// hanya produk aktif+tampil_katalog (dijamin RPC), TANPA HPP/stok_min/angka stok
// (chip Tersedia/Menipis/Habis), varian = LABEL, tanpa rating/keranjang;
// tombol per produk "Pesan via WhatsApp" → teks terstruktur (ter-parse M3).
import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { MapPin, MessageCircle } from "lucide-react";
import {
  formatRupiah,
  parseRupiah,
  tautanWaKatalog,
  teksPesanKatalog,
} from "@gerailo/shared";

import { NotFoundPage } from "@/routes/legal.js";
import {
  kelompokiKategori,
  useKatalog,
  type KatalogProduk,
  type KatalogToko,
} from "@/hooks/use-katalog";
import { urlGambarPublik } from "@/lib/katalog-media";
import { kirimEventKatalog } from "@/lib/posthog-katalog";

const WARNA_CHIP: Record<string, string> = {
  Tersedia: "bg-emerald-50 text-emerald-700",
  Menipis: "bg-amber-50 text-amber-700",
  Habis: "bg-red-50 text-red-700",
};

function urlAman(path: string | null): string | null {
  if (!path) {
    return null;
  }

  try {
    return urlGambarPublik(path);
  } catch {
    return null;
  }
}

function inisial(nama: string): string {
  return nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((kata) => kata[0]?.toUpperCase() ?? "")
    .join("");
}

function KartuProduk({
  produk,
  toko,
  slug,
  linkKatalog,
}: {
  produk: KatalogProduk;
  toko: KatalogToko;
  slug: string;
  linkKatalog: string;
}) {
  const foto = urlAman(produk.foto_paths[0] ?? null);
  const teks = teksPesanKatalog({
    namaToko: toko.nama_toko,
    produk: produk.nama,
    varian: produk.varian[0] ?? null,
    qty: 1,
    linkKatalog,
  });
  const wa = tautanWaKatalog(toko.kontak ?? "", teks);
  const adaPromo =
    produk.harga_promo !== null &&
    parseRupiah(produk.harga_promo) < parseRupiah(produk.harga_jual);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface">
      <div className="aspect-square w-full bg-surface-container">
        {foto ? (
          <img
            alt={produk.nama}
            className="h-full w-full object-cover"
            loading="lazy"
            src={foto}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-muted">
            {inisial(produk.nama)}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-sm font-semibold text-ink">
          {produk.nama}
        </h3>
        {produk.varian.length > 0 ? (
          <p className="text-xs text-muted">{produk.varian.join(" · ")}</p>
        ) : null}
        {produk.deskripsi_singkat ? (
          <p className="line-clamp-2 text-xs text-muted">
            {produk.deskripsi_singkat}
          </p>
        ) : null}
        <div className="mt-auto flex items-baseline gap-2 pt-1">
          {adaPromo ? (
            <>
              <span className="text-sm font-bold text-primary">
                {formatRupiah(produk.harga_promo as number | string)}
              </span>
              <span className="text-xs text-muted line-through">
                {formatRupiah(produk.harga_jual)}
              </span>
            </>
          ) : (
            <span className="text-sm font-bold text-primary">
              {formatRupiah(produk.harga_jual)}
            </span>
          )}
        </div>
        {produk.status_stok ? (
          <span
            className={`inline-flex w-fit items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              WARNA_CHIP[produk.status_stok] ?? ""
            }`}
          >
            {produk.status_stok}
          </span>
        ) : null}
        {wa ? (
          <a
            className="mt-1 flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-white"
            href={wa}
            onClick={() =>
              kirimEventKatalog("wa_click", { slug, item_id: produk.id })
            }
            rel="noreferrer"
            target="_blank"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            Pesan via WhatsApp
          </a>
        ) : (
          <span className="mt-1 flex min-h-9 items-center justify-center rounded-lg border border-border px-3 text-xs font-medium text-muted">
            Hubungi toko
          </span>
        )}
      </div>
    </article>
  );
}

export function KatalogTokoPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug ?? "";
  const kueri = useKatalog(slug);
  const katalog = kueri.data ?? null;

  useEffect(() => {
    if (katalog) {
      kirimEventKatalog("katalog_view", { slug: katalog.toko.slug });
    }
  }, [katalog]);

  if (kueri.isPending) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-3xl items-center justify-center px-5 text-sm text-muted">
        Memuat katalog…
      </main>
    );
  }

  if (kueri.isError || !katalog) {
    return <NotFoundPage />;
  }

  const { toko, produk } = katalog;
  const linkKatalog = `${window.location.origin}/toko/${toko.slug}`;
  const logo = urlAman(toko.logo_path);
  const grup = kelompokiKategori(produk);
  const waToko = tautanWaKatalog(
    toko.kontak ?? "",
    `Halo ${toko.nama_toko}, saya melihat katalog Anda di Gerailo.`,
  );

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-4 bg-background px-4 pb-10 pt-4">
      <section className="rounded-xl border border-border bg-surface p-4 shadow-sm">
        <div className="flex items-start gap-3">
          {logo ? (
            <img
              alt={`Logo ${toko.nama_toko}`}
              className="h-14 w-14 shrink-0 rounded-xl object-cover"
              src={logo}
            />
          ) : (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-base font-semibold text-primary">
              {inisial(toko.nama_toko)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold text-ink">
              {toko.nama_toko}
            </h1>
            {toko.alamat_singkat ? (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                <MapPin className="h-3.5 w-3.5" aria-hidden />
                <span className="truncate">{toko.alamat_singkat}</span>
              </p>
            ) : null}
          </div>
        </div>
        {toko.deskripsi_singkat ? (
          <p className="mt-3 text-sm text-muted">{toko.deskripsi_singkat}</p>
        ) : null}
        {waToko ? (
          <a
            className="mt-3 flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white"
            href={waToko}
            rel="noreferrer"
            target="_blank"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            Chat Toko
          </a>
        ) : null}
      </section>

      {produk.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-muted">
          Belum ada produk di katalog ini.
        </p>
      ) : (
        grup.map(({ kategori, items }) => (
          <section className="flex flex-col gap-2" key={kategori}>
            <h2 className="text-sm font-semibold text-ink">{kategori}</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {items.map((item) => (
                <KartuProduk
                  key={item.id}
                  produk={item}
                  slug={toko.slug}
                  toko={toko}
                  linkKatalog={linkKatalog}
                />
              ))}
            </div>
          </section>
        ))
      )}

      <footer className="mt-2 flex flex-col items-center gap-2 border-t border-border pt-4 text-center">
        <p className="text-xs text-muted">
          Katalog diterbitkan melalui{" "}
          <Link className="font-semibold text-primary" to="/">
            Gerailo
          </Link>
          .
        </p>
      </footer>
    </main>
  );
}
