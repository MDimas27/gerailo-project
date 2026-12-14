// M1 G1 — schema email login/daftar (fixture: M1-ONBOARDING.md + desain auth lokal).
import { describe, expect, it } from "vitest";
import { emailSchema, loginSchema } from "./auth-schema";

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
