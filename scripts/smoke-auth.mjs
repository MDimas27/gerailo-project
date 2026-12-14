#!/usr/bin/env node
/* eslint-disable no-undef */
// M1 K9 — smoke auth ringkas: cek guard redirect (anon) + layar terautentikasi
// (dengan sesi dari scripts/smoke-sesi.mjs --out). OTP nyata = founder-manual
// device (staging produksi memakai magic-link default).
//   node scripts/smoke-auth.mjs --env .env.staging --session %TEMP%/sesi-m1.json
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";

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
const hasil = [];
const catat = (nama, lulus, detail) => {
  hasil.push({ nama, lulus, detail });
  console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`);
};

const browser = await chromium.launch();
const ctxAnon = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctxAnon.newPage();

await page.goto(`${base}/?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await page.waitForTimeout(800);
catat("anon buka / → /auth/login", new URL(page.url()).pathname === "/auth/login", page.url());
await page.goto(`${base}/auth/verify?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await page.waitForTimeout(800);
catat("anon buka /auth/verify → /auth/login", new URL(page.url()).pathname === "/auth/login", page.url());

if (sesiFile) {
  const sesi = readFileSync(sesiFile, "utf8");
  const ctxAuth = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p2 = await ctxAuth.newPage();
  const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
  await p2.goto(`${base}/auth/login?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await p2.evaluate(({ key, value }) => localStorage.setItem(key, value), {
    key: `sb-${ref}-auth-token`,
    value: sesi,
  });
  await p2.goto(`${base}/auth/login?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await p2.waitForTimeout(1500);
  const path = new URL(p2.url()).pathname;
  catat("sesi buka /auth/login → / atau /onboarding", path === "/" || path === "/onboarding", path);
  await p2.goto(`${base}/products?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await p2.waitForTimeout(1200);
  const jumlahInput = await p2.locator("input").count();
  catat("sesi buka /products (pemakai Input) termuat", jumlahInput > 0, `inputs=${jumlahInput}`);
}

await browser.close();
const gagal = hasil.filter((h) => !h.lulus);
console.log(JSON.stringify({ ringkasan: { total: hasil.length, lulus: hasil.length - gagal.length, gagal: gagal.length } }));
process.exit(gagal.length > 0 ? 1 : 0);
