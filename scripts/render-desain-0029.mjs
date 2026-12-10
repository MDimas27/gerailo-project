#!/usr/bin/env node
/* eslint-disable no-undef */
// Render desain Stitch 0029 (4 layar keuangan arsip lokal) ke PNG 2 viewport
// + analisis DOM tab chips (bounding box + class) tanpa server/secret.
// Pemakaian:
//   node scripts/render-desain-0029.mjs --out docs/evidence/0029/prep-visual
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { resolve, join } from "node:path";

const argv = process.argv.slice(2);
const flag = (n) => {
  const i = argv.indexOf(n);
  return i >= 0 ? argv[i + 1] : "";
};
const out = flag("--out") || "docs/evidence/0029/prep-visual";
mkdirSync(out, { recursive: true });

const LAYAR = [
  "tab_laba_rugi",
  "tab_piutang_ump",
  "tab_rekap_harian",
  "keuangan_sederhana",
];

const VIEWPORTS = [
  { nama: "hp", width: 390, height: 844 },
  { nama: "desktop", width: 1280, height: 800 },
];

const analisis = [];
const browser = await chromium.launch();
try {
  for (const slug of LAYAR) {
    let htmlPath = resolve(join(out, slug, "code.html"));
    const fsExtra = await import("node:fs");
    if (!fsExtra.existsSync(htmlPath)) {
      htmlPath = resolve(join("design/stitch", slug, "code.html"));
    }
    const html = readFileSync(htmlPath, "utf8");
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      await page.goto(`file:///${htmlPath.replace(/\\/g, "/")}`, { waitUntil: "networkidle", timeout: 60_000 });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: join(out, `render-${slug}-${vp.nama}.png`), fullPage: true });
      console.log(`OK render-${slug}-${vp.nama}.png`);
      if (vp.nama === "hp") {
        const dom = await page.evaluate(() => {
          const rect = (el) => {
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { top: Math.round(r.top), left: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height) };
          };
          // tab chips bar: div grid-cols-4 yang berisi button "Arus Kas"
          const btnArus = Array.from(document.querySelectorAll("button")).find((b) => (b.textContent || "").trim() === "Arus Kas");
          const barTab = btnArus ? btnArus.parentElement : null;
          const aktif = barTab ? Array.from(barTab.querySelectorAll("button")).find((b) => (b.className || "").includes("bg-surface")) : null;
          // chips periode pertama setelah bar tab
          const periode = Array.from(document.querySelectorAll("button")).find((b) => (b.textContent || "").includes("Bulan Ini"));
          return {
            bar_tab: barTab ? { cls: barTab.className, box: rect(barTab) } : null,
            chip_aktif: aktif ? { teks: (aktif.textContent || "").trim(), cls: aktif.className } : null,
            chip_periode: periode ? { teks: (periode.textContent || "").trim(), box: rect(periode) } : null,
          };
        });
        analisis.push({ slug, dom });
      }
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
writeFileSync(join(out, "dom-analisis-tab.json"), JSON.stringify(analisis, null, 2));
console.log("OK dom-analisis-tab.json");
