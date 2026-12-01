// Route publik QRIS seller (E1): GET /api/public/order/:token/qris — tanpa JWT,
// rate-limited. Signed URL dibuat di Worker (secret service_role) dan HANYA bila
// RPC `get_public_qris` mengembalikan path (QR aktif). Token salah, QR nonaktif,
// atau QR dihapus → 404 SAMA (paritas; endpoint tak bisa dipakai mengindeks token).
import { Hono, type Context } from "hono";

export type QrisDeps = {
  ambilQris: (token: string) => Promise<{ url: string } | null>;
  ratelimit: (kunci: string) => Promise<boolean>;
};

const PATTERN_TOKEN = /^[0-9a-f]{32}$/;
const PESAN_TIDAK_TERSEDIA = "QRIS_TIDAK_TERSEDIA";

export function qrisHandler(deps: QrisDeps) {
  return async (c: Context) => {
    const token = c.req.param("token") ?? "";

    if (!PATTERN_TOKEN.test(token)) {
      return c.json({ error: PESAN_TIDAK_TERSEDIA }, 404);
    }

    const ip = c.req.header("CF-Connecting-IP") ?? "tanpa-ip";
    const boleh = await deps.ratelimit(`${ip}:${token}`);

    if (!boleh) {
      return c.json({ error: "TERLALU_SERING" }, 429);
    }

    const qris = await deps.ambilQris(token);

    if (!qris) {
      return c.json({ error: PESAN_TIDAK_TERSEDIA }, 404);
    }

    return c.json({ url: qris.url }, 200, {
      // Halaman publik: signed URL tidak boleh disimpan edge/klien.
      "Cache-Control": "no-store",
    });
  };
}

export function createQrisRoute(deps: QrisDeps) {
  const rute = new Hono();
  rute.get("/public/order/:token/qris", qrisHandler(deps));
  return rute;
}
