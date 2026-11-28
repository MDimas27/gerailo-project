// RED probe + golden test guard SW: service worker TIDAK melayani /t/* dari
// cache (rules/00 §13 — halaman pembeli publik harus selalu status terbaru).
// Probe membaca sumber vite.config.ts (konfigurasi workbox), bukan bundle.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sumber = readFileSync(
  new URL("../../vite.config.ts", import.meta.url),
  "utf-8",
);

describe("workbox: /t/* tidak dilayani dari cache service worker", () => {
  it("navigateFallbackDenylist mengecualikan rute /t/", () => {
    const denylist = sumber.match(/navigateFallbackDenylist:\s*\[([^\]]*)\]/);

    expect(denylist).not.toBeNull();
    // Sumber memakai pola regex /^\/t\// — cocokkan bentuk ters-escape-nya.
    expect(denylist?.[1]).toContain("\\/t\\/");
  });

  it("tidak ada runtime caching yang menyimpan respons API publik", () => {
    expect(sumber).not.toMatch(/runtimeCaching/);
  });
});
