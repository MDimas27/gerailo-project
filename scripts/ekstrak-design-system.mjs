#!/usr/bin/env node
/* eslint-disable no-undef */
// STEP 0 G8f — ekstrak Design System Stitch dari tailwind-config inline
// code.html (designTheme MCP tidak terekspor — #104) + delta vs index.css.
// Pemakaian:
//   node scripts/ekstrak-design-system.mjs \
//     --html design/stitch/catat_uang_keluar/code.html,design/stitch/keuangan_sederhana/code.html,docs/evidence/0026/prep-visual/catat_uang_masuk/code.html \
//     --out docs/evidence/g8f
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const argv = process.argv.slice(2);
const flag = (nama) => {
  const i = argv.indexOf(nama);
  return i >= 0 ? argv[i + 1] : "";
};
const files = (flag("--html") || "design/stitch/catat_uang_keluar/code.html")
  .split(",")
  .filter(Boolean);
const out = flag("--out") || "docs/evidence/g8f";
mkdirSync(out, { recursive: true });

// --- ekstrak config dari tiap file ---
function ekstrak(html) {
  const i = html.indexOf("tailwind.config = {");
  if (i < 0) return null;
  const mulai = html.indexOf("{", i);
  // cari penutup "};" dari mulai
  let depth = 0;
  for (let j = mulai; j < html.length; j++) {
    const c = html[j];
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) {
        const js = html.slice(mulai, j + 1);
        // JSON-ish: gunakan Function eval (sumber = file arsip terverifikasi hash)
        // eslint-disable-next-line no-new-func
        const obj = new Function(`return (${js})`)();
        return obj;
      }
    }
  }
  return null;
}

const perFile = {};
let config = null;
for (const f of files) {
  const html = readFileSync(f, "utf8");
  const c = ekstrak(html);
  perFile[f] = c
    ? { ada: true, jumlahWarna: Object.keys(c.theme.extend.colors ?? {}).length }
    : { ada: false };
  if (c && !config) config = c;
}

if (!config) {
  console.error("FAIL: tailwind.config tidak ditemukan");
  process.exit(1);
}

// --- hitung konsistensi antar file ---
const hashWarna = (c) => JSON.stringify(c.theme.extend.colors ?? {});
const setWarna = new Set(files.map((f) => (perFile[f].ada ? null : "absen")));
const warnaPerFile = files
  .filter((f) => perFile[f].ada)
  .map((f) => ekstrak(readFileSync(f, "utf8")).theme.extend.colors ?? {});
const konsisten = warnaPerFile.every((w) => JSON.stringify(w) === JSON.stringify(warnaPerFile[0]));
setWarna.clear();

// --- delta vs index.css aplikasi ---
const css = readFileSync("apps/web/src/index.css", "utf8");
const aplikasi = {};
for (const m of css.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g)) {
  aplikasi[m[1]] = m[2].toLowerCase();
}
const stitch = config.theme.extend.colors ?? {};
const stitchLower = Object.fromEntries(
  Object.entries(stitch).map(([k, v]) => [k, String(v).toLowerCase()]),
);
const delta = {
  aplikasi_saja: Object.keys(aplikasi).filter((k) => !(k in stitchLower)),
  stitch_saja: Object.keys(stitchLower).filter((k) => !(k in aplikasi)),
  beda_nilai: Object.keys(aplikasi).filter(
    (k) => k in stitchLower && aplikasi[k] !== stitchLower[k],
  ),
  identik: Object.keys(aplikasi).filter(
    (k) => k in stitchLower && aplikasi[k] === stitchLower[k],
  ),
  catatan_beda: Object.fromEntries(
    Object.keys(aplikasi)
      .filter((k) => k in stitchLower && aplikasi[k] !== stitchLower[k])
      .map((k) => [k, { aplikasi: aplikasi[k], stitch: stitchLower[k] }]),
  ),
};

const hasil = {
  sumber: "Design System Stitch, diekstrak dari tailwind-config inline code.html (designTheme MCP tidak terekspor — #104)",
  tanggal: new Date().toISOString().slice(0, 10),
  file_sumber: perFile,
  konsisten_antar_file: konsisten,
  design_system: {
    colors: stitch,
    borderRadius: config.theme.extend.borderRadius ?? null,
    spacing: config.theme.extend.spacing ?? null,
    fontFamily: config.theme.extend.fontFamily ?? null,
    fontSize: config.theme.extend.fontSize ?? null,
  },
  aplikasi_saat_ini: { colors: aplikasi, sumber_css: "apps/web/src/index.css @theme" },
  delta,
  kunci_peta: {
    catatan: "token aplikasi dipetakan: ink≈on-surface (#17212b vs #121c26 — BEDA nilai), muted≈text-secondary (#667085 identik), border identik, background identik, surface identik, success/status-success identik, warning/status-warning identik, danger/status-danger identik, info/status-info identik; primary aplikasi #0f766e = primary-container Stitch; primary Stitch #005c55 = NILAI BARU",
  },
};

writeFileSync(join(out, "design-tokens.json"), JSON.stringify(hasil, null, 2));
console.log("OK design-tokens.json");
console.log("konsisten antar file:", konsisten, "| file:", files.length);
console.log("jumlah warna Stitch:", Object.keys(stitch).length, "| warna aplikasi:", Object.keys(aplikasi).length);
console.log("aplikasi_saja:", delta.aplikasi_saja.join(", "));
console.log("stitch_saja:", delta.stitch_saja.length, "token");
console.log("beda_nilai:", JSON.stringify(delta.catatan_beda));
console.log("identik:", delta.identik.join(", "));
