#!/usr/bin/env node
/* eslint-disable no-undef */
// STEP 0 G8h — capture BEFORE implementasi kini (staging) untuk 3 halaman:
// detail order, Tab Piutang & UMP, Tab Rekap Harian. 2 viewport.
// Pemakaian:
//   $env:ENV_FILE='.env.staging'; $env:SMOKE_SESSION_FILE="...\sesi-stg-g8f2.json";
//   node scripts/capture-g8h-before.mjs --out docs/evidence/g8h/before
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const env = {};
for (const line of readFileSync(process.env.ENV_FILE ?? ".env.staging", "utf8").split(/\r?\n/)) {
  const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const ref = new URL(env.VITE_SUPABASE_URL).hostname.split(".")[0];
const sesi = JSON.parse(readFileSync(process.env.SMOKE_SESSION_FILE ?? "", "utf8"));
const jwt = sesi.access_token;
const argv = process.argv.slice(2);
const out = argv.includes("--out") ? argv[argv.indexOf("--out") + 1] : "docs/evidence/g8h/before";
mkdirSync(out, { recursive: true });

async function rest(path) {
  const res = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${jwt}` },
  });
  if (!res.ok) throw new Error(`REST ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

const biz = await rest("businesses?select=id&order=created_at.asc");
const ids = (biz ?? []).map((b) => b.id);
if (!ids.length) throw new Error("tidak ada business untuk sesi ini");
const orders = await rest(
  `orders?select=id,nomor,status,ongkir&business_id=in.(${ids.join(",")})&status=not.in.(DRAFT,BATAL)&order=created_at.desc&limit=20`,
);
// total dihitung dari item + ongkir (orders tidak menyimpan total — M4);
// pilih order bersisa (piutang) agar callout/riwayat pembayaran ikut ter-capture.
let pilih = null;
for (const o of orders ?? []) {
  const items = await rest(`order_items?select=qty,harga_satuan&order_id=eq.${o.id}`);
  const bayar = await rest(`payments?select=jumlah&order_id=eq.${o.id}`);
  const total = (items ?? []).reduce((a, b) => a + BigInt(b.qty) * BigInt(b.harga_satuan), 0n) + BigInt(o.ongkir ?? 0);
  const dibayar = (bayar ?? []).reduce((a, b) => a + BigInt(b.jumlah), 0n);
  if (total - dibayar > 0n) {
    pilih = { ...o, total, dibayar };
    break;
  }
}
if (!pilih) pilih = orders?.[0];
if (!pilih) throw new Error("tidak ada order non-DRAFT");
console.log("order BEFORE:", pilih.nomor, pilih.status, "| sisa:", (pilih.total - pilih.dibayar).toString());

const VIEWPORTS = [
  { nama: "hp", width: 390, height: 844 },
  { nama: "desktop", width: 1280, height: 800 },
];

const browser = await chromium.launch();
try {
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await ctx.newPage();
    if (sesi.expires_at && sesi.expires_at < Math.floor(Date.now() / 1000) + 60) {
      console.warn("sesi hampir/sudah kedaluwarsa — supabase-js akan refresh via refresh_token");
    }
    await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.evaluate(
      ({ key, nilai }) => localStorage.setItem(key, JSON.stringify(nilai)),
      { key: `sb-${ref}-auth-token`, nilai: sesi },
    );

    await page.goto(`${BASE}/orders/${pilih.id}?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.getByText(pilih.nomor, { exact: false }).first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: join(out, `before-detail-order-${vp.nama}.png`), fullPage: true });
    console.log(`OK before-detail-order-${vp.nama}.png`);

    await page.goto(`${BASE}/reports/daily?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.getByText("Laporan & Keuangan", { exact: false }).first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(2500);
    await page.locator('[data-tab-chip="piutang-ump"]').first().click({ timeout: 30_000 });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: join(out, `before-piutang-ump-${vp.nama}.png`) });
    console.log(`OK before-piutang-ump-${vp.nama}.png`);

    await page.locator('[data-tab-chip="rekap-harian"]').first().click({ timeout: 30_000 });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: join(out, `before-rekap-harian-${vp.nama}.png`) });
    console.log(`OK before-rekap-harian-${vp.nama}.png`);

    await ctx.close();
  }
} finally {
  await browser.close();
}
