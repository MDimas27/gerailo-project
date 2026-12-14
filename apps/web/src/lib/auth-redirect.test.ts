// M1 G3 — tujuan redirect setelah masuk (fixture: M1-ONBOARDING.md:14, ROADMAP DoD#9).
import { describe, expect, it } from "vitest";
import { tujuanSetelahMasuk } from "./auth-redirect";

describe("auth-redirect — G3 tujuanSetelahMasuk", () => {
  it("belum punya usaha → /onboarding", () => {
    expect(tujuanSetelahMasuk({ punyaUsaha: false, onboardingSelesai: false })).toBe("/onboarding");
  });

  it("punya usaha tapi onboarding belum selesai → /onboarding", () => {
    expect(tujuanSetelahMasuk({ punyaUsaha: true, onboardingSelesai: false })).toBe("/onboarding");
  });

  it("punya usaha & onboarding selesai → /", () => {
    expect(tujuanSetelahMasuk({ punyaUsaha: true, onboardingSelesai: true })).toBe("/");
  });
});
