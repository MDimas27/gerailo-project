import { formatRupiah, parseRupiah, type MoneyInput } from "@gerailo/shared";

/**
 * Format ringkas untuk kartu sempit ala Stitch: "Rp180 rb", "Rp1,2 jt",
 * "Rp950". Wrapper `money.ts` — parse/format uang tetap satu sumber
 * (`packages/shared/src/money.ts`); dilarang `Number()` di komponen.
 *
 * Aturan (plan W4-UI-STITCH-1-ORDER §4 #1–#6):
 * - ≥ Rp1.000.000 → "jt", satu desimal koma (dipotong, bukan dibulatkan);
 * - ≥ Rp1.000     → "rb", satu desimal koma (desimal 0 dibuang);
 * - < Rp1.000     → format penuh money.ts;
 * - negatif       → throw (konteks tampilan ini tidak mengenal nilai negatif).
 */
export function formatRupiahRingkas(input: MoneyInput): string {
  const nilai = parseRupiah(input);

  if (nilai < 0n) {
    throw new RangeError("formatRupiahRingkas tidak menerima nilai negatif");
  }

  if (nilai < 1_000n) {
    return formatRupiah(nilai);
  }

  const satuan = nilai >= 1_000_000n ? 1_000_000n : 1_000n;
  const bulat = nilai / satuan;
  const desimal = (nilai % satuan) * 10n / satuan;
  const label = satuan === 1_000_000n ? "jt" : "rb";
  const pecahan = desimal > 0n ? `,${desimal}` : "";

  return `Rp${bulat}${pecahan} ${label}`;
}
