// Komposer pesan WhatsApp katalog publik (M9 Fase 1) — satu sumber untuk halaman
// buyer (tombol "Pesan via WhatsApp") dan golden parser #12 (worker) yang
// membuktikan teks ini ter-parse M3 tanpa AI. Kontrak:
// plans/W4-SLICE-B-KATALOG.md V1/V2 + M9 doc (produk, varian, qty, sumber katalog).
export type InputPesanKatalog = {
  namaToko: string;
  produk: string;
  varian?: string | null;
  qty?: number;
  linkKatalog: string;
};

/** Teks terstruktur yang dikirim ke seller via wa.me. Format baris label
 *  (Pesanan dari katalog / Produk / Varian / Qty / Sumber) ter-cek golden #11. */
export function teksPesanKatalog(input: InputPesanKatalog): string {
  const qty =
    typeof input.qty === "number" && Number.isFinite(input.qty) && input.qty >= 1
      ? Math.floor(input.qty)
      : 1;

  const baris = [
    `Pesanan dari katalog ${input.namaToko.trim()}`,
    `Produk: ${input.produk.trim()}`,
  ];

  const varian = (input.varian ?? "").trim();

  if (varian !== "") {
    baris.push(`Varian: ${varian}`);
  }

  baris.push(`Qty: ${qty}`, `Sumber: ${input.linkKatalog.trim()}`);

  return baris.join("\n");
}

/** Tautan wa.me dari kontak toko bebas format ("+62 812-3456-7890").
 *  Mengembalikan null bila tidak ada digit yang bisa dipakai (tombol nonaktif).
 *  Normalisasi ke format internasional (wa.me butuh kode negara):
 *  "0812…" → "62812…", "812…" → "62812…", "62…" tetap. */
export function tautanWaKatalog(nomor: string, teks: string): string | null {
  const digit = nomor.replace(/\D/g, "");

  if (digit.length < 8) {
    return null;
  }

  const internasional = digit.startsWith("0")
    ? `62${digit.slice(1)}`
    : digit.startsWith("8")
      ? `62${digit}`
      : digit;

  return `https://wa.me/${internasional}?text=${encodeURIComponent(teks)}`;
}
