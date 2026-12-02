import { describe, expect, it } from "vitest";

import { BUCKET_GAMBAR, urlGambarPublik } from "./katalog-media.js";

// Fixture: ACC PLAN binding (a) — logo_path menyimpan PATH saja; URL publik
// dibangun dari path + env (pola QRIS: DB menyimpan path, bukan URL absolut).
describe("urlGambarPublik", () => {
  it("membangun URL storage publik dari path", () => {
    expect(BUCKET_GAMBAR).toBe("katalog-media");
    const url = urlGambarPublik("biz-123/uuid.webp");
    expect(url).toContain("/storage/v1/object/public/katalog-media/biz-123/uuid.webp");
  });

  it("menolak URL absolut (harus path) dan path kosong", () => {
    expect(() => urlGambarPublik("https://evil.example/x.png")).toThrow();
    expect(() => urlGambarPublik("http://evil.example/x.png")).toThrow();
    expect(() => urlGambarPublik("")).toThrow();
    expect(() => urlGambarPublik("   ")).toThrow();
  });

  it("menormalkan slash awal berlebih", () => {
    expect(urlGambarPublik("//biz/uuid.webp")).toContain(
      "/storage/v1/object/public/katalog-media/biz/uuid.webp",
    );
  });
});
