// Unit test GET /api/public/work-order/:token (Fase 7 / T6.2).
// Sumber kontrak: plans/W4-WORK-ORDER.md §2.7/§4 WO-19 + rules/00 §13:
// rate limit 30/menit (ip+token), no-store, 404 paritas, foto signed URL TTL
// 600 dtk (storage_path dibuang), token tidak di-log penuh.
import { Hono } from "hono";
import { describe, expect, it, vi } from "vitest";

import { createPublicWorkOrderRoute } from "../src/routes/work-order.js";

const TOKEN = "wrk_0123456789abcdef0123456789abcdef";
const PATH_A = "biz-1/wo-1/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg";
const PATH_B = "biz-1/wo-1/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.jpg";

const payloadPublik = {
  nomor: "WRK-20261221-001",
  title: "Servis AC Siti",
  status: "completed",
  pic_phone: "0812-****-7890",
  estimated_total: "500000",
  sisa_tagihan: "0",
  received_by: "Ibu Ratna",
  photos: [
    { type: "before", caption: "Sebelum", uploaded_at: "2026-12-21T03:00:00Z", storage_path: PATH_A },
    { type: "after", caption: "Sesudah", uploaded_at: "2026-12-21T04:00:00Z", storage_path: PATH_B },
  ],
};

function buatApp(
  opsi: {
    wo?: Record<string, unknown> | null;
    limitOke?: boolean;
    signGagal?: boolean;
  } = {},
) {
  const fetchWorkOrder = vi.fn(async () =>
    opsi.wo === undefined ? payloadPublik : opsi.wo,
  );
  const signPhoto = vi.fn(async (path: string) => {
    if (opsi.signGagal) return null;
    return `https://contoh.supabase.co/storage/v1/object/sign/work-order-photos/${path}?token=tanda`;
  });
  const ratelimit = vi.fn(async () => opsi.limitOke ?? true);
  const consoleLog = vi.spyOn(console, "log").mockImplementation(() => undefined);
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

  const app = new Hono();
  app.route("/api", createPublicWorkOrderRoute({ fetchWorkOrder, signPhoto, ratelimit }));

  return { app, fetchWorkOrder, signPhoto, ratelimit, consoleLog, consoleError };
}

describe("GET /api/public/work-order/:token (tanpa JWT)", () => {
  it("200 + no-store + foto menjadi signed URL tanpa storage_path", async () => {
    const { app, fetchWorkOrder, signPhoto } = buatApp();
    const respons = await app.request(`/api/public/work-order/${TOKEN}`);
    const teks = await respons.text();
    const json = JSON.parse(teks) as {
      photos: Array<Record<string, unknown>>;
      nomor: string;
    };

    expect(respons.status).toBe(200);
    expect(respons.headers.get("cache-control")).toContain("no-store");
    expect(json.nomor).toBe("WRK-20261221-001");
    expect(signPhoto).toHaveBeenCalledWith(PATH_A);
    expect(signPhoto).toHaveBeenCalledWith(PATH_B);
    expect(json.photos).toHaveLength(2);
    for (const foto of json.photos) {
      expect(typeof foto.url).toBe("string");
      expect(String(foto.url)).toContain("/storage/v1/object/sign/");
      expect("storage_path" in foto).toBe(false);
    }
    expect(teks).not.toContain("storage_path");
    expect(fetchWorkOrder).toHaveBeenCalledWith(TOKEN);
  });

  it("404 untuk format token salah (tanpa fetch/sign)", async () => {
    const { app, fetchWorkOrder, signPhoto } = buatApp();
    const respons = await app.request("/api/public/work-order/abc");
    const json = (await respons.json()) as { error: string };

    expect(respons.status).toBe(404);
    expect(json.error).toBe("WORK_ORDER_TIDAK_DITEMUKAN");
    expect(fetchWorkOrder).not.toHaveBeenCalled();
    expect(signPhoto).not.toHaveBeenCalled();
  });

  it("404 paritas untuk token tidak terdaftar / sudah dirotasi", async () => {
    const { app, fetchWorkOrder } = buatApp({ wo: null });
    const respons = await app.request(`/api/public/work-order/${TOKEN}`);
    const json = (await respons.json()) as { error: string };

    expect(respons.status).toBe(404);
    expect(json.error).toBe("WORK_ORDER_TIDAK_DITEMUKAN");
    expect(fetchWorkOrder).toHaveBeenCalledWith(TOKEN);
  });

  it("429 saat rate limit menolak (fetch tidak dipanggil)", async () => {
    const { app, fetchWorkOrder } = buatApp({ limitOke: false });
    const respons = await app.request(`/api/public/work-order/${TOKEN}`);
    const json = (await respons.json()) as { error: string };

    expect(respons.status).toBe(429);
    expect(json.error).toBe("TERLALU_SERING");
    expect(fetchWorkOrder).not.toHaveBeenCalled();
  });

  it("kunci rate limit = IP + token", async () => {
    const { app, ratelimit } = buatApp();
    await app.request(`/api/public/work-order/${TOKEN}`, {
      headers: { "CF-Connecting-IP": "203.0.113.7" },
    });
    expect(ratelimit).toHaveBeenCalledWith(`203.0.113.7:${TOKEN}`);
  });

  it("token tidak pernah di-log penuh", async () => {
    const { app, consoleLog, consoleError } = buatApp();
    await app.request(`/api/public/work-order/${TOKEN}`);
    const semuaLog = [...consoleLog.mock.calls.flat(), ...consoleError.mock.calls.flat()].join("\n");
    expect(semuaLog).not.toContain(TOKEN);
  });

  it("penandatanganan gagal → url null, tetap tanpa storage_path", async () => {
    const { app } = buatApp({ signGagal: true });
    const respons = await app.request(`/api/public/work-order/${TOKEN}`);
    const teks = await respons.text();
    const json = JSON.parse(teks) as { photos: Array<{ url: unknown }> };

    expect(respons.status).toBe(200);
    expect(json.photos.every((p) => p.url === null)).toBe(true);
    expect(teks).not.toContain("storage_path");
  });

  it("payload tanpa photos → photos array kosong (aman)", async () => {
    const { app } = buatApp({
      wo: { nomor: "WRK-1", title: "X", status: "survey" },
    });
    const respons = await app.request(`/api/public/work-order/${TOKEN}`);
    const json = (await respons.json()) as { photos: unknown[] };

    expect(respons.status).toBe(200);
    expect(json.photos).toEqual([]);
  });
});
