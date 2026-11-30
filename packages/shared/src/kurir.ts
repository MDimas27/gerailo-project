/**
 * M8 P1 — pemetaan kurir → URL lacak resmi (deep-link GET).
 *
 * Sumber kontrak: docs/MODULES/M8-SMART-TRANSACTION-PAGE.md (resi = link
 * tracking, mapping di packages/shared) + ACC founder Gate PREP/PLAN:
 * 8 kurir, alias resmi EKSAK case-insensitive (TANPA fuzzy), trim + spasi ganda
 * dinormalisasi, nomor resi selalu encodeURIComponent, kurir tak dikenal atau
 * tanpa deep-link GET → null (resi tampil sebagai teks biasa).
 *
 * Verifikasi pola URL: HTTP 200 per 30 Nov 2026 (JNE 404 → tanpa deep-link GET,
 * lihat docs/evidence/m8/sisa/). Mapping sengaja di SATU file: perubahan cukup
 * satu baris + satu test, tanpa menyentuh UI.
 */

type EntriKurir = {
  aliases: readonly string[];
  url: (resi: string) => string;
};

const PETA: readonly EntriKurir[] = [
  {
    aliases: ["j&t", "j&t express", "jnt"],
    url: (resi) => `https://jet.co.id/track?awb=${resi}`,
  },
  {
    aliases: ["sicepat"],
    url: (resi) => `https://www.sicepat.com/checkAwb?awb=${resi}`,
  },
  {
    aliases: ["anteraja"],
    url: (resi) => `https://anteraja.id/tracking?awb=${resi}`,
  },
  {
    aliases: ["pos indonesia"],
    url: (resi) => `https://www.posindonesia.co.id/id/tracking?awb=${resi}`,
  },
  {
    aliases: ["ninja xpress"],
    url: (resi) => `https://www.ninjaxpress.co/id-id/tracking?tracking_number=${resi}`,
  },
  {
    aliases: ["shopee express", "spx"],
    url: (resi) => `https://spx.co.id/track?awb=${resi}`,
  },
  {
    aliases: ["lion parcel", "lionparcel"],
    url: (resi) => `https://lionparcel.com/track?awb=${resi}`,
  },
];

/** Normalisasi nama kurir: trim, lowercase, spasi ganda → satu. Tanpa fuzzy. */
function normalisasi(nama: string): string {
  return nama.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * URL lacak resmi untuk kurir + nomor resi, atau `null` bila kurir tidak dikenal
 * / resi kosong / kurir tidak mendukung deep-link GET (mis. JNE).
 */
export function tautanLacak(
  kurir: string | null | undefined,
  resi: string | null | undefined,
): string | null {
  const nama = normalisasi(kurir ?? "");
  const nomor = (resi ?? "").trim();

  if (!nama || !nomor) {
    return null;
  }

  const entri = PETA.find((kandidat) => kandidat.aliases.includes(nama));
  if (!entri) {
    return null;
  }

  return entri.url(encodeURIComponent(nomor));
}
