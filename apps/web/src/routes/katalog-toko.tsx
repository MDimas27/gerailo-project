// Halaman katalog publik buyer (M9 Fase 1) — /toko/:slug, TANPA login.
// Kontrak: docs/UI-UX.md §9 + rules/00 §14 + plans/W4-SLICE-B-KATALOG.md:
// hanya produk aktif+tampil_katalog (dijamin RPC), TANPA HPP/stok_min/angka stok
// (chip Tersedia/Menipis/Habis), varian = LABEL, tanpa rating/keranjang;
// tombol per produk "Pesan via WhatsApp" → teks terstruktur (ter-parse M3).
// G8i K1–K14: layout ulang total mengikuti Stitch katalog_produk_publik/code.html
import { useEffect, useState, useMemo, useRef } from "react";
import { useParams } from "react-router";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Link2,
  MapPin,
  MessageCircle,
  Search,
  SearchX,
  Share2,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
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

// K1 Fixed Header Component
function HeaderKatalog({ slug, onShare }: { slug: string; onShare: () => void }) {
  return (
    <header className="fixed top-0 w-full z-50 bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] pt-safe h-14 px-gutter">
      <div className="h-full flex items-center justify-between gap-space-sm">
        <div className="flex items-center gap-space-sm min-w-0 flex-1">
          <button
            aria-label="Kembali"
            className="w-10 h-10 -ml-1.5 flex items-center justify-center rounded-full text-on-surface hover:bg-surface-container active:bg-surface-container-high transition-colors"
            onClick={() => history.back()}
            type="button"
          >
            <ArrowLeft className="h-6 w-6" data-icon="arrow_back" aria-hidden />
          </button>
          <div className="flex flex-col min-w-0">
            <h1 className="font-headline-sm text-headline-sm text-on-surface truncate">
              Katalog Produk
            </h1>
            <span className="font-body-sm text-[11px] text-primary truncate">
              gerailo.com/toko/{slug}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-space-xs shrink-0">
          <button
            aria-label="Bagikan link WhatsApp"
            className="w-10 h-10 flex items-center justify-center rounded-full text-[#005c55] hover:bg-[#bdece2]/50 active:bg-[#bdece2] transition-colors"
            onClick={onShare}
            type="button"
          >
            <Share2 className="h-[22px] w-[22px]" data-icon="share" aria-hidden />
          </button>
        </div>
      </div>
    </header>
  );
}

const WARNA_CHIP_STATUS: Record<string, string> = {
  Tersedia: "#15803D",   // status-success
  Menipis: "#D97706",    // status-warning
  Habis: "#DC2626",      // status-danger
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

  // K5: Horizontal layout - flex row with image left, content right
  // K6: Bundle variant detection (by kategori or nama)
  const isBundle = produk.kategori === "bundle" || 
    produk.nama.toLowerCase().includes("paket") || 
    produk.nama.toLowerCase().includes("bundling");
  
  // K6: Bundle pricing - show crossed-out normal price for bundles
  const isBundlePricing = isBundle && produk.harga_promo !== null && produk.harga_promo !== produk.harga_jual;

  return (
    <article className={`flex flex-col overflow-hidden rounded-xl shadow-sm bg-surface ${isBundle ? "ring-1 ring-[#005c55]/20" : ""}`}>
      {/* Top row: Image (96x96) + Content */}
      <div className="flex p-space-md gap-space-md">
        {/* Image: w-24 h-24 shrink-0 rounded-lg bg-surface-container object-cover */}
        <div className="relative w-24 h-24 shrink-0 rounded-lg overflow-hidden bg-surface-container">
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

        {/* Content: flex-1 min-w-0 flex flex-col justify-between */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            {/* Category label: font-label-sm text-[11px] text-text-secondary */}
            <span className="font-label-sm text-[11px] text-text-secondary">
              {produk.kategori ?? "Produk"}
            </span>
            {/* Name: font-headline-sm text-body-lg font-semibold text-on-surface truncate */}
            <h3 className="font-headline-sm text-body-lg font-semibold text-on-surface truncate mt-0.5">
              {produk.nama}
            </h3>
            {/* Desc: font-body-sm text-body-sm text-on-surface-variant line-clamp-2 */}
            {produk.deskripsi_singkat ? (
              <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2 mt-0.5">
                {produk.deskripsi_singkat}
              </p>
            ) : null}
            {/* Variants */}
            {produk.varian.length > 0 ? (
              <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2 mt-0.5">
                {produk.varian.join(" · ")}
              </p>
            ) : null}
          </div>
          {/* Price: font-currency-body text-headline-sm text-primary (+ coret jika promo/bundle) */}
          <div className="flex items-baseline gap-2 mt-2">
            {(adaPromo || isBundlePricing) ? (
              <>
                <span className="font-currency-body text-headline-sm text-[#005c55]">
                  {formatRupiah((isBundlePricing ? produk.harga_promo : produk.harga_promo) as number | string)}
                </span>
                <span className="font-body-sm text-body-sm text-[#667085] line-through">
                  {formatRupiah(produk.harga_jual)}
                </span>
              </>
            ) : (
              <span className="font-currency-body text-headline-sm text-[#005c55]">
                {formatRupiah(produk.harga_jual)}
              </span>
            )}
            {/* K6: Bundle badge "Paket Hemat" */}
            {isBundle ? (
              <span className="font-label-sm text-[11px] text-[#005c55] font-semibold ml-auto">
                Paket Hemat
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Gallery modal (existing) */}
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

      {/* Strip bawah: flex items-center justify-between px-space-md py-2.5 
          Regular: bg-surface-container-low/70 (#edf4ff/70)
          Bundle: bg-secondary-container/40 (#bdece2/40) */}
      <div className={`flex items-center justify-between px-space-md py-2.5 ${isBundle ? "bg-[#bdece2]/40" : "bg-[#edf4ff]/70"}`}>
        {/* Availability chip + dot - K7: status-* colors */}
        {produk.status_stok ? (
          <span className="inline-flex items-center gap-1.5 font-label-md text-label-md" style={{ 
            color: WARNA_CHIP_STATUS[produk.status_stok] ?? "#15803D" 
          }}>
            <span className="w-2 h-2 rounded-full" style={{ 
              backgroundColor: WARNA_CHIP_STATUS[produk.status_stok] ?? "#15803D" 
            }} aria-hidden />
            {produk.status_stok}
          </span>
        ) : (
          <span aria-hidden="true" />
        )}
        {/* CTA: h-9 px-3.5 rounded-lg bg-primary text-on-primary font-label-md shadow-sm + chat icon FILL=1
            K7: Disabled saat Habis → span bg-surface-container text-secondary "Hubungi toko" */}
        {produk.status_stok === "Habis" ? (
          <span className="flex h-9 px-3.5 rounded-lg bg-[#e4effd] text-[#3e4947] font-label-md text-label-md items-center justify-center">
            Hubungi toko
          </span>
        ) : wa ? (
          <a
            className="flex h-9 px-3.5 rounded-lg bg-[#005c55] text-white font-label-md text-label-md items-center justify-center gap-1.5 shadow-sm"
            href={wa}
            onClick={() =>
              kirimEventKatalog("wa_click", { slug, item_id: produk.id })
            }
            rel="noreferrer"
            target="_blank"
          >
            <MessageCircle className="h-4 w-4" data-icon="chat" aria-hidden />
            Pesan via WA
          </a>
        ) : (
          <span className="flex h-9 px-3.5 rounded-lg bg-[#e4effd] text-[#3e4947] font-label-md text-label-md items-center justify-center">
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
  const toastTimerRef = useRef<number | null>(null);
  const [toastPesan, setToastPesan] = useState<string | null>(null);

  // K3 Search State - hooks must be at top level before early returns
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  // Filter products based on search + category
  const filteredGrup = useMemo(() => {
    let filtered = katalog?.produk ?? [];
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter((p) =>
        p.nama.toLowerCase().includes(query) ||
        p.varian.some((v) => v.toLowerCase().includes(query)) ||
        (p.deskripsi_singkat?.toLowerCase().includes(query) ?? false)
      );
    }
    if (activeCategory !== "all") {
      filtered = filtered.filter((p) => p.kategori === activeCategory);
    }
    return kelompokiKategori(filtered);
  }, [katalog?.produk, searchQuery, activeCategory]);

  useEffect(() => {
    if (katalog) {
      kirimEventKatalog("katalog_view", { slug: katalog.toko.slug });
    }
  }, [katalog]);

  // K11 Toast — state React (JANGAN manipulasi textContent: akan menghapus ikon
  // & span #toastMsg). Temuan device test 14 Des 2026.
  const showToast = (message: string) => {
    setToastPesan(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastPesan(null);
      toastTimerRef.current = null;
    }, 2200);
  };

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        showToast("Link katalog berhasil disalin!");
      }).catch(() => {
        showToast("Link: " + url);
      });
    } else {
      showToast("Link katalog siap dibagikan!");
    }
  };

  if (kueri.isPending) {
    return (
      <div className="min-h-screen bg-background font-body-md text-body-md text-on-surface antialiased flex flex-col">
        <HeaderKatalog slug={slug} onShare={handleShare} />
        <main className="flex-1 flex items-center justify-center px-gutter pt-14 pb-safe">
          Memuat katalog…
        </main>
      </div>
    );
  }

  if (kueri.isError || !katalog) {
    return (
      <div className="min-h-screen bg-background font-body-md text-body-md text-on-surface antialiased flex flex-col">
        <HeaderKatalog slug={slug} onShare={handleShare} />
        <main className="flex-1 flex items-center justify-center px-gutter pt-14 pb-safe">
          <NotFoundPage />
        </main>
      </div>
    );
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
    <div className="min-h-screen bg-background font-body-md text-body-md text-on-surface antialiased flex flex-col">
      <HeaderKatalog slug={slug} onShare={handleShare} />
      <main className="flex-1 flex flex-col relative w-full max-w-3xl mx-auto pt-14 pb-safe px-gutter bg-background">
        <div className="flex flex-col w-full pb-28">
          {/* Profile & Store Showcase Section - K2 Profil Toko Rich */}
          <section className="flex flex-col bg-surface shadow-sm rounded-xl p-space-lg mb-space-lg">
            <div className="flex items-start gap-space-md">
              <div className="relative shrink-0">
                {logo ? (
                  <img
                    className="w-16 h-16 rounded-xl object-cover shadow-sm"
                    alt={`Logo ${toko.nama_toko}`}
                    src={logo}
                  />
                ) : (
                  <span className="flex w-16 h-16 shrink-0 items-center justify-center rounded-xl bg-secondary-container font-headline-sm font-semibold text-headline-sm text-primary">
                    {inisial(toko.nama_toko)}
                  </span>
                )}
                <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-status-success rounded-full flex items-center justify-center ring-2 ring-surface">
                  <span className="w-2 h-2 rounded-full bg-surface" aria-hidden />
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-space-xs mb-0.5">
                  <h2 className="font-headline-sm text-headline-sm text-on-surface truncate">
                    {toko.nama_toko}
                  </h2>
                  <BadgeCheck className="h-[18px] w-[18px] text-primary shrink-0" data-icon="verified" aria-hidden />
                </div>
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-secondary-container/60 mb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-status-success" aria-hidden />
                  <span className="font-label-sm text-label-sm text-on-secondary-container">Buka · Respon Cepat di WhatsApp</span>
                </div>
                <div className="flex items-center gap-1 text-on-surface-variant font-body-sm text-body-sm">
                  <MapPin className="h-[15px] w-[15px] text-primary shrink-0" data-icon="location_on" aria-hidden />
                  <span className="truncate">{toko.alamat_singkat ?? "Alamat belum diisi"}</span>
                </div>
              </div>
            </div>
            {/* Store Bio */}
            {toko.deskripsi_singkat ? (
              <p className="font-body-md text-body-md text-on-surface-variant mt-3 line-clamp-2">
                {toko.deskripsi_singkat}
              </p>
            ) : null}
            {/* Logistics Badges */}
            <div className="flex items-center gap-space-xs flex-wrap mt-3 pt-3 bg-surface-container-low p-2.5 rounded-lg">
              <div className="flex items-center gap-1 font-label-sm text-label-sm text-on-surface-variant mr-1">
                <Truck className="h-4 w-4 text-primary shrink-0" data-icon="local_shipping" aria-hidden />
                <span>Ekspedisi:</span>
              </div>
              <span className="px-2 py-0.5 bg-surface text-on-surface rounded font-label-sm text-label-sm shadow-sm">SiCepat</span>
              <span className="px-2 py-0.5 bg-surface text-on-surface rounded font-label-sm text-label-sm shadow-sm">J&amp;T Express</span>
              <span className="px-2 py-0.5 bg-surface text-on-surface rounded font-label-sm text-label-sm shadow-sm">Paxel (Frozen/Instant)</span>
            </div>
            {/* Quick Action Buttons */}
            <div className="grid grid-cols-2 gap-space-sm mt-space-md">
              <a
                className="flex items-center justify-center gap-2 h-11 px-3 rounded-xl bg-primary text-on-primary font-label-lg text-label-lg active:bg-primary-container transition-colors shadow-sm"
                href={waToko ?? "#"}
                rel="noreferrer"
                target="_blank"
              >
                <MessageCircle className="h-5 w-5" data-icon="chat" aria-hidden />
                <span>Chat Toko</span>
              </a>
              <button
                className="flex items-center justify-center gap-2 h-11 px-3.5 rounded-full bg-[#bdece2] text-[#416c65] font-label-lg text-label-lg active:bg-[#9cf2e8] transition-colors"
                onClick={handleShare}
                type="button"
              >
                <Link2 className="h-5 w-5" data-icon="link" aria-hidden />
                <span>Salin Link</span>
              </button>
            </div>
          </section>

          {/* Sticky Search & Filter Header - K3 */}
          <div className="sticky top-14 z-30 pt-1 pb-3 -mx-gutter px-gutter bg-background/95 backdrop-blur-md">
            <div className="relative w-full mb-space-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-outline" data-icon="search" aria-hidden />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 pl-10 pr-10 rounded-xl bg-surface text-on-surface font-body-md text-body-md placeholder:text-outline shadow-sm focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Cari produk..."
                type="text"
              />
              {searchQuery ? (
                <button
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-surface-container flex items-center justify-center text-outline hover:text-on-surface"
                  onClick={() => setSearchQuery("")}
                  type="button"
                >
                  <X className="h-4 w-4" data-icon="close" aria-hidden />
                </button>
              ) : null}
            </div>
            <div className="flex items-center gap-space-xs overflow-x-auto no-scrollbar py-0.5">
              <button
                className={`category-tab shrink-0 h-8 px-3.5 rounded-full font-label-md text-label-md shadow-sm transition-all ${
                  activeCategory === "all"
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface text-on-surface-variant hover:bg-surface-container"
                }`}
                onClick={() => setActiveCategory("all")}
                type="button"
              >
                Semua ({produk.length})
              </button>
              {grup.map(({ kategori, items }) => (
                <button
                  key={kategori}
                  className={`category-tab shrink-0 h-8 px-3.5 rounded-full font-label-md text-label-md shadow-sm transition-all ${
                    activeCategory === kategori
                      ? "bg-primary text-on-primary shadow-sm"
                      : "bg-surface text-on-surface-variant hover:bg-surface-container"
                  }`}
                  onClick={() => setActiveCategory(kategori)}
                  type="button"
                >
                  {kategori} ({items.length})
                </button>
              ))}
            </div>
          </div>

          {/* Announcement Banner - K4 (placeholder) */}
          <div className="flex items-center gap-space-sm bg-surface-container-high/60 p-space-sm rounded-xl mb-space-md">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <Flame className="h-5 w-5" data-icon="local_fire_department" aria-hidden />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-label-md text-label-md text-on-surface font-semibold truncate">Garansi Segar &amp; Masak Tiap Hari</p>
              <p className="font-body-sm text-body-sm text-on-surface-variant truncate">Order sebelum jam 14.00 dikirim di hari yang sama!</p>
            </div>
          </div>

          {/* Product List - K5/K6/K7 */}
          <div className="flex flex-col gap-space-md" id="productContainer">
            {produk.length === 0 ? (
              <div className="hidden flex-col items-center justify-center p-8 bg-surface rounded-xl shadow-sm text-center" id="noProductsFound">
                <div className="w-14 h-14 rounded-full bg-surface-container flex items-center justify-center text-outline mb-3">
                  <SearchX className="h-8 w-8" data-icon="search_off" aria-hidden />
                </div>
                <p className="font-headline-sm text-headline-sm text-on-surface">Produk Tidak Ditemukan</p>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 mb-4">Coba gunakan kata kunci lain seperti cumi, roa, atau abon.</p>
                <button
                  className="h-10 px-4 rounded-lg bg-secondary-container text-on-secondary-container font-label-md text-label-md"
                  onClick={() => { setSearchQuery(""); setActiveCategory("all"); }}
                  type="button"
                >
                  Lihat Semua Produk
                </button>
              </div>
            ) : filteredGrup.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 bg-surface rounded-xl shadow-sm text-center" id="noProductsFound">
                <div className="w-14 h-14 rounded-full bg-surface-container flex items-center justify-center text-outline mb-3">
                  <SearchX className="h-8 w-8" data-icon="search_off" aria-hidden />
                </div>
                <p className="font-headline-sm text-headline-sm text-on-surface">Produk Tidak Ditemukan</p>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 mb-4">Coba gunakan kata kunci lain seperti cumi, roa, atau abon.</p>
                <button
                  className="h-10 px-4 rounded-lg bg-secondary-container text-on-secondary-container font-label-md text-label-md"
                  onClick={() => { setSearchQuery(""); setActiveCategory("all"); }}
                  type="button"
                >
                  Lihat Semua Produk
                </button>
              </div>
            ) : (
              filteredGrup.map(({ kategori, items }) => (
                <section className="flex flex-col gap-2" key={kategori}>
                  <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">{kategori}</h2>
                  <div className="grid grid-cols-1 gap-3">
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
          </div>

          {/* Trust & FAQ Section - K9 */}
          <section className="mt-space-xl p-space-lg bg-white rounded-xl shadow-sm flex flex-col gap-3">
            <h4 className="font-label-lg text-label-lg text-[#121c26] flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#005c55]" data-icon="format_image_left" aria-hidden />
              <span>Kenapa Berbelanja di {toko.nama_toko}?</span>
            </h4>
            <div className="grid grid-cols-2 gap-2 text-[#3e4947] font-body-sm text-body-sm">
              <div className="flex items-start gap-2 bg-[#edf4ff]/60 p-2.5 rounded-lg">
                <CheckCircle2 className="h-[18px] w-[18px] text-[#15803D] shrink-0" data-icon="check_circle" aria-hidden />
                <span>Minyak nabati kualitas prima, tanpa pengawet sintesis</span>
              </div>
              <div className="flex items-start gap-2 bg-[#edf4ff]/60 p-2.5 rounded-lg">
                <CheckCircle2 className="h-[18px] w-[18px] text-[#15803D] shrink-0" data-icon="check_circle" aria-hidden />
                <span>Segel aluminium foil kedap udara &amp; anti-bocor</span>
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Bottom WhatsApp Contact Bar - K10 */}
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-xl border-t border-[#E6E9ED] shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-gutter py-3 pb-safe">
          <div className="max-w-md mx-auto flex items-center justify-between gap-space-md">
            <div className="flex flex-col min-w-0">
              <span className="font-label-sm text-[11px] text-[#667085]">Pesan langsung tanpa daftar</span>
              <span className="font-label-md text-label-md text-[#121c26] font-semibold truncate">{toko.nama_toko}</span>
            </div>
            <a
              className="h-11 px-5 rounded-xl bg-[#005c55] text-white font-label-lg text-label-lg flex items-center justify-center gap-2 shrink-0 active:bg-[#0f766e] transition-all shadow-md"
              href={waToko ?? "#"}
              rel="noreferrer"
              target="_blank"
            >
              <MessageCircle className="h-5 w-5" data-icon="chat" aria-hidden />
              <span>Chat Toko via WA</span>
            </a>
          </div>
        </div>

        {/* Toast Notification - K11 */}
        <div
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-[#27313c] text-[#e8f2ff] rounded-full shadow-lg font-label-md text-label-md flex items-center gap-2 transition-all duration-300 ${
            toastPesan !== null
              ? "opacity-100 translate-y-0"
              : "opacity-0 pointer-events-none -translate-y-2"
          }`}
          id="toastNotification"
        >
          <CheckCircle2 className="h-[18px] w-[18px] text-[#9cf2e8]" data-icon="check_circle" aria-hidden />
          <span id="toastMsg">{toastPesan ?? "Tersalin ke clipboard!"}</span>
        </div>
      </main>
    </div>
  );
}
