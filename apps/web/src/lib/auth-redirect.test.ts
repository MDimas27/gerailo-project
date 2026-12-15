// M1 Extended E7 — G3 tujuan redirect setelah masuk/verifikasi (ACC C5):
// selesai → "/", step 0 / belum setup → "/onboarding-cepat",
// step 1/2 tanpa selesai (legacy) → "/onboarding" (wizard lama).
import { describe, expect, it } from "vitest";
import { completeUrl, skipUrl, tujuanSetelahMasuk } from "./auth-redirect";

describe("auth-redirect — G3 tujuanSetelahMasuk (extended)", () => {
  it("belum punya usaha → /onboarding-cepat", () => {
    expect(tujuanSetelahMasuk({ punyaUsaha: false, onboardingSelesai: false })).toBe(
      "/onboarding-cepat",
    );
  });

  it("onboarding_selesai=true → / (apa pun step-nya)", () => {
    expect(
      tujuanSetelahMasuk({ punyaUsaha: true, onboardingSelesai: true, onboardingStep: 0 }),
    ).toBe("/");
    expect(
      tujuanSetelahMasuk({ punyaUsaha: true, onboardingSelesai: true, onboardingStep: 1 }),
    ).toBe("/");
  });

  it("belum selesai + step 0 → /onboarding-cepat", () => {
    expect(
      tujuanSetelahMasuk({ punyaUsaha: true, onboardingSelesai: false, onboardingStep: 0 }),
    ).toBe("/onboarding-cepat");
    expect(
      tujuanSetelahMasuk({ punyaUsaha: true, onboardingSelesai: false }),
    ).toBe("/onboarding-cepat");
  });

  it("belum selesai + step 1/2 (legacy) → /onboarding", () => {
    expect(
      tujuanSetelahMasuk({ punyaUsaha: true, onboardingSelesai: false, onboardingStep: 1 }),
    ).toBe("/onboarding");
    expect(
      tujuanSetelahMasuk({ punyaUsaha: true, onboardingSelesai: false, onboardingStep: 2 }),
    ).toBe("/onboarding");
  });

  it("Lewati dulu → /onboarding; complete → /", () => {
    expect(skipUrl()).toBe("/onboarding");
    expect(completeUrl()).toBe("/");
  });
});
