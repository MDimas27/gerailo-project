// Golden test Task ③ consent PDP (W4-LAUNCH-GATE §3b; ACC founder 6 Des).
// Tanpa migrasi: timestamp disimpan ke auth user_metadata (bukan kolom
// businesses — 0002 revoke update kolom; temuan skema dicatat sebagai backlog).
import { describe, expect, it } from "vitest";
import {
  TEKS_CONSENT,
  butuhPersetujuan,
  timestampSekarang,
} from "./consent-pdp.js";

describe("consent-pdp — gate registrasi (DoD #8)", () => {
  it("C1: kirim OTP diblokir selama belum setuju; lolos setelah setuju", () => {
    expect(butuhPersetujuan(false)).toBe(true);
    expect(butuhPersetujuan(true)).toBe(false);
  });

  it("C2: timestamp consent = ISO 8601 (timestamp saja, tanpa PII)", () => {
    expect(timestampSekarang()).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/);
  });

  it("C3: teks wajib memuat tautan dokumen legal (tanpa janji berlebihan)", () => {
    expect(TEKS_CONSENT).toContain("Kebijakan Privasi");
    expect(TEKS_CONSENT).toContain("Syarat Layanan");
    expect(TEKS_CONSENT.toLowerCase()).not.toContain("sla");
  });
});
