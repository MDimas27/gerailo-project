// Track B-3 Partial — smoke PRODUKSI read-only (OTP UI 6 digit + OPSI RLS guards + health/bundle).
// Env: PROD_SUPABASE_URL, PROD_ANON_KEY, PROD_EVIDENCE (opsional).
// NOL tulis DB, NOL kirim OTP, NOL pembuatan akun/order/jurnal di produksi.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const domains = [
  "https://gerailo-production.mdimas-jobs.workers.dev",
  "https://app.gerailo.com",
];
const supabaseUrl = process.env.PROD_SUPABASE_URL ?? "";
const anonKey = process.env.PROD_ANON_KEY ?? "";
const EVIDENCE = process.env.PROD_EVIDENCE ?? "docs/evidence/track-b3p-produksi";
const BUNDLE = "index-DOy5rJQc.js";
const hasil = [];

function catat(nama, lulus, detail) {
  hasil.push({ nama, lulus, detail });
  console.log(`${lulus ? "PASS" : "FAIL"} | ${nama} | ${detail}`);
}

async function anonGet(path) {
  const res = await fetch(`${supabaseUrl}${path}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
  });
  const body = await res.text();
  return { status: res.status, body: body.slice(0, 200) };
}

async function anonRpc6() {
  const res = await fetch(`${supabaseUrl}/rest/v1/rpc/admin_aktifkan_langganan`, {
    method: "POST",
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      p_business_id: "00000000-0000-0000-0000-000000000000",
      p_status: "AKTIF",
      p_durasi_hari: 30,
      p_catatan: null,
      p_kuota_ai_daily: 100,
      p_feature_flags: { work_mode_enabled: true, advanced_reports: false },
    }),
  });
  const body = await res.text();
  return { status: res.status, body: body.slice(0, 200) };
}

mkdirSync(`${EVIDENCE}/screenshots`, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  bypassCSP: false,
});
const page = await context.newPage();
const consoleErrors = [];
const pageErrors = [];
page.on("console", (m) => {
  if (m.type() === "error") consoleErrors.push(m.text());
});
page.on("pageerror", (e) => pageErrors.push(String(e)));

try {
  // CEK0: health + HTML bundle di kedua domain produksi.
  for (const domain of domains) {
    const health = await fetch(`${domain}/api/health`);
    const html = await (await fetch(domain)).text();
    const adaBundle = html.includes(`/assets/${BUNDLE}`);
    catat(
      `CEK0-${domain}`,
      health.status === 200 && adaBundle,
      `health=${health.status}, bundle ${BUNDLE}=${adaBundle}`,
    );
  }

  // CEK1: UI /auth/verify 6 kotak OTP di produksi (tanpa mengirim email / menulis DB).
  await page.goto(domains[0], { waitUntil: "domcontentloaded" });
  await page.evaluate(() => {
    window.sessionStorage.setItem("m1-otp-email", "readonly-probe@gerailo.test");
  });
  await page.goto(`${domains[0]}/auth/verify`, { waitUntil: "networkidle" });
  const kotak = await page.locator('input[inputmode="numeric"], input[autocomplete="one-time-code"]').count();
  const judul = await page.locator("h1, h2").allTextContents();
  await page.screenshot({ path: `${EVIDENCE}/screenshots/CEK1-otp-verify-hp.png` });
  const teksHalaman = await page.locator("body").innerText();
  catat(
    "CEK1-OTP-UI-6-kotak",
    kotak === 6 && judul.some((t) => /Cek Inbox Email Anda/i.test(t)) && /6 digit/i.test(teksHalaman),
    `kotak=${kotak}, judul=${JSON.stringify(judul.slice(0, 2))}, label 6 digit=${/6 digit/i.test(teksHalaman)}`,
  );

  // CEK2: kolom OPSI custom ada di schema PostgREST produksi & RLS anon tidak membocorkan baris.
  const settings = await anonGet("/rest/v1/app_settings?select=ai_quota_daily,feature_flags&limit=1");
  catat(
    "CEK2-anon-app_settings-kolom-plus-RLS",
    settings.status === 200 && settings.body.trim() === "[]",
    `status=${settings.status}, body=${settings.body.replace(/\s+/g, " ").trim()} (kolom ada, 0 baris anon)`,
  );

  // CEK3: guard admin RPC 6-arg menolak anon (42501).
  const rpc = await anonRpc6();
  catat(
    "CEK3-anon-admin_aktifkan_langganan-6arg",
    rpc.status === 401 || rpc.status === 403,
    `status=${rpc.status}, body=${rpc.body.replace(/\s+/g, " ").trim()}`,
  );

  // CEK3b: anon subscriptions.metadata ditolak 42501 (kolom ada tapi tanpa grant anon).
  const subs = await anonGet("/rest/v1/subscriptions?select=metadata&limit=1");
  catat(
    "CEK3b-anon-subscriptions-metadata",
    subs.status === 401 || subs.status === 403,
    `status=${subs.status}, body=${subs.body.replace(/\s+/g, " ").trim()}`,
  );

  // CEK4: regresi Track B-1 — anon bank_accounts tetap ditolak.
  const bank = await anonGet("/rest/v1/bank_accounts?select=id&limit=1");
  catat(
    "CEK4-regresi-anon-bank_accounts",
    bank.status === 401 || bank.status === 403,
    `status=${bank.status}, body=${bank.body.replace(/\s+/g, " ").trim()}`,
  );

  // CEK5: regresi view WIB — anon v_rekap_harian tetap ditolak.
  const view = await anonGet("/rest/v1/v_rekap_harian?select=*&limit=1");
  catat(
    "CEK5-regresi-anon-v_rekap_harian",
    view.status === 401 || view.status === 403,
    `status=${view.status}, body=${view.body.replace(/\s+/g, " ").trim()}`,
  );

  // CEK6: nol console/page error pada halaman produksi yang dibuka.
  catat(
    "CEK6-nol-console-page-error",
    consoleErrors.length === 0 && pageErrors.length === 0,
    `consoleErrors=${consoleErrors.length}, pageErrors=${pageErrors.length}`,
  );
} finally {
  await browser.close();
}

const lulus = hasil.filter((h) => h.lulus).length;
writeFileSync(
  `${EVIDENCE}/retest-results.json`,
  JSON.stringify(
    {
      stamp: new Date().toISOString(),
      cycle: "Track B-3 Partial — PRODUKSI read-only",
      verdict: lulus === hasil.length ? "MERGE" : "FIX",
      shotDir: "screenshots",
      bundle: BUNDLE,
      domain: domains,
      results: hasil,
      catatanJujur:
        "Read-only: tidak mengirim OTP/email, tidak menulis DB produksi, tidak membuat akun/order/jurnal. Verifikasi email 6 digit via Mailpit + alur OPSI autentikasi (owner/admin) dibuktikan di staging & lokal; dashboard Auth cloud mengikuti deklarasi founder Opsi A (agent tidak memverifikasi isi dashboard).",
    },
    null,
    2,
  ) + "\n",
  "utf8",
);
console.log(`HASIL ${lulus}/${hasil.length}`);
if (lulus !== hasil.length) process.exit(1);
