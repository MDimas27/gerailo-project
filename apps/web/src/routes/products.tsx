import { useMemo, useState } from "react";
import { Link, Navigate } from "react-router";
import { Plus, Search } from "lucide-react";

import { formatRupiah } from "@gerailo/shared";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { HeaderToko } from "@/components/header-toko";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";
import { useProducts, type ProductListItem } from "@/hooks/use-products";
import { urlGambarPublik } from "@/lib/katalog-media";

function stockStatus(product: ProductListItem) {
  if (product.saldo <= 0n) {
    return { label: "Habis", variant: "danger" as const };
  }

  if (product.saldo <= BigInt(product.stok_min)) {
    return { label: "Menipis", variant: "warning" as const };
  }

  return { label: "Tersedia", variant: "success" as const };
}

function ProductCard({ product }: { product: ProductListItem }) {
  const status = stockStatus(product);
  const foto = product.foto_paths[0]
    ? (() => {
        try {
          return urlGambarPublik(product.foto_paths[0]!);
        } catch {
          return null;
        }
      })()
    : null;

  return (
    <Card className="flex flex-col gap-2">
      <div className="flex items-start gap-3">
        {foto ? (
          <img
            alt={`Foto ${product.nama}`}
            className="h-14 w-14 shrink-0 rounded-lg object-cover"
            loading="lazy"
            src={foto}
          />
        ) : (
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-secondary-container font-body-md font-semibold text-body-md text-primary">
            {product.nama.slice(0, 2).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h2 className="min-w-0 flex-1 font-label-md font-semibold leading-tight text-label-md text-on-surface">
              {product.nama}
            </h2>
            <Badge variant={status.variant} className="font-label-sm text-label-sm">{status.label}</Badge>
          </div>
          {product.tampil_katalog ? (
            <span className="mt-1 inline-flex items-center rounded-full bg-secondary-container px-2 py-0.5 text-[10px] font-semibold text-on-secondary-container">
              Tampil di katalog
            </span>
          ) : null}
        </div>
      </div>

      <p className="font-label-lg font-semibold text-label-lg tabular-nums text-on-surface">
        {formatRupiah(product.harga_jual)}
      </p>

      <p
        className={
          "w-fit flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-label-md font-semibold text-label-md shadow-sm tabular-nums " +
          (product.saldo <= 0n
            ? "bg-surface text-status-danger"
            : product.saldo <= BigInt(product.stok_min)
              ? "bg-surface text-status-warning"
              : "bg-surface text-status-success")
        }
      >
        <span
          className={
            "size-1.5 rounded-full " +
            (product.saldo <= 0n
              ? "bg-status-danger"
              : product.saldo <= BigInt(product.stok_min)
                ? "bg-status-warning"
                : "bg-status-success")
          }
          aria-hidden
        />
        Stok: {product.saldo.toString()}
        {product.aktif ? "" : " · Diarsipkan"}
      </p>

      {product.aliases.length > 0 ? (
        <p className="line-clamp-1 font-body-sm text-body-sm text-text-secondary">
          Alias: {product.aliases.join(", ")}
        </p>
      ) : null}

      <Link
        className="mt-auto inline-flex min-h-9 items-center justify-center rounded-xl bg-surface-container px-3 font-label-md text-label-md text-on-surface-variant"
        to={`/products/${product.id}/edit`}
      >
        Edit produk
      </Link>
    </Card>
  );
}

export function ProductsPage() {
  const { business, isPending, error } = usePrimaryBusiness();
  const products = useProducts(business?.id);
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();

    return (products.data ?? []).filter((product) => {
      if (!showArchived && !product.aktif) {
        return false;
      }

      if (needle === "") {
        return true;
      }

      return (
        product.nama.toLowerCase().includes(needle) ||
        product.aliases.some((alias) => alias.toLowerCase().includes(needle))
      );
    });
  }, [products.data, search, showArchived]);

  if (isPending) {
    return <p className="p-6 font-body-md text-body-md text-text-secondary">Memuat produk...</p>;
  }

  if (error) {
    return (
      <p role="alert" className="p-6 font-body-md font-medium text-body-md text-status-danger">
        Gagal memuat data usaha. Coba muat ulang halaman.
      </p>
    );
  }

  if (!business) {
    return <Navigate to="/onboarding" replace />;
  }

  const activeProducts = (products.data ?? []).filter((product) => product.aktif);
  const safeCount = activeProducts.filter((product) => product.saldo > 0n && product.saldo > BigInt(product.stok_min)).length;
  const lowCount = activeProducts.filter((product) => product.saldo > 0n && product.saldo <= BigInt(product.stok_min)).length;
  const emptyCount = activeProducts.filter((product) => product.saldo <= 0n).length;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-5 px-5 py-8">
      <HeaderToko
        judul="Katalog & Stok Produk"
        deskripsi="Pantau persediaan & update stok jualan"
        kembali={{ to: "/", label: "← Beranda" }}
        aksi={
          <>
            <Link className="font-label-md font-semibold text-label-md text-primary" to="/stock">
              Catat stok &amp; HPP →
            </Link>
            <Link
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 font-label-md text-label-md text-on-primary"
              to="/products/new"
            >
              <Plus aria-hidden="true" className="size-4" />
              Tambah
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Card className="p-3">
          <p className="font-label-sm text-label-sm text-text-secondary">Produk aktif</p>
          <p className="font-label-lg font-semibold text-label-lg tabular-nums text-on-surface">{activeProducts.length}</p>
        </Card>
        <Card className="p-3">
          <p className="font-label-sm text-label-sm text-text-secondary">Stok aman</p>
          <p className="font-label-lg font-semibold text-label-lg tabular-nums text-status-success">{safeCount}</p>
        </Card>
        <Card className="p-3">
          <p className="font-label-sm text-label-sm text-text-secondary">Menipis</p>
          <p className="font-label-lg font-semibold text-label-lg tabular-nums text-status-warning">{lowCount}</p>
        </Card>
        <Card className="p-3">
          <p className="font-label-sm text-label-sm text-text-secondary">Habis</p>
          <p className="font-label-lg font-semibold text-label-lg tabular-nums text-status-danger">{emptyCount}</p>
        </Card>
      </div>

      <div className="flex flex-col gap-2">
        <label className="relative">
          <span className="sr-only">Cari produk</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
          />
          <Input
            className="pl-9"
            placeholder="Cari nama atau alias produk..."
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label className="flex items-center gap-2 font-body-sm text-body-sm text-text-secondary">
          <input
            checked={showArchived}
            className="size-4 rounded border-border text-primary"
            type="checkbox"
            onChange={(event) => setShowArchived(event.target.checked)}
          />
          Tampilkan produk yang diarsipkan
        </label>
      </div>

      {products.isPending ? (
        <p className="font-body-md text-body-md text-text-secondary">Memuat produk...</p>
      ) : products.error ? (
        <p role="alert" className="font-body-md font-medium text-body-md text-status-danger">
          Gagal memuat produk. Coba muat ulang halaman.
        </p>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed p-6 text-center">
          <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">
            {search ? "Produk tidak ditemukan" : "Belum ada produk"}
          </h2>
          <p className="mt-1 font-body-md text-body-md text-text-secondary">
            {search
              ? "Coba kata kunci lain atau cek alias produk."
              : "Tambah produk pertama supaya bisa dipakai di Smart Paste dan pesanan."}
          </p>
          {!search ? (
            <Link
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 font-label-md text-label-md text-on-primary"
              to="/products/new"
            >
              Tambah produk pertama
            </Link>
          ) : null}
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
