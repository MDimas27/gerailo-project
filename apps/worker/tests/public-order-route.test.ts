// RED probe + golden test GET /api/public/order/:token (M8).
// Sumber kontrak: docs/API-CONTRACTS.md §A/§E + rules/00 §13 (rate limit,
// token tidak di-log penuh, respons hanya kolom publik).
import { Hono } from "hono";
import { describe, expect, it, vi } from "vitest";

import { createPublicOrderRoute } from "../src/routes/public-order.js";

const payloadPublik = {
  nomor: "ORD-20261128-001",
  status: "DP_DITERIMA",
  nama_toko: "Warung Sosis A",
  telepon_masked: "0813-****-5678",
  total: "165000",
  dp_dibayar: "100000",
  sisa: "65000",
  items: [{ nama: "Sosis M8", qty: 2, harga_satuan: "75000" }],
};

function buatApp(
  opsi: { order?: Record<string, unknown> | null; limitOke?: boolean } = {},
) {
  const fetchOrder = vi.fn(async () =>
    opsi.order === undefined ? payloadPublik : opsi.order,
  );
  const ratelimit = vi.fn(async () => opsi.limitOke ?? true);
  const consoleLog = vi
    .spyOn(console, "log")
    .mockImplementation(() => undefined);
  const consoleError = vi
    .spyOn(console, "error")
    .mockImplementation(() => undefined);

  const app = new Hono();
  app.route(
    "/api",
    createPublicOrderRoute({ fetchOrder, ratelimit }),
  );

  return { app, fetchOrder, ratelimit, consoleLog, consoleError };
}

describe("GET /api/public/order/:token (tanpa JWT)", () => {
  it("200 + payload RPC apa adanya (hanya kolom publik)", async () => {
    const { app, fetchOrder } = buatApp();
    const token = "ab".repeat(16);
    const respons = await app.request(`/api/public/order/${token}`);
    const json = await respons.json();

    expect(respons.status).toBe(200);
    expect(json).toEqual(payloadPublik);
    expect(fetchOrder).toHaveBeenCalledWith(token);
  });

  it("404 untuk token salah format (tanpa menyentuh fetchOrder)", async () => {
    const { app, fetchOrder } = buatApp();
    const respons = await app.request("/api/public/order/pendek");

    expect(respons.status).toBe(404);
    expect((await respons.json()).error).toBe("PESANAN_TIDAK_DITEMUKAN");
    expect(fetchOrder).not.toHaveBeenCalled();
  });

  it("404 untuk token valid tapi tidak terdaftar / sudah dirotasi", async () => {
    const { app, fetchOrder } = buatApp({ order: null });
    const token = "cd".repeat(16);
    const respons = await app.request(`/api/public/order/${token}`);

    expect(respons.status).toBe(404);
    expect((await respons.json()).error).toBe("PESANAN_TIDAK_DITEMUKAN");
    expect(fetchOrder).toHaveBeenCalledWith(token);
  });

  it("429 saat rate limit menolak (fetchOrder tidak dipanggil)", async () => {
    const { app, fetchOrder } = buatApp({ limitOke: false });
    const token = "ef".repeat(16);
    const respons = await app.request(`/api/public/order/${token}`);

    expect(respons.status).toBe(429);
    expect((await respons.json()).error).toBe("TERLALU_SERING");
    expect(fetchOrder).not.toHaveBeenCalled();
  });

  it("kunci rate limit = IP + token", async () => {
    const { app, ratelimit } = buatApp();
    const token = "11".repeat(16);

    await app.request(`/api/public/order/${token}`, {
      headers: { "CF-Connecting-IP": "203.0.113.9" },
    });

    expect(ratelimit).toHaveBeenCalledWith("203.0.113.9:11111111111111111111111111111111");
  });

  it("token tidak pernah di-log penuh (rules/00 §13)", async () => {
    const { app, consoleLog, consoleError } = buatApp();
    const token = "22".repeat(16);

    await app.request(`/api/public/order/${token}`);

    const semuaLog = [
      ...consoleLog.mock.calls.flat(),
      ...consoleError.mock.calls.flat(),
    ].join("\n");

    expect(semuaLog).not.toContain(token);
  });
});
