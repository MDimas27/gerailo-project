#!/usr/bin/env node
// STEP 0 G8f-2 — metrik paritas kanonik aset LOKAL design/stitch/<slug>/code.html
// (pasangan scripts/paritas-g8f2-remote.json hasil Code Mode MCP download_file).
// Metrik = FNV-1a 32-bit UTF-16 code units, padStart(8,"0"); DUA metrik
// (raw EOL-normalized + teks strip-tag) — pola #110-3 / #107-1.
// Pemakaian:
//   node scripts/paritas-g8f2.mjs            -> cetak JSON
import { readFileSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const SLUGS = [
  "beranda_operasional",
  "kelola_pesanan",
  "detail_order_pembayaran",
  "produk_stok",
  "smart_paste_whatsapp",
  "pengaturan_usaha",
  "katalog_produk_publik",
  "pelacakan_pesanan_pembeli",
];

function teks(html) {
  let t = String(html).replace(/\r\n/g, "\n");
  t = t.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ");
  return t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

const hasil = {};
for (const slug of SLUGS) {
  const p = join("design/stitch", slug, "code.html");
  if (!existsSync(p)) {
    hasil[slug] = { status: "LOKAL TIDAK ADA" };
    continue;
  }
  const html = readFileSync(p, "utf8");
  const rawN = html.replace(/\r\n/g, "\n");
  const t = teks(html);
  hasil[slug] = {
    rawLen: rawN.length, rawHash: fnv1a(rawN),
    teksLen: t.length, teksHash: fnv1a(t),
    baris: rawN.split("\n").length,
  };
}
console.log(JSON.stringify(hasil, null, 2));
try {
  mkdirSync("docs/evidence/g8f2/prep-visual", { recursive: true });
  writeFileSync("docs/evidence/g8f2/prep-visual/paritas-lokal.json", JSON.stringify(hasil, null, 2), "utf8");
} catch (err) {
  console.warn("arship paritas-lokal.json gagal:", err instanceof Error ? err.message : err);
}
