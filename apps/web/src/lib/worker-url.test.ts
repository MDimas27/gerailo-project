// Golden test worker-url (koreksi domain app.gerailo.com, 4 Des 2026):
// build produksi WAJIB same-origin (""), dev boleh memakai URL Worker terpisah.
import { describe, expect, it } from "vitest";
import { hitungWorkerBaseUrl } from "./worker-url.js";

describe("worker-url", () => {
  it("produksi (dev=false) → path relatif (same-origin), abaikan env", () => {
    expect(hitungWorkerBaseUrl(false, "https://gerailo-production.mdimas-jobs.workers.dev")).toBe("");
    expect(hitungWorkerBaseUrl(false)).toBe("");
  });

  it("dev dengan env → env tanpa slash akhir", () => {
    expect(hitungWorkerBaseUrl(true, "http://localhost:8787/")).toBe("http://localhost:8787");
  });

  it("dev tanpa env → default lokal 8787", () => {
    expect(hitungWorkerBaseUrl(true)).toBe("http://localhost:8787");
  });
});
