// M1 G1 — schema email login/daftar (fixture: M1-ONBOARDING.md + desain auth lokal).
import { describe, expect, it } from "vitest";
import { emailSchema, loginSchema, registerSchema } from "./auth-schema";

describe("auth-schema — G1 email", () => {
  it("email kosong ditolak dengan pesan Indonesia", () => {
    const r = loginSchema.safeParse({ email: "   " });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0]?.message).toMatch(/wajib/i);
    }
  });

  it("email invalid ditolak", () => {
    const r = emailSchema.safeParse("bukan-email");
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0]?.message).toMatch(/tidak valid/i);
    }
  });

  it("email valid lolos (dirapikan trim)", () => {
    const r = loginSchema.safeParse({ email: "  toko@contoh.id  " });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.email).toBe("toko@contoh.id");
    }
  });
});

// M1 G2 — CEK11 consent gate: register wajib consent true; login tidak mewajibkan.
describe("auth-schema — G2 consent gate register", () => {
  it("register menolak privacyConsent=false", () => {
    const r = registerSchema.safeParse({ email: "toko@contoh.id", privacyConsent: false });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0]?.message).toMatch(/menyetujui/i);
    }
  });

  it("register lolos privacyConsent=true", () => {
    const r = registerSchema.safeParse({ email: "toko@contoh.id", privacyConsent: true });
    expect(r.success).toBe(true);
  });

  it("login tidak memerlukan privacyConsent", () => {
    const r = loginSchema.safeParse({ email: "toko@contoh.id" });
    expect(r.success).toBe(true);
  });
});
