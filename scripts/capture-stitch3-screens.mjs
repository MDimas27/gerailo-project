#!/usr/bin/env node
/* eslint-disable no-undef */
// Capture BEFORE/AFTER layar seller UI-STITCH-3 (Beranda, Produk, Pengaturan,
// Keuangan) memakai sesi seller TEST dari state.json UI-STITCH-2.
// Pemakaian:
//   node scripts/capture-stitch3-screens.mjs --out docs/evidence/ui-stitch-3/before --state docs/evidence/ui-stitch-katalog-pelacakan/before/state.json
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const VIEWPORTS = [
  { nama: "desktop", width: 1280, height: 800 },
  { nama: "hp", width: 390, height: 844 },
];
const HALAMAN = [
  { nama: "beranda", path: "/" },
  { nama: "produk", path: "/products" },
  { nama: "pengaturan", path: "/settings" },
  { nama: "keuangan", path: "/reports/daily" },
];

function envFile(path) {
  const out = {};
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}

const env = envFile(process.env.ENV_FILE ?? ".env.staging");
const supabaseUrl = env.VITE_SUPABASE_URL;
const serviceRole = env.SUPABASE_SERVICE_ROLE_KEY;
const ref = new URL(supabaseUrl).hostname.split(".")[0];

const argv = process.argv.slice(2);
const flag = (nama) => {
  const i = argv.indexOf(nama);
  return i >= 0 ? argv[i + 1] : "";
};

async function tokenMagicLink(email) {
  const res = await fetch(`${supabaseUrl}/auth/v1/admin/generate_link`, {
    method: "POST",
    headers: { apikey: serviceRole, Authorization: `Bearer ${serviceRole}`, "Content-Type": "application/json" },
    body: JSON.stringify({ email, type: "magiclink", redirect_to: `${BASE}/auth/callback` }),
  });
  const data = await res.json();
  let url = String(data.action_link);
  for (let i = 0; i < 5; i++) {
    const r = await fetch(url, { redirect: "manual" });
    const loc = r.headers.get("location");
    if (!loc) break;
    url = loc;
  }
  const hash = url.includes("#") ? url.slice(url.indexOf("#") + 1) : url.slice(url.indexOf("?") + 1);
  const p = new URLSearchParams(hash);
  return { access: p.get("access_token") ?? "", refresh: p.get("refresh_token") ?? "" };
}

async function main() {
  const out = flag("--out") || "docs/evidence/ui-stitch-3/before";
  mkdirSync(out, { recursive: true });
  const state = JSON.parse(readFileSync(flag("--state") || "docs/evidence/ui-stitch-katalog-pelacakan/before/state.json", "utf8"));
  // --hanya=pengaturan (koma) membatasi layar yang di-capture (TEST-only, UI-STITCH-4).
  const hanya = (flag("--hanya") || "").split(",").filter(Boolean);
  const halaman = hanya.length > 0 ? HALAMAN.filter((h) => hanya.includes(h.nama)) : HALAMAN;
  const token = await tokenMagicLink(state.email);

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.evaluate(
    ({ key, nilai }) => localStorage.setItem(key, JSON.stringify(nilai)),
    {
      key: `sb-${ref}-auth-token`,
      nilai: {
        access_token: token.access,
        refresh_token: token.refresh,
        token_type: "bearer",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        user: state.user,
      },
    },
  );

  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const h of halaman) {
      await page.goto(`${BASE}${h.path}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.waitForTimeout(1800);
      await page.screenshot({ path: join(out, `${h.nama}-${vp.nama}.png`), fullPage: true });
      console.log(`OK ${h.nama}-${vp.nama}.png`);
    }
  }
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
