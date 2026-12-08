// Golden test Beranda G2 (dibekukan di PLAN W4-G2-BERANDA §3).
// Sumber angka: jurnal (rumus akun identik v_rekap_harian) + bucket order kanonik.
import { describe, expect, it } from "vitest";
import {
  aktivitasTerkini,
  bucketBeranda,
  hariIniWib,
  jumlahPendapatanHariIni,
  rentangChipsWib,
  rentangHariWib,
  tanggalWib,
  type BarisJurnal,
  type OrderRingkas,
} from "./beranda.js";

const order = (patch: Partial<OrderRingkas> & Pick<OrderRingkas, "id">): OrderRingkas => ({
  nomor: `ORD-${patch.id}`,
  status: "DRAFT",
  created_at: "2026-12-04T03:00:00.000Z", // 10:00 WIB
  total: 0n,
  sudah_dibayar: 0n,
  nama_pelanggan: "Pelanggan",
  adaLaporanPending: false,
  payments: [],
  ...patch,
});

describe("beranda — batas hari WIB", () => {
  it("T1 tanggalWib: 17:30Z = 00:30 WIB hari berikutnya (hariIniWib ikut)", () => {
    expect(tanggalWib("2026-12-03T17:30:00Z")).toBe("2026-12-04");
    expect(hariIniWib(new Date("2026-12-03T17:30:00Z"))).toBe("2026-12-04");
  });

  it("T2 tanggalWib: 16:59Z = 23:59 WIB hari yang sama", () => {
    expect(tanggalWib("2026-12-03T16:59:00Z")).toBe("2026-12-03");
  });

  it("T15 rentangHariWib: 00:00 WIB = 17:00Z hari sebelumnya", () => {
    const { mulai, selesai } = rentangHariWib(new Date("2026-12-04T10:00:00Z"));
    expect(mulai.toISOString()).toBe("2026-12-03T17:00:00.000Z");
    expect(selesai.toISOString()).toBe("2026-12-04T17:00:00.000Z");
  });
});

describe("beranda — chips periode Keuangan G8c (rentang WIB eksak)", () => {
  const pagi = new Date("2026-12-08T03:30:00Z"); // 10:30 WIB, 8 Des

  it("BULAN_INI: 1 Des 00:00 WIB → 1 Jan 00:00 WIB (UTC −7 jam)", () => {
    const { mulai, selesai } = rentangChipsWib("BULAN_INI", pagi);
    expect(mulai.toISOString()).toBe("2026-11-30T17:00:00.000Z");
    expect(selesai.toISOString()).toBe("2026-12-31T17:00:00.000Z");
  });

  it("HARI_INI: [00:00 WIB, 24:00 WIB) — sama dengan rentangHariWib", () => {
    const { mulai, selesai } = rentangChipsWib("HARI_INI", pagi);
    expect(mulai.toISOString()).toBe("2026-12-07T17:00:00.000Z");
    expect(selesai.toISOString()).toBe("2026-12-08T17:00:00.000Z");
  });

  it("7_HARI: mulai −6 hari WIB (2 Des 00:00 WIB) → selesai besok 00:00 WIB", () => {
    const { mulai, selesai } = rentangChipsWib("7_HARI", pagi);
    expect(mulai.toISOString()).toBe("2026-12-01T17:00:00.000Z");
    expect(selesai.toISOString()).toBe("2026-12-08T17:00:00.000Z");
  });

  it("7_HARI lintas bulan: 2 Des → mulai 26 Nov 00:00 WIB", () => {
    const { mulai } = rentangChipsWib("7_HARI", new Date("2026-12-02T03:00:00Z"));
    expect(mulai.toISOString()).toBe("2026-11-25T17:00:00.000Z");
  });

  it("BULAN_INI lintas tahun: 2 Jan 2027 → mulai 31 Des 2026 17:00Z", () => {
    const { mulai, selesai } = rentangChipsWib("BULAN_INI", new Date("2027-01-02T03:00:00Z"));
    expect(mulai.toISOString()).toBe("2026-12-31T17:00:00.000Z");
    expect(selesai.toISOString()).toBe("2027-01-31T17:00:00.000Z");
  });

  it("PILIH_TANGGAL: harian tanggal terpilih (WIB), bukan hari ini", () => {
    const { mulai, selesai } = rentangChipsWib("PILIH_TANGGAL", pagi, "2026-12-05");
    expect(mulai.toISOString()).toBe("2026-12-04T17:00:00.000Z");
    expect(selesai.toISOString()).toBe("2026-12-05T17:00:00.000Z");
  });

  it("20:00Z = 03:00 WIB besok → HARI_INI memakai tanggal WIB (9 Des)", () => {
    const { mulai } = rentangChipsWib("HARI_INI", new Date("2026-12-08T20:00:00Z"));
    expect(mulai.toISOString()).toBe("2026-12-08T17:00:00.000Z");
  });
});

describe("beranda — bucket pesanan", () => {
  it("T3 pesanan masuk memakai hari WIB, bukan UTC", () => {
    const sekarang = new Date("2026-12-04T02:00:00Z"); // 09:00 WIB
    const orders = [
      order({ id: "a", created_at: "2026-12-03T17:30:00Z" }), // 00:30 WIB 4 Des
      order({ id: "b", created_at: "2026-12-03T16:30:00Z" }), // 23:30 WIB 3 Des
    ];
    expect(bucketBeranda(orders, sekarang).pesananMasukHariIni).toBe(1);
  });

  it("T4 pesanan masuk mengabaikan BATAL", () => {
    const sekarang = new Date("2026-12-04T02:00:00Z");
    const orders = [order({ id: "a" }), order({ id: "b", status: "BATAL" })];
    expect(bucketBeranda(orders, sekarang).pesananMasukHariIni).toBe(1);
  });

  it("T5 tunggu bayar menjumlah sisa order aktif", () => {
    const sekarang = new Date("2026-12-04T02:00:00Z");
    const orders = [
      order({ id: "a", status: "DRAFT", total: 100_000n, sudah_dibayar: 0n }),
      order({ id: "b", status: "DP_DITERIMA", total: 200_000n, sudah_dibayar: 50_000n }),
    ];
    expect(bucketBeranda(orders, sekarang).tungguBayar).toBe(250_000n);
  });

  it("T6 tunggu bayar mengabaikan SELESAI dan BATAL", () => {
    const sekarang = new Date("2026-12-04T02:00:00Z");
    const orders = [
      order({ id: "a", status: "SELESAI", total: 100_000n, sudah_dibayar: 40_000n }),
      order({ id: "b", status: "BATAL", total: 80_000n, sudah_dibayar: 0n }),
    ];
    expect(bucketBeranda(orders, sekarang).tungguBayar).toBe(0n);
  });

  it("T7 tunggu bayar: order lunas bersisa nol", () => {
    const sekarang = new Date("2026-12-04T02:00:00Z");
    const orders = [
      order({ id: "a", status: "DIKONFIRMASI", total: 100_000n, sudah_dibayar: 100_000n }),
    ];
    expect(bucketBeranda(orders, sekarang).tungguBayar).toBe(0n);
  });

  it("T8 perlu kirim: sudah_dibayar == total masuk", () => {
    const sekarang = new Date("2026-12-04T02:00:00Z");
    const orders = [
      order({ id: "a", status: "DIKONFIRMASI", total: 100_000n, sudah_dibayar: 100_000n }),
    ];
    expect(bucketBeranda(orders, sekarang).perluKirim).toBe(1);
  });

  it("T9 perlu kirim: lebih bayar (sudah_dibayar > total) tetap masuk", () => {
    const sekarang = new Date("2026-12-04T02:00:00Z");
    const orders = [
      order({ id: "a", status: "DP_DITERIMA", total: 100_000n, sudah_dibayar: 120_000n }),
    ];
    expect(bucketBeranda(orders, sekarang).perluKirim).toBe(1);
  });

  it("T10 perlu kirim: SIAP_DIKIRIM / DRAFT belum lunas tidak masuk", () => {
    const sekarang = new Date("2026-12-04T02:00:00Z");
    const orders = [
      order({ id: "a", status: "SIAP_DIKIRIM", total: 100_000n, sudah_dibayar: 100_000n }),
      order({ id: "b", status: "DRAFT", total: 100_000n, sudah_dibayar: 50_000n }),
    ];
    expect(bucketBeranda(orders, sekarang).perluKirim).toBe(0);
  });

  it("T11 perlu ditangani: prioritas, satu kartu per order, maks 3 tampil", () => {
    const sekarang = new Date("2026-12-04T02:00:00Z");
    const orders = [
      order({ id: "a", status: "DRAFT", total: 100_000n }),
      order({ id: "b", status: "DIKONFIRMASI", total: 100_000n, sudah_dibayar: 100_000n, adaLaporanPending: true }),
      order({ id: "c", status: "DP_DITERIMA", total: 200_000n, sudah_dibayar: 50_000n }),
      order({ id: "d", status: "DP_DITERIMA", total: 150_000n, sudah_dibayar: 150_000n }),
      order({ id: "e", status: "DIKIRIM", total: 90_000n, sudah_dibayar: 90_000n }),
    ];
    const hasil = bucketBeranda(orders, sekarang);
    expect(hasil.totalPerluDitangani).toBe(4);
    expect(hasil.perluDitangani.length).toBe(3);
    expect(hasil.perluDitangani.map((x) => x.jenis)).toEqual(["konfirmasi", "bukti", "pelunasan"]);
  });

  it("T16 empty state", () => {
    const sekarang = new Date("2026-12-04T02:00:00Z");
    const hasil = bucketBeranda([], sekarang);
    expect(hasil.pesananMasukHariIni).toBe(0);
    expect(hasil.tungguBayar).toBe(0n);
    expect(hasil.perluKirim).toBe(0);
    expect(hasil.perluDitangani).toEqual([]);
    expect(hasil.totalPerluDitangani).toBe(0);
  });

  it("T12 aktivitas terkini: gabung order + pembayaran, 5 terbaru", () => {
    const orders = [
      order({
        id: "a",
        created_at: "2026-12-04T01:00:00.000Z",
        payments: [
          { id: "p1", jenis: "DP", jumlah: 50_000n, created_at: "2026-12-04T02:00:00.000Z" },
        ],
      }),
      order({ id: "b", created_at: "2026-12-04T03:00:00.000Z" }),
      order({ id: "c", created_at: "2026-12-04T04:00:00.000Z" }),
      order({ id: "d", created_at: "2026-12-04T05:00:00.000Z" }),
      order({ id: "e", created_at: "2026-12-04T06:00:00.000Z" }),
      order({ id: "f", created_at: "2026-12-04T07:00:00.000Z" }),
    ];
    const hasil = aktivitasTerkini(orders);
    const pertama = hasil[0]!;
    const kedua = hasil[1]!;
    expect(hasil.length).toBe(5);
    expect(pertama.waktu > kedua.waktu).toBe(true);
    expect(hasil.some((x) => x.jenis === "pembayaran")).toBe(false); // p1 tenggelam di luar 5
    expect(pertama.judul).toContain("Pesanan");
  });
});

describe("beranda — pendapatan hari ini dari jurnal (kanonik)", () => {
  it("T13 jumlah neto hanya akun pendapatan 4-4010/4-4020", () => {
    const baris: BarisJurnal[] = [
      { akun_kode: "4-4010", debit: 0n, kredit: 100_000n },
      { akun_kode: "4-4020", debit: 0n, kredit: 50_000n },
      { akun_kode: "5-5010", debit: 40_000n, kredit: 0n },
      { akun_kode: "1-1010", debit: 150_000n, kredit: 0n },
    ];
    expect(jumlahPendapatanHariIni(baris)).toBe(150_000n);
  });

  it("T14 koreksi = reversi di hari yang sama → neto", () => {
    const baris: BarisJurnal[] = [
      { akun_kode: "4-4010", debit: 0n, kredit: 100_000n },
      { akun_kode: "4-4010", debit: 40_000n, kredit: 0n }, // entri reversi
    ];
    expect(jumlahPendapatanHariIni(baris)).toBe(60_000n);
  });
});
