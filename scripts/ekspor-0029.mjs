#!/usr/bin/env node
/* eslint-disable no-undef */
// STEP 0 0029 — ekspor in-place 3 layar baru dari tool-output MCP (JSON saved-file)
// + paritas kanonik (raw hash/len + teks hash/len + baris) vs baseline founder.
// Pemakaian:
//   node scripts/ekspor-0029.mjs --sumber <path-json-tool-output> --out prep-dir
// JSON sumber = { tab_laba_rugi, tab_piutang_ump, tab_rekap_harian, keuangan_sederhana }
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";

const argv = process.argv.slice(2);
const flag = (n) => {
  const i = argv.indexOf(n);
  return i >= 0 ? argv[i + 1] : "";
};
const sumberPath = flag("--sumber");
const outDir = flag("--out") || "docs/evidence/0029/prep-visual";
if (!sumberPath) {
  console.error("wajib --sumber <path-json>");
  process.exit(1);
}
const raw = JSON.parse(readFileSync(resolve(sumberPath), "utf8"));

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
function metrik(html) {
  const t = teks(html);
  const baris = String(html).split(/\r?\n/).length;
  return { rawLen: String(html).length, rawHash: fnv1a(String(html)), teksLen: t.length, teksHash: fnv1a(t), baris };
}

const BARIS = {};
for (const slug of ["tab_laba_rugi", "tab_piutang_ump", "tab_rekap_harian"]) {
  const html = raw[slug];
  if (typeof html !== "string" || html.length < 1000) {
    console.error(slug, "TIDAK ADA/KORUP di sumber");
    process.exit(1);
  }
  const dir = join("design/stitch", slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "code.html"), html, "utf8");
  // archive untuk prep-visual
  mkdirSync(join(outDir, slug), { recursive: true });
  writeFileSync(join(outDir, slug, "code.html"), html, "utf8");
  BARIS[slug] = { ...metrik(html), ditulis: join(dir, "code.html") };
}

// Paritas keuangan_sederhana (UNCHANGED) — remote vs aset lokal (modulo EOL)
let ks = { status: "lokal tidak ada" };
if (existsSync("design/stitch/keuangan_sederhana/code.html")) {
  const lokal = readFileSync("design/stitch/keuangan_sederhana/code.html", "utf8").replace(/\r\n/g, "\n");
  const remote = String(raw.keuangan_sederhana || "").replace(/\r\n/g, "\n");
  ks = { status: lokal === remote ? "IDENTIK modulo-EOL" : "BEDA", ...metrik(lokal) };
}

console.log(JSON.stringify({ baseline: BARIS, keuangan_sederhana: ks }, null, 2));
