/* eslint-disable no-undef */
// Verifikasi placement aset brand di URL publik (staging/produksi).
// Pemakaian: node scripts/verify-brand-assets.mjs <baseURL> <outFile>
import { writeFileSync } from "node:fs";

const base = process.argv[2] ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const out = process.argv[3] ?? "docs/evidence/ui-stitch-brand/after/verify-staging.json";

const ASET = [
  "/favicon.png",
  "/favicon-32.png",
  "/icons/apple-touch-icon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-192.png",
  "/icons/icon-maskable-512.png",
  "/branding/splash.png",
];

function pngInfo(buf) {
  if (!buf || buf.length < 33) return null;
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    colorType: buf[25],
    byte: buf.length,
  };
}

const hasil = { base, waktu: new Date().toISOString(), aset: [], manifest: null };
for (const path of ASET) {
  const res = await fetch(base + path);
  const buf = Buffer.from(await res.arrayBuffer());
  hasil.aset.push({
    path,
    status: res.status,
    contentType: res.headers.get("content-type"),
    png: pngInfo(res.status === 200 ? buf : null),
  });
}

const mres = await fetch(`${base}/manifest.webmanifest`);
const mtext = await mres.text();
try {
  const m = JSON.parse(mtext);
  hasil.manifest = {
    status: mres.status,
    contentType: mres.headers.get("content-type"),
    name: m.name,
    icons: (m.icons ?? []).map((i) => ({ src: i.src, sizes: i.sizes, type: i.type, purpose: i.purpose })),
  };
} catch {
  hasil.manifest = { status: mres.status, error: "bukan JSON", snippet: mtext.slice(0, 120) };
}

writeFileSync(out, JSON.stringify(hasil, null, 2));
console.log(JSON.stringify(hasil, null, 2));
