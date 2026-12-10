#!/usr/bin/env node
// STEP 0 G8f-2 — tabel ukuran sweep: jumlah pemakaian token lama PER FILE route
// (pemetaan N3 G8f-1). Output JSON -> docs/evidence/g8f2/prep-visual/ukuran-sweep.json
// Pemakaian:
//   node scripts/ukuran-sweep-g8f2.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";

// PENETAPAN GATE PREP Q1-2 (ACC founder 10 Des): grep mencakup SEMUA file
// routes/*.tsx — tidak ada file yang boleh terlewat dari tabel ukuran sweep.
const FILES = readdirSync("apps/web/src/routes", { withFileTypes: true })
  .filter((d) => d.isFile() && d.name.endsWith(".tsx"))
  .map((d) => "apps/web/src/routes/" + d.name)
  .sort();

const POLA = {
  "text-ink": /\btext-ink\b/g,
  "bg-ink": /\bbg-ink\b/g,
  "text-muted": /\btext-muted\b/g,
  "bg-muted": /\bbg-muted\b/g,
  "bg-background": /\bbg-background\b/g,
  "primary-soft": /primary-soft/g,
  "status-lama (success/warning/danger/info)": /\b(?:text|bg|border|ring|divide)-(?:success|warning|danger|info)\b/g,
  "uppercase": /\buppercase\b/g,
  "label-md (skala baru)": /\blabel-md\b/g,
  "token-Stitch-baru (on-surface|surface-container|on-primary)": /\b(?:on-surface|surface-container|on-primary|on-surface-variant|text-secondary|surface-container-low)\b/g,
};

const hasil = { perFile: {}, total: {} };
for (const pola of Object.keys(POLA)) hasil.total[pola] = 0;

for (const f of FILES) {
  let isi;
  try {
    isi = readFileSync(f, "utf8");
  } catch {
    hasil.perFile[f] = { status: "TIDAK ADA" };
    continue;
  }
  const baris = isi.split(/\r?\n/).length;
  const hitung = { baris };
  for (const [nama, re] of Object.entries(POLA)) {
    const n = (isi.match(re) || []).length;
    hitung[nama] = n;
    hasil.total[nama] += n;
  }
  const totalLama = hitung["text-ink"] + hitung["bg-ink"] + hitung["text-muted"] +
    hitung["bg-muted"] + hitung["bg-background"] + hitung["primary-soft"] +
    hitung["status-lama (success/warning/danger/info)"];
  hitung["TOTAL token lama"] = totalLama;
  hasil.perFile[f] = hitung;
}

console.log(JSON.stringify(hasil, null, 2));
try {
  mkdirSync("docs/evidence/g8f2/prep-visual", { recursive: true });
  writeFileSync("docs/evidence/g8f2/prep-visual/ukuran-sweep.json", JSON.stringify(hasil, null, 2), "utf8");
} catch (err) {
  console.warn("arship ukuran-sweep.json gagal:", err instanceof Error ? err.message : err);
}
