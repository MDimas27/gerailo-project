#!/usr/bin/env node
// Guard encoding: menolak mojibake tampil-ke-pengguna dan BOM di apps/web/src.
// Pola (LESSONS #84): "Â" (U+00C2), "â€" (U+00E2 U+20AC), "â†" (U+00E2 U+2020),
// "â€™" (U+00E2 U+20AC U+2122 — apostrof; secara teknis sudah tercakup "â€",
// ditulis eksplisit sesuai ACC F3 sesi G1), dan BOM (U+FEFF). Ditulis sebagai
// escape Unicode agar file ini sendiri aman.
// Scope sengaja apps/web/src saja (keputusan founder ACC PREP #3): dokumen
// LESSONS/docs boleh memuat pola sebagai contoh.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const AKAR = "apps/web/src";
const EKSTENSI = new Set([".ts", ".tsx", ".css", ".html", ".json"]);
const POLA = /\u00C2|\u00E2[\u20AC\u2020]|\u00E2\u20AC\u2122|\uFEFF/g;

function* berkas(dir) {
  for (const entri of readdirSync(dir, { withFileTypes: true })) {
    const penuh = join(dir, entri.name);
    if (entri.isDirectory()) {
      yield* berkas(penuh);
    } else if (EKSTENSI.has(entri.name.slice(entri.name.lastIndexOf(".")))) {
      yield penuh;
    }
  }
}

const temuan = [];

for (const berkasPath of berkas(AKAR)) {
  const isi = readFileSync(berkasPath, "utf8");
  const baris = isi.split(/\r?\n/);

  baris.forEach((teks, indeks) => {
    POLA.lastIndex = 0;
    if (POLA.test(teks)) {
      temuan.push({
        berkas: berkasPath,
        baris: indeks + 1,
        cuplikan: teks.trim().slice(0, 80),
      });
    }
  });
}

if (temuan.length > 0) {
  console.error(`check:mojibake GAGAL — ${temuan.length} temuan di ${AKAR}`);
  for (const t of temuan) {
    console.error(`  ${t.berkas}:${t.baris}  ${t.cuplikan}`);
  }
  process.exit(1);
}

console.log(`check:mojibake OK — ${AKAR} bersih (pola mojibake & BOM)`);
