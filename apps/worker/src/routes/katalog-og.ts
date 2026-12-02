// Handler halaman /toko/:slug untuk og:image server-side (M9 Fase 1).
// Worker dijalankan lebih dulu untuk /toko/* (wrangler run_worker_first):
// ambil shell SPA lalu suntik meta og per-toko. Slug salah / katalog_aktif=false
// → shell SPA status 404 TANPA meta per-toko (404 paritas, tanpa bocor eksistensi).
import type { Context } from "hono";

import { suntikOg } from "../lib/katalog-og.js";

export type KatalogOgDeps = {
  ambilKatalog: (slug: string) => Promise<Record<string, unknown> | null>;
  ambilAset: (req: Request) => Promise<Response>;
  origin: string;
  supabaseUrl: string;
};

const PATTERN_SLUG = /^[a-z0-9][a-z0-9-]{1,48}$/;

type TokoPublik = {
  nama_toko?: string;
  deskripsi_singkat?: string | null;
  logo_path?: string | null;
  slug?: string;
};

export function katalogOgHandler(deps: KatalogOgDeps) {
  return async (c: Context) => {
    const slug = c.req.param("slug") ?? "";
    const aset = await deps.ambilAset(c.req.raw);
    const tipe = aset.headers.get("content-type") ?? "";

    if (!tipe.includes("text/html")) {
      return aset;
    }

    const html = await aset.text();
    const katalog = PATTERN_SLUG.test(slug)
      ? await deps.ambilKatalog(slug)
      : null;

    if (!katalog) {
      return new Response(html, {
        status: 404,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    const toko = (katalog.toko ?? {}) as TokoPublik;
    const dasarStorage = deps.supabaseUrl.replace(/\/+$/, "");
    const logoUrl = toko.logo_path
      ? `${dasarStorage}/storage/v1/object/public/katalog-media/${toko.logo_path
          .split("/")
          .map(encodeURIComponent)
          .join("/")}`
      : null;

    const hasil = suntikOg(html, {
      slug: toko.slug ?? slug,
      nama: toko.nama_toko ?? "Katalog",
      deskripsi: toko.deskripsi_singkat ?? null,
      logoUrl,
      dasarUrl: deps.origin,
    });

    return new Response(hasil, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  };
}
