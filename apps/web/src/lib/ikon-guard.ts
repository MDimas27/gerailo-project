// M1 K8 — detektor guard ikon/escape sumber TSX.
// Pola terlarang: Material Symbols (font tidak pernah dimuat — LESSONS #122),
// escape \u00b7 literal di teks JSX (#123), kelas Font Awesome (tidak terpasang),
// penugasan .textContent = (menghancurkan ikon/span — #123).
export type JenisPelanggaran =
  | "material-symbols"
  | "escape-u00b7"
  | "font-awesome"
  | "textContent-assign";

export type Pelanggaran = { jenis: JenisPelanggaran; jumlah: number };

const POLA: Array<{ jenis: JenisPelanggaran; re: RegExp }> = [
  { jenis: "material-symbols", re: /material-symbols-outlined/g },
  { jenis: "escape-u00b7", re: /\\u00b7/g },
  { jenis: "font-awesome", re: /\bfa-[a-z-]+/g },
  { jenis: "textContent-assign", re: /\.textContent\s*=/g },
];

export function cariPelanggaran(sumber: string): Pelanggaran[] {
  const hasil: Pelanggaran[] = [];
  for (const { jenis, re } of POLA) {
    const cocok = sumber.match(re);
    if (cocok && cocok.length > 0) {
      hasil.push({ jenis, jumlah: cocok.length });
    }
  }
  return hasil;
}
