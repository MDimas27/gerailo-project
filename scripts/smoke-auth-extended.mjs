#!/usr/bin/env node
/* eslint-disable no-undef */
// M1 Extended E10 — smoke mandiri alur M1 Extended (bisa dijalankan di CI / device test):
// inject sesi → register → login → OTP → onboarding-cepat → empty-state → contoh order.
// Tidak menulis data staging: seluruh panggilan REST/RPC di-intercept (pola
// tests/m1-extended-smoke.spec.ts). Output: hasil-assertions.ndjson + retest-results.json.
//   node scripts/smoke-auth-extended.mjs --env .env.staging --session %TEMP%/sesi-m1x.json \
//     --out docs/evidence/m1/extended/green-run-script
import { chromium } from "@playwright/test";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const argv = process.argv.slice(2);
const flag = (nama) => {
  const i = argv.indexOf(nama);
  return i >= 0 ? argv[i + 1] : "";
};
const env = {};
for (const line of readFileSync(flag("--env") || ".env.staging", "utf8").split(/\r?\n/)) {
  const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
  if (m) env[m[1]] = m[2];
}
const base = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = env.VITE_SUPABASE_URL ?? "";
const sesiFile = flag("--session");
const outDir = flag("--out") || "docs/evidence/m1/extended/green-run-script";
const bundleHarap = flag("--bundle") || process.env.SMOKE_EXPECT_BUNDLE || "";
if (!sesiFile) {
  console.error("Butuh --session <file> (hasilkan via scripts/smoke-sesi.mjs --out ...)");
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/hasil-assertions.ndjson`, "", "utf8");

const MOCK_BIZ = "11111111-1111-1111-1111-111111111111";
const BIZ_ROW = {
  id: MOCK_BIZ,
  nama: "Warung Uji M1x",
  jenis: "lainnya",
  metode_bayar: "TRANSFER",
  onboarding_selesai: true,
  onboarding_step: 1,
};
const SAMPLE_ROW = {
  id: "33333333-3333-3333-3333-333333333333",
  nomor: "SAMPLE-001",
  share_token: "a".repeat(32),
  status: "DRAFT",
  created_at: new Date().toISOString(),
  due_date: null,
  customer_id: "44444444-4444-4444-4444-444444444444",
  ongkir: "0",
  dp: "0",
  metode_bayar: ["COD"],
  kurir_nama: null,
  nomor_resi: null,
};
const panggilan = [];
const hasil = [];
function catat(nama, lulus, detail) {
  hasil.push({ nama, lulus, detail });
  console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`);
  appendFileSync(`${outDir}/hasil-assertions.ndjson`, `${JSON.stringify({ nama, lulus, detail })}\n`, "utf8");
}

// State mock per-konteks (tidak menulis staging).
const state = { bisnis: [], produk: [], order: [] };

async function pasangMock(ctx) {
  await ctx.route("**/rest/v1/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace("/rest/v1/", "");
    const method = req.method();
    let body;
    try {
      body = req.postDataJSON();
    } catch {
      body = req.postData();
    }
    if (path.startsWith("businesses") && method === "GET") {
      const select = url.searchParams.get("select") ?? "";
      if (select.includes("onboarding_selesai")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(state.bisnis),
        });
      }
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    }
    if (path.startsWith("rpc/create_sample_order")) {
      panggilan.push({ path: "rpc/create_sample_order", method, body });
      state.order = [SAMPLE_ROW];
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(SAMPLE_ROW.id),
      });
    }
    if (path.startsWith("rpc/hapus_sample_order")) {
      panggilan.push({ path: "rpc/hapus_sample_order", method, body });
      state.order = [];
      return route.fulfill({ status: 204, body: "" });
    }
    if (path.startsWith("rpc/")) {
      panggilan.push({ path: `rpc/${path.split("rpc/")[1]?.split("?")[0] ?? ""}`, method, body });
      return route.fulfill({ status: 200, contentType: "application/json", body: "null" });
    }
    if (path === "orders" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(state.order),
      });
    }
    if (path === "products" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(state.produk),
      });
    }
    if (
      ["store_profiles", "v_stock_balance", "customers", "order_items", "payments", "payment_reports"].includes(
        path,
      ) &&
      (method === "GET" || method === "POST")
    ) {
      if (method === "POST") panggilan.push({ path, method, body });
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    }
    return route.continue();
  });
}

const browser = await chromium.launch();

// ---------- Anon: register, login, OTP ----------
const ctxAnon = await browser.newContext({ viewport: { width: 390, height: 844 } });
const anon = await ctxAnon.newPage();

await anon.goto(`${base}/?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await anon.waitForTimeout(1000);
catat("anon buka / → /auth/login", new URL(anon.url()).pathname === "/auth/login", anon.url());

await anon.goto(`${base}/auth/login?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await anon.waitForTimeout(1000);
const src = await anon.locator("script[src*='index-']").first().getAttribute("src");
if (bundleHarap) {
  catat("bundle staging cocok", src === `/assets/${bundleHarap}`, `aktual=${src} harap=/assets/${bundleHarap}`);
}
catat(
  "login hero tampil",
  (await anon.locator("[data-m1='login-hero'] h1").count()) === 1,
  await anon.locator("[data-m1='login-hero'] h1").innerText().catch(() => "(kosong)"),
);

await anon.goto(`${base}/auth/register?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await anon.waitForTimeout(1000);
const regH1 = await anon.locator("[data-m1='register-hero'] h1").innerText().catch(() => "");
catat("register hero tampil", regH1 === "Buat Akun Gerailo Gratis", regH1 || "(kosong)");
const consent = anon.locator("form input[type='checkbox']").first();
const consentChecked = await consent.isChecked().catch(() => null);
catat("register consent tidak pre-checked", consentChecked === false, `checked=${consentChecked}`);

await anon.evaluate(() =>
  sessionStorage.setItem("m1-otp-email", "smoke-m1@test.local"),
);
await anon.goto(`${base}/auth/verify?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await anon.waitForTimeout(1200);
const otpGrid = await anon.locator("[data-m1='otp-grid'] input").count();
catat("OTP 6 kotak tampil", otpGrid === 6, `count=${otpGrid}`);
const kartu = anon.locator("[data-m1='otp-info-card']");
const kartuAda = (await kartu.count()) === 1;
catat("OTP kartu Promosi/Spam tampil", kartuAda, `count=${await kartu.count()}`);
if (kartuAda) {
  const teks = (await kartu.innerText()).replace(/\s+/g, " ").trim();
  catat(
    "OTP teks Promosi/Spam benar",
    teks === "Jika belum terlihat di kotak masuk utama, cek folder Promosi atau Spam Anda.",
    teks,
  );
  const ikon = await kartu.locator("[data-icon='info']").count();
  catat("OTP ikon info Lucide", ikon === 1, `count=${ikon}`);
  const borderTop = await kartu
    .locator("xpath=..")
    .evaluate((el) => getComputedStyle(el).borderTopWidth);
  catat("OTP border-t pemisah", borderTop === "1px", `borderTopWidth=${borderTop}`);
}
await ctxAnon.close();

// ---------- Auth: inject sesi → login redirect → onboarding-cepat → empty-state → contoh order ----------
const ctxAuth = await browser.newContext({ viewport: { width: 390, height: 844 } });
await pasangMock(ctxAuth);
const auth = await ctxAuth.newPage();
const sesi = readFileSync(sesiFile, "utf8");
const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";

await auth.goto(`${base}/auth/login?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await auth.evaluate(
  ({ key, value }) => localStorage.setItem(key, value),
  { key: `sb-${ref}-auth-token`, value: sesi },
);

// Inject sesi + businesses kosong → /auth/login redirect ke /onboarding-cepat.
state.bisnis = [];
await auth.goto(`${base}/auth/login?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await auth.waitForTimeout(1600);
catat(
  "inject sesi + belum punya usaha → /onboarding-cepat",
  new URL(auth.url()).pathname === "/onboarding-cepat",
  new URL(auth.url()).pathname,
);

const h1 = await auth.locator("h1").innerText().catch(() => "");
catat("onboarding-cepat h1", h1 === "Siapkan Toko WhatsApp Anda", h1 || "(kosong)");
const bodyOnb = await auth.locator("body").innerText();
catat("onboarding-cepat badge 30 detik", /Setup Cepat • Cuma 30 Detik/.test(bodyOnb), "badge");
catat("onboarding-cepat input nama ada", (await auth.locator("#biz-name").count()) === 1, "#biz-name");
catat("onboarding-cepat input WA ada", (await auth.locator("#biz-wa").count()) === 1, "#biz-wa");
catat(
  "onboarding-cepat 3 kartu jenis tampil",
  (await auth
    .locator("[data-m1='mode-produk'], [data-m1='mode-jasa'], [data-m1='mode-campur']")
    .count()) === 3,
  "3 kartu",
);
catat(
  "onboarding-cepat default Keduanya terpilih",
  (await auth.locator("[data-m1='mode-campur']").getAttribute("aria-checked")) === "true" &&
    /Keduanya \(Produk \+ Jasa\)/.test(bodyOnb),
  "default campur",
);
const cekContoh = await auth.locator("form input[type='checkbox']").first().isChecked().catch(() => null);
catat("onboarding-cepat checkbox contoh default false", cekContoh === false, `checked=${cekContoh}`);
const cta = auth.locator("form button[type='submit']");
catat(
  "onboarding-cepat CTA submit",
  /Buat Toko & Mulai Sekarang/.test(await cta.innerText().catch(() => "")),
  await cta.innerText().catch(() => "(kosong)"),
);
catat(
  "onboarding-cepat tombol Lewati dulu",
  (await auth.locator("a:has-text('Lewati dulu'), button:has-text('Lewati dulu')").count()) === 1,
  "1 tombol",
);

// Empty state progressive: bisnis selesai onboarding, produk/order kosong.
state.bisnis = [BIZ_ROW];
state.produk = [];
state.order = [];
await auth.goto(`${base}/?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await auth.waitForTimeout(1800);
const hero = auth.locator("[data-m1='empty-hero']");
catat("empty-state hero tampil", (await hero.count()) === 1, `count=${await hero.count()}`);
const badge = await auth.locator("[data-m1='empty-step-badge']").innerText().catch(() => "");
catat("empty-state badge 0/3 Langkah", badge === "0/3 Langkah", badge || "(kosong)");
const langkah = await auth.locator("[data-m1='empty-checklist'] [data-m1='step']").count();
catat("empty-state checklist 3 langkah", langkah === 3, `count=${langkah}`);
const tombolContoh = auth.locator("[data-m1='muat-contoh']");
catat("tombol Muat Contoh Order tampil", (await tombolContoh.count()) === 1, `count=${await tombolContoh.count()}`);

// Contoh order: create_sample_order → status → tombol hapus → hapus_sample_order.
panggilan.length = 0;
if ((await tombolContoh.count()) === 1) {
  await tombolContoh.click();
  await auth.waitForTimeout(1600);
  catat(
    "klik Muat Contoh → create_sample_order dipanggil",
    panggilan.some((p) => p.path === "rpc/create_sample_order"),
    `${panggilan.length} panggilan`,
  );
  const statusMuat = await auth.locator("[role='status']").innerText().catch(() => "");
  catat("pesan sukses contoh dimuat", /berhasil dimuat/.test(statusMuat), statusMuat || "(kosong)");
  const hapus = auth.locator("[data-m1='hapus-contoh']");
  catat("tombol Hapus Contoh muncul", (await hapus.count()) === 1, `count=${await hapus.count()}`);
  if ((await hapus.count()) === 1) {
    await hapus.click();
    await auth.waitForTimeout(1600);
    const h = panggilan.find((p) => p.path === "rpc/hapus_sample_order");
    catat(
      "klik Hapus Contoh → hapus_sample_order dipanggil",
      !!h && JSON.stringify(h.body) === JSON.stringify({ p_order_id: SAMPLE_ROW.id }),
      JSON.stringify(h?.body ?? null),
    );
    const statusHapus = await auth.locator("[role='status']").innerText().catch(() => "");
    catat("pesan sukses contoh dihapus", /dihapus/.test(statusHapus), statusHapus || "(kosong)");
    catat(
      "tombol Muat Contoh kembali muncul",
      (await auth.locator("[data-m1='muat-contoh']").count()) === 1,
      "1 tombol",
    );
  }
}
await ctxAuth.close();
await browser.close();

const gagal = hasil.filter((h) => !h.lulus);
console.log(`M1 EXTENDED SCRIPT: ${hasil.length - gagal.length}/${hasil.length} lulus, ${gagal.length} FAIL`);
const ringkasan = {
  stamp: new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 12),
  skrip: "scripts/smoke-auth-extended.mjs",
  domain: base,
  bundleHarap: bundleHarap || null,
  hasil,
  ringkasan: { total: hasil.length, lulus: hasil.length - gagal.length, gagal: gagal.length },
  verdict: gagal.length === 0 ? "PASS" : "FAIL",
};
writeFileSync(`${outDir}/retest-results.json`, JSON.stringify(ringkasan, null, 2), "utf8");
process.exit(gagal.length > 0 ? 1 : 0);
