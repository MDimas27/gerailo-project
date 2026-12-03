// Unit test konten legal PDP (Task ① W4-LEGAL-PDP).
// Sumber: apps/web/src/lib/legal-konten.ts — konten ditulis sekali, diuji di sini.
import { describe, expect, it } from "vitest";
import {
  KONTAK_KONTROL_DATA,
  KONTAK_WA_NOMOR,
  KONTEN_PRIVASI,
  KONTEN_SYARAT,
  TANGGAL_BERLAKU,
  TANGGAL_PERBARUAN,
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
    expect(t).toContain("menarik persetujuan");
  });

  it("jujur: menyebut dana pembeli tidak pernah diterima platform", () => {
    const t = teksBagian(KONTEN_PRIVASI).toLowerCase();
    expect(t).toContain("dana");
    expect(t).not.toContain("dokumen lengkap akan tayang");
  });

  it("ACC a: AI fallback = penyedia layanan AI pihak ketiga", () => {
    const t = teksBagian(KONTEN_PRIVASI);
    expect(t).toContain("Penyedia layanan AI pihak ketiga");
    expect(t).toContain("proses teks pesanan terjadi di pihak ketiga");
  });

  it("ACC c: hasil AI dikonfirmasi manusia + keberatan pemrosesan otomatis", () => {
    const t = teksBagian(KONTEN_PRIVASI);
    expect(t).toContain("Hasil AI selalu dikonfirmasi manusia sebelum disimpan");
    expect(t).toContain("keberatan atas pemrosesan otomatis");
  });

  it("ACC b: klausul peran penjual atas data pelanggan, Gerailo = platform", () => {
    const t = teksBagian(KONTEN_PRIVASI);
    expect(t).toContain("data pribadi pelanggan yang diinput");
    expect(t).toContain("bertindak sebagai platform");
  });

  it("ACC d: tanggal berlaku & perbaruan tampil di kedua dokumen", () => {
    expect(TANGGAL_BERLAKU).toBe("3 Desember 2026");
    expect(TANGGAL_PERBARUAN).toBe("3 Desember 2026");
    expect(teksBagian(KONTEN_PRIVASI)).toContain("berlaku sejak 3 Desember 2026");
    expect(teksBagian(KONTEN_SYARAT)).toContain("berlaku sejak 3 Desember 2026");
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
    expect(t.toLowerCase()).not.toContain("garansi uptime");
  });

  it("guard: konsisten — platform tidak memegang dana pembeli", () => {
    const t = teksBagian(KONTEN_SYARAT).toLowerCase();
    expect(t).toContain("dana");
    expect(t).not.toContain("midtrans");
  });
});

describe("legal-konten — metadata", () => {
  it("kontak perlindungan data: WhatsApp + respons ≤1×24 jam (format ACC founder)", () => {
    const k = KONTAK_KONTROL_DATA;
    expect(k).toContain("Kontak perlindungan data");
    expect(k).toContain("WhatsApp");
    expect(k).toContain("+62");
    expect(k).toContain("respons ≤1×24 jam pada hari kerja");
    expect(k).not.toContain("[");
    expect(k).not.toContain("DITENTUKAN");
  });

  it("nomor WA konstanta terpisah supaya mudah diganti founder", () => {
    expect(KONTAK_WA_NOMOR.startsWith("+62")).toBe(true);
    expect(KONTAK_KONTROL_DATA).toContain(KONTAK_WA_NOMOR);
  });

  it("guard founder: nomor WA TIDAK boleh placeholder (8xx / <9 digit)", () => {
    expect(KONTAK_WA_NOMOR).not.toContain("8xx-xxxx");
    const digit = KONTAK_WA_NOMOR.replace(/\D/g, "").slice(2);
    expect(digit.length).toBeGreaterThanOrEqual(9);
    expect(/^8[1-9]\d*$/.test(digit)).toBe(true);
  });

  it("tanggal berlaku & perbaruan format Indonesia", () => {
    const pola = /^\d{1,2} (Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember) \d{4}$/;
    expect(TANGGAL_BERLAKU).toMatch(pola);
    expect(TANGGAL_PERBARUAN).toMatch(pola);
  });
});
