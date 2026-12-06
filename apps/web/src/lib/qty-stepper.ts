/** Batas atas qty di form konfirmasi — menjaga input tak wajar (double-tap dsb). */
const QTY_MAKS = 999;

function keAngka(input: string): number {
  const nilai = Number.parseInt(input, 10);
  return Number.isFinite(nilai) && nilai > 0 ? nilai : 0;
}

/** Tombol + pada stepper qty. Kosong/0 diperlakukan sebagai 1 → naik ke 2? Tidak:
 *  kosong = belum diisi → hasil "1" agar item tetap valid tanpa asumsi qty lain. */
export function naikQty(input: string): string {
  const nilai = keAngka(input);
  const berikut = nilai === 0 ? 1 : Math.min(nilai + 1, QTY_MAKS);
  return String(berikut);
}

/** Tombol − pada stepper qty. Tidak pernah menghasilkan 0/negatif. */
export function turunQty(input: string): string {
  const nilai = keAngka(input);
  const berikut = nilai <= 1 ? 1 : Math.min(nilai - 1, QTY_MAKS);
  return String(berikut);
}
