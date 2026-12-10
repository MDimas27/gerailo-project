#!/usr/bin/env node
// STEP 0 G8f-2 — tarik baris spesifik + regex class desain (kutip FILE eksak).
import { readFileSync, writeFileSync } from "node:fs";

const L = (p, a, b) => {
  const t = readFileSync(p, "utf8").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  for (let i = a - 1; i < b; i++) out.push(`${p.split("/")[2]}::${i + 1}|${t[i].trim().slice(0, 300)}`);
  return out;
};
const hasil = {
  beranda_cta: L("design/stitch/beranda_operasional/code.html", 100, 108),
  kelola_tab: L("design/stitch/kelola_pesanan/code.html", 40, 48),
  katalog_cta: L("design/stitch/katalog_produk_publik/code.html", 118, 128),
  detail_cta: [],
  pelacakan_cta: [],
};

for (const [kunci, p] of [
  ["detail_cta", "design/stitch/detail_order_pembayaran/code.html"],
  ["pelacakan_cta", "design/stitch/pelacakan_pesanan_pembeli/code.html"],
]) {
  const t = readFileSync(p, "utf8");
  const m = [...t.matchAll(/<(?:button|div|span|a)\b[^>]*class="[^"]*(?:bg-primary|bg-secondary-container|bg-surface-container|bg-tertiary-container)[^"]*"[^>]*>/g)]
    .slice(0, 8)
    .map((x) => x[0].slice(0, 280));
  hasil[kunci] = m;
}
console.log(JSON.stringify(hasil, null, 1));
writeFileSync("docs/evidence/g8f2/prep-visual/sampel-desain-baris.json", JSON.stringify(hasil, null, 2), "utf8");
