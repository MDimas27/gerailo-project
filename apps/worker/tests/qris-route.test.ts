// RED probe + golden test GET /api/public/order/:token/qris (QRIS seller, E1).
// Kontrak: docs/API-CONTRACTS.md §A + rules/00 §13 (rate limit; token tidak
// di-log penuh; 404 paritas agar endpoint tak bisa dipakai mengindeks token).
// QR nonaktif/hapus/token salah → 404 SAMA (tidak bisa diakses publik).
import { Hono } from "hono";
import { describe, expect, it, vi } from "vitest";

import { createQrisRoute } from "../src/routes/qris.js";

const TOKEN = "a".repeat(32);
const URL_QR = "https://storage.test/qris-seller/signed?token=abc";

function buatApp(
  opsi: {
    qris?: { url: string } | null;
    limitOke?: boolean;
    diakses?: boolean;
  } = {},
) {
  const ambilQris = vi.fn(async () => {
    opsi.diakses = true;
    return opsi.qris === undefined ? { url: URL_QR } : opsi.qris;
  });
  const ratelimit = vi.fn(async () => opsi.limitOke ?? true);

  const app = new Hono();
  app.route(
    "/api",
    createQrisRoute({ ambilQris, ratelimit }),
  );

  return { app, ambilQris, ratelimit };
}

describe("GET /api/public/order/:token/qris (tanpa JWT)", () => {
  it("200 + signed URL + no-store saat QR aktif", async () => {
    const { app } = buatApp();
    const res = await app.request(`/api/public/order/${TOKEN}/qris`);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ url: URL_QR });
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("404 saat QR nonaktif/dihapus (ambilQris null)", async () => {
    const { app } = buatApp({ qris: null });
    const res = await app.request(`/api/public/order/${TOKEN}/qris`);

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "QRIS_TIDAK_TERSEDIA" });
  });

  it("404 paritas untuk format token salah (tanpa memanggil storage)", async () => {
    const { app, ambilQris } = buatApp();
    const resSalah = await app.request("/api/public/order/bukan-token/qris");

    expect(resSalah.status).toBe(404);
    const badanSalah = await resSalah.json();

    const resNull = await buatApp({ qris: null }).app.request(
      `/api/public/order/${TOKEN}/qris`,
    );
    expect(await resNull.json()).toEqual(badanSalah);
    expect(ambilQris).not.toHaveBeenCalled();
  });

  it("429 saat rate limit terlampaui", async () => {
    const { app } = buatApp({ limitOke: false });
    const res = await app.request(`/api/public/order/${TOKEN}/qris`);

    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: "TERLALU_SERING" });
  });

  it("tidak memanggil storage saat rate limit habis", async () => {
    const { app, ambilQris } = buatApp({ limitOke: false });
    await app.request(`/api/public/order/${TOKEN}/qris`);

    expect(ambilQris).not.toHaveBeenCalled();
  });
});
