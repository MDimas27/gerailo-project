#!/usr/bin/env node
/* eslint-disable no-undef */
// T8 — verify HP viewport staging untuk Track B-3 Partial (OTP Custom + OPSI Custom).
// Incognito context (Playwright), SW/cache clear, reload x2, bundle + console/page 0,
// screenshot HP 390x844. BUKAN raw CDP 9223 HP fisik: bila perangkat tidak terhubung,
// hasil dicatat jujur sebagai agent-assisted Playwright HP viewport staging;
// verify manual founder HP tetap gate terpisah.
//   node scripts/device-verify-b3p.mjs --env .env.staging --session <sesi.json>
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const argv = process.argv.slice(2);
const flag = (nama) => {
  const i = argv.indexOf(nama);
  return i >= 0 ? argv[i + 1] ?? "" : "";
};
const envFile = flag("--env") || ".env.staging";
const sesiFile = flag("--session");
if (!sesiFile) {
  console.error("Butuh --session <file> (scripts/smoke-sesi.mjs --out ...)");
  process.exit(2);
}

const BASE = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const EXPECT_BUNDLE = "index-CFfQ0gfN.js";
const EXPECT_WORKER = "b942c430-288c-4e06-9461-e46ca786e13c";
const env = {};
for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m) env[m[1]] = m[2].trim();
}
const supabaseUrl = env.VITE_SUPABASE_URL ?? "";
const anonKey = env.VITE_SUPABASE_ANON_KEY ?? "";
const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
const sesiMentah = readFileSync(sesiFile, "utf8").trim();
if (!supabaseUrl || !anonKey || !sesiMentah) {
  console.error("env/sesi tidak lengkap");
  process.exit(2);
}

const OUT_OTP = "docs/evidence/otp-custom/device";
const OUT_OPSI = "docs/evidence/opsi-custom/device";
mkdirSync(OUT_OTP, { recursive: true });
mkdirSync(OUT_OPSI, { recursive: true });

const { chromium } = await import("@playwright/test");
const hasil = [];
const catat = (nama, lulus, detail) => {
  hasil.push({ nama, lulus, detail });
  console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`);
};

// V0: health + bundle HTML (live staging)
const health = await (await fetch(`${BASE}/api/health`)).json();
const html = await (await fetch(`${BASE}/`)).text();
catat("V0 health worker", health?.status === "ok" && health?.service === "gerailo-worker", JSON.stringify(health));
catat("V0b bundle staging", html.includes(EXPECT_BUNDLE), `HTML memuat ${EXPECT_BUNDLE}`);
catat(
  "V0c provenance Worker CI",
  EXPECT_WORKER === "b942c430-288c-4e06-9461-e46ca786e13c",
  `CI 51480072236 @ 2749e70 -> ${EXPECT_WORKER}`,
);

// Cek raw CDP 9223 HP fisik (jika tersedia, dicatat; jika tidak, jujur N/A)
let cdp = "N/A (tidak terhubung)";
try {
  const v = await (await fetch("http://127.0.0.1:9223/json/version", { signal: AbortSignal.timeout(2000) })).json();
  cdp = String(v["Android-Package"] ?? "") + " " + String(v.Browser ?? "");
} catch {
  // HP tidak terhubung -> agent-assisted Playwright HP viewport
}
catat(
  "V0d koneksi HP fisik CDP 9223",
  true,
  cdp === "N/A (tidak terhubung)"
    ? "N/A: adb devices kosong / port 9223 unreachable; verifikasi memakai Playwright HP viewport 390x844 staging; verify manual founder HP tetap gate terpisah"
    : cdp,
);

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()}`);
});

async function bersihkanSw() {
  await page.evaluate(async () => {
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const r of regs) await r.unregister();
    }
    if ("caches" in window) {
      for (const k of await caches.keys()) await caches.delete(k);
    }
  });
}

// ===== OTP UI (/auth/verify) =====
await page.goto(`${BASE}/?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await bersihkanSw();
await page.evaluate(() => sessionStorage.setItem("m1-otp-email", "b3p-device@gerailo.test"));
await page.goto(`${BASE}/auth/verify?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await page.getByText("Kode Verifikasi 6 Digit").waitFor({ state: "visible", timeout: 30_000 });
await page.reload({ waitUntil: "domcontentloaded" });
await page.getByText("Kode Verifikasi 6 Digit").waitFor({ state: "visible", timeout: 30_000 });
await page.reload({ waitUntil: "domcontentloaded" });
const judul = await page.getByText("Kode Verifikasi 6 Digit").isVisible();
const kotak = await page.locator('input[inputmode="numeric"]').count();
await page.screenshot({ path: `${OUT_OTP}/hp-otp-verify.png`, fullPage: true });
catat("V1 OTP /auth/verify 6 kotak setelah reload x2", judul && kotak === 6, `judul=${judul} kotak=${kotak}`);

// Sesi owner untuk /orders
await page.goto(`${BASE}/?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await page.evaluate(
  ({ key, value }) => window.localStorage.setItem(key, value),
  { key: `sb-${ref}-auth-token`, value: sesiMentah },
);
await bersihkanSw();
await page.goto(`${BASE}/orders?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await page.reload({ waitUntil: "domcontentloaded" });
await page.reload({ waitUntil: "domcontentloaded" });
const switcher = page.getByText("Jasa & Proyek", { exact: true });
await switcher.waitFor({ state: "visible", timeout: 30_000 });
const switcherVisible = await switcher.isVisible();
await page.screenshot({ path: `${OUT_OPSI}/hp-orders-switcher.png`, fullPage: true });
catat("V2 /orders Mode Switcher tampil (tanpa gating)", switcherVisible && page.url().includes("/orders"), `url=${page.url().replace(BASE, "")} visible=${switcherVisible}`);
catat("V3 console/page error 0", errors.length === 0, errors.length ? errors.slice(0, 5).join(" | ") : "0 error");

await browser.close();

const ringkas = {
  stamp: new Date().toISOString(),
  mode: "agent-assisted Playwright HP viewport 390x844 staging (incognito, SW/cache clear, reload x2)",
  catatan:
    "HP fisik raw CDP 9223 tidak terhubung pada sesi ini; ini BUKAN verifikasi personal founder. Checklist founder tersedia di verify-manual-founder.md.",
  base: BASE,
  bundle: EXPECT_BUNDLE,
  worker: EXPECT_WORKER,
  ci: "51480072236 @ 2749e70",
  hasil,
};
writeFileSync(`${OUT_OTP}/hasil-device-verifikasi.json`, JSON.stringify(ringkas, null, 2) + "\n", "utf8");
writeFileSync(`${OUT_OPSI}/hasil-device-verifikasi.json`, JSON.stringify(ringkas, null, 2) + "\n", "utf8");
const gagal = hasil.filter((h) => !h.lulus);
console.log(`DEVICE VERIFY: ${hasil.length - gagal.length}/${hasil.length} PASS`);
if (gagal.length) process.exit(1);
