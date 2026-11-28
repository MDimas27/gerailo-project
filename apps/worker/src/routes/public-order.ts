// Route publik M8: GET /api/public/order/:token — tanpa JWT, rate-limited.
// Kontrak: docs/API-CONTRACTS.md §A/§E; rules/00 §13: token salah/rotasi = 404,
// respons hanya kolom publik, token tidak di-log penuh.
import { Hono, type Context } from "hono";

export type PublicOrderPayload = Record<string, unknown>;

export type PublicOrderDeps = {
  fetchOrder: (token: string) => Promise<PublicOrderPayload | null>;
  ratelimit: (kunci: string) => Promise<boolean>;
};

const PATTERN_TOKEN = /^[0-9a-f]{32}$/;

export function publicOrderHandler(deps: PublicOrderDeps) {
  return async (c: Context) => {
    const token = c.req.param("token") ?? "";

    // Format salah dan token yang tidak terdaftar diberi respons sama
    // supaya endpoint tidak bisa dipakai untuk mengindeks token.
    if (!PATTERN_TOKEN.test(token)) {
      return c.json({ error: "PESANAN_TIDAK_DITEMUKAN" }, 404);
    }

    const ip = c.req.header("CF-Connecting-IP") ?? "tanpa-ip";
    const boleh = await deps.ratelimit(`${ip}:${token}`);

    if (!boleh) {
      return c.json({ error: "TERLALU_SERING" }, 429);
    }

    const order = await deps.fetchOrder(token);

    if (!order) {
      return c.json({ error: "PESANAN_TIDAK_DITEMUKAN" }, 404);
    }

    return c.json(order, 200, {
      // Halaman publik: jangan disimpan antar pengguna/edge.
      "Cache-Control": "no-store",
    });
  };
}

export function createPublicOrderRoute(deps: PublicOrderDeps) {
  const rute = new Hono();

  rute.get("/public/order/:token", publicOrderHandler(deps));

  return rute;
}
