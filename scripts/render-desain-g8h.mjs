#!/usr/bin/env node
// STEP 0 G8h — render 3 layar desain acuan (aset lokal, paritas 3/3 identik
// terhadap project aktif 9722280792257201400) ke PNG 2 viewport.
// Pemakaian:
//   node scripts/render-desain-g8h.mjs --out docs/evidence/g8h/prep-visual
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve, join } from "node:path";

const argv = process.argv.slice(2);
const flag = (n) => {
  const i = argv.indexOf(n);
  return i >= 0 ? argv[i + 1] : "";
};
const out = flag("--out") || "docs/evidence/g8h/prep-visual";
mkdirSync(out, { recursive: true });

const LAYAR = ["detail_order_pembayaran", "tab_piutang_ump", "tab_rekap_harian"];
const VIEWPORTS = [
  { nama: "hp", width: 390, height: 844 },
  { nama: "desktop", width: 1280, height: 800 },
];

const browser = await chromium.launch();
try {
  for (const slug of LAYAR) {
    const htmlPath = resolve(join("design/stitch", slug, "code.html"));
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      await page.goto(`file:///${htmlPath.replace(/\\/g, "/")}`, { waitUntil: "networkidle", timeout: 60_000 });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: join(out, `render-${slug}-${vp.nama}.png`), fullPage: true });
      console.log(`OK render-${slug}-${vp.nama}.png`);
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
