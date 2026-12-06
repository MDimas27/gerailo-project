#!/usr/bin/env node
/* eslint-disable no-undef */
// Capture BEFORE/AFTER layar aliran order (UI-STITCH-1 Modul 1).
// Staging only, business uji wajib berprefix TEST-. Pola sesi: LESSONS #40/#77/#98.4
// (magic link implicit flow → ekstrak token → inject localStorage).
//
// Pemakaian:
//   node scripts/capture-order-screens.mjs --out docs/evidence/ui-stitch-order/before
//   node scripts/capture-order-screens.mjs --out .../after --reuse .../before/state.json
//   node scripts/capture-order-screens.mjs --cleanup docs/evidence/ui-stitch-order/before/state.json
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const VIEWPORTS = [
  { nama: "desktop", width: 1280, height: 800 },
  { nama: "hp", width: 390, height: 844 },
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

function srHeaders() {
  return { apikey: serviceRole, Authorization: `Bearer ${serviceRole}`, "Content-Type": "application/json" };
}

const argv = process.argv.slice(2);
const flag = (nama) => {
  const i = argv.indexOf(nama);
  return i >= 0 ? argv[i + 1] : "";
};

async function buatUser(email) {
  const res = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
    method: "POST",
    headers: srHeaders(),
    body: JSON.stringify({ email, email_confirm: true }),
  });
  if (!res.ok) {
    throw new Error(`gagal buat user: ${res.status} ${await res.text()}`);
  }
  return (await res.json()).id;
}

async function tokenMagicLink(email) {
  const res = await fetch(`${supabaseUrl}/auth/v1/admin/generate_link`, {
    method: "POST",
    headers: srHeaders(),
    body: JSON.stringify({ email, type: "magiclink", redirect_to: `${BASE}/auth/callback` }),
  });
  const data = await res.json();
  if (!res.ok || !data.action_link) {
    throw new Error(`gagal magic link: ${res.status} ${JSON.stringify(data).slice(0, 200)}`);
  }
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

function userSession(access, refresh, user) {
  return {
    access_token: access,
    refresh_token: refresh,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user,
  };
}

async function injectSesi(page, token, user) {
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.evaluate(
    ({ key, nilai }) => localStorage.setItem(key, JSON.stringify(nilai)),
    { key: `sb-${ref}-auth-token`, nilai: userSession(token.access, token.refresh, user) },
  );
}

async function onboarding(page, stamp) {
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByText("Langkah 1 dari 3").waitFor({ timeout: 60_000 });
  await page.getByLabel("Nama usaha").fill(`TEST-UI-${stamp}`);
  await page.getByLabel(/Saya setuju dengan/).check();
  await page.getByRole("button", { name: "Simpan dan lanjut" }).click();
  await page.getByText("Langkah 2 dari 3").waitFor({ timeout: 60_000 });
  await page.getByPlaceholder("Contoh: Sambal Cumi Pedas 200g").fill("Sambal Uji");
  await page.getByPlaceholder("15000").fill("10000");
  await page.getByRole("button", { name: "Simpan produk dan lanjut" }).click();
  await page.getByRole("button", { name: "Lewati dulu" }).click();
  await page.getByText("Langkah 3 dari 3").waitFor({ timeout: 60_000 });
  await page.getByRole("button", { name: "Konfirmasi & Simpan Pesanan" }).click();
  await page.waitForURL(`${BASE}/`, { timeout: 60_000 });
}

async function buatOrder(page) {
  await page.goto(`${BASE}/orders/new`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByLabel("Nama").first().fill("Maya Uji");
  await page.getByLabel("Telepon").fill("081200000001");
  await page.getByLabel("Alamat (opsional)").fill("Jl. Melati No. 45, Kemang, Jakarta Selatan");
  await page.getByLabel("Produk").selectOption({ label: "Sambal Uji" });
  await page.getByLabel("Jumlah").fill("2");
  await page.getByLabel("Harga satuan").fill("150000");
  await page.getByLabel("Ongkir").fill("15000");
  await page.getByLabel("DP").fill("50000");
  await page.getByLabel("Transfer").check();
  await page.getByRole("button", { name: "Simpan pesanan" }).click();
  try {
    await page.waitForURL(/\/orders\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  } catch (err) {
    await page.screenshot({ path: join(process.cwd(), `debug-simpan-${Date.now()}.png`), fullPage: true });
    console.error("SIMPAN_ORDER_GAGAL:\n" + (await page.locator("main").innerText()).slice(0, 1500));
    throw err;
  }
  return page.url().split("/orders/")[1];
}

async function majukanOrder(page) {
  // Next Best Action existing: konfirmasi → catat DP (record_payment existing).
  const konfirmasi = page.getByRole("button", { name: "Periksa & konfirmasi" });
  if (await konfirmasi.count()) {
    await konfirmasi.first().click();
    await page.waitForTimeout(2500);
  }
  const nominal = page.getByLabel("Nominal");
  if (await nominal.count()) {
    await nominal.first().fill("50000");
  }
  const bayar = page.getByRole("button", { name: "Catat pembayaran" });
  if (await bayar.count()) {
    await bayar.first().click();
    await page.waitForTimeout(2500);
  }
}

async function capture(page, out, nama) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(out, `${nama}.png`), fullPage: false });
  console.log(`OK ${nama}.png`);
}

async function siapkanData(stamp) {
  const email = `test-ui-stitch-${stamp}@test.local`;
  const userId = await buatUser(email);
  const token = await tokenMagicLink(email);
  const res = await fetch(`${supabaseUrl}/auth/v1/admin/users/${userId}`, { headers: srHeaders() });
  const detail = await res.json();
  return { email, userId, token, user: detail.user ?? detail };
}

async function main() {
  const out = flag("--out") || "docs/evidence/ui-stitch-order/before";
  mkdirSync(out, { recursive: true });

  const browser = await chromium.launch();
  let state;

  if (argv.includes("--cleanup")) {
    state = JSON.parse(readFileSync(argv[argv.indexOf("--cleanup") + 1], "utf8"));
    // Pola smoke resmi (launch-gate L6): hapus langganan; hapus auth user TEST
    // bila memungkinkan. Jurnal TIDAK PERNAH dihapus (HARD-RULES #1) — bila
    // business sudah punya jurnal, FK RESTRICT menahan penghapusan business/user
    // (perlindungan by design). Catat hasilnya; business TEST berprefix tanpa PII.
    const r1 = await fetch(`${supabaseUrl}/rest/v1/subscriptions?business_id=eq.${state.businessId}`, {
      method: "DELETE",
      headers: srHeaders(),
    });
    console.log(`cleanup subscriptions: ${r1.status}`);
    const r2 = await fetch(`${supabaseUrl}/auth/v1/admin/users/${state.userId}`, {
      method: "DELETE",
      headers: srHeaders(),
    });
    const alasan = r2.ok ? "auth user TEST dihapus (cascade)" : `ditolak by design: ${(await r2.text()).slice(0, 160)}`;
    console.log(`cleanup auth user: ${r2.status} — ${alasan}`);
    await browser.close();
    return;
  }

  const reuse = flag("--reuse");
  let page;
  if (reuse) {
    state = JSON.parse(readFileSync(reuse, "utf8"));
    const token = await tokenMagicLink(state.email);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    page = await ctx.newPage();
    await injectSesi(page, token, state.user);
  } else {
    const stamp = Date.now().toString(36);
    const data = await siapkanData(stamp);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    page = await ctx.newPage();
    await injectSesi(page, data.token, data.user);
    await onboarding(page, stamp);
    const orderId = await buatOrder(page);
    const bisnis = await fetch(`${supabaseUrl}/rest/v1/businesses?select=id&nama=eq.TEST-UI-${stamp}`, {
      headers: srHeaders(),
    }).then((r) => r.json());
    state = { email: data.email, userId: data.userId, user: data.user, orderId, businessId: bisnis[0]?.id ?? "" };
    writeFileSync(join(out, "state.json"), JSON.stringify(state, null, 2));
  }

  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });

    await page.goto(`${BASE}/paste`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.waitForTimeout(1200);
    await capture(page, out, `paste-${vp.nama}`);

    const textarea = page.locator("textarea").first();
    if (await textarea.count()) {
      await textarea.fill(
        "Nama: Maya Uji\nTelepon: 081200000001\nAlamat: Jl. Melati No. 45, Kemang, Jakarta Selatan\nOngkir: 15000\nDP: 50000\nTransfer BCA\n2 Sambal Uji",
      );
      const baca = page.getByRole("button", { name: /Baca pesanan/i }).first();
      if (await baca.count()) {
        await baca.click();
        await page.waitForTimeout(3500);
        await capture(page, out, `paste-terisi-${vp.nama}`);
        const periksa = page.getByRole("button", { name: /Periksa & konfirmasi/i }).first();
        if (await periksa.count()) {
          await periksa.click();
          await page.waitForTimeout(1500);
          await capture(page, out, `paste-konfirmasi-${vp.nama}`);
        }
      }
    }

    await page.goto(`${BASE}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.waitForTimeout(1200);
    await capture(page, out, `orders-${vp.nama}`);

    await page.goto(`${BASE}/orders/${state.orderId}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.waitForTimeout(1200);
    await majukanOrder(page);
    await capture(page, out, `orders-detail-${vp.nama}`);
  }

  writeFileSync(join(out, "hasil-capture.json"), JSON.stringify({ waktu: new Date().toISOString(), baseURL: BASE, orderId: state.orderId, viewports: VIEWPORTS.map((v) => v.nama) }, null, 2));
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
