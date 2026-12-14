#!/usr/bin/env node
/* eslint-disable no-undef */
// G8i T3 AFTER capture — katalog publik staging pada viewport HP (390x844) dan
// desktop (1280x800). Cache-buster + unregister SW (pola #118-7/#120-2).
//   node scripts/capture-g8i-after.mjs
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const base = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const slug = process.env.SMOKE_SLUG ?? "test-ui-mxckjjl0";
const outDir = process.env.SMOKE_EVIDENCE ?? "docs/evidence/g8i/after";
mkdirSync(outDir, { recursive: true });

const viewports = [
  { nama: "hp", width: 390, height: 844 },
  { nama: "desktop", width: 1280, height: 800 },
];

const browser = await chromium.launch();
for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
  });
  const page = await context.newPage();
  const url = `${base}/toko/${slug}`;
  await page.goto(`${url}?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.evaluate(async () => {
    if ("serviceWorker" in navigator) {
      for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    }
    if ("caches" in window) {
      await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    }
  });
  await page.goto(`${url}?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(2500);
  const bundle = await page.locator("script[src*='index-']").first().getAttribute("src");
  await page.screenshot({ path: `${outDir}/katalog-${vp.nama}.png`, fullPage: true });
  console.log(`${vp.nama}: ${bundle}`);
  await context.close();
}
await browser.close();
