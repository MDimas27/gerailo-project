#!/usr/bin/env node
/* eslint-disable no-undef */
// M1 Extended E12 — benchmark klaim "30 Detik": 3 run akun baru → buat toko → Beranda tampil.
// Akun uji baru dibuat via Supabase Admin API (service role dari env file) + sesi password grant
// (menggantikan langkah OTP email agar yang terukur = alur buat toko). Data uji dibersihkan
// (hapus user → cascade; tanpa order/jurnal karena checkbox contoh order tidak dicentang).
//   node scripts/benchmark-onboarding-30s.mjs --env .env.staging --out docs/evidence/m1-extended
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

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
const supabaseUrl = env.VITE_SUPABASE_URL ?? "";
const anonKey = env.VITE_SUPABASE_ANON_KEY ?? "";
const serviceRole = env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const base = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const outDir = flag("--out") || "docs/evidence/m1-extended";
if (!supabaseUrl || !anonKey || !serviceRole) {
  console.error("Env Supabase tidak lengkap (.env.staging)");
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(6, 12);
const RUNS = 3;
const password = `Bench-${Date.now()}-aA1`;
const users = [];
const hasil = [];

async function hitungBusinesses() {
  const res = await fetch(`${supabaseUrl}/rest/v1/businesses?select=id`, {
    headers: { apikey: serviceRole, Authorization: `Bearer ${serviceRole}` },
  });
  if (!res.ok) return -1;
  const rows = await res.json();
  return Array.isArray(rows) ? rows.length : -1;
}

async function buatAkunUji(index) {
  const email = `benchmark-30s-${stamp}-${index}@test.local`;
  const cr = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      apikey: serviceRole,
      Authorization: `Bearer ${serviceRole}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  const dibuat = await cr.json();
  if (!cr.ok) throw new Error(`create user gagal ${cr.status}`);
  users.push({ id: dibuat.id, email });
  const tok = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: anonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const sesi = await tok.json();
  if (!tok.ok) throw new Error(`password grant gagal ${tok.status}`);
  return {
    email,
    user: sesi.user ?? dibuat,
    session: {
      access_token: sesi.access_token,
      refresh_token: sesi.refresh_token,
      token_type: "bearer",
      expires_in: sesi.expires_in ?? 3600,
      expires_at: Math.floor(Date.now() / 1000) + (sesi.expires_in ?? 3600),
      user: sesi.user ?? dibuat,
    },
  };
}

const sebelum = await hitungBusinesses();
const browser = await chromium.launch();
const ref = new URL(supabaseUrl).hostname.split(".")[0];

try {
  for (let i = 1; i <= RUNS; i += 1) {
    const akun = await buatAkunUji(i);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(`${base}/privasi?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.evaluate(
      ({ key, value }) => localStorage.setItem(key, value),
      { key: `sb-${ref}-auth-token`, value: JSON.stringify(akun.session) },
    );
    const nama = `Benchmark 30s ${stamp} ${i}`;
    const t0 = performance.now();
    await page.goto(`${base}/onboarding-cepat?b=${Date.now()}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.locator("#biz-name").waitFor({ state: "visible", timeout: 20_000 });
    await page.locator("#biz-name").fill(nama);
    await page.locator("#biz-wa").fill("081234567890");
    await page.locator("form button[type='submit']").click();
    await page.waitForURL((url) => url.pathname === "/", { timeout: 30_000 });
    await page.locator("[data-m1='empty-hero']").waitFor({ state: "visible", timeout: 20_000 });
    const durasiMs = Math.round(performance.now() - t0);
    const badge = await page.locator("[data-m1='empty-step-badge']").innerText().catch(() => "");
    const bundle = await page
      .locator("script[src*='index-']")
      .first()
      .getAttribute("src")
      .catch(() => null);
    hasil.push({
      run: i,
      nama,
      durasiMs,
      detik: Number((durasiMs / 1000).toFixed(2)),
      badge,
      bundle,
      halamanUtama: new URL(page.url()).pathname,
    });
    console.log(`RUN ${i}: ${durasiMs} ms (${(durasiMs / 1000).toFixed(2)} dtk) badge=${badge}`);
    await ctx.close();
  }
} finally {
  await browser.close();
  for (const u of users) {
    await fetch(`${supabaseUrl}/auth/v1/admin/users/${u.id}`, {
      method: "DELETE",
      headers: { apikey: serviceRole, Authorization: `Bearer ${serviceRole}` },
    }).catch(() => undefined);
  }
}

const durasi = hasil.map((h) => h.durasiMs).sort((a, b) => a - b);
const medianMs = durasi.length % 2 === 1 ? durasi[(durasi.length - 1) / 2] : Math.round((durasi[durasi.length / 2 - 1] + durasi[durasi.length / 2]) / 2);
const sesudah = await hitungBusinesses();
const ringkas = {
  stamp,
  base,
  prosedur:
    "Akun baru via Admin API + password grant (menggantikan OTP email); t0 = navigasi ke /onboarding-cepat; isi nama+WA; klik Buat Toko & Mulai Sekarang; t1 = Beranda [data-m1=empty-hero] visible",
  runs: hasil,
  medianMs,
  medianDetik: Number((medianMs / 1000).toFixed(2)),
  klaim30Detik: medianMs <= 30_000 ? "LOLOS" : "GAGAL",
  cleanup: {
    akunDibuat: users.length,
    bisnisSebelum: sebelum,
    bisnisSesudah: sesudah,
    bisnisBersih: sebelum === sesudah,
  },
};
writeFileSync(`${outDir}/marketing-benchmark.json`, JSON.stringify(ringkas, null, 2), "utf8");
console.log(
  `BENCHMARK MEDIAN ${ringkas.medianDetik} dtk → klaim 30 detik ${ringkas.klaim30Detik} | cleanup business ${sebelum}->${sesudah}`,
);
process.exit(0);
