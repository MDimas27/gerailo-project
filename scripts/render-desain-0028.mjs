#!/usr/bin/env node
/* eslint-disable no-undef */
// Render desain Stitch 0028 (modal keluar + masuk, arsip lokal) ke PNG 2 viewport
// + analisis DOM seksi bukti (innerText + bounding box) tanpa server/secret.
// Pemakaian:
//   node scripts/render-desain-0028.mjs --keluar design/stitch/catat_uang_keluar/code.html \
//     --masuk docs/evidence/0026/prep-visual/catat_uang_masuk/code.html --out docs/evidence/0028/prep-visual
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, join, basename } from "node:path";

const argv = process.argv.slice(2);
const flag = (nama) => {
  const i = argv.indexOf(nama);
  return i >= 0 ? argv[i + 1] : "";
};
const htmls = [
  { label: "keluar", path: flag("--keluar") },
  { label: "masuk", path: flag("--masuk") },
].filter((h) => h.path);
const out = flag("--out") || "docs/evidence/0028/prep-visual";
mkdirSync(out, { recursive: true });

const VIEWPORTS = [
  { nama: "hp", width: 390, height: 844 },
  { nama: "desktop", width: 1280, height: 800 },
];

const analisis = [];
const browser = await chromium.launch();
try {
  for (const h of htmls) {
    const htmlPath = resolve(h.path);
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      await page.goto(`file:///${htmlPath.replace(/\\/g, "/")}`, { waitUntil: "networkidle", timeout: 60_000 });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: join(out, `render-${h.label}-${vp.nama}.png`), fullPage: true });
      console.log(`OK render-${h.label}-${vp.nama}.png`);
      // Sekali per label: analisis DOM seksi bukti (di viewport HP)
      if (vp.nama === "hp") {
        const dom = await page.evaluate(() => {
          const pilih = (txt) => {
            const all = Array.from(document.querySelectorAll("label, span"));
            return all.find((el) => (el.textContent || "").trim().startsWith(txt));
          };
          const label = pilih("Bukti");
          if (!label) return { ada: false };
          const seksi = label.closest("div.space-y-2") || label.parentElement.parentElement;
          const rect = (el) => {
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { top: Math.round(r.top), left: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height) };
          };
          const dampak = Array.from(document.querySelectorAll("span")).find((el) => (el.textContent || "").trim() === "Dampak Saldo Otomatis");
          const simpan = document.querySelector("#btn-save-expense, #btn-save-income");
          return {
            ada: true,
            teks: (seksi.innerText || "").replace(/\s+/g, " ").slice(0, 400),
            box_seksi: rect(seksi),
            box_label: rect(label),
            box_dampak: rect(dampak),
            box_simpan: rect(simpan),
            urutan_dom: seksi.compareDocumentPosition(simpan) & Node.DOCUMENT_POSITION_FOLLOWING ? "seksi<simpan" : "simpan<seksi",
          };
        });
        analisis.push({ file: h.path, basename: basename(h.path), label: h.label, dom });
        // Element-screenshot seksi bukti (scroll ke seksi lalu potong elemen)
        const seksiLoc = page.locator("div.space-y-2:has(label)").filter({
          has: page.locator("label", { hasText: /Bukti/ }),
        }).first();
        await seksiLoc.scrollIntoViewIfNeeded({ timeout: 10_000 }).catch(() => {});
        await page.waitForTimeout(300);
        await seksiLoc.screenshot({ path: join(out, `seksi-bukti-${h.label}.png`) });
        console.log(`OK seksi-bukti-${h.label}.png`);
        // Konteks: seksi bukti + dampak + aksi (viewport setelah scroll)
        const dampakLoc = page.locator("span", { hasText: /^Dampak Saldo Otomatis$/ }).first();
        await dampakLoc.scrollIntoViewIfNeeded({ timeout: 10_000 }).catch(() => {});
        await page.waitForTimeout(300);
        await page.screenshot({ path: join(out, `konteks-${h.label}-hp.png`) });
        console.log(`OK konteks-${h.label}-hp.png`);
      }
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
writeFileSync(join(out, "dom-analisis-bukti.json"), JSON.stringify(analisis, null, 2));
console.log("OK dom-analisis-bukti.json");
