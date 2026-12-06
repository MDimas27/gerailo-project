import { describe, expect, it } from "vitest";

import { formatRupiahRingkas } from "./uang-ringkas";

// Fixture: aturan uang AGENTS (BIGINT = string dari Supabase, satu-satunya
// sumber parse/format = packages/shared/src/money.ts) + UI-UX §2 (angka
// tabular, bahasa ringkas untuk kartu sempit). Nilai emas = plan
// W4-UI-STITCH-1-ORDER §4 #1–#6.
describe("formatRupiahRingkas", () => {
  it("#1 ratus ribu → 'rb'", () => {
    expect(formatRupiahRingkas(180_000)).toBe("Rp180 rb");
  });

  it("#2 juta → 'jt' satu desimal koma", () => {
    expect(formatRupiahRingkas(1_200_000)).toBe("Rp1,2 jt");
  });

  it("#3 di bawah seribu apa adanya", () => {
    expect(formatRupiahRingkas(950)).toBe("Rp950");
  });

  it("#4 nol eksplisit", () => {
    expect(formatRupiahRingkas(0)).toBe("Rp0");
  });

  it("#5 input STRING BIGINT dari Supabase diparse via money.ts", () => {
    expect(formatRupiahRingkas("380000")).toBe("Rp380 rb");
  });

  it("#6 negatif ditolak (uang tidak pernah negatif di konteks ini)", () => {
    expect(() => formatRupiahRingkas(-1)).toThrow();
  });
});
