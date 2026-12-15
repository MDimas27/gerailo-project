#!/usr/bin/env node
/* eslint-disable no-undef */
// M1 Extended E10 — capture AFTER screenshot layar M1 Extended (hp 390x844 + desktop 1280x800):
// onboarding-cepat, otp, empty-state, sample-order. Data staging tidak disentuh (REST di-intercept).
//   node scripts/capture-m1-extended-after.mjs --env .env.staging --session %TEMP%/sesi-m1x.json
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
const outDir = process.env.SMOKE_EVIDENCE ?? "docs/evidence/m1/extended/after";
mkdirSync(outDir, { recursive: true });
const OTP_EMAIL = "smoke-m1@test.local";
const MOCK_BIZ = "11111111-1111-1111-1111-111111111111";
const BIZ_ROW = {
  id: MOCK_BIZ,
  nama: "Warung Uji M1x",
  jenis: "lainnya",
  metode_bayar: "TRANSFER",
  onboarding_selesai: true,
  onboarding_step: 1,
};
const SAMPLE_ROW = {
  id: "33333333-3333-3333-3333-333333333333",
  nomor: "SAMPLE-001",
  share_token: "a".repeat(32),
  status: "DRAFT",
  created_at: new Date().toISOString(),
  due_date: null,
  customer_id: "44444444-4444-4444-4444-444444444444",
  ongkir: "0",
  dp: "0",
  metode_bayar: ["COD"],
  kurir_nama: null,
  nomor_resi: null,
};
if (!sesiFile) {
  console.error("Butuh --session <file> (hasilkan via scripts/smoke-sesi.mjs --out ...)");
  process.exit(1);
}
const sesi = readFileSync(sesiFile, "utf8");
const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";

const viewports = [
  { nama: "hp", width: 390, height: 844 },
  { nama: "desktop", width: 1280, height: 800 },
];

const browser = await chromium.launch();

for (const vp of viewports) {
  // anon: OTP (pending email di sessionStorage)
  const ctxAnon = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const pAnon = await ctxAnon.newPage();
  await pAnon.goto(`${base}/privasi?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pAnon.evaluate((v) => sessionStorage.setItem("m1-otp-email", v), OTP_EMAIL);
  await pAnon.goto(`${base}/auth/verify?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pAnon.waitForTimeout(1200);
  await pAnon.screenshot({ path: `${outDir}/otp-${vp.nama}.png`, fullPage: true });
  await ctxAnon.close();

  // auth: onboarding-cepat → empty-state → sample-order
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const state = { bisnis: [], order: [] };
  await ctx.route("**/rest/v1/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace("/rest/v1/", "");
    const method = req.method();
    if (path.startsWith("businesses") && method === "GET") {
      const select = url.searchParams.get("select") ?? "";
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(select.includes("onboarding_selesai") ? state.bisnis : []),
      });
    }
    if (path.startsWith("rpc/create_sample_order")) {
      state.order = [SAMPLE_ROW];
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(SAMPLE_ROW.id),
      });
    }
    if (path.startsWith("rpc/hapus_sample_order")) {
      state.order = [];
      return route.fulfill({ status: 204, body: "" });
    }
    if (path === "orders" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(state.order),
      });
    }
    if (["products", "store_profiles", "v_stock_balance", "customers", "order_items", "payments", "payment_reports"].includes(path)) {
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    }
    return route.continue();
  });
  const page = await ctx.newPage();
  await page.goto(`${base}/auth/login?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.evaluate(
    ({ key, value }) => localStorage.setItem(key, value),
    { key: `sb-${ref}-auth-token`, value: sesi },
  );

  // onboarding-cepat (belum punya usaha)
  state.bisnis = [];
  await page.goto(`${base}/onboarding-cepat?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${outDir}/onboarding-cepat-${vp.nama}.png`, fullPage: true });

  // empty state progressive (bisnis selesai, belum ada produk/order)
  state.bisnis = [BIZ_ROW];
  state.order = [];
  await page.goto(`${base}/?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${outDir}/empty-state-${vp.nama}.png`, fullPage: true });

  // contoh order dimuat (klik Muat Contoh Order)
  const tombol = page.locator("[data-m1='muat-contoh']");
  if ((await tombol.count()) === 1) {
    await tombol.click();
    await page.waitForTimeout(1600);
    await page.screenshot({ path: `${outDir}/sample-order-${vp.nama}.png`, fullPage: true });
  }
  await ctx.close();
}

await browser.close();
console.log(`OK screenshots M1 Extended -> ${outDir}`);
