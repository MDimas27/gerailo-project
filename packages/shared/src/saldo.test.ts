// Golden test 0027 — helper saldo (parse/format/total/dampak).
// Kontrak: plans/W4-0027-SALDO.md matrix §5 (ACC GATE PREP N1–N3 + GATE
// PLAN toggle-semua/nama-COA) + view v_saldo_akun (0027) + LESSONS #99-3
// (uang-ringkas melempar error pada negatif — helper ini negatif aman).
// N1: saldo bisa minus (kas minus = keadaan nyata) → tampil "-Rp12.000"
// tanpa melempar. money.ts TIDAK disentuh — logika minus di helper baru.
// N2: dampak = saldo akun terpilih ± jumlah (BigInt eksak).
import { describe, expect, it } from "vitest";

import {
  dampakSaldo,
  formatSaldoTeks,
  parseSaldo,
  totalSaldo,
} from "./saldo.js";

describe("parseSaldo (N1 — negatif aman, tanpa lempar)", () => {
  it("menerima digit polos dan format titik ribuan", () => {
    expect(parseSaldo("12000")).toBe(12000n);
    expect(parseSaldo("120.000")).toBe(120000n);
    expect(parseSaldo("0")).toBe(0n);
  });

  it("menerima negatif (kas minus = keadaan nyata)", () => {
    expect(parseSaldo("-12000")).toBe(-12000n);
    expect(parseSaldo("−12000")).toBe(-12000n);
  });

  it("tidak melempar pada input kosong/anomali — jujur 0n", () => {
    expect(parseSaldo("")).toBe(0n);
    expect(parseSaldo("   ")).toBe(0n);
    expect(parseSaldo("Rp")).toBe(0n);
  });
});

describe("formatSaldoTeks (N1 — negatif tampil jujur)", () => {
  it("positif & nol: format rupiah ribuan", () => {
    expect(formatSaldoTeks(18450000n)).toBe("Rp18.450.000");
    expect(formatSaldoTeks(0n)).toBe("Rp0");
    expect(formatSaldoTeks(70000n)).toBe("Rp70.000");
  });

  it("negatif: tanda minus di depan, tanpa lempar", () => {
    expect(formatSaldoTeks(-12000n)).toBe("-Rp12.000");
    expect(formatSaldoTeks(-1234567n)).toBe("-Rp1.234.567");
  });
});

describe("totalSaldo (Σ BigInt — tanpa Number())", () => {
  it("jumlah saldo kedua akun (pola hero)", () => {
    expect(
      totalSaldo([
        { akun_kode: "1-1010", saldo: 14000000n },
        { akun_kode: "1-1020", saldo: 4250000n },
      ]),
    ).toBe(18250000n);
  });

  it("kas minus ikut dijumlah (net)", () => {
    expect(
      totalSaldo([
        { akun_kode: "1-1010", saldo: -12000n },
        { akun_kode: "1-1020", saldo: 70000n },
      ]),
    ).toBe(58000n);
  });
});

describe("dampakSaldo (N2 — saldo akun ± jumlah, BigInt eksak)", () => {
  it("keluar: pengeluaran memotong saldo (minus)", () => {
    expect(dampakSaldo(4250000n, 450000n, "keluar")).toBe(3800000n);
    // kas minus boleh: pengeluaran melebihi saldo
    expect(dampakSaldo(10000n, 450000n, "keluar")).toBe(-440000n);
  });

  it("masuk: pemasukan menambah saldo (plus)", () => {
    expect(dampakSaldo(14200000n, 650000n, "masuk")).toBe(14850000n);
    expect(dampakSaldo(100000n, 25000n, "masuk")).toBe(125000n);
  });
});
