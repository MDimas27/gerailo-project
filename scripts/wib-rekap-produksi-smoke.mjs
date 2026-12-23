#!/usr/bin/env node
/* eslint-disable no-undef */
// Production gate Cycle B-1 — smoke produksi READ-ONLY (Rekap Harian WIB +
// export CSV + REVOKE bank_accounts anon + jalur buyer/katalog info).
// Nol tulis DB/data (hanya GET REST/Worker + navigasi read-only; sesi smoke
// produksi dihasilkan terpisah via scripts/smoke-sesi.mjs dan tidak disimpan).
// Output: docs/evidence/wib-rekap/produksi/retest-results.json + screenshots.
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const argv = process.argv.slice(2);
const flag = (nama) => {
  const i = argv.indexOf(nama);
  return i >= 0 ? argv[i + 1] ?? "" : "";
};
const envFile = flag("--env") || ".env.production";
const sesiFile = flag("--session");
if (!sesiFile) {
  console.error("Butuh --session <file> (scripts/smoke-sesi.mjs --env .env.production --out ...)");
  process.exit(2);
}
const BASE = process.env.PWA_BASE_URL ?? "https://app.gerailo.com";
const WORKERS_DEV = "https://gerailo-production.mdimas-jobs.workers.dev";
const OUT = flag("--out") || "docs/evidence/wib-rekap/produksi";
const EXPECT_BUNDLE = process.env.WIB_EXPECT_BUNDLE ?? "index-DOy5rJQc.js";
const CI_RUN = process.env.WIB_CI_RUN ?? "";
const WORKER_VERSION = process.env.WIB_WORKER_VERSION ?? "";
mkdirSync(`${OUT}/screenshots`, { recursive: true });

const env = {};
for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m) env[m[1]] = m[2].trim();
}
const supabaseUrl = env.VITE_SUPABASE_URL ?? "";
const anonKey = env.VITE_SUPABASE_ANON_KEY ?? "";
const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
const sesiMentah = readFileSync(sesiFile, "utf8").trim();
const jwt = (JSON.parse(sesiMentah) ?? {}).access_token ?? "";
if (!supabaseUrl || !anonKey || !jwt) {
  console.error("env/sesi tidak lengkap");
  process.exit(2);
}

const hasil = [];
const catat = (nama, lulus, detail) => {
  hasil.push({ nama, lulus, detail });
  console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`);
};
const info = {};

async function restJwt(path) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${jwt}` },
  });
  const teks = await res.text();
  let data;
  try {
    data = teks ? JSON.parse(teks) : null;
  } catch {
    data = teks;
  }
  return { status: res.status, data };
}

const labelPenuhWib = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
}).format(new Date());
const bulanWib = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
}).format(new Date());
const tanggalValid = /^\d{4}-\d{2}-\d{2}$/;

let browser;
try {
  // ===== CEK0 health + HTML bundle kedua domain =====
  for (const [nama, host] of [["app.gerailo.com", BASE], ["workers.dev", WORKERS_DEV]]) {
    const h = await fetch(`${host}/api/health`);
    const j = await h.json().catch(() => ({}));
    catat(`CEK0 health ${nama}`, h.status === 200 && j.status === "ok", `status=${h.status} body=${JSON.stringify(j).slice(0, 80)}`);
    const html = await (await fetch(`${host}/`)).text();
    const m = /\/assets\/index-[A-Za-z0-9_-]+\.js/.exec(html);
    catat(
      `CEK0 HTML ${nama} menyajikan bundle production`,
      Boolean(m) && m[0] === `/assets/${EXPECT_BUNDLE}`,
      `aktual=${m ? m[0] : "(kosong)"} harap=/assets/${EXPECT_BUNDLE}`,
    );
  }

  // ===== Playwright read-only: Rekap Harian WIB =====
  browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text().slice(0, 200));
  });

  await page.goto(`${BASE}/?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.evaluate(
    ({ key, value }) => {
      localStorage.setItem(key, value);
    },
    { key: `sb-${ref}-auth-token`, value: sesiMentah },
  );
  await page.evaluate(async () => {
    if ("serviceWorker" in navigator) {
      for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    }
    if ("caches" in window) {
      await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    }
  });
  await page.goto(`${BASE}/reports/daily?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.locator("[data-bar-tab]").first().waitFor({ state: "visible", timeout: 30_000 });
  const bundleAktual = await page.locator("script[src*='index-']").first().getAttribute("src");
  catat(
    "CEK1 bundle production di halaman",
    bundleAktual === `/assets/${EXPECT_BUNDLE}`,
    `aktual=${bundleAktual}`,
  );

  await page.locator("[data-tab-chip='rekap-harian']").first().click({ timeout: 20_000 });
  const panel = page.locator("[data-tab-panel='rekap-harian']:not([hidden])").first();
  await panel.waitFor({ state: "visible", timeout: 25_000 });
  await page.waitForTimeout(900);
  const teksPanel = (await panel.innerText()).replace(/\s+/g, " ").trim();
  const teksLower = teksPanel.toLowerCase();
  catat("CEK1 panel Rekap Harian tampil", teksLower.includes("tutup kas hari ini"), `len=${teksPanel.length}`);
  catat(
    "CEK1 label tanggal = WIB hari ini (Asia/Jakarta)",
    teksPanel.includes(labelPenuhWib),
    `harap="${labelPenuhWib}" ada=${teksPanel.includes(labelPenuhWib)}`,
  );
  const angka = await page.evaluate(() => {
    const q = (sel) => document.querySelector(sel);
    const g = (sel, attr) => q(sel)?.getAttribute(attr) ?? null;
    return {
      masuk: g("[data-rekap-masuk]", "data-nilai"),
      keluar: g("[data-rekap-keluar]", "data-nilai"),
      selisih: g("[data-rekap-selisih]", "data-nilai"),
    };
  });
  catat(
    "CEK1 kartu Tutup Kas data-nilai BIGINT",
    /^\d+$/.test(String(angka.masuk)) && /^-?\d+$/.test(String(angka.keluar)) && /^-?\d+$/.test(String(angka.selisih)),
    `masuk=${angka.masuk} keluar=${angka.keluar} selisih=${angka.selisih}`,
  );
  await page.screenshot({ path: `${OUT}/screenshots/CEK1-rekap-harian-hp.png`, fullPage: false });

  // ===== CEK2 tabel vs REST v_rekap_harian WIB =====
  const bizRes = await restJwt("businesses?select=id,nama&order=created_at.asc&limit=1");
  const bizId = Array.isArray(bizRes.data) ? bizRes.data[0]?.id ?? "" : "";
  if (!bizId) throw new Error("bisnis primer sesi smoke produksi tidak ditemukan");
  info.business_ref = String(bizRes.data[0]?.nama ?? "").slice(0, 20);
  const viewRes = await restJwt(
    `v_rekap_harian?select=tanggal,pendapatan,beban&business_id=eq.${bizId}&tanggal=gte.${bulanWib}-01&tanggal=lte.${bulanWib}-31&order=tanggal.asc&limit=200`,
  );
  const viewTanggal = Array.isArray(viewRes.data) ? viewRes.data.map((r) => String(r.tanggal ?? "")) : [];

  const ariaBuka = await page.locator("[data-toggle='rekap-harian']").first().getAttribute("aria-expanded");
  if (ariaBuka !== "true") await page.locator("[data-toggle='rekap-harian']").first().click({ timeout: 15_000 });
  await page.locator("[data-tabel-rekap]").first().waitFor({ state: "visible", timeout: 15_000 });
  await page.waitForTimeout(900);
  const uiTanggal = await page.evaluate(() => {
    const set = new Set();
    document.querySelectorAll("[data-tabel-rekap] tbody tr td:first-child").forEach((td) => {
      const t = (td.innerText ?? "").trim();
      if (t) set.add(t);
    });
    return [...set].sort();
  });
  const uiValid = Array.isArray(uiTanggal) && uiTanggal.every((t) => tanggalValid.test(t));
  const setara =
    viewRes.status === 200 &&
    Array.isArray(uiTanggal) &&
    uiTanggal.length === viewTanggal.length &&
    uiTanggal.every((t, i) => t === viewTanggal[i]);
  catat(
    "CEK2 tanggal UI = REST v_rekap_harian WIB (bulan berjalan)",
    uiValid && setara,
    `REST status=${viewRes.status} baris_view=${viewTanggal.length} baris_ui=${Array.isArray(uiTanggal) ? uiTanggal.length : 0} sampel=${viewTanggal.slice(0, 3).join(",")}`,
  );
  await page.screenshot({ path: `${OUT}/screenshots/CEK2-rekap-harian-tabel-hp.png`, fullPage: false });
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/screenshots/CEK2-rekap-harian-tabel-desktop.png`, fullPage: false });
  await page.setViewportSize({ width: 390, height: 844 });

  // ===== CEK3 export CSV rekap-harian =====
  const csvRes = await fetch(`${BASE}/api/export/rekap-harian?bulan=${bulanWib}`, {
    headers: { Authorization: `Bearer ${jwt}` },
  });
  const csvTeks = await csvRes.text();
  const barisCsv = csvTeks.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.length > 0);
  const headerHarap = "tanggal,pendapatan,hpp,laba_kotor,kas_masuk,piutang,uang_muka,beban";
  const tanggalCsv = barisCsv.slice(1).map((l) => l.split(",")[0] ?? "").filter((t) => t.length > 0);
  const csvOk =
    csvRes.status === 200 &&
    (csvRes.headers.get("content-type") ?? "").includes("text/csv") &&
    (barisCsv[0] ?? "") === headerHarap &&
    tanggalCsv.every((t) => tanggalValid.test(t)) &&
    tanggalCsv.length === viewTanggal.length &&
    tanggalCsv.every((t, i) => t === viewTanggal[i]);
  catat(
    "CEK3 export CSV rekap-harian (Worker production)",
    csvOk,
    `status=${csvRes.status} header_ok=${(barisCsv[0] ?? "") === headerHarap} baris=${tanggalCsv.length} setara_view=${tanggalCsv.length === viewTanggal.length} sampel=${tanggalCsv.slice(0, 3).join(",")}`,
  );

  // ===== CEK4 anon REST bank_accounts ditolak (REVOKE 0038 production) =====
  const anonRes = await fetch(`${supabaseUrl}/rest/v1/bank_accounts?select=id&limit=1`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
  });
  let kodeAnon = "";
  try {
    kodeAnon = String(((await anonRes.json()) ?? {}).code ?? "");
  } catch {
    kodeAnon = "";
  }
  catat(
    "CEK4 anon REST bank_accounts ditolak",
    anonRes.status === 401 || anonRes.status === 403,
    `status=${anonRes.status} kode=${kodeAnon || "-"}`,
  );

  // ===== CEK5 console/page error =====
  catat("CEK5 console errors = 0", consoleErrors.length === 0, `consoleErrors=${consoleErrors.length}${consoleErrors.length ? `: ${consoleErrors.slice(0, 3).join(" | ")}` : ""}`);
  catat("CEK5 page errors = 0", pageErrors.length === 0, `pageErrors=${pageErrors.length}${pageErrors.length ? `: ${pageErrors.slice(0, 3).join(" | ")}` : ""}`);

  // ===== Info read-only jalur anon buyer/katalog (hanya bila fixture ada) =====
  try {
    const profil = await restJwt("store_profiles?select=slug,katalog_aktif&katalog_aktif=eq.true&slug=not.is.null&limit=50");
    const slugs = Array.isArray(profil.data) ? profil.data.map((r) => String(r.slug)) : [];
    let slugUji = "";
    for (const s of slugs) {
      const api = await fetch(`${BASE}/api/public/catalog/${s}`);
      if (api.status === 200) {
        const b = await api.json();
        if ((b.produk ?? []).length > 0) {
          slugUji = s;
          break;
        }
      }
    }
    if (slugUji) {
      const ctxA = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const pA = await ctxA.newPage();
      const rK = await pA.goto(`${BASE}/toko/${slugUji}?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await pA.locator("h1").first().waitFor({ state: "visible", timeout: 30_000 });
      catat("CEK6 katalog publik production (info)", (rK?.status() ?? 0) === 200, `slug=${slugUji} status=${rK?.status()}`);
      await ctxA.close();
    } else {
      info.katalog = "N/A — tidak ada katalog aktif ber-produk pada sesi owner smoke produksi (data-state; tidak dibuat fixture tulis di produksi)";
    }
    const tk = await restJwt("orders?select=share_token&share_token=not.is.null&limit=50");
    const orders = Array.isArray(tk.data) ? tk.data.map((r) => String(r.share_token)).filter(Boolean) : [];
    if (orders.length > 0) {
      const ctxA2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const pA2 = await ctxA2.newPage();
      const respP = pA2.waitForResponse((r) => r.url().includes("/api/public/order/"), { timeout: 30_000 }).catch(() => null);
      await pA2.goto(`${BASE}/t/${orders[0]}?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      const resp = await respP;
      catat("CEK6 buyer /t/:token production (info)", (resp?.status() ?? 0) === 200, `status_api=${resp?.status() ?? 0} token_suffix=${orders[0].slice(-4)}`);
      await ctxA2.close();
    } else {
      info.buyer = "N/A — tidak ada order ber-share_token pada sesi owner smoke produksi (data-state; tidak dibuat fixture tulis di produksi)";
    }
  } catch (err) {
    info.buyer_katalog_error = String(err instanceof Error ? err.message : err).slice(0, 160);
  }

  await ctx.close();
} catch (err) {
  catat("ERROR", false, String(err instanceof Error ? err.message : err).slice(0, 300));
} finally {
  await browser?.close();
}

const gagal = hasil.filter((h) => !h.lulus);
writeFileSync(
  `${OUT}/retest-results.json`,
  JSON.stringify(
    {
      stamp: new Date().toISOString(),
      shotDir: `${OUT}/screenshots`,
      device: "Production smoke read-only — Playwright HP 390x844 + desktop 1366x900 + REST/Worker",
      bundle: EXPECT_BUNDLE,
      ciRun: CI_RUN,
      versionId: WORKER_VERSION,
      catatan:
        "Smoke produksi read-only pasca migrasi 0038_wib_revoke (ACC PRODUCTION TRACK B-1): Rekap Harian tanggal WIB = view REST, export CSV, anon bank_accounts 401/42501, health+bundle kedua domain. Nol tulis DB/data; sesi smoke produksi tidak disimpan; nilai rupiah tidak ditulis ke JSON.",
      results: hasil,
      info,
      ringkasan: { total: hasil.length, lulus: hasil.length - gagal.length, gagal: gagal.length },
    },
    null,
    2,
  ),
  "utf8",
);
console.log(`SMOKE PRODUKSI: ${hasil.length - gagal.length}/${hasil.length} lulus, ${gagal.length} FAIL`);
process.exit(gagal.length > 0 ? 1 : 0);
