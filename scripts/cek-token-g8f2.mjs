#!/usr/bin/env node
// G8f-2 T1 — cek sisa token lama per file route (skrip EVIDENCE, bukan test —
// N6: nol Vitest baru). Baseline Tahap A = 444; penutup Tahap C = 0 di 31 file
// SEBELUM @theme membersihkan 7 token lama (N9 catatan arsitek).
// Pemakaian:
//   node scripts/cek-token-g8f2.mjs --arsip docs/evidence/g8f2/cek-token
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";

const arsip = (() => {
  const i = process.argv.indexOf("--arsip");
  return i >= 0 ? process.argv[i + 1] : "docs/evidence/g8f2/cek-token";
})();

const POLA = {
  "text-ink": /\btext-ink\b/g,
  "bg-ink": /\bbg-ink\b/g,
  "text-muted": /\btext-muted\b/g,
  "bg-muted": /\bbg-muted\b/g,
  "bg-background": /\bbg-background\b/g,
  "primary-soft": /primary-soft/g,
  "status-lama": /\b(?:text|bg|border|ring|divide)-(?:success|warning|danger|info)\b/g,
};

// Pengecualian terdokumentasi (deviasi plan — desain eksak, bukan sisa lama):
// (1) textarea Smart Paste memakai `bg-background p-space-sm focus-within:bg-surface`
//     persis smart_paste_whatsapp/code.html:44;
// (2) body katalog publik memakai `bg-background px-4` (warna latar halaman
//     desain katalog) — keduanya nilai --color-background #F7F8FA token sah.
const PENGECUALIAN = /bg-background p-space-sm|bg-background px-4/;

const TAHAP_A = new Set([
  "home", "orders", "orders-detail", "orders-new", "products", "product-form",
  "stock", "stock-adjust", "settings", "paste", "paste-confirm",
  "customers", "customers-detail",
]);
const TAHAP_B = new Set([
  "katalog-toko", "transaction", "auth", "auth-callback", "onboarding",
  "mulai", "share", "admin-billing", "admin-parser", "legal",
]);

const files = readdirSync("apps/web/src/routes", { withFileTypes: true })
  .filter((d) => d.isFile() && d.name.endsWith(".tsx"))
  .map((d) => d.name.replace(/\.tsx$/, ""))
  .sort();

const perFile = {};
let totalA = 0;
let totalB = 0;
let totalC = 0;
for (const f of files) {
  const isi = readFileSync("apps/web/src/routes/" + f + ".tsx", "utf8");
  let n = 0;
  for (const barisIsi of isi.split("\n")) {
    if (PENGECUALIAN.test(barisIsi)) continue;
    for (const re of Object.values(POLA)) n += (barisIsi.match(re) || []).length;
  }
  const kelompok = TAHAP_A.has(f) ? "A" : TAHAP_B.has(f) ? "B" : "C";
  if (kelompok === "A") totalA += n;
  if (kelompok === "B") totalB += n;
  if (kelompok === "C") totalC += n;
  perFile[f] = { kelompok, tokenLama: n };
}
const hasil = {
  stamp: new Date().toISOString(),
  kelompok: { A_seller: totalA, B_publik_auth_admin: totalB, C_keuangan_lama: totalC, total: totalA + totalB + totalC },
  perFile,
  lulus: totalA + totalB + totalC === 0,
};
console.log(JSON.stringify(hasil.kelompok, null, 2));
console.log("STATUS:", hasil.lulus ? "BERSIH (0)" : "MASIH ADA TOKEN LAMA");
try {
  mkdirSync(arsip, { recursive: true });
  writeFileSync(arsip + "/hasil.json", JSON.stringify(hasil, null, 2), "utf8");
  console.log("arsip:", arsip + "/hasil.json");
} catch (err) {
  console.warn("arsip gagal:", err instanceof Error ? err.message : err);
}
