#!/usr/bin/env node
/* eslint-disable no-undef */
// Capture BEFORE/AFTER 2 layar publik buyer (UI-STITCH-2 Modul 2):
//   /toko/:slug (katalog publik) + /t/:token (pelacakan pembeli).
// Staging only; business uji wajib berprefix TEST-UI-. Pola sesi: LESSONS #40/#77/#99
// (magic link implicit flow -> ekstrak token token -> inject localStorage).
//
// Pemakaian:
//   node scripts/capture-katalog-pelacakan.mjs --out docs/evidence/ui-stitch-katalog-pelacakan/before
//   node scripts/capture-katalog-pelacakan.mjs --out .../after --reuse .../before/state.json
//   node scripts/capture-katalog-pelacakan.mjs --cleanup docs/evidence/ui-stitch-katalog-pelacakan/before/state.json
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
if (!supabaseUrl || !serviceRole) {
  throw new Error("ENV_FILE harus memuat VITE_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY");
}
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
  await page.waitForURL(/\/orders\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  return page.url().split("/orders/")[1];
}

async function majukanOrder(page, orderId) {
  await page.goto(`${BASE}/orders/${orderId}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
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

async function siapkanKatalog(state, stamp, access) {
  // store_profiles di-REVOKE dari service_role (desain 0020, LESSONS #89) —
  // tulis lewat JWT owner + apikey anon (RLS owner), jalur resmi smoke CEK1.
  const userHeaders = {
    apikey: env.VITE_SUPABASE_ANON_KEY,
    Authorization: `Bearer ${access}`,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  };
  const slug = `test-ui-${stamp}`.toLowerCase().replace(/[^a-z0-9-]/g, "");
  const profil = { slug, nama_toko: `TEST-UI-${stamp}`, katalog_aktif: true };
  // store_profiles: PK = business_id (LESSONS #92) -> PATCH dulu, POST bila belum ada.
  const patch = await fetch(`${supabaseUrl}/rest/v1/store_profiles?business_id=eq.${state.businessId}`, {
    method: "PATCH",
    headers: userHeaders,
    body: JSON.stringify(profil),
  });
  const rows = await patch.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    const ins = await fetch(`${supabaseUrl}/rest/v1/store_profiles`, {
      method: "POST",
      headers: userHeaders,
      body: JSON.stringify({ business_id: state.businessId, ...profil }),
    });
    if (!ins.ok) {
      throw new Error(`gagal insert store_profiles: ${ins.status} ${(await ins.text()).slice(0, 200)}`);
    }
  }
  // Produk tampil di katalog (+ harga promo agar visual harga-dicoret teruji).
  // products: grant service_role ada (M2) — PATCH via id; CHECK harga_promo < harga_jual.
  const produk = await fetch(
    `${supabaseUrl}/rest/v1/products?business_id=eq.${state.businessId}&select=id`,
    { headers: srHeaders() },
  ).then((r) => r.json());
  if (Array.isArray(produk) && produk[0]?.id) {
    await fetch(`${supabaseUrl}/rest/v1/products?id=eq.${produk[0].id}`, {
      method: "PATCH",
      headers: { ...srHeaders(), Prefer: "return=minimal" },
      body: JSON.stringify({ tampil_katalog: true, harga_promo: 8000 }),
    });
  }
  const ord = await fetch(`${supabaseUrl}/rest/v1/orders?select=share_token&id=eq.${state.orderId}`, {
    headers: srHeaders(),
  }).then((r) => r.json());
  return { slug, shareToken: ord[0]?.share_token ?? "" };
}

async function capture(page, out, nama) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(out, `${nama}.png`), fullPage: true });
  console.log(`OK ${nama}.png`);
}

async function main() {
  const out = flag("--out") || "docs/evidence/ui-stitch-katalog-pelacakan/before";
  mkdirSync(out, { recursive: true });

  const browser = await chromium.launch();

  if (argv.includes("--cleanup")) {
    const state = JSON.parse(readFileSync(argv[argv.indexOf("--cleanup") + 1], "utf8"));
    // Pola resmi: subscriptions dihapus; auth user/business bisa ditahan FK jurnal
    // RESTRICT by design (HARD-RULES #1) — catat hasil, jangan hapus jurnal.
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
  let state;
  if (reuse) {
    state = JSON.parse(readFileSync(reuse, "utf8"));
    const token = await tokenMagicLink(state.email);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    page = await ctx.newPage();
    await injectSesi(page, token, state.user);
    // Idempoten: pastikan slug/katalog/produk tetap siap (BEFORE setup bisa gagal
    // di grant, bukan data hilang).
    const katalog = await siapkanKatalog(state, state.stamp, token.access);
    state.slug = katalog.slug;
    state.shareToken = katalog.shareToken || state.shareToken;
  } else {
    const stamp = Date.now().toString(36);
    const email = `test-ui-stitch2-${stamp}@test.local`;
    const userId = await buatUser(email);
    const token = await tokenMagicLink(email);
    const detail = await fetch(`${supabaseUrl}/auth/v1/admin/users/${userId}`, { headers: srHeaders() }).then((r) => r.json());
    const user = detail.user ?? detail;
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    page = await ctx.newPage();
    await injectSesi(page, token, user);
    await onboarding(page, stamp);
    const orderId = await buatOrder(page);
    await majukanOrder(page, orderId);
    const bisnis = await fetch(`${supabaseUrl}/rest/v1/businesses?select=id&nama=eq.TEST-UI-${stamp}`, {
      headers: srHeaders(),
    }).then((r) => r.json());
    state = { email, userId, user, orderId, businessId: bisnis[0]?.id ?? "", stamp };
    const katalog = await siapkanKatalog(state, stamp, token.access);
    state.slug = katalog.slug;
    state.shareToken = katalog.shareToken;
    writeFileSync(join(out, "state.json"), JSON.stringify(state, null, 2));
    console.log(`data TEST-UI-${stamp}: slug=${state.slug} token=${state.shareToken ? "ada" : "KOSONG"}`);
  }

  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });

    await page.goto(`${BASE}/toko/${state.slug}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.waitForTimeout(1800);
    await capture(page, out, `katalog-${vp.nama}`);

    await page.goto(`${BASE}/t/${state.shareToken}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.waitForTimeout(1800);
    await capture(page, out, `pelacakan-${vp.nama}`);
  }

  writeFileSync(
    join(out, "hasil-capture.json"),
    JSON.stringify(
      {
        waktu: new Date().toISOString(),
        baseURL: BASE,
        slug: state.slug,
        shareTokenAda: Boolean(state.shareToken),
        orderId: state.orderId,
        viewports: VIEWPORTS.map((v) => v.nama),
      },
      null,
      2,
    ),
  );
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
