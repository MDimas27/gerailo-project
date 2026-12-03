// Keputusan bantuan AI Smart Paste (M3 UX): pola selalu dijalankan dulu;
// AI HANYA otomatis bila hasil pola tidak cukup (bukan pilihan manual user).
// Kriteria diturunkan dari docs/MODULES/M3-SMART-PASTE.md + parser index.ts:
// - tidak ada item terdeteksi
// - akurasi RENDAH
// - ada flag PRODUK_TIDAK_DITEMUKAN
import type { ExtractionWire } from "@/lib/api";

export function perluBantuanAi(extraction: ExtractionWire): boolean {
  if (extraction.items.length === 0) {
    return true;
  }

  if (extraction.confidence === "RENDAH") {
    return true;
  }

  return extraction.flags.includes("PRODUK_TIDAK_DITEMUKAN");
}
