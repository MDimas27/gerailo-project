#!/usr/bin/env node
/* eslint-disable no-undef */
// M1 K10 — capture AFTER screenshot 4 layar M1 (hp 390x844 + desktop 1280x800).
//   node scripts/capture-m1-after.mjs --env .env.staging --session %TEMP%/sesi-m1.json
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";

const argv = process.argv.slice(2);
const flag = (nama) => {
  const i = argv.indexOf(nama);
  return i >= 0 ? argv[i + 1] : "";
};
const env = {};
for (const line of readFileSync(flag("--env") || ".env.staging", "utf8").split(/\r?\n/)) {
  const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
  if (m) env[m[1]] = m[2];
}
const base = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = env.VITE_SUPABASE_URL ?? "";
const sesiFile = flag("--session");
const outDir = process.env.SMOKE_EVIDENCE ?? "docs/evidence/m1/after";
mkdirSync(outDir, { recursive: true });
const OTP_EMAIL = "smoke-m1@test.local";

const viewports = [
  { nama: "hp", width: 390, height: 844 },
  { nama: "desktop", width: 1280, height: 800 },
];

const browser = await chromium.launch();

for (const vp of viewports) {
  // anon: login, register, otp
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await ctx.newPage();
  for (const [nama, jalur] of [
    ["login", "/auth/login"],
    ["register", "/auth/register"],
  ]) {
    await page.goto(`${base}${jalur}?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${outDir}/${nama}-${vp.nama}.png`, fullPage: true });
  }
  await page.evaluate((v) => sessionStorage.setItem("m1-otp-email", v), OTP_EMAIL);
  await page.goto(`${base}/auth/verify?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${outDir}/otp-${vp.nama}.png`, fullPage: true });
  await ctx.close();

  // auth: empty state (orders dikosongkan)
  if (sesiFile) {
    const sesi = readFileSync(sesiFile, "utf8");
    const ctxAuth = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const p2 = await ctxAuth.newPage();
    await ctxAuth.route("**/rest/v1/orders*", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
    );
    const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
    await p2.goto(`${base}/?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await p2.evaluate(({ key, value }) => localStorage.setItem(key, value), {
      key: `sb-${ref}-auth-token`,
      value: sesi,
    });
    await p2.goto(`${base}/?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await p2.waitForTimeout(2000);
    await p2.screenshot({ path: `${outDir}/empty-${vp.nama}.png`, fullPage: true });
    await ctxAuth.close();
  }
}

await browser.close();
console.log(`OK screenshots -> ${outDir}`);
