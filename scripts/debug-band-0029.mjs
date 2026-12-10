#!/usr/bin/env node
/* eslint-disable no-undef */
// Debug bandingkan per-hari: UI (data-hari-masuk) vs REST (sama momen).
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";
const [supa, anon, sesiPath] = process.argv.slice(2);
const sesi = JSON.parse(readFileSync(sesiPath, "utf8"));
const jwt = sesi.currentSession?.access_token ?? sesi.access_token;
const H = { apikey: anon, Authorization: `Bearer ${jwt}` };
const TZ = 7 * 3600 * 1000;
const wib = new Date(Date.now() + TZ);
const mulai7 = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate() - 6) - TZ).toISOString();
const selesai = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate() + 1) - TZ).toISOString();

const bizRes = await (await fetch(`${supa}/rest/v1/businesses?select=id,nama&order=created_at.asc&limit=1`, { headers: H })).json();
const bizId = bizRes[0]?.id ?? "";
console.log("usaha utama:", bizId.slice(0, 8), "…", bizRes[0]?.nama);

const url = `${supa}/rest/v1/journal_lines?select=debit,kredit,tanggal,accounts(kode),business_id&business_id=eq.${bizId}&tanggal=gte.${mulai7}&tanggal=lt.${selesai}`;
const raw = await (await fetch(url, { headers: H })).text();
const rows = JSON.parse(raw);
if (!Array.isArray(rows)) {
  console.log("REST ERROR:", JSON.stringify(rows).slice(0, 150));
  process.exit(1);
}
const perHari = new Map();
let masukToday = 0n, keluarToday = 0n;
for (const r of rows) {
  const kode = r.accounts?.kode ?? "";
  if (kode !== "1-1010" && kode !== "1-1020") continue;
  const iso = new Date(new Date(r.tanggal).getTime() + TZ).toISOString().slice(0, 10);
  const d = BigInt(r.debit), k = BigInt(r.kredit);
  let net = 0n;
  if (d > k) { net = d - k; }
  else if (k > d) { net = -(k - d); }
  if (iso === new Date(Date.now() + TZ).toISOString().slice(0, 10)) {
    if (net > 0n) masukToday += net; else if (net < 0n) keluarToday += -net;
  }
  perHari.set(iso, (perHari.get(iso) ?? 0n) + net);
}
console.log("REST per hari (net):");
for (const [iso, net] of [...perHari.entries()].sort()) console.log(" ", iso, net.toString());
console.log("REST HARI INI masuk=", masukToday.toString(), "keluar=", keluarToday.toString());
const bisnisSet = new Set(rows.map((r) => r.business_id));
console.log("distinct business_id:", [...bisnisSet].map((b) => b.slice(0, 8)).join(","));
const todayRows = rows.filter((r) => new Date(new Date(r.tanggal).getTime() + TZ).toISOString().slice(0, 10) === new Date(Date.now() + TZ).toISOString().slice(0, 10));
console.log("baris today:", todayRows.length, "total semua:", rows.length);
for (const r of todayRows.slice(0, 8)) {
  console.log("  ", (r.accounts?.kode ?? "?"), r.debit, r.kredit, r.tanggal.slice(11, 16));
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
// Injeksi SEBELUM boot apa pun (addInitScript) — pola sesi #77/#96.
await ctx.addInitScript(({ key, value }) => { localStorage.setItem(key, value); }, { key: `sb-${ref}-auth-token`, value: sesi });
const page = await ctx.newPage();
const ref = supa ? new URL(supa).hostname.split(".")[0] : "gerailo";
await page.goto(`https://gerailo-staging.mdimas-jobs.workers.dev/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await page.evaluate(({ key, value }) => { localStorage.setItem(key, value); }, { key: `sb-${ref}-auth-token`, value: sesi });
await page.goto(`https://gerailo-staging.mdimas-jobs.workers.dev/reports/daily?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await page.waitForTimeout(4500);
console.log("URL sekarang:", page.url());
console.log("bar tab count:", await page.locator("[data-bar-tab]").count());
console.log("judul:", (await page.locator("h1").first().innerText().catch(() => "?")));
await page.locator("[data-tab-chip='rekap-harian']").click({ timeout: 15_000 });
await page.waitForTimeout(2000);
const hariSel = page.locator("[data-rekap-hari]");
const n = await hariSel.count();
console.log("UI per hari (data-hari-masuk):");
for (let i = 0; i < n; i++) {
  const iso = await hariSel.nth(i).getAttribute("data-rekap-hari");
  const masuk = await hariSel.nth(i).locator("[data-hari-masuk]").getAttribute("data-hari-masuk");
  console.log(" ", iso, masuk);
}
await browser.close();
