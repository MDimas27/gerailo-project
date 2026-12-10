#!/usr/bin/env node
// STEP 0 G8f-2 — render 8 layar desain acuan sweep (aset lokal, paritas 8/8
// identik) ke PNG 2 viewport untuk docs/evidence/g8f2/prep-visual/.
// Pemakaian:
//   node scripts/render-desain-g8f2.mjs --out docs/evidence/g8f2/prep-visual
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve, join } from "node:path";

const argv = process.argv.slice(2);
const flag = (n) => {
  const i = argv.indexOf(n);
  return i >= 0 ? argv[i + 1] : "";
};
const out = flag("--out") || "docs/evidence/g8f2/prep-visual";
mkdirSync(out, { recursive: true });

const LAYAR = [
  "beranda_operasional",
  "kelola_pesanan",
  "detail_order_pembayaran",
  "produk_stok",
  "smart_paste_whatsapp",
  "pengaturan_usaha",
  "katalog_produk_publik",
  "pelacakan_pesanan_pembeli",
];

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
