#!/usr/bin/env node
// G8f-2 T13a — cek sisa token lama per file route (skrip EVIDENCE, bukan test —
// N6: nol Vitest baru). Baseline Tahap A = 444; Tahap B = 0 (10 file);
// Tahap C (ACC PREP 16 Des 2026, OPSI B) = 0 di semua file route; 7 token
// legacy @theme (primary-soft, ink, muted, success, warning, danger, info)
// DIPERTAHANKAN (dipakai shared components; bukan scope skrip ini).
//
// Aturan klasifikasi `bg-background` (ACC PREP 16 Des — catatan founder b):
//   - `bg-background` = token Stitch SAH (--color-background di @theme),
//     BUKAN token lama.
//   - DIHITUNG sebagai sisa HANYA bila tidak disertai utility spacing/layout
//     (p-*, px-*, py-*, pt-*, pb-*, pl-*, pr-*, m-*, mx-*, my-*, mt-*, mb-*,
//     ml-*, mr-*) pada baris yang sama.
//   - Bila disertai utility spacing/layout -> pengecualian desain-eksak
//     (tidak dihitung; didokumentasikan di output `bgBackgroundPengecualian`).
//   - Pengecualian hanya untuk token `bg-background`: token legacy lain pada
//     baris yang sama TETAP dihitung (jangan skip seluruh baris).
//
// Pemakaian:
//   node scripts/cek-token-g8f2.mjs --arsip docs/evidence/g8f2/cek-token-c
//   node scripts/cek-token-g8f2.mjs --arsip docs/evidence/g8f2/cek-token-c --nama baseline.json
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

function argNilai(nama) {
  const i = process.argv.indexOf(nama);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const arsip = argNilai("--arsip") ?? "docs/evidence/g8f2/cek-token-c";
const namaBerkas = argNilai("--nama") ?? "hasil.json";
const dirRoute = "apps/web/src/routes";

const POLA_LEGACY = {
  "text-ink": /\btext-ink\b/g,
  "bg-ink": /\bbg-ink\b/g,
  "text-muted": /\btext-muted\b/g,
  "bg-muted": /\bbg-muted\b/g,
  "primary-soft": /primary-soft/g,
  "status-lama": /\b(?:text|bg|border|ring|divide)-(?:success|warning|danger|info)\b/g,
};
const POLA_BG_BACKGROUND = /\bbg-background\b/g;
// Utility spacing/layout (contoh founder: p-*, px-*, mx-*; keluarga p/m lengkap).
const POLA_SPACING_LAYOUT =
  /(?:^|[\s"'`])-?(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr)-[a-z0-9._/%-]+/i;

const TAHAP_A = new Set([
  "home", "orders", "orders-detail", "orders-new", "products", "product-form",
  "stock", "stock-adjust", "settings", "paste", "paste-confirm",
  "customers", "customers-detail",
]);
const TAHAP_B = new Set([
  "katalog-toko", "transaction", "auth", "auth-callback", "onboarding",
  "mulai", "share", "admin-billing", "admin-parser", "legal",
]);

const files = readdirSync(dirRoute, { withFileTypes: true })
  .filter((d) => d.isFile() && d.name.endsWith(".tsx"))
  .map((d) => d.name.replace(/\.tsx$/, ""))
  .sort();

const perFile = {};
const rincianPengecualian = [];
let totalA = 0;
let totalB = 0;
let totalC = 0;
let bgDihitung = 0;
let jumlahPengecualian = 0;

for (const f of files) {
  const isi = readFileSync(`${dirRoute}/${f}.tsx`, "utf8");
  let tokenLama = 0;
  let bgFileDihitung = 0;
  let bgFilePengecualian = 0;

  isi.split(/\r?\n/).forEach((barisIsi, indeks) => {
    // Token legacy: selalu dihitung (tanpa skip baris).
    for (const re of Object.values(POLA_LEGACY)) {
      tokenLama += (barisIsi.match(re) || []).length;
    }
    // bg-background: dihitung hanya bila TANPA utility spacing/layout.
    const cocokBg = barisIsi.match(POLA_BG_BACKGROUND) || [];
    if (cocokBg.length > 0) {
      if (POLA_SPACING_LAYOUT.test(barisIsi)) {
        bgFilePengecualian += cocokBg.length;
        jumlahPengecualian += cocokBg.length;
        rincianPengecualian.push({
          file: f,
          baris: indeks + 1,
          jumlah: cocokBg.length,
          cuplikan: barisIsi.trim().slice(0, 160),
        });
      } else {
        bgFileDihitung += cocokBg.length;
        bgDihitung += cocokBg.length;
        tokenLama += cocokBg.length;
      }
    }
  });

  const kelompok = TAHAP_A.has(f) ? "A" : TAHAP_B.has(f) ? "B" : "C";
  if (kelompok === "A") totalA += tokenLama;
  if (kelompok === "B") totalB += tokenLama;
  if (kelompok === "C") totalC += tokenLama;
  perFile[f] = {
    kelompok,
    tokenLama,
    legacy: tokenLama - bgFileDihitung,
    bgBackgroundDihitung: bgFileDihitung,
    bgBackgroundPengecualian: bgFilePengecualian,
  };
}

const total = totalA + totalB + totalC;
const hasil = {
  stamp: new Date().toISOString(),
  aturan:
    "bg-background = token Stitch SAH; dihitung hanya bila TANPA utility spacing/layout (p-*, px-*, py-*, m-*, mx-*, dst.) pada baris sama; dengan spacing/layout = pengecualian desain-eksak; token legacy lain selalu dihitung (tanpa skip baris)",
  kelompok: {
    A_seller: totalA,
    B_publik_auth_admin: totalB,
    C_keuangan_lama: totalC,
    total,
  },
  bgBackground: {
    dihitung: bgDihitung,
    pengecualianDesainEksak: jumlahPengecualian,
    rincianPengecualian,
  },
  perFile,
  lulus: total === 0,
};

console.log(JSON.stringify(hasil.kelompok, null, 2));
console.log(
  `bg-background: dihitung=${bgDihitung} · pengecualian desain-eksak=${jumlahPengecualian}`,
);
console.log("STATUS:", hasil.lulus ? "BERSIH (0)" : "MASIH ADA TOKEN LAMA");
try {
  mkdirSync(arsip, { recursive: true });
  writeFileSync(`${arsip}/${namaBerkas}`, JSON.stringify(hasil, null, 2), "utf8");
  console.log("arsip:", `${arsip}/${namaBerkas}`);
} catch (err) {
  console.warn("arsip gagal:", err instanceof Error ? err.message : err);
}
