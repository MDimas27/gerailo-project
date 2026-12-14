// M1 G4 — helper OTP (fixture: design/stitch/verifikasi_kode_otp_email/code.html).
import { describe, expect, it } from "vitest";
import {
  bisaResend,
  normalisasiOtp,
  otpLengkap,
  otpSchema,
  sisaDetikResend,
} from "./otp";

describe("otp helper", () => {
  it("normalisasiOtp membuang non-digit dan memotong 6", () => {
    expect(normalisasiOtp("48-29 17x")).toBe("482917");
    expect(normalisasiOtp("1234567890")).toBe("123456");
    expect(normalisasiOtp("abcdef")).toBe("");
  });

  it("otpLengkap hanya true untuk tepat 6 digit", () => {
    expect(otpLengkap("48291")).toBe(false);
    expect(otpLengkap("482917")).toBe(true);
    expect(otpLengkap("48a917")).toBe(false);
  });

  it("otpSchema menolak <6 digit dan non-digit", () => {
    expect(otpSchema.safeParse({ code: "12345" }).success).toBe(false);
    expect(otpSchema.safeParse({ code: "abcdef" }).success).toBe(false);
    expect(otpSchema.safeParse({ code: "482917" }).success).toBe(true);
  });

  it("timer resend 60 dtk → bisa resend di 0", () => {
    expect(sisaDetikResend(0)).toBe(60);
    expect(sisaDetikResend(42)).toBe(18);
    expect(sisaDetikResend(60)).toBe(0);
    expect(sisaDetikResend(999)).toBe(0);
    expect(bisaResend(59)).toBe(false);
    expect(bisaResend(60)).toBe(true);
  });
});
