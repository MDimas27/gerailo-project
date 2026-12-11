#!/usr/bin/env node
/* eslint-disable no-undef */
// G8f-2 T12 — capture AFTER Tahap B: katalog /toko/:slug + buyer /t/:token
// (slug+token dinamis via REST jwt; token masked di output).
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const env = {};
for (const line of readFileSync(process.env.ENV_FILE ?? ".env.staging", "utf8").split(/\r?\n/)) {
  const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
  if (m) env[m[1]] = m[2];
}
const ref = new URL(env.VITE_SUPABASE_URL).hostname.split(".")[0];
const sesiPath = process.env.SMOKE_SESSION_FILE ?? "";
const out = process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : "docs/evidence/g8f2/staging/after-b";
mkdirSync(out, { recursive: true });

const sesiRaw = readFileSync(sesiPath, "utf8");
const sesi = JSON.parse(sesiRaw);
const jwt = sesi.access_token || sesi.currentSession?.access_token || "";

async function rest(path) {
  const res = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${jwt}` },
  });
  return res.json();
}
const biz = await rest("businesses?select=id&order=created_at.asc");
const ids = (biz ?? []).map((b) => b.id);
let slug = "";
for (const id of ids) {
  const prof = await rest(`store_profiles?business_id=eq.${id}&select=slug,katalog_aktif`);
  if ((prof ?? [])[0]?.slug && (prof ?? [])[0]?.katalog_aktif) {
    slug = prof[0].slug;
    break;
  }
}
let token = "";
for (const status of ["DIKIRIM", "SIAP_DIKIRIM", "DP_DITERIMA", "DIKONFIRMASI", "SELESAI"]) {
  const o = await rest(`orders?select=share_token&business_id=in.(${ids.join(",")})&status=eq.${status}&share_token=not.is.null&order=created_at.desc&limit=1`);
  if ((o ?? [])[0]?.share_token) {
    token = o[0].share_token;
    break;
  }
}
console.log("slug:", slug || "-", "| token:", (token ? token.slice(0, 4) + "…(masked)" : "-"));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
if (slug) {
  await page.goto(`${BASE}/toko/${slug}?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: join(out, "katalog-hp.png"), fullPage: true });
  console.log("OK katalog-hp.png");
}
if (token) {
  await page.goto(`${BASE}/t/${token}?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: join(out, "buyer-hp.png"), fullPage: true });
  console.log("OK buyer-hp.png");
}
await browser.close();
