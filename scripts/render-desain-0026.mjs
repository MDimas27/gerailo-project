#!/usr/bin/env node
/* eslint-disable no-undef */
// Render desain Stitch "Catat Uang Masuk" (code.html arsip 0026) ke PNG
// 2 viewport (390x844 + 1280x800) via file:// -- tanpa server, tanpa secret.
// Pemakaian:
//   node scripts/render-desain-0026.mjs --html docs/evidence/0026/prep-visual/catat_uang_masuk/code.html --out docs/evidence/0026/prep-visual
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve, join } from "node:path";

const argv = process.argv.slice(2);
const flag = (nama) => {
  const i = argv.indexOf(nama);
  return i >= 0 ? argv[i + 1] : "";
};

const htmlPath = resolve(flag("--html") || "docs/evidence/0026/prep-visual/catat_uang_masuk/code.html");
const out = flag("--out") || "docs/evidence/0026/prep-visual";
mkdirSync(out, { recursive: true });

const VIEWPORTS = [
  { nama: "hp", width: 390, height: 844 },
  { nama: "desktop", width: 1280, height: 800 },
];

const browser = await chromium.launch();
try {
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await ctx.newPage();
    await page.goto(`file:///${htmlPath.replace(/\\/g, "/")}`, { waitUntil: "networkidle", timeout: 60_000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(out, `render-desain-${vp.nama}.png`), fullPage: true });
    console.log(`OK render-desain-${vp.nama}.png`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
