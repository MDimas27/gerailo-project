// Track B-3 Partial — OTP Custom golden test (OT-1..OT-4)
// Fixture: packages/supabase/templates/magic_link.html, packages/supabase/config.toml,
// docs/ENV-SETUP.md §4.1, apps/web/src/lib/otp.ts + auth-redirect.ts.
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { tujuanSetelahMasuk } from "./auth-redirect";
import { otpLengkap, otpSchema } from "./otp";

const ROOT = resolve(__dirname, "../../../..");
const REF = process.env.B3P_REF ?? "HEAD";

function dariHead(rel: string): string {
  return execFileSync("git", ["show", `${REF}:${rel}`], {
    cwd: ROOT,
    encoding: "utf8",
  });
}

describe("OTP Custom (template 6 digit {{ .Token }})", () => {
  it("OT-1: template email mengandung {{ .Token }} tanpa {{ .ConfirmationURL }}", () => {
    const template = dariHead("packages/supabase/templates/magic_link.html");
    expect(template).toContain("{{ .Token }}");
    expect(template).not.toContain("{{ .ConfirmationURL }}");
  });

  it("OT-2: kode OTP tepat 6 digit numerik", () => {
    const config = dariHead("packages/supabase/config.toml");
    expect(config).toMatch(/otp_length\s*=\s*6\b/);
    expect(otpLengkap("482917")).toBe(true);
    expect(otpLengkap("48291")).toBe(false);
    expect(otpLengkap("48291a")).toBe(false);
    expect(otpSchema.safeParse({ code: "482917" }).success).toBe(true);
    expect(otpSchema.safeParse({ code: "48291" }).success).toBe(false);
  });

  it("OT-3: expiry OTP ≤ 600 detik (10 menit)", () => {
    const config = dariHead("packages/supabase/config.toml");
    const m = config.match(/otp_expiry\s*=\s*(\d+)/);
    expect(m).not.toBeNull();
    expect(Number(m?.[1])).toBeLessThanOrEqual(600);
    expect(Number(m?.[1])).toBeGreaterThan(0);
  });

  it("OT-4: subjek template + redirect pasca-verifikasi ke /onboarding-cepat", () => {
    const config = dariHead("packages/supabase/config.toml");
    expect(config).toContain('subject = "Kode Verifikasi Gerailo"');
    const env = dariHead("docs/ENV-SETUP.md");
    expect(env).toContain("Kode Verifikasi Gerailo");
    expect(env).toContain("{{ .Token }}");
    expect(
      tujuanSetelahMasuk({
        punyaUsaha: false,
        onboardingSelesai: false,
        onboardingStep: 0,
      }),
    ).toBe("/onboarding-cepat");
  });
});
