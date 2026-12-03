import { describe, expect, it } from "vitest";

import {
  aktifMobile,
  aktifSidebar,
  navMobile,
  navSidebar,
  pakaiShell,
} from "./nav-items.js";

// Fixture diturunkan dari dokumentasi (bukan implementasi):
// - docs/UI-UX.md §3 (bottom-nav 5 tujuan; sidebar 7 entri verbatim)
// - design/stitch/beranda_operasional/code.html:275 (data-path urutan Stitch)
// - plans/W4-G1-APPSHELL.md keputusan desain #1–#5 + catatan binding ACC PLAN
// Label/urutan anak submenu "Laporan" = persis link laporan di Beranda
// (`home.tsx:126-149`): Laba rugi · Arus kas · Piutang & UMP · Rekap harian.

describe("G1 — daftar nav mobile 5 tujuan (UI-UX §3 + Stitch)", () => {
  it("berurutan, bertipe tujuan yang benar, tepat satu tombol tengah menonjol", () => {
    expect(navMobile.map((t) => t.label)).toEqual([
      "Beranda",
      "Pesanan",
      "Smart Paste",
      "Produk",
      "Keuangan",
    ]);
    expect(navMobile.map((t) => t.path)).toEqual([
      "/",
      "/orders",
      "/paste",
      "/products",
      "/reports/daily",
    ]);
    expect(navMobile.map((t) => t.id)).toEqual([
      "beranda",
      "pesanan",
      "paste",
      "produk",
      "keuangan",
    ]);
    expect(navMobile.filter((t) => t.menonjol)).toHaveLength(1);
    expect(navMobile[2]).toMatchObject({ id: "paste", menonjol: true });
    for (const tujuan of navMobile) {
      expect(tujuan.ikon.length).toBeGreaterThan(0);
    }
  });
});

describe("G2 — semantik aktif mobile (Beranda exact, tujuan lain prefix)", () => {
  it("memetakan path ke entri aktif tanpa dobel dan tanpa aktif palsu", () => {
    const kasus: Array<[string, string | null]> = [
      // Beranda HANYA exact "/" — anti bug klasik "aktif di semua halaman".
      ["/", "beranda"],
      ["/orders", "pesanan"],
      ["/orders/", "pesanan"],
      ["/orders/123", "pesanan"],
      ["/orders/123?tab=semua", "pesanan"],
      ["/paste", "paste"],
      ["/products", "produk"],
      ["/products/abc", "produk"],
      ["/reports/daily", "keuangan"],
      // Mobile tidak punya entri Laporan/Pelanggan/Pengaturan → idle.
      ["/reports/pnl", null],
      ["/customers", null],
      ["/customers/abc", null],
      ["/settings", null],
      ["/stock", null],
    ];

    for (const [path, harapan] of kasus) {
      expect(aktifMobile(path), `aktifMobile(${path})`).toBe(harapan);
    }
  });
});

describe("G2b — semantik aktif sidebar (7 entri §3 + submenu Laporan)", () => {
  it("match prefix per entri; /reports/daily = Keuangan, bukan Laporan", () => {
    const kasus: Array<[string, string | null]> = [
      ["/", "beranda"],
      ["/orders/123", "pesanan"],
      ["/products", "produk"],
      ["/stock", "produk"],
      ["/stock/adjust", "produk"],
      ["/customers", "pelanggan"],
      ["/customers/abc", "pelanggan"],
      ["/reports/daily", "keuangan"],
      ["/reports/pnl", "laporan"],
      ["/reports/cashflow", "laporan"],
      ["/reports/receivables", "laporan"],
      ["/settings", "pengaturan"],
      ["/paste", "paste"],
      ["/paste/confirm", "paste"],
    ];

    for (const [path, harapan] of kasus) {
      expect(aktifSidebar(path), `aktifSidebar(${path})`).toBe(harapan);
    }

    // Anti-dobel: di /reports/daily hanya Keuangan yang aktif.
    expect(aktifSidebar("/reports/daily")).not.toBe("laporan");
  });
});

describe("G3 — fixture pakaiShell (D5 + 3 tambahan founder, rules 00 §13)", () => {
  const TAMPIL = [
    "/",
    "/orders",
    "/paste",
    "/products",
    "/customers",
    "/stock",
    "/reports/daily",
    "/settings",
  ];

  // 19 path tanpa shell (17 baris plan: /auth/* dihitung 3) + 1 wildcard = 20.
  const TANPA = [
    "/auth/login",
    "/auth/register",
    "/auth/callback",
    "/onboarding",
    "/share",
    "/admin/parser",
    "/t/abc123def456",
    "/paste/confirm",
    "/orders/new",
    "/orders/abc-123",
    "/products/new",
    "/products/abc/edit",
    "/stock/adjust",
    "/customers/abc",
    "/reports/pnl",
    "/reports/cashflow",
    "/reports/receivables",
    "/privasi",
    "/syarat",
    "/apa-saja-tidak-dikenal",
  ];

  it("8 halaman shell memakai shell", () => {
    for (const path of TAMPIL) {
      expect(pakaiShell(path), `pakaiShell(${path})`).toBe(true);
    }
  });

  it("20 path publik/sub-halaman TIDAK memakai shell", () => {
    for (const path of TANPA) {
      expect(pakaiShell(path), `pakaiShell(${path})`).toBe(false);
    }
  });

  it("edge: trailing slash & query dinormalisasi, /t/* tetap tanpa shell", () => {
    expect(pakaiShell("/orders/")).toBe(true);
    expect(pakaiShell("/orders?tab=semua")).toBe(true);
    expect(pakaiShell("/reports/daily?bulan=2026-12")).toBe(true);
    expect(pakaiShell("/t/abc?x=1")).toBe(false);
    expect(pakaiShell("/")).toBe(true);
  });
});

describe("G4 — sidebar §3 + Smart Paste (8 entri) + submenu Laporan (Opsi A)", () => {
  it("8 entri berurutan (Smart Paste ditambahkan permintaan founder 3 Des)", () => {
    expect(navSidebar.map((t) => t.label)).toEqual([
      "Beranda",
      "Pesanan",
      "Smart Paste",
      "Produk & Stok",
      "Pelanggan",
      "Keuangan",
      "Laporan",
      "Pengaturan",
    ]);
    for (const tujuan of navSidebar) {
      expect(tujuan.ikon.length).toBeGreaterThan(0);
    }
  });

  it("Laporan = toggle tanpa path, 4 anak persis link laporan Beranda", () => {
    const laporan = navSidebar.find((t) => t.id === "laporan");
    expect(laporan).toBeDefined();
    expect(laporan?.path).toBeUndefined();
    expect(laporan?.anak?.map((a) => a.label)).toEqual([
      "Laba rugi",
      "Arus kas",
      "Piutang & UMP",
      "Rekap harian",
    ]);
    expect(laporan?.anak?.map((a) => a.path)).toEqual([
      "/reports/pnl",
      "/reports/cashflow",
      "/reports/receivables",
      "/reports/daily",
    ]);
  });
});
