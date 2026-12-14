/* eslint-disable no-undef */
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";

const baseURL = "https://gerailo-production.mdimas-jobs.workers.dev";
const EVIDENCE = "docs/evidence/g8h/after";
const SESI_FILE = "C:/Users/mdima/AppData/Local/Temp/g8h-prod-sesi.json";

async function main() {
  mkdirSync(EVIDENCE, { recursive: true });
  
  const sesi = JSON.parse(readFileSync(SESI_FILE, "utf8"));
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  
  const ref = new URL("https://fqncaxjqyebrijjcdvjh.supabase.co").hostname.split(".")[0];
  await page.goto(baseURL + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
    key: `sb-${ref}-auth-token`, value: sesi
  });
  
  // Get the order ID from the fidelity test
  const jwt = await page.evaluate(() => {
    for (const k of Object.keys(localStorage)) {
      if (k.includes("-auth-token")) {
        const v = JSON.parse(localStorage.getItem(k) ?? "{}");
        return v?.currentSession?.access_token ?? v?.access_token ?? "";
      }
    }
    return "";
  });
  
  // Find order with sisa > 0
  const response = await fetch(`${baseURL.replace("gerailo-production", "fqncaxjqyebrijjcdvjh")}/rest/v1/orders?select=id,nomor,sudah_dibayar,total&nomor=eq.ORD-20261211-006&limit=1`, {
    headers: { apikey: "sb_publishable_LhUnyzHbnK3Sg1BqOBaRDg_DowQV9xD", Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" }
  });
  const orders = await response.json();
  const orderId = orders[0]?.id;
  console.log("Order ID:", orderId);
  
  if (!orderId) {
    console.log("Order not found");
    await browser.close();
    return;
  }
  
  // 1. orders-detail (desktop)
  await page.goto(`${baseURL}/orders/${orderId}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${EVIDENCE}/orders-detail-desktop.png`, fullPage: true });
  
  // Mobile view
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/orders/${orderId}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${EVIDENCE}/orders-detail-mobile.png`, fullPage: true });
  
  // 2. tab-piutang-ump (desktop)
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${baseURL}/reports/daily`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1000);
  const tabPiutang = page.getByRole("button", { name: /piutang/i }).first();
  if ((await tabPiutang.count()) > 0) await tabPiutang.click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${EVIDENCE}/tab-piutang-ump-desktop.png`, fullPage: true });
  
  // Mobile view
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/reports/daily`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1000);
  const tabPiutangM = page.getByRole("button", { name: /piutang/i }).first();
  if ((await tabPiutangM.count()) > 0) await tabPiutangM.click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${EVIDENCE}/tab-piutang-ump-mobile.png`, fullPage: true });
  
  // 3. tab-rekap-harian (desktop)
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${baseURL}/reports/daily`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1000);
  const tabRekap = page.getByRole("button", { name: /rekap harian/i }).first();
  if ((await tabRekap.count()) > 0) await tabRekap.click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${EVIDENCE}/tab-rekap-harian-desktop.png`, fullPage: true });
  
  // Mobile view
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/reports/daily`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1000);
  const tabRekapM = page.getByRole("button", { name: /rekap harian/i }).first();
  if ((await tabRekapM.count()) > 0) await tabRekapM.click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${EVIDENCE}/tab-rekap-harian-mobile.png`, fullPage: true });
  
  await browser.close();
  console.log("All 6 screenshots captured");
}

main().catch(console.error);