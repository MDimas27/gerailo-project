// Golden test route publik GET /api/public/catalog/:slug (M9 Fase 1).
// Kontrak: plans/W4-SLICE-B-KATALOG.md V4 + docs/API-CONTRACTS.md §F
// (rate limit 30/menit, no-store, 404 paritas slug salah/katalog mati,
// slug tidak di-log penuh; pola qris-route.test.ts).
import { Hono } from "hono";
import { describe, expect, it, vi } from "vitest";

import { createKatalogRoute } from "../src/routes/katalog.js";

const SLUG = "toko-rena";
const KATALOG = {
  toko: { nama_toko: "Dapur Rena", slug: SLUG },
  produk: [{ id: "p1", nama: "Sambal Cumi" }],
};

function buatApp(
  opsi: { katalog?: unknown | null; limitOke?: boolean } = {},
) {
  const ambilKatalog = vi.fn(async () =>
    opsi.katalog === undefined ? KATALOG : opsi.katalog,
  );
  const ratelimit = vi.fn(async () => opsi.limitOke ?? true);

  const app = new Hono();
  app.route("/api", createKatalogRoute({ ambilKatalog, ratelimit }));

  return { app, ambilKatalog, ratelimit };
}

describe("GET /api/public/catalog/:slug (tanpa JWT)", () => {
  it("200 + {toko, produk} + no-store", async () => {
    const { app } = buatApp();
    const res = await app.request(`/api/public/catalog/${SLUG}`);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(KATALOG);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("404 paritas slug salah (format tidak valid, tanpa memanggil RPC)", async () => {
    const { app, ambilKatalog } = buatApp();
    const res = await app.request("/api/public/catalog/Bukan_Slug!");

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "KATALOG_TIDAK_TERSEDIA" });
    expect(ambilKatalog).not.toHaveBeenCalled();
  });

  it("404 paritas saat RPC null (slug tak ada / katalog mati) — badan sama", async () => {
    const badanSalah = await (
      await buatApp().app.request("/api/public/catalog/Bukan_Slug!")
    ).json();
    const res = await buatApp({ katalog: null }).app.request(
      `/api/public/catalog/${SLUG}`,
    );

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual(badanSalah);
  });

  it("429 saat rate limit terlampaui (tanpa memanggil RPC)", async () => {
    const { app, ambilKatalog } = buatApp({ limitOke: false });
    const res = await app.request(`/api/public/catalog/${SLUG}`);

    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: "TERLALU_SERING" });
    expect(ambilKatalog).not.toHaveBeenCalled();
  });

  it("kunci ratelimit memakai ip + slug (bukan slug saja)", async () => {
    const { app, ratelimit } = buatApp();
    await app.request(`/api/public/catalog/${SLUG}`, {
      headers: { "CF-Connecting-IP": "10.1.2.3" },
    });

    expect(ratelimit).toHaveBeenCalledWith(`10.1.2.3:${SLUG}`);
  });
});
