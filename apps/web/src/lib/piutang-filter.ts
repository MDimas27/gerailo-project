// Helper filter tab Piutang & UMP 0029 — 4 filter desain
// (Semua / Jatuh Tempo / COD / Bayar Nanti / DP Masuk) + count live
// mengikuti filter (bukan angka karangan desain). Sumber data existing:
// v_piutang_ump (piutang 1-1030 vs UMP 2-2010 terpisah — 0015) +
// orders.due_date + orders.metode_bayar (text[] 1-4 nilai — pola adalahCod
// #47). Sumber desain: design/stitch/tab_piutang_ump/code.html (STEP 0 §3c).
export type FilterPiutang = "SEMUA" | "JATUH_TEMPO" | "COD" | "DP_MASUK";

export type BarisPiutang = {
  nomor: string;
  status: string;
  /** ISO timestamptz orders.due_date (null bila tanpa jatuh tempo). */
  jatuhTempo: string | null;
  /** orders.metode_bayar text[] (1-4 nilai — #24/#50). */
  metodeBayar: string[];
  /** v_piutang_ump.uang_muka (UMP = DP diterima — liabilitas 2-2010). */
  uangMuka: bigint;
  /** v_piutang_ump.piutang (sisa tagihan — piutang 1-1030). */
  piutang: bigint;
};

export type BadgeKondisiTone = "danger" | "warning" | "neutral";
export type BadgeKondisi = { label: string; tone: BadgeKondisiTone };

/**
 * Badge kondisi piutang (G8h P3) — turunan data nyata, bukan karangan.
 * Prioritas: jatuh tempo (lewat/hari ini/N hari) > DP Masuk (UMP>0) > COD > fallback.
 */
export function badgeKondisiPiutang(
  b: Pick<BarisPiutang, "jatuhTempo" | "uangMuka" | "metodeBayar" | "piutang">,
  sekarang: Date = new Date(),
): BadgeKondisi {
  if (b.jatuhTempo) {
    const due = new Date(b.jatuhTempo);
    // bandingkan per hari kalender WIB (UTC+7, tanpa DST)
    const OFFSET = 7 * 60 * 60 * 1000;
    const hariWib = (d: Date) => Math.floor((d.getTime() + OFFSET) / 86_400_000);
    const sisaHari = hariWib(due) - hariWib(sekarang);
    if (sisaHari < 0) return { label: "Jatuh Tempo", tone: "danger" };
    if (sisaHari === 0) return { label: "Jatuh Tempo Hari Ini", tone: "danger" };
    return { label: `Tempo ${sisaHari} Hari`, tone: "neutral" };
  }
  if (b.uangMuka > 0n) return { label: "DP Masuk", tone: "warning" };
  const cod = b.metodeBayar.some((m) => m.trim().toUpperCase() === "COD");
  if (cod) return { label: "COD", tone: "neutral" };
  return { label: "Belum Lunas", tone: "neutral" };
}

function jatuhTempoLewat(b: BarisPiutang, sekarang: Date): boolean {
  if (!b.jatuhTempo) return false;
  return new Date(b.jatuhTempo).getTime() < sekarang.getTime();
}

function pakaiCod(b: BarisPiutang): boolean {
  return b.metodeBayar.some((m) => m.trim().toUpperCase() === "COD");
}

/** Satu baris cocok filter (lensa — bukan eksklusif; satu baris boleh cocok beberapa). */
export function cocokFilterPiutang(
  baris: BarisPiutang,
  filter: FilterPiutang,
  sekarang: Date = new Date(),
): boolean {
  switch (filter) {
    case "SEMUA":
      return true;
    case "JATUH_TEMPO":
      return jatuhTempoLewat(baris, sekarang);
    case "COD":
      return pakaiCod(baris);
    case "DP_MASUK":
      return baris.uangMuka > 0n;
  }
}

export function saringPiutang(
  baris: BarisPiutang[],
  filter: FilterPiutang,
  sekarang: Date = new Date(),
): BarisPiutang[] {
  return baris.filter((b) => cocokFilterPiutang(b, filter, sekarang));
}

/** Angka chip desain "Semua (3) / Jatuh Tempo (1) / COD / DP Masuk" = hitung live. */
export function hitungFilterPiutang(
  baris: BarisPiutang[],
  sekarang: Date = new Date(),
): Record<FilterPiutang, number> {
  return {
    SEMUA: baris.length,
    JATUH_TEMPO: baris.filter((b) => cocokFilterPiutang(b, "JATUH_TEMPO", sekarang)).length,
    COD: baris.filter((b) => cocokFilterPiutang(b, "COD", sekarang)).length,
    DP_MASUK: baris.filter((b) => cocokFilterPiutang(b, "DP_MASUK", sekarang)).length,
  };
}
