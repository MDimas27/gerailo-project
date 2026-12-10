#!/usr/bin/env node
/* eslint-disable no-undef */
// Debug bandingkan REST (PAGINASI penuh) vs UI panel Rekap + daftar Piutang.
// Mask PII: nomor order dicetak sebagian; tanpa telepon/email.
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
const BASE = "https://gerailo-staging.mdimas-jobs.workers.dev";

const bizRes = await (await fetch(`${supa}/rest/v1/businesses?select=id,nama&order=created_at.asc&limit=1`, { headers: H })).json();
const bizId = bizRes[0]?.id ?? "";
console.log("usaha utama:", bizId.slice(0, 8), "…");

// REST paginasi penuh (pola fix UI): range 1000/halaman.
async function paginasi(path) {
  const semuanya = [];
  const HAL = 1000;
  for (let dari = 0; dari < 20_000; dari += HAL) {
    const res = await (await fetch(`${supa}/rest/v1/${path}${path.includes("?") ? "&" : "?"}offset=${dari}&limit=${HAL}`, { headers: H })).json();
    if (!Array.isArray(res)) {
      console.log("REST ERROR:", JSON.stringify(res).slice(0, 140));
      return semuanya;
    }
    semuanya.push(...res);
    if (res.length < HAL) break;
  }
  return semuanya;
}

const rows = await paginasi(`journal_lines?select=debit,kredit,tanggal,accounts(kode)&business_id=eq.${bizId}&tanggal=gte.${mulai7}&tanggal=lt.${selesai}`);
let masuk = 0n, keluar = 0n;
const perHari = new Map();
for (const r of rows) {
  const kode = r.accounts?.kode ?? "";
  if (kode !== "1-1010" && kode !== "1-1020") continue;
  const iso = new Date(new Date(r.tanggal).getTime() + TZ).toISOString().slice(0, 10);
  const d = BigInt(r.debit), k = BigInt(r.kredit);
  let net = 0n;
  if (d > k) { net = d - k; masuk += net; } else if (k > d) { net = -(k - d); keluar += net; }
  if (iso === new Date(Date.now() + TZ).toISOString().slice(0, 10)) {
    // hanya catat hari ini
  }
  perHari.set(iso, (perHari.get(iso) ?? 0n) + net);
}
console.log("REST (paginasi penuh) baris=", rows.length, "| HARI INI masuk=", masuk.toString(), "keluar=", keluar.toString());

const pit = await paginasi(`v_piutang_ump?select=order_id,nomor,status,piutang,uang_muka&order=created_at.desc&limit=200&business_id=eq.${bizId}`);
const restMap = new Map(pit.map((r) => [r.nomor, `${Number(r.piutang)}/${Number(r.uang_muka)}`]));
console.log("REST piutang rows=", pit.length, "totalPiutang=", pit.reduce((a, r) => a + Number(r.piutang), 0));

// UI
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const ref = supa ? new URL(supa).hostname.split(".")[0] : "gerailo";
await ctx.addInitScript(({ key, value }) => { localStorage.setItem(key, value); }, { key: `sb-${ref}-auth-token`, value: sesi });
const page = await ctx.newPage();
await page.goto(`${BASE}/reports/daily?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await page.waitForTimeout(4500);
console.log("URL:", page.url());
console.log("localStorage keys:", await page.evaluate(() => Object.keys(localStorage).join(",")));
await page.locator("[data-tab-chip='rekap-harian']").click({ timeout: 15_000 });
await page.waitForTimeout(2500);
const masukNilai = await page.locator("[data-rekap-masuk]").first().getAttribute("data-nilai");
const keluarNilai = await page.locator("[data-rekap-keluar]").first().getAttribute("data-nilai");
console.log("UI Tutup Kas: masuk=", masukNilai, "keluar=", keluarNilai);
const hariSel = page.locator("[data-rekap-hari]");
const n = await hariSel.count();
for (let i = 0; i < n; i++) {
  const iso = await hariSel.nth(i).getAttribute("data-rekap-hari");
  const m = await hariSel.nth(i).locator("[data-hari-masuk]").getAttribute("data-hari-masuk");
  console.log("  UI", iso, "masuk=", m);
}
await page.locator("[data-tab-chip='piutang-ump']").click({ timeout: 15_000 });
await page.waitForTimeout(1500);
const itemSel = page.locator("[data-piutang-item]");
const nItem = await itemSel.count();
console.log("UI piutang items:", nItem, "| kartu:", await page.locator("[data-kartu='piutang'] [data-nilai='piutang']").getAttribute("data-angka"));
for (let i = 0; i < nItem; i++) {
  const nomor = (await itemSel.nth(i).locator("[data-nomor]").innerText().catch(() => "?")).trim();
  const sisa = (await itemSel.nth(i).locator("[data-sisa]").getAttribute("data-sisa").catch(() => "?")) ?? "?";
  const diRest = restMap.get(nomor);
  if (!diRest) console.log("  HANYA-DI-UI:", nomor.slice(0, 6) + "…", "sisa=", sisa);
  else if (diRest !== `${Number(sisa)}/`) console.log("  BEDA:", nomor.slice(0, 6) + "…", "ui=", sisa, "rest=", diRest);
}
await browser.close();
