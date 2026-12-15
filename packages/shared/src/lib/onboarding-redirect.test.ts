// M1 Extended E5 — redirect onboarding cepat (ACC C5/C7: satu layar + Lewati dulu → /onboarding).
import { describe, expect, it } from "vitest";
import { completeUrl, nextStepUrl, skipUrl } from "./onboarding-redirect";

describe("onboarding-redirect — nextStep/skip/complete", () => {
  it("belum selesai → /onboarding-cepat", () => {
    expect(nextStepUrl({ onboardingSelesai: false })).toBe("/onboarding-cepat");
  });

  it("sudah selesai → /", () => {
    expect(nextStepUrl({ onboardingSelesai: true })).toBe("/");
  });

  it("Lewati dulu → wizard lama /onboarding", () => {
    expect(skipUrl()).toBe("/onboarding");
  });

  it("complete → /", () => {
    expect(completeUrl()).toBe("/");
  });
});
