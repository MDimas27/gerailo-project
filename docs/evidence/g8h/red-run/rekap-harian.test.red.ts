// Test helper tab Rekap Harian 0029 — grouping 7 hari WIB (neto reversi,
// pola G8c `useKasRentangWib` — Σ journal_lines WIB eksak), mapping metode
// bayar kanal → label jujur (TANPA nama bank — backlog #115-9), template WA
// nol PII/token (pola wa-update.ts).
// Sumber: design/stitch/tab_rekap_harian/code.html (STEP 0 §3d) + ruling Q5-i
// (badge "Seimbang" DIHILANGKAN — tanpa tutup kas fisis) + #113 N3 kalender WIB.
import { describe, expect, it } from "vitest";

import {
  formatRekapWa,
  groupingRekapWib,
  labelMetodeBayar,
  rekapMetodeBayar,
  type BarisKasWib,
} from "./rekap-harian.js";

const SEKARANG = new Date("2026-12-10T09:00:00Z"); // WIB 16:00, 10 Des 2026

const kas = (
  tanggal: string,
  debit: bigint | number,
  kredit: bigint | number,
  kode: string = "1-1010",
): BarisKasWib => ({
  tanggal,
  debit,
  kredit,
  kode,
});

/** Ambil bucket terakhir dengan guard ketat (noUncheckedIndexedAccess). */
function terakhir(hari: { tanggalIso: string; masuk: bigint; keluar: bigint; selisih: bigint; order: number }[]) {
  const h = hari[hari.length - 1];
  if (!h) throw new Error("bucket hari terakhir hilang");
  return h;
}

describe("groupingRekapWib (0029 — 7 hari kalender WIB)", () => {
  it("7 bucket termasuk hari ini; angka kas neto per baris (pola G8c)", () => {
    const hari = groupingRekapWib(
      SEKARANG,
      [
        kas("2026-12-10T09:00:00Z", 2000000, 0),
        kas("2026-12-10T02:00:00Z", 0, 655000),
        kas("2026-12-03T09:00:00Z", 1000, 0),
      ],
      [],
    );
    expect(hari.length).toBe(7);
    const hariIni = terakhir(hari);
    expect(hariIni.tanggalIso).toBe("2026-12-10");
    expect(hariIni.masuk).toBe(2000000n);
    expect(hariIni.keluar).toBe(655000n);
    expect(hariIni.selisih).toBe(1345000n);
  });

  it("baris kas di luar window 7 hari dibuang", () => {
    const hari = groupingRekapWib(SEKARANG, [kas("2026-12-01T00:00:00Z", 5000, 0)], []);
    const total = hari.reduce((a, h) => a + h.masuk, 0n);
    expect(total).toBe(0n);
  });

  it("batas tengah malam WIB (#113 N3): 16:59Z = hari sebelumnya; 17:00Z = hari berikutnya", () => {
    const hari = groupingRekapWib(
      new Date("2026-12-10T17:01:00Z"),
      [
        kas("2026-12-09T16:59:00Z", 1000, 0), // WIB 23:59 → 9 Des
        kas("2026-12-09T17:00:00Z", 2000, 0), // WIB 00:00 → 10 Des
      ],
      [],
    );
    const map = new Map(hari.map((h) => [h.tanggalIso, h]));
    expect(map.get("2026-12-09")?.masuk).toBe(1000n);
    expect(map.get("2026-12-10")?.masuk).toBe(2000n);
  });

  it("neto reversi: masuk diikuti reversi (kredit) = keluar; selisih jujur", () => {
    const hari = groupingRekapWib(
      SEKARANG,
      [
        kas("2026-12-10T03:00:00Z", 2000, 0),
        kas("2026-12-10T04:00:00Z", 0, 5000),
        kas("2026-12-10T05:00:00Z", 5000, 0), // reversi dari baris kedua
      ],
      [],
    );
    const hariIni = terakhir(hari);
    expect(hariIni.masuk).toBe(7000n);
    expect(hariIni.keluar).toBe(5000n);
    expect(hariIni.selisih).toBe(2000n);
  });

  it("GUARD KODE: shape REST (accounts.kode) + shape fixture (kode) — baris bukan Kas/Bank TIDAK dihitung (temuan smoke 0029)", () => {
    const hari = groupingRekapWib(
      SEKARANG,
      [
        { tanggal: "2026-12-10T03:00:00Z", debit: 65000, kredit: 0, accounts: { kode: "1-1010" } }, // T1 kas (shape REST)
        { tanggal: "2026-12-10T03:00:00Z", debit: 0, kredit: 65000, kode: "4-4010" }, // pendapatan (bukan kas!)
        { tanggal: "2026-12-10T04:00:00Z", debit: 25000, kredit: 0, accounts: { kode: "6-6010" } }, // beban (bukan kas!)
        { tanggal: "2026-12-10T04:00:00Z", debit: 0, kredit: 25000, accounts: { kode: "1-1010" } }, // T9 kas keluar
        { tanggal: "2026-12-10T05:00:00Z", debit: 0, kredit: 1000, accounts: null }, // embed null
      ],
      [],
    );
    const hariIni = terakhir(hari);
    expect(hariIni.masuk).toBe(65000n);
    expect(hariIni.keluar).toBe(25000n);
    expect(hariIni.selisih).toBe(40000n);
  });

  it("count order per hari dari orders.created_at (WIB)", () => {
    const hari = groupingRekapWib(
      SEKARANG,
      [],
      [
        { tanggal: "2026-12-10T01:00:00Z" },
        { tanggal: "2026-12-10T03:00:00Z" },
        { tanggal: "2026-12-08T01:00:00Z" },
      ],
    );
    expect(hari[hari.length - 1]?.order).toBe(2);
    expect(hari[hari.length - 3]?.order).toBe(1);
  });
});

describe("labelMetodeBayar (kanal → label jujur tanpa nama bank)", () => {
  it("mapping kanal kanonik", () => {
    expect(labelMetodeBayar("MANUAL")).toBe("Transfer");
    expect(labelMetodeBayar("COD")).toBe("Kas Tunai / COD");
    expect(labelMetodeBayar("QRIS")).toBe("QRIS");
    expect(labelMetodeBayar("VA")).toBe("Virtual Account");
    expect(labelMetodeBayar("E_WALLET")).toBe("E-Wallet");
    expect(labelMetodeBayar("MIDTRANS")).toBe("Midtrans");
    expect(labelMetodeBayar("LAINNYA")).toBe("Lainnya");
  });

  it("kanal tak dikenal → Lainnya (bukan karangan)", () => {
    expect(labelMetodeBayar("TELEPATI")).toBe("Lainnya");
  });
});

describe("rekapMetodeBayar (Σ per kanal)", () => {
  it("Σ per label; bigint dari kolom", () => {
    const hasil = rekapMetodeBayar([
      { kanal: "MANUAL", jumlah: 1000000 },
      { kanal: "MANUAL", jumlah: 350000 },
      { kanal: "QRIS", jumlah: 680000 },
      { kanal: "COD", jumlah: 420000 },
    ]);
    expect(hasil).toEqual([
      { label: "Transfer", jumlah: 1350000n },
      { label: "QRIS", jumlah: 680000n },
      { label: "Kas Tunai / COD", jumlah: 420000n },
    ]);
  });

  it("kosong → []", () => {
    expect(rekapMetodeBayar([])).toEqual([]);
  });
});

describe("formatRekapWa (template teks — nol PII/token)", () => {
  it("memuat tanggal + masuk/keluar/selisih + baris metode (money.ts)", () => {
    const teks = formatRekapWa({
      tanggalWib: "Kamis, 10 Des 2026",
      masuk: 2450000n,
      keluar: 655000n,
      metode: [
        { label: "Transfer", jumlah: 1350000n },
        { label: "QRIS", jumlah: 680000n },
        { label: "Kas Tunai / COD", jumlah: 420000n },
      ],
    });
    expect(teks).toContain("Rekap Kas");
    expect(teks).toContain("Kamis, 10 Des 2026");
    expect(teks).toContain("Masuk: Rp2.450.000");
    expect(teks).toContain("Keluar: Rp655.000");
    expect(teks).toContain("Selisih: +Rp1.795.000");
    expect(teks).toContain("Transfer: Rp1.350.000");
    expect(teks).toContain("QRIS: Rp680.000");
    expect(teks).toContain("Kas Tunai / COD: Rp420.000");
  });

  it("guard: tanpa token halaman buyer / URL / PII", () => {
    const teks = formatRekapWa({
      tanggalWib: "Kamis, 10 Des 2026",
      masuk: 0n,
      keluar: 0n,
      metode: [],
    });
    expect(teks).not.toMatch(/https?:\/\//);
    expect(teks).not.toMatch(/[0-9a-f]{32}/); // share_token 32 hex
    expect(teks).not.toMatch(/08\d{1,2}[- ]?\d{4}/); // telepon
    expect(teks).toContain("Selisih: Rp0");
  });

  it("keluar lebih besar → selisih negatif dengan tanda", () => {
    const teks = formatRekapWa({
      tanggalWib: "Kamis, 10 Des 2026",
      masuk: 1000n,
      keluar: 5000n,
      metode: [],
    });
    expect(teks).toContain("Selisih: -Rp4.000");
  });
});


// U3 (G8h) - hitung pengeluaran (kredit>debit, akun Kas/Bank) per hari.
describe("hitungPengeluaranHarian (G8h U3)", () => {
  it("2 baris kredit>debit Kas -> pengeluaran=2; non-Kas/embed null diabaikan; reversi (debit>kredit) bukan pengeluaran", () => {
    const hari = groupingRekapWib(
      SEKARANG,
      [
        { tanggal: "2026-12-10T03:00:00Z", debit: 0, kredit: 50000, accounts: { kode: "1-1010" } }, // keluar
        { tanggal: "2026-12-10T04:00:00Z", debit: 0, kredit: 25000, accounts: { kode: "1-1010" } }, // keluar
        { tanggal: "2026-12-10T05:00:00Z", debit: 25000, kredit: 0, accounts: { kode: "1-1010" } }, // reversi (masuk) -> BUKAN pengeluaran
        { tanggal: "2026-12-10T06:00:00Z", debit: 0, kredit: 9000, accounts: { kode: "4-4010" } }, // non-kas -> abaikan
        { tanggal: "2026-12-10T07:00:00Z", debit: 0, kredit: 9000, accounts: null }, // embed null -> abaikan
      ],
      [],
    );
    const h = hari[hari.length - 1];
    if (!h) throw new Error("hari hilang");
    expect(h.pengeluaran).toBe(2);
  });
  it("tanpa baris kas keluar -> 0", () => {
    const hari = groupingRekapWib(SEKARANG, [{ tanggal: "2026-12-10T03:00:00Z", debit: 5000, kredit: 0, accounts: { kode: "1-1010" } }], []);
    const h = hari[hari.length - 1];
    if (!h) throw new Error("hari hilang");
    expect(h.pengeluaran).toBe(0);
  });
});
