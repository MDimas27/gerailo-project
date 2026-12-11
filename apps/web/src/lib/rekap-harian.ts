// Helper tab Rekap Harian 0029 — grouping 7 hari kalender WIB (pola G8c
// `useKasRentangWib`: Σ journal_lines WIB eksak, neto per baris — reversi
// ikut; #111/#113), mapping kanal payments → label jujur TANPA nama bank
// (payments tidak menyimpan bank — backlog #115-9), template WA rekap nol
// PII/token (pola wa-update.ts). Badge "Seimbang" desain DIHILANGKAN
// (ruling Q5-i — butuh tutup kas fisis = FITUR-BARU).
// Sumber desain: design/stitch/tab_rekap_harian/code.html (STEP 0 §3d).
import { formatRupiah, parseRupiah, type MoneyInput } from "@gerailo/shared";

export type BarisKasWib = {
  tanggal: string;
  debit: MoneyInput;
  kredit: MoneyInput;
  /** kode akun (embed accounts) — guard klien WAJIB (temuan smoke 0029:
   * filter embed PostgREST `accounts.kode=in.(...)` TIDAK menyaring baris
   * parent — baris bukan kas tetap kembali dengan embed null; pola guard
   * klien useKasRentangWib). Shape REST = accounts.kode; fixture test boleh
   * memakai kode langsung. */
  kode?: string | null;
  accounts?: { kode: string | null } | null;
};

function kodeBaris(baris: BarisKasWib): string {
  return baris.accounts?.kode ?? baris.kode ?? "";
}

export type BarisOrderHarian = {
  tanggal: string;
};

export type HariRekapWib = {
  tanggalIso: string;
  masuk: bigint;
  keluar: bigint;
  selisih: bigint;
  order: number;
  /** Jumlah baris keluar kas (kredit>debit, akun Kas/Bank) — G8h R3. */
  pengeluaran: number;
};

/** Offset WIB tetap (Indonesia tidak punya DST) — kalender WIB (#113 N3). */
const OFFSET_WIB_MS = 7 * 60 * 60 * 1000;

function tanggalWibIso(t: Date): string {
  return new Date(t.getTime() + OFFSET_WIB_MS).toISOString().slice(0, 10);
}

/**
 * 7 hari terakhir (inklusif hari ini) di kalender WIB:
 * masuk/keluar = neto per baris kas (pola G8c), order = count created_at WIB.
 * Baris di luar window dibuang. Uraian label tanggal dibuat di komponen.
 */
export function groupingRekapWib(
  sekarang: Date,
  kas: BarisKasWib[],
  orders: BarisOrderHarian[],
): HariRekapWib[] {
  const daftar: string[] = [];
  const sekarangWib = new Date(sekarang.getTime() + OFFSET_WIB_MS);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(sekarangWib.getTime() - i * 24 * 60 * 60 * 1000);
    daftar.push(d.toISOString().slice(0, 10));
  }
  const map = new Map<string, HariRekapWib>();
  for (const iso of daftar) {
    map.set(iso, { tanggalIso: iso, masuk: 0n, keluar: 0n, selisih: 0n, order: 0, pengeluaran: 0 });
  }

  for (const baris of kas) {
    // Guard klien (temuan smoke 0029): hanya Kas/Bank — baris embed-null /
    // kode lain (4-4010 pendapatan, 6-6010 beban, dst.) DIBUANG.
    const kode = kodeBaris(baris);
    if (kode !== "1-1010" && kode !== "1-1020") continue;
    const iso = tanggalWibIso(new Date(baris.tanggal));
    const wadah = map.get(iso);
    if (!wadah) continue;
    const debit = parseRupiah(baris.debit);
    const kredit = parseRupiah(baris.kredit);
    if (debit > kredit) {
      wadah.masuk += debit - kredit;
    } else if (kredit > debit) {
      wadah.keluar += kredit - debit;
      wadah.pengeluaran += 1; // G8h R3: count baris keluar kas
    }
  }

  for (const o of orders) {
    const iso = tanggalWibIso(new Date(o.tanggal));
    const wadah = map.get(iso);
    if (wadah) wadah.order += 1;
  }

  for (const wadah of map.values()) {
    wadah.selisih = wadah.masuk - wadah.keluar;
  }

  return daftar.map((iso) => map.get(iso) as HariRekapWib);
}

const PETA_LABEL_METODE: Record<string, string> = {
  MANUAL: "Transfer",
  COD: "Kas Tunai / COD",
  QRIS: "QRIS",
  VA: "Virtual Account",
  E_WALLET: "E-Wallet",
  MIDTRANS: "Midtrans",
  LAINNYA: "Lainnya",
};

/** Label jujur dari kanal payments — TANPA nama bank (pemetaan rekening = backlog #115-9). */
export function labelMetodeBayar(kanal: string): string {
  return PETA_LABEL_METODE[kanal] ?? "Lainnya";
}

export type BarisMetodeRekap = { label: string; jumlah: bigint };

/** Σ payments per kanal (urutan kemunculan pertama) — angka = data nyata. */
export function rekapMetodeBayar(
  payments: { kanal: string; jumlah: MoneyInput }[],
): BarisMetodeRekap[] {
  const map = new Map<string, bigint>();
  for (const p of payments) {
    const label = labelMetodeBayar(p.kanal);
    const prev = map.get(label) ?? 0n;
    map.set(label, prev + parseRupiah(p.jumlah));
  }
  return [...map.entries()].map(([label, jumlah]) => ({ label, jumlah }));
}

export type DataRekapWa = {
  tanggalWib: string;
  masuk: bigint;
  keluar: bigint;
  metode: BarisMetodeRekap[];
};

/** Template WA rekap tutup kas — nol PII/token/URL (pola wa-update.ts). */
export function formatRekapWa(data: DataRekapWa): string {
  const selisih = data.masuk - data.keluar;
  const tanda = selisih > 0n ? "+" : "";
  const barisMetode = data.metode.map((m) => `${m.label}: ${formatRupiah(m.jumlah)}`);
  return [
    `Rekap Kas ${data.tanggalWib}`,
    `Masuk: ${formatRupiah(data.masuk)}`,
    `Keluar: ${formatRupiah(data.keluar)}`,
    `Selisih: ${tanda}${formatRupiah(selisih)}`,
    ...barisMetode,
  ].join("\n");
}
