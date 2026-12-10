#!/usr/bin/env node
/* eslint-disable no-undef */
// Debug CEK35 — dump panel rekap + network failures + console errors.
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";

const base = "https://gerailo-staging.mdimas-jobs.workers.dev";
const sesi = readFileSync(process.env.TEMP + "/sesi-0029.json", "utf8");
const supa = process.env.SMOKE_SUPABASE_URL ?? "";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
page.on("console", (msg) => {
  if (msg.type() === "error") console.log("CONSOLE-ERR:", msg.text().slice(0, 180));
});
page.on("response", (res) => {
  if (res.url().includes("/rest/v1/") && res.status() >= 400) {
    console.log("REST-FAIL:", res.status(), res.url().slice(0, 160));
  }
});
await page.goto(`${base}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
const ref = supa ? new URL(supa).hostname.split(".")[0] : "gerailo";
await page.evaluate(({ key, value }) => { localStorage.setItem(key, value); }, { key: `sb-${ref}-auth-token`, value: sesi });
await page.goto(`${base}/reports/daily`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await page.waitForTimeout(4000);
await page.locator("[data-tab-chip='rekap-harian']").click({ timeout: 15_000 });
await page.waitForTimeout(2500);
const teks = await page.locator("[data-tab-panel='rekap-harian']").innerText().catch(() => "(panel absen)");
console.log("PANEL:", teks.replace(/\s+/g, " ").slice(0, 700));
await browser.close();
