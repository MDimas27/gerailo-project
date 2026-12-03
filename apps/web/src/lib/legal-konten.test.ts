// Unit test konten legal PDP (Task ① W4-LEGAL-PDP).
// Sumber: apps/web/src/lib/legal-konten.ts — konten ditulis sekali, diuji di sini.
import { describe, expect, it } from "vitest";
import {
  KONTAK_KONTROL_DATA,
  KONTEN_PRIVASI,
  KONTEN_SYARAT,
  TANGGAL_BERLAKU,
  type BagianLegal,
} from "./legal-konten.js";

const teksBagian = (bagian: BagianLegal[]) =>
  bagian.map((b) => `${b.judul} ${b.isi.join(" ")}`).join(" ");

const jumlahBagianKosong = (bagian: BagianLegal[]) =>
  bagian.filter(
    (b) => b.judul.trim().length === 0 || b.isi.every((i) => i.trim().length === 0),
  ).length;

describe("legal-konten — kebijakan privasi", () => {
  it("punya cukup banyak bagian dan tidak ada bagian kosong", () => {
    expect(KONTEN_PRIVASI.length).toBeGreaterThanOrEqual(12);
    expect(jumlahBagianKosong(KONTEN_PRIVASI)).toBe(0);
  });

  it("menyebut pihak ketiga yang benar-benar dipakai", () => {
    const t = teksBagian(KONTEN_PRIVASI);
    expect(t).toContain("Supabase");
    expect(t).toContain("Cloudflare");
    expect(t).toContain("WhatsApp");
    expect(t).toContain("PostHog");
  });

  it("merujuk UU PDP No. 27/2022 dan hak subjek data inti", () => {
    const t = teksBagian(KONTEN_PRIVASI);
    expect(t).toContain("UU PDP No. 27/2022");
    expect(t).toContain("akses");
    expect(t).toContain("perbaikan");
    expect(t).toContain("penghapusan");
    expect(t).toContain("penarikan persetujuan");
  });

  it("jujur: menyebut dana pembeli tidak pernah diterima platform", () => {
    const t = teksBagian(KONTEN_PRIVASI).toLowerCase();
    expect(t).toContain("dana");
    expect(t).not.toContain("dokumen lengkap akan tayang");
  });
});

describe("legal-konten — syarat layanan", () => {
  it("punya cukup banyak bagian dan tidak ada bagian kosong", () => {
    expect(KONTEN_SYARAT.length).toBeGreaterThanOrEqual(12);
    expect(jumlahBagianKosong(KONTEN_SYARAT)).toBe(0);
  });

  it("menyebut status pilot dan pembayaran manual", () => {
    const t = teksBagian(KONTEN_SYARAT);
    expect(t).toContain("pilot");
    expect(t.toLowerCase()).toContain("pembayaran");
  });

  it("guard: tidak menjanjikan SLA atau garansi ketersediaan", () => {
    const t = teksBagian(KONTEN_SYARAT);
    expect(t).not.toContain("SLA");
    expect(t).toLowerCase().not.toContain("garansi uptime");
  });

  it("guard: konsisten — platform tidak memegang dana pembeli", () => {
    const t = teksBagian(KONTEN_SYARAT).toLowerCase();
    expect(t).toContain("dana");
    expect(t).not.toContain("midtrans");
  });
});

describe("legal-konten — metadata", () => {
  it("kontak pemilik data nyata (bukan placeholder)", () => {
    const k = KONTAK_KONTROL_DATA;
    expect(k.length).toBeGreaterThanOrEqual(6);
    expect(k).not.toContain("[");
    expect(k).not.toContain("DITENTUKAN");
    const adaEmail = k.includes("@");
    const adaTelepon = /(\+62|62|08)\d{6,}/.test(k);
    expect(adaEmail || adaTelepon).toBe(true);
  });

  it("tanggal berlaku format Indonesia", () => {
    expect(TANGGAL_BERLAKU).toMatch(/^\d{1,2} (Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember) \d{4}$/);
  });
});
