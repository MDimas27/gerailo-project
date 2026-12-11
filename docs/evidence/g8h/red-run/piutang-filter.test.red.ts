// Test helper filter tab Piutang & UMP 0029 — 4 filter desain
// (Semua / Jatuh Tempo / COD / DP Masuk) + count live mengikuti filter.
// Sumber: design/stitch/tab_piutang_ump/code.html (STEP 0 §3c) + putusan
// founder (peta tab) + pola adalahCod (#47 — metode_bayar text[]).
import { describe, expect, it } from "vitest";

import {
  hitungFilterPiutang,
  saringPiutang,
  type BarisPiutang,
  badgeKondisiPiutang,
} from "./piutang-filter.js";

const SEKARANG = new Date("2026-12-10T09:00:00Z"); // WIB 16:00, 10 Des 2026

const baris = (over: Partial<BarisPiutang>): BarisPiutang => ({
  nomor: "ORD-0000",
  status: "DIKIRIM",
  jatuhTempo: null,
  metodeBayar: ["TRANSFER"],
  uangMuka: 0n,
  piutang: 100000n,
  ...over,
});

describe("saringPiutang (0029)", () => {
  it("SEMUA = semua baris", () => {
    const rows = [baris({ nomor: "A" }), baris({ nomor: "B" }), baris({ nomor: "C" })];
    expect(saringPiutang(rows, "SEMUA", SEKARANG).map((r) => r.nomor)).toEqual(["A", "B", "C"]);
  });

  it("JATUH_TEMPO = due_date lewat saja (belum jatuh tempo + null dikeluarkan)", () => {
    const rows = [
      baris({ nomor: "lewat", jatuhTempo: "2026-12-08T16:00:00Z" }),
      baris({ nomor: "besok", jatuhTempo: "2026-12-13T00:00:00Z" }),
      baris({ nomor: "tanpa-tanggal", jatuhTempo: null }),
    ];
    expect(saringPiutang(rows, "JATUH_TEMPO", SEKARANG).map((r) => r.nomor)).toEqual(["lewat"]);
  });

  it("COD = metode_bayar array includes COD (pola #47; casing robust)", () => {
    const rows = [
      baris({ nomor: "cod", metodeBayar: ["COD"] }),
      baris({ nomor: "campur", metodeBayar: ["COD", "TRANSFER"] }),
      baris({ nomor: "transfer", metodeBayar: ["TRANSFER", "QRIS"] }),
      baris({ nomor: "kecil", metodeBayar: ["cod"] }),
    ];
    expect(saringPiutang(rows, "COD", SEKARANG).map((r) => r.nomor)).toEqual(["cod", "campur", "kecil"]);
  });

  it("DP_MASUK = uang muka > 0 (UMP tercatat aman di kas)", () => {
    const rows = [
      baris({ nomor: "dp", uangMuka: 200000n }),
      baris({ nomor: "tanpa-dp", uangMuka: 0n }),
    ];
    expect(saringPiutang(rows, "DP_MASUK", SEKARANG).map((r) => r.nomor)).toEqual(["dp"]);
  });

  it("satu baris boleh cocok beberapa filter (filter = lensa, bukan eksklusif)", () => {
    const rows = [
      baris({
        nomor: "campur",
        jatuhTempo: "2026-12-08T16:00:00Z",
        metodeBayar: ["COD"],
        uangMuka: 50000n,
      }),
    ];
    expect(saringPiutang(rows, "JATUH_TEMPO", SEKARANG).length).toBe(1);
    expect(saringPiutang(rows, "COD", SEKARANG).length).toBe(1);
    expect(saringPiutang(rows, "DP_MASUK", SEKARANG).length).toBe(1);
  });

  it("daftar kosong → []", () => {
    expect(saringPiutang([], "SEMUA", SEKARANG)).toEqual([]);
  });
});

describe("hitungFilterPiutang (angka chip desain — hitung live, bukan karangan)", () => {
  it("counts eksak sesuai desain (Semua 3 / Jatuh Tempo 1 / COD / DP Masuk)", () => {
    const rows = [
      baris({ nomor: "dp", uangMuka: 200000n }), // DP Masuk (desain #ORD-1052)
      baris({ nomor: "lewat", jatuhTempo: "2026-12-08T16:00:00Z" }), // Jatuh Tempo (#ORD-1048)
      baris({ nomor: "cod", metodeBayar: ["COD"] }), // COD / Bayar Nanti (#ORD-1039)
    ];
    expect(hitungFilterPiutang(rows, SEKARANG)).toEqual({
      SEMUA: 3,
      JATUH_TEMPO: 1,
      COD: 1,
      DP_MASUK: 1,
    });
  });

  it("counts berubah ketika data berubah (live)", () => {
    const rows = [baris({ nomor: "dp", uangMuka: 1000n })];
    const counts = hitungFilterPiutang(rows, SEKARANG);
    expect(counts.SEMUA).toBe(1);
    expect(counts.DP_MASUK).toBe(1);
    expect(counts.JATUH_TEMPO).toBe(0);
    expect(counts.COD).toBe(0);
  });
});


// U1 (G8h) - badge kondisi piutang (RED dulu). Sumber: desain P3 + due_date M4.
describe("badgeKondisiPiutang (G8h U1)", () => {
  const SEKARANG_WIB = new Date("2026-12-10T09:00:00Z"); // WIB 16:00
  it("due lewat -> Jatuh Tempo (danger)", () => {
    expect(badgeKondisiPiutang({ jatuhTempo: "2026-12-08T00:00:00Z", uangMuka: 0n, metodeBayar: ["TRANSFER"], piutang: 50000n }, SEKARANG_WIB)).toEqual({ label: "Jatuh Tempo", tone: "danger" });
  });
  it("due hari ini (WIB) -> Jatuh Tempo Hari Ini (danger)", () => {
    expect(badgeKondisiPiutang({ jatuhTempo: "2026-12-10T02:00:00Z", uangMuka: 0n, metodeBayar: ["TRANSFER"], piutang: 50000n }, SEKARANG_WIB)).toEqual({ label: "Jatuh Tempo Hari Ini", tone: "danger" });
  });
  it("due N hari lagi -> Tempo N Hari (neutral)", () => {
    expect(badgeKondisiPiutang({ jatuhTempo: "2026-12-13T00:00:00Z", uangMuka: 0n, metodeBayar: ["TRANSFER"], piutang: 50000n }, SEKARANG_WIB)).toEqual({ label: "Tempo 3 Hari", tone: "neutral" });
  });
  it("tanpa due + UMP>0 -> DP Masuk (warning)", () => {
    expect(badgeKondisiPiutang({ jatuhTempo: null, uangMuka: 200000n, metodeBayar: ["TRANSFER"], piutang: 120000n }, SEKARANG_WIB)).toEqual({ label: "DP Masuk", tone: "warning" });
  });
  it("tanpa due + COD -> COD (neutral)", () => {
    expect(badgeKondisiPiutang({ jatuhTempo: null, uangMuka: 0n, metodeBayar: ["COD"], piutang: 85000n }, SEKARANG_WIB)).toEqual({ label: "COD", tone: "neutral" });
  });
  it("tanpa nama/jatuh tempo + tanpa DP + non-COD -> fallback aman", () => {
    expect(badgeKondisiPiutang({ jatuhTempo: null, uangMuka: 0n, metodeBayar: ["TRANSFER"], piutang: 10000n }, SEKARANG_WIB)).toEqual({ label: "Belum Lunas", tone: "neutral" });
  });
});
