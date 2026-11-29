// Route publik M8: GET /api/public/order/:token — tanpa JWT, rate-limited.
// Kontrak: docs/API-CONTRACTS.md §A/§E; rules/00 §13: token salah/rotasi = 404,
// respons hanya kolom publik, token tidak di-log penuh.
import { Hono, type Context } from "hono";

export type PublicOrderPayload = Record<string, unknown>;

export type PublicOrderDeps = {
  fetchOrder: (token: string) => Promise<PublicOrderPayload | null>;
  ratelimit: (kunci: string) => Promise<boolean>;
  /** P1: lapor pembayaran buyer — insert payment_reports (DILAPORKAN). */
  laporPembayaran: (
    token: string,
    jumlah: bigint,
    catatan: string,
  ) => Promise<PublicOrderPayload>;
};

const PATTERN_TOKEN = /^[0-9a-f]{32}$/;
const PATTERN_JUMLAH = /^\d{1,12}$/;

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

  // P1: satu-satunya tulis publik (rules/00 §13) — insert payment_reports
  // (DILAPORKAN) via RPC; TIDAK PERNAH menulis payments/jurnal/orders.status.
  rute.post(
    "/public/order/:token/payment-report",
    async (c: Context) => {
      const token = c.req.param("token") ?? "";

      if (!PATTERN_TOKEN.test(token)) {
        return c.json({ error: "PESANAN_TIDAK_DITEMUKAN" }, 404);
      }

      const ip = c.req.header("CF-Connecting-IP") ?? "tanpa-ip";
      const boleh = await deps.ratelimit(`lapor:${ip}:${token}`);

      if (!boleh) {
        return c.json({ error: "TERLALU_SERING" }, 429);
      }

      let input: { jumlah?: string; catatan?: string };

      try {
        input = await c.req.json();
      } catch {
        return c.json({ error: "INPUT_TIDAK_VALID" }, 400);
      }

      const jumlah = input.jumlah ?? "";

      if (!PATTERN_JUMLAH.test(jumlah) || BigInt(jumlah) <= 0n) {
        return c.json({ error: "JUMLAH_TIDAK_VALID" }, 400);
      }

      const catatan = (input.catatan ?? "").trim();

      if (catatan.length === 0 || catatan.length > 500) {
        return c.json({ error: "CATATAN_WAJIB" }, 400);
      }

      try {
        const hasil = await deps.laporPembayaran(
          token,
          BigInt(jumlah),
          catatan,
        );

        return c.json(hasil, 200, { "Cache-Control": "no-store" });
      } catch (error) {
        const pesan =
          error instanceof Error ? error.message : "LAPOR_GAGAL";

        // Token salah/dirotasi di RPC → 404 seragam dengan GET.
        if (pesan.includes("ORDER_TIDAK_DITEMUKAN")) {
          return c.json({ error: "PESANAN_TIDAK_DITEMUKAN" }, 404);
        }

        return c.json({ error: "LAPOR_GAGAL" }, 502);
      }
    },
  );

  return rute;
}
