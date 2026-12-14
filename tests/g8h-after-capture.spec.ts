// G8h AFTER screenshots — 3 halaman × desktop+mobile
import { chromium, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-production.mdimas-jobs.workers.dev";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/g8h/after";
const SESI_FILE = process.env.SMOKE_SESSION_FILE ?? "C:/Users/mdima/AppData/Local/Temp/g8h-prod-sesi.json";
const SUPABASE_URL = process.env.SMOKE_SUPABASE_URL ?? "https://fqncaxjqyebrijjcdvjh.supabase.co";
const ANON_KEY = process.env.SMOKE_ANON_KEY ?? "sb_publishable_LhUnyzHbnK3Sg1BqOBaRDg_DowQV9xD";

test.setTimeout(300_000);

let browser: Browser;
let page: Page;

async function injectSession(page: Page, sesi: string) {
  const ref = new URL(SUPABASE_URL).hostname.split(".")[0];
  await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
    key: `sb-${ref}-auth-token`, value: sesi
  });
}

async function getJwt(page: Page): Promise<string> {
  return await page.evaluate(() => {
    for (const k of Object.keys(localStorage)) {
      if (k.includes("-auth-token")) {
        const v = JSON.parse(localStorage.getItem(k) ?? "{}");
        return v?.currentSession?.access_token ?? v?.access_token ?? "";
      }
    }
    return "";
  });
}

async function findOrderId(jwt: string): Promise<string> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?select=id,nomor&nomor=eq.ORD-20261211-006&limit=1`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" }
  });
  const orders = await res.json();
  return orders[0]?.id ?? "";
}

test.beforeAll(async () => {
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  page = await context.newPage();
  
  const sesi = readFileSync(SESI_FILE, "utf8");
  await injectSession(page, sesi);
  
  mkdirSync("docs/evidence/g8h/after", { recursive: true });
});

test.afterAll(async () => {
  await browser?.close();
});

test("G8h AFTER: capture 3 halaman × desktop+mobile", async () => {
  const jwt = await getJwt(page);
  const orderId = await findOrderId(jwt);
  console.log("Order ID:", orderId);
  
  if (!orderId) throw new Error("Order ORD-20261211-006 not found");
  
  // 1. orders-detail desktop
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${baseURL}/orders/${orderId}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: "docs/evidence/g8h/after/orders-detail-desktop.png", fullPage: true });
  
  // 1b. orders-detail mobile
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/orders/${orderId}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: "docs/evidence/g8h/after/orders-detail-mobile.png", fullPage: true });
  
  // 2. tab-piutang-ump desktop
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${baseURL}/reports/daily`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(1000);
  const tabPiutang = page.getByRole("button", { name: /piutang/i }).first();
  if ((await tabPiutang.count()) > 0) await tabPiutang.click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "docs/evidence/g8h/after/tab-piutang-ump-desktop.png", fullPage: true });
  
  // 2b. tab-piutang-ump mobile
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/reports/daily`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(1000);
  const tabPiutangM = page.getByRole("button", { name: /piutang/i }).first();
  if ((await tabPiutangM.count()) > 0) await tabPiutangM.click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "docs/evidence/g8h/after/tab-piutang-ump-mobile.png", fullPage: true });
  
  // 3. tab-rekap-harian desktop
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${baseURL}/reports/daily`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(1000);
  const tabRekap = page.getByRole("button", { name: /rekap harian/i }).first();
  if ((await tabRekap.count()) > 0) await tabRekap.click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "docs/evidence/g8h/after/tab-rekap-harian-desktop.png", fullPage: true });
  
  // 3b. tab-rekap-harian mobile
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/reports/daily`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(1000);
  const tabRekapM = page.getByRole("button", { name: /rekap harian/i }).first();
  if ((await tabRekapM.count()) > 0) await tabRekapM.click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "docs/evidence/g8h/after/tab-rekap-harian-mobile.png", fullPage: true });
  
  console.log("All 6 screenshots captured");
});