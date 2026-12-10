#!/usr/bin/env node
// G8f-2 T2 — kutip kelas desain Beranda eksak (headline/angka/label/CTA).
import { readFileSync } from "node:fs";

const t = readFileSync("design/stitch/beranda_operasional/code.html", "utf8");
const pola = /class="[^"]*(?:headline|currency|label-lg|label-md|body-lg|text-secondary|on-primary)[^"]*"/g;
const hits = [...t.matchAll(pola)].map((m) => m[0].slice(0, 190));
console.log([...new Set(hits)].slice(0, 40).join("\n"));
// konteks angka hero + sapaan
const baris = t.split("\n");
baris.forEach((b, i) => {
  if (/Rp1\.450|Halo|Pendapatan/i.test(b)) console.log(`L${i + 1}:`, b.trim().slice(0, 230));
});
