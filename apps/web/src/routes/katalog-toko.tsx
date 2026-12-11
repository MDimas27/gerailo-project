// Halaman katalog publik buyer (M9 Fase 1) — /toko/:slug, TANPA login.
// Kontrak: docs/UI-UX.md §9 + rules/00 §14 + plans/W4-SLICE-B-KATALOG.md:
// hanya produk aktif+tampil_katalog (dijamin RPC), TANPA HPP/stok_min/angka stok
// (chip Tersedia/Menipis/Habis), varian = LABEL, tanpa rating/keranjang;
// tombol per produk "Pesan via WhatsApp" → teks terstruktur (ter-parse M3).
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ChevronLeft, ChevronRight, MapPin, MessageCircle, X } from "lucide-react";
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
  Tersedia: "text-status-success",
  Menipis: "text-status-warning",
  Habis: "text-status-danger",
};

const WARNA_DOT: Record<string, string> = {
  Tersedia: "bg-status-success",
  Menipis: "bg-status-warning",
  Habis: "bg-status-danger",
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
  const [galeri, setGaleri] = useState<number | null>(null);
  const foto = produk.foto_paths
    .map((path) => urlAman(path))
    .filter((url): url is string => url !== null);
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
        {foto.length > 0 ? (
          <button
            aria-label={`Lihat foto ${produk.nama}`}
            className="relative h-full w-full"
            onClick={() => setGaleri(0)}
            type="button"
          >
            <img
              alt={produk.nama}
              className="h-full w-full object-cover"
              loading="lazy"
              src={foto[0]}
            />
            {foto.length > 1 ? (
              <span className="absolute bottom-1 right-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {foto.length} foto
              </span>
            ) : null}
          </button>
        ) : (
          <div className="flex h-full w-full items-center justify-center font-headline-sm font-semibold text-headline-sm text-text-secondary">
            {inisial(produk.nama)}
          </div>
        )}
      </div>

      {galeri !== null && foto.length > 0 ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setGaleri(null)}
          role="dialog"
          aria-label={`Galeri foto ${produk.nama}`}
        >
          <div
            className="relative w-full max-w-md"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              alt={`${produk.nama} ${galeri + 1}`}
              className="max-h-[70vh] w-full rounded-lg bg-black object-contain"
              src={foto[galeri]}
            />
            <button
              aria-label="Tutup galeri"
              className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white"
              onClick={() => setGaleri(null)}
              type="button"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
            <div className="mt-2 flex items-center justify-between text-white">
              <button
                aria-label="Foto sebelumnya"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 disabled:opacity-40"
                disabled={galeri === 0}
                onClick={() => setGaleri(Math.max(0, galeri - 1))}
                type="button"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden />
              </button>
              <span className="text-xs font-semibold">
                {galeri + 1}/{foto.length}
              </span>
              <button
                aria-label="Foto berikutnya"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 disabled:opacity-40"
                disabled={galeri === foto.length - 1}
                onClick={() => setGaleri(Math.min(foto.length - 1, galeri + 1))}
                type="button"
              >
                <ChevronRight className="h-5 w-5" aria-hidden />
              </button>
            </div>
            {foto.length > 1 ? (
              <div className="mt-2 flex justify-center gap-1.5">
                {foto.map((url, index) => (
                  <button
                    aria-label={`Foto ${index + 1}`}
                    className={`h-2 w-2 rounded-full ${
                      index === galeri ? "bg-white" : "bg-white/40"
                    }`}
                    key={url}
                    onClick={() => setGaleri(index)}
                    type="button"
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 font-label-md font-semibold text-label-md text-on-surface">
          {produk.nama}
        </h3>
        {produk.varian.length > 0 ? (
          <p className="font-body-sm text-body-sm text-text-secondary">{produk.varian.join(" · ")}</p>
        ) : null}
        {produk.deskripsi_singkat ? (
          <p className="line-clamp-2 font-body-sm text-body-sm text-text-secondary">
            {produk.deskripsi_singkat}
          </p>
        ) : null}
        <div className="mt-auto flex items-baseline gap-2 pt-1">
          {adaPromo ? (
            <>
              <span className="font-label-lg font-bold text-label-lg text-primary">
                {formatRupiah(produk.harga_promo as number | string)}
              </span>
              <span className="font-body-sm text-body-sm text-text-secondary line-through">
                {formatRupiah(produk.harga_jual)}
              </span>
            </>
          ) : (
            <span className="font-label-lg font-bold text-label-lg text-primary">
              {formatRupiah(produk.harga_jual)}
            </span>
          )}
        </div>
      </div>

      {/* Strip bawah kartu (komposisi Stitch): chip ketersediaan + CTA ringkas —
          chip TANPA angka stok (rules/00 §14), TANPA keranjang (putusan gate B). */}
      <div className="flex items-center justify-between gap-2 border-t border-border bg-surface-container-low/70 px-space-md py-2">
        {produk.status_stok ? (
          <span
            className={`inline-flex items-center gap-1.5 font-label-md text-label-md ${
              WARNA_CHIP[produk.status_stok] ?? ""
            }`}
          >
            <span className={`size-2 rounded-full ${WARNA_DOT[produk.status_stok] ?? ""}`} aria-hidden />
            {produk.status_stok}
          </span>
        ) : (
          <span aria-hidden="true" />
        )}
        {wa ? (
          <a
            className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 font-label-md text-label-md text-on-primary shadow-sm"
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
          <span className="flex h-9 items-center justify-center rounded-lg bg-surface-container px-2.5 font-label-md text-label-md text-secondary">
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
      <main className="mx-auto flex min-h-dvh w-full max-w-3xl items-center justify-center px-5 font-body-md text-body-md text-text-secondary">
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
      <section className="rounded-2xl bg-surface p-4 shadow-sm">
        <div className="flex items-start gap-3">
          {logo ? (
            <img
              alt={`Logo ${toko.nama_toko}`}
              className="h-16 w-16 shrink-0 rounded-xl object-cover"
              src={logo}
            />
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-secondary-container font-headline-sm font-semibold text-headline-sm text-primary">
              {inisial(toko.nama_toko)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-headline-sm font-semibold text-headline-sm text-on-surface">
              {toko.nama_toko}
            </h1>
            {toko.alamat_singkat ? (
              <p className="mt-0.5 flex items-center gap-1 font-body-sm text-body-sm text-text-secondary">
                <MapPin className="h-3.5 w-3.5" aria-hidden />
                <span className="truncate">{toko.alamat_singkat}</span>
              </p>
            ) : null}
          </div>
        </div>
        {toko.deskripsi_singkat ? (
          <p className="mt-3 font-body-md text-body-md text-text-secondary">{toko.deskripsi_singkat}</p>
        ) : null}
        {waToko ? (
          <a
            className="mt-3 flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary font-label-md text-label-md text-on-primary"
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
        <p className="rounded-xl bg-surface p-6 text-center font-body-md text-body-md text-text-secondary shadow-sm">
          Belum ada produk di katalog ini.
        </p>
      ) : (
        grup.map(({ kategori, items }) => (
          <section className="flex flex-col gap-2" key={kategori}>
            <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">{kategori}</h2>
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
        <p className="font-body-sm text-body-sm text-text-secondary">
          Katalog diterbitkan melalui{" "}
          <Link className="font-semibold text-primary" to="/">
            Gerailo
          </Link>
          .
        </p>
        <p className="font-body-sm text-body-sm text-text-secondary">
          <Link className="underline decoration-dotted" to="/privasi">
            Kebijakan Privasi
          </Link>{" "}
          ·{" "}
          <Link className="underline decoration-dotted" to="/syarat">
            Syarat Layanan
          </Link>
        </p>
      </footer>
    </main>
  );
}
