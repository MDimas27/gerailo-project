/**
 * 0027 — helper Saldo Operasional (view `v_saldo_akun`).
 * Kontrak: plans/W4-0027-SALDO.md + docs/API-CONTRACTS.md §C (v_saldo_akun).
 * N1 (ACC 9 Des): saldo bisa NEGATIF (kas minus = keadaan nyata) — helper ini
 * negatif aman, tampil jujur "-Rp12.000", TANPA melempar. `money.ts` TIDAK
 * disentuh — logika minus di helper ini (#99-3: uang-ringkas melempar negatif).
 * N2: dampak = saldo akun terpilih ± jumlah (BigInt eksak).
 * Semua angka BIGINT murni (tanpa `Number()`); uang tetap BIGINT rupiah.
 */

/** Saldo BIGINT dari string view/supabase (digit, "12.000", "-12000", "−12000").
 *  Kosong/anomali → 0n (jujur, tanpa lempar). */
export function parseSaldo(nilai: string | null | undefined): bigint {
  const teks = (nilai ?? "").trim();
  if (teks.length === 0) {
    return 0n;
  }
  const negatif = teks.startsWith("-") || teks.startsWith("−");
  const digit = teks
    .slice(negatif ? 1 : 0)
    .replace(/[.]/g, "")
    .replace(/[^0-9]/g, "");
  if (digit.length === 0) {
    return 0n;
  }
  const besaran = BigInt(digit);
  return negatif ? -besaran : besaran;
}

/** Format saldo untuk tampilan — negatif tampil "-Rp12.000" (N1). */
export function formatSaldoTeks(saldo: bigint): string {
  if (saldo < 0n) {
    return `-${formatRupiahPositif(-saldo)}`;
  }
  return formatRupiahPositif(saldo);
}

/** Ribuan titik untuk bigint ≥ 0 (murni BigInt/string — tanpa Number()). */
function formatRupiahPositif(saldo: bigint): string {
  let teks = saldo.toString();
  let hasil = "";
  while (teks.length > 3) {
    hasil = `.${teks.slice(-3)}${hasil}`;
    teks = teks.slice(0, -3);
  }
  return `Rp${teks}${hasil}`;
}

export type BarisSaldoAkun = {
  akun_kode: string;
  saldo: bigint;
};

/** Σ saldo akun (hero "Total Saldo" — Kas+Bank; BigInt murni). */
export function totalSaldo(baris: readonly BarisSaldoAkun[]): bigint {
  let total = 0n;
  for (const b of baris) {
    total += b.saldo;
  }
  return total;
}

/** N2 — dampak: saldo akun terpilih ± jumlah (keluar minus / masuk plus).
 *  Negatif hasil diterima (pengeluaran melebihi saldo = kas minus, jujur). */
export function dampakSaldo(
  saldoAkun: bigint,
  jumlah: bigint,
  arah: "masuk" | "keluar",
): bigint {
  return arah === "masuk" ? saldoAkun + jumlah : saldoAkun - jumlah;
}
