// Route publik katalog toko (M9 Fase 1): GET /api/public/catalog/:slug.
// Kontrak: docs/API-CONTRACTS.md §F + plans/W4-SLICE-B-KATALOG.md V4 —
// tanpa JWT, rate limit 30/menit (ip+slug), no-store, 404 paritas: slug bentuk
// salah = 404 TANPA memanggil RPC; RPC NULL (slug tak ada / katalog mati) =
// badan 404 SAMA (endpoint tak bisa dipakai mengindeks slug/katalog).
import { Hono, type Context } from "hono";

export type KatalogDeps = {
  ambilKatalog: (slug: string) => Promise<unknown | null>;
  ratelimit: (kunci: string) => Promise<boolean>;
};

const PATTERN_SLUG = /^[a-z0-9][a-z0-9-]{1,48}$/;
const PESAN_TIDAK_TERSEDIA = "KATALOG_TIDAK_TERSEDIA";

export function katalogHandler(deps: KatalogDeps) {
  return async (c: Context) => {
    const slug = c.req.param("slug") ?? "";

    if (!PATTERN_SLUG.test(slug)) {
      return c.json({ error: PESAN_TIDAK_TERSEDIA }, 404);
    }

    const ip = c.req.header("CF-Connecting-IP") ?? "tanpa-ip";
    const boleh = await deps.ratelimit(`${ip}:${slug}`);

    if (!boleh) {
      return c.json({ error: "TERLALU_SERING" }, 429);
    }

    const katalog = await deps.ambilKatalog(slug);

    if (!katalog) {
      return c.json({ error: PESAN_TIDAK_TERSEDIA }, 404);
    }

    return c.json(katalog as Record<string, unknown>, 200, {
      // Data katalog publik: tidak boleh disimpan edge/klien (rules/00 §14).
      "Cache-Control": "no-store",
    });
  };
}

export function createKatalogRoute(deps: KatalogDeps) {
  const rute = new Hono();
  rute.get("/public/catalog/:slug", katalogHandler(deps));
  return rute;
}
