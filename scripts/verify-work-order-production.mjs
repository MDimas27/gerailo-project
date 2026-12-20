#!/usr/bin/env node
/* eslint-disable no-undef */
// Smoke PRODUKSI Work Order (Fase 7) — READ-ONLY (nol tulis DB/data).
// Cakupan: bundle kedua domain, health, UI owner production (Mode Switcher,
// dashboard Jasa & Proyek, form /work-orders/new TANPA submit), halaman publik
// token invalid 404 (tanpa sesi), zero console/page/bad response, screenshot
// HP 390x844 + desktop 1366x900. Jalankan:
//   node scripts/verify-work-order-production.mjs
// Env dibaca dari .env.production (public + service role untuk sesi uji);
// email/token tidak pernah dicetak.
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const env = {};
for (const line of readFileSync(".env.production", "utf8").split(/\r?\n/)) {
  const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
  if (m) env[m[1]] = m[2];
}
const supabaseUrl = env.VITE_SUPABASE_URL;
const serviceRole = env.SUPABASE_SERVICE_ROLE_KEY;
const domainA = "https://gerailo-production.mdimas-jobs.workers.dev";
const domainB = "https://app.gerailo.com";
const BASE = domainB;
const EXPECT_BUNDLE = process.env.PROD_EXPECT_BUNDLE ?? "index-D5OXR_SS.js";
const EVIDENCE = "docs/evidence/work-order-dev/produksi";
const SHOT_DIR = `${EVIDENCE}/smoke`;
mkdirSync(SHOT_DIR, { recursive: true });

const hasil = [];
const catat = (nama, lulus, detail) => {
  hasil.push({ nama, lulus, detail });
  console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`);
};
const cek = (nama, lulus, detail) => {
  catat(nama, lulus, detail);
  if (!lulus) throw new Error(`${nama}: ${detail}`);
};

function srHeaders() {
  return { apikey: serviceRole, Authorization: `Bearer ${serviceRole}`, "Content-Type": "application/json" };
}

async function sesiProduksi() {
  const businesses = await fetch(`${supabaseUrl}/rest/v1/businesses?select=id,owner_id`, {
    headers: srHeaders(),
  }).then((r) => r.json());
  const orders = await fetch(`${supabaseUrl}/rest/v1/orders?select=business_id&limit=1000`, {
    headers: srHeaders(),
  }).then((r) => r.json());
  const hitung = new Map();
  for (const o of orders ?? []) hitung.set(o.business_id, (hitung.get(o.business_id) ?? 0) + 1);
  const biz = [...(businesses ?? [])].sort((a, b) => (hitung.get(b.id) ?? 0) - (hitung.get(a.id) ?? 0))[0];
  if (!biz) throw new Error("tidak ada bisnis production");
  const users = await fetch(`${supabaseUrl}/auth/v1/admin/users?per_page=50&page=1`, {
    headers: srHeaders(),
  })
    .then((r) => r.json())
    .then((d) => d.users ?? []);
  const pemilik = users.find((u) => u.id === biz.owner_id);
  if (!pemilik) throw new Error("pemilik bisnis production tidak ditemukan");
  const res = await fetch(`${supabaseUrl}/auth/v1/admin/generate_link`, {
    method: "POST",
    headers: srHeaders(),
    body: JSON.stringify({ email: pemilik.email, type: "magiclink", redirect_to: `${BASE}/auth/callback` }),
  });
  const data = await res.json();
  let url = String(data.action_link ?? "");
  for (let i = 0; i < 5; i += 1) {
    const r = await fetch(url, { redirect: "manual" });
    const loc = r.headers.get("location");
    if (!loc) break;
    url = loc;
  }
  const hash = url.includes("#") ? url.slice(url.indexOf("#") + 1) : url.slice(url.indexOf("?") + 1);
  const p = new URLSearchParams(hash);
  const access = p.get("access_token") ?? "";
  const refresh = p.get("refresh_token") ?? "";
  if (!access) throw new Error("magic link production gagal");
  const detail = await fetch(`${supabaseUrl}/auth/v1/admin/users/${biz.owner_id}`, {
    headers: srHeaders(),
  }).then((r) => r.json());
  return {
    access_token: access,
    refresh_token: refresh,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: detail.user ?? detail,
  };
}

async function bundlesDomain() {
  const out = {};
  for (const d of [domainA, domainB]) {
    const res = await fetch(`${d}/`);
    const html = await res.text();
    const m = /\/assets\/(index-[A-Za-z0-9_-]+\.js)/.exec(html);
    out[new URL(d).hostname] = { status: res.status, bundle: m?.[1] ?? "" };
  }
  return out;
}

async function main() {
  // C0 — bundle + health kedua domain
  const b = await bundlesDomain();
  const entries = Object.entries(b);
  cek(
    "C0 bundle production kedua domain = CI",
    entries.length === 2 && entries.every(([, v]) => v.status === 200 && v.bundle === EXPECT_BUNDLE),
    entries.map(([k, v]) => `${k}=${v.bundle}`).join("; "),
  );
  const health = {};
  for (const d of [domainA, domainB]) {
    const r = await fetch(`${d}/api/health`);
    health[new URL(d).hostname] = { status: r.status, body: (await r.text()).trim() };
  }
  cek(
    "C1 health 200 kedua domain",
    Object.values(health).every((h) => h.status === 200 && h.body.includes('"status":"ok"')),
    Object.entries(health).map(([k, v]) => `${k}=${v.status}`).join("; "),
  );

  // C2 — Worker endpoint public Work Order (read-only)
  const apiInvalid = await fetch(`${BASE}/api/public/work-order/wrk_00000000000000000000000000000000`);
  const apiInvalidBody = await apiInvalid.json();
  cek(
    "C2 Worker GET /api/public/work-order invalid token → 404 JSON",
    apiInvalid.status === 404 && apiInvalidBody.error === "WORK_ORDER_TIDAK_DITEMUKAN",
    `status=${apiInvalid.status} error=${apiInvalidBody.error}`,
  );
  const apiFormat = await fetch(`${BASE}/api/public/work-order/bukan-token`);
  cek("C2b token format salah → 404 paritas", apiFormat.status === 404, `status=${apiFormat.status}`);

  // Browser: sesi owner production (tanpa print PII)
  const sesi = await sesiProduksi();
  const ref = new URL(supabaseUrl).hostname.split(".")[0];
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const badResponses = [];
  page.on("pageerror", (e) => pageErrors.push(e.message.slice(0, 200)));
  page.on("console", (m) => {
    if (m.type() === "error" && !/favicon/i.test(m.text())) consoleErrors.push(m.text().slice(0, 200));
  });
  page.on("response", (r) => {
    const u = r.url();
    if (r.status() >= 400 && !/favicon/i.test(u) && !u.includes("/api/public/work-order/wrk_00000000000000000000000000000000")) {
      badResponses.push(`${r.status()} ${u.split("?")[0]}`);
    }
  });

  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.evaluate(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), {
    key: `sb-${ref}-auth-token`,
    value: sesi,
  });
  await page.evaluate(async () => {
    if ("serviceWorker" in navigator) {
      for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    }
    if ("caches" in window) {
      for (const k of await caches.keys()) await caches.delete(k);
    }
  });

  // C3 — Mode Switcher + mode Produk existing + Jasa & Proyek dashboard
  await page.goto(`${BASE}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.locator('[data-testid="mode-switcher"]').first().waitFor({ state: "visible", timeout: 30_000 });
  const swText = (await page.locator('[data-testid="mode-switcher"]').innerText()).replace(/\s+/g, " ");
  cek("C3 Mode Switcher production tampil", /Semua/.test(swText) && /Produk/.test(swText) && /Jasa & Proyek/.test(swText), `teks="${swText.slice(0, 70)}"`);
  await page.locator('[data-testid="mode-produk"]').click();
  await page.locator('[data-testid="order-mode-heading"]').first().waitFor({ state: "visible", timeout: 20_000 });
  cek("C3b mode Produk existing utuh", true, "heading daftar pesanan existing tampil");

  await page.locator('[data-testid="mode-jasa"]').click();
  await page.locator('[data-testid="wo-dashboard"]').first().waitFor({ state: "visible", timeout: 20_000 });
  const dash = await page.locator('[data-testid="wo-dashboard"]').innerText();
  await page
    .locator('[data-testid="wo-card"], [data-testid="wo-dashboard"]')
    .first()
    .waitFor({ state: "visible", timeout: 15_000 });
  cek("C3c dashboard Jasa & Proyek production tampil", /Jadwal Hari Ini/.test(dash), `teks="${dash.replace(/\s+/g, " ").slice(0, 80)}"`);
  await page.screenshot({ path: `${SHOT_DIR}/PROD-work-order-orders-jasa-hp.png`, fullPage: true });
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.screenshot({ path: `${SHOT_DIR}/PROD-work-order-orders-jasa-desktop.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });

  // C4 — form /work-orders/new tampil (TIDAK submit — read-only)
  await page.goto(`${BASE}/work-orders/new`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.locator('[data-testid="wo-submit"]').first().waitFor({ state: "visible", timeout: 30_000 });
  const formOk =
    (await page.locator('[data-testid="wo-title"]').count()) === 1 &&
    (await page.locator('[data-testid="wo-estimated-total"]').count()) === 1 &&
    (await page.locator('[data-testid="wo-pic-name"]').count()) === 1;
  const bodyForm = await page.locator("body").innerText();
  cek("C4 form buat work order production tampil (tanpa submit)", formOk && /Buat Work Order/.test(bodyForm), "field form lengkap; nol aksi tulis");
  await page.screenshot({ path: `${SHOT_DIR}/PROD-work-order-new-hp.png`, fullPage: true });
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.screenshot({ path: `${SHOT_DIR}/PROD-work-order-new-desktop.png`, fullPage: true });
  await context.close();

  // C5 — halaman publik token invalid (anonim, read-only)
  const pubCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pubPage = await pubCtx.newPage();
  pubPage.on("pageerror", (e) => pageErrors.push(`publik:${e.message}`.slice(0, 200)));
  pubPage.on("console", (m) => {
    if (m.type() !== "error" || /favicon/i.test(m.text())) return;
    // Uji token invalid sengaja memicu HTTP 404 dari Worker; browser mencatat
    // network log "Failed to load resource ... 404" (bukan exception aplikasi).
    if (/Failed to load resource: the server responded with a status of 404/.test(m.text())) return;
    consoleErrors.push(`publik:${m.text()}`.slice(0, 200));
  });
  await pubPage.goto(`${BASE}/t/wrk_00000000000000000000000000000000`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pubPage.getByText("Pekerjaan tidak ditemukan.").first().waitFor({ state: "visible", timeout: 30_000 });
  const pubText = await pubPage.locator("body").innerText();
  cek(
    "C5 halaman publik token invalid → 'Pekerjaan tidak ditemukan.'",
    pubText.includes("Pekerjaan tidak ditemukan.") && !/Jadwal Hari Ini|Catat Pembayaran|Laba Rugi/.test(pubText),
    "404 parity UI; tanpa menu internal",
  );
  await pubPage.screenshot({ path: `${SHOT_DIR}/PROD-work-order-tracking-404-hp.png`, fullPage: true });
  await pubCtx.close();
  await browser.close();

  // C6 — zero console/page/bad response
  cek(
    "C6 zero console/page error + bad response",
    consoleErrors.length === 0 && pageErrors.length === 0 && badResponses.length === 0,
    `console=${consoleErrors.length} page=${pageErrors.length} bad=${badResponses.length}` +
      (consoleErrors.length + pageErrors.length + badResponses.length > 0
        ? ` :: ${[...consoleErrors, ...pageErrors, ...badResponses].slice(0, 3).join(" | ").slice(0, 220)}`
        : ""),
  );

  writeFileSync(
    `${EVIDENCE}/retest-results.json`,
    JSON.stringify(
      {
        stamp: new Date().toISOString().slice(11, 19).replace(/:/g, ""),
        shotDir: "smoke",
        bundle: EXPECT_BUNDLE,
        ciRun: "50508135662 (production) / 50509335274 (docs penutup)",
        versionId: "26e468df-a70a-44c3-bf16-b99562b544f4",
        tag: "work-order-production-v1 -> 87219c8",
        results: hasil,
      },
      null,
      2,
    ),
  );
  writeFileSync(
    `${SHOT_DIR}/hasil-smoke-produksi.json`,
    JSON.stringify(
      {
        stamp: new Date().toISOString(),
        domainA,
        domainB,
        bundle: EXPECT_BUNDLE,
        bundles: b,
        health,
        mode: "read-only production (nol tulis DB; tanpa submit form)",
        catatan_console: "Console network log 404 dari uji token invalid publik dikecualikan (HTTP 404 sengaja; halaman menampilkan 'Pekerjaan tidak ditemukan.' tanpa exception).",
        consoleErrors,
        pageErrors,
        badResponses,
        hasil,
      },
      null,
      2,
    ),
  );
  console.log(`SELESAI: ${hasil.filter((h) => h.lulus).length}/${hasil.length} PASS`);
}

main().catch((err) => {
  console.error(`GAGAL: ${err.message}`);
  catat("ABORT", false, String(err.message).slice(0, 200));
  try {
    writeFileSync(
      `${EVIDENCE}/retest-results.json`,
      JSON.stringify({ stamp: new Date().toISOString(), shotDir: "smoke", results: hasil }, null, 2),
    );
  } catch {
    /* ignore */
  }
  process.exit(1);
});
