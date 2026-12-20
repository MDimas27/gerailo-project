// Modul 4 Fase 0 — Landing v4 (/mulai) — konten statis (ACC PLAN 17 Des 2026).
// Vitest count tetap: file ini 3 test; Playwright golden `tests/landing-v4.spec.ts`.
import { describe, expect, it } from "vitest";
import {
  AKAR_MASALAH,
  CTA,
  FOOTER,
  HARGA,
  HERO,
  KREDIBILITAS,
  LABEL_SEGERA,
  NAVIGASI,
  PILAR_SOLUSI,
  SEBELUM_SESUDAH,
  TAUTAN,
  TRUST,
} from "./landing-konten.js";

describe("landing-konten v4 — konten statis Landing v4", () => {
  it("L1: struktur blok lengkap (hero, 3 masalah, 4 perbandingan, 3 pilar, 3 contoh alur, 2 paket)", () => {
    expect(HERO.judul).toBe(
      "Mulai & Besarkan Usaha Tanpa Takut Salah Hitung, Tanpa Terlihat Kecil.",
    );
    expect(HERO.subteks).toContain("chat WhatsApp");
    expect(HERO.trust).toContain("Pembayaran langsung ke rekeningmu");
    expect(KREDIBILITAS.labelContoh).toBe("Contoh perhitungan");
    expect(AKAR_MASALAH.kartu).toHaveLength(3);
    expect(SEBELUM_SESUDAH.baris).toHaveLength(4);
    expect(PILAR_SOLUSI.kartu).toHaveLength(3);
    expect(TRUST.kartu).toHaveLength(3);
    expect(HARGA.judul).toBe("Mulai Gratis untuk Usaha Pertama Anda");
    expect(HARGA.starter.fitur.length).toBeGreaterThan(0);
    expect(HARGA.pro.fitur.length).toBeGreaterThan(0);
  });

  it("L2: CTA + tautan internal/legal/anchors benar dan tanpa dead link", () => {
    expect(TAUTAN).toEqual({
      mulai: "/mulai",
      daftar: "/auth/register",
      masuk: "/auth/login",
      privasi: "/privasi",
      syarat: "/syarat",
    });
    expect(NAVIGASI.map((n) => n.href)).toEqual([
      "#akar-masalah",
      "#sebelum-sesudah",
      "#pilar-solusi",
      "#harga",
    ]);
    expect(FOOTER.tautan.map((t) => t.to)).toEqual(["/privasi", "/syarat"]);
    expect(CTA.hero).toBe("Mulai Gratis Sekarang");
    expect(CTA.akhir).toBe("Buat Toko Pertama Anda");
    expect(CTA.pro).toContain("Segera hadir");
    expect(LABEL_SEGERA).toBe("Segera hadir");
    const semuaTautan: string[] = [...Object.values(TAUTAN), ...NAVIGASI.map((n) => n.href)];
    expect(semuaTautan.every((h) => h !== "#" && !h.includes(".html") && !h.startsWith("../"))).toBe(
      true,
    );
  });

  it("L3: guard klaim terlarang (tanpa harga/kuota/trial/testimoni bernama/klaim permanen)", () => {
    const teks = JSON.stringify({
      HERO,
      KREDIBILITAS,
      AKAR_MASALAH,
      SEBELUM_SESUDAH,
      PILAR_SOLUSI,
      TRUST,
      HARGA,
      FOOTER,
      CTA,
    }).toLowerCase();
    const terlarang = [
      "gratis selamanya",
      "gratis 100%",
      "selamanya",
      "tanpa kartu kredit",
      "mulai 14 hari",
      "coba pro gratis",
      "14 hari",
      "rp49.000",
      "rp39.000",
      "rp468.000",
      "30 order",
      "10 item",
      "mode jasa",
      "garansi",
      "bu rena",
      "hendra",
      "nadia",
    ];
    for (const kata of terlarang) {
      expect(teks).not.toContain(kata);
    }
    expect(teks).toContain("segera hadir");
    expect(teks).toContain("contoh alur");
  });

  it("L4: label Segera hadir hanya area harga; Work Mode live tanpa badge", () => {
    const pilar = JSON.stringify(PILAR_SOLUSI).toLowerCase();
    expect(JSON.stringify(PILAR_SOLUSI)).not.toContain('"workMode":true');
    expect(pilar).toContain("jasa & proyek");
    expect(SEBELUM_SESUDAH.baris.every((b) => b.badgeSesudah === false)).toBe(true);
    const proFitur = HARGA.pro.fitur.find((f) => /foto progres/i.test(f)) ?? "";
    expect(proFitur).toContain("Foto progres pengerjaan, bukti serah terima & multi-status");
    expect(proFitur).not.toMatch(/segera hadir/i);
    expect(JSON.stringify(HARGA).toLowerCase()).toContain("segera hadir");
    expect(JSON.stringify(TRUST).toLowerCase()).not.toContain("foto progres");
  });
});
