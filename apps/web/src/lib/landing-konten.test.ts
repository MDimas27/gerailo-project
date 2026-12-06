// Golden test Task ④ landing minimal (W4-LAUNCH-GATE §3b L1–L3; konten dibekukan
// ACC PLAN 6 Des). Statis: tanpa query Supabase, tanpa dep, tanpa janji berlebihan.
import { describe, expect, it } from "vitest";
import {
  BLOK_CTA,
  BLOK_HERO,
  BLOK_KEJUJURAN,
  BLOK_TIGA_KARTU,
  FOOTER_LINKS,
} from "./landing-konten.js";

describe("landing-konten — konten dibekukan", () => {
  it("L1: tiga blok pitch terisi (hero, 3 kartu, kejujuran)", () => {
    expect(BLOK_HERO.judul.trim().length).toBeGreaterThan(0);
    expect(BLOK_HERO.subteks.trim().length).toBeGreaterThan(0);
    expect(BLOK_TIGA_KARTU.length).toBe(3);
    expect(BLOK_TIGA_KARTU.every((k) => k.judul.trim() && k.isi.trim())).toBe(true);
    expect(BLOK_KEJUJURAN.length).toBeGreaterThanOrEqual(2);
  });

  it("L2: CTA menuju /auth/register + 'Tanpa kartu kredit.'", () => {
    expect(BLOK_CTA.label).toBe("Mulai 14 hari");
    expect(BLOK_CTA.target).toBe("/auth/register");
    expect(BLOK_CTA.keterangan).toContain("Tanpa kartu kredit");
  });

  it("L3: footer 2 link legal + tanpa janji SLA/garansi/fitur belum ada", () => {
    const tautan = FOOTER_LINKS.map((f) => f.target).join(",");
    expect(tautan).toBe("/privasi,/syarat");
    const semua = JSON.stringify([
      BLOK_HERO,
      BLOK_TIGA_KARTU,
      BLOK_KEJUJURAN,
      FOOTER_LINKS,
    ]).toLowerCase();
    expect(semua).not.toContain("sla");
    expect(semua).not.toContain("garansi");
    expect(semua).not.toContain("trial otomatis");
  });
});
