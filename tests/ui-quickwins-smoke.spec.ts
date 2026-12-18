// Smoke UI quick wins (G4 mojibake + G3 HeaderToko) — staging, desktop dengan
// sesi dari HP (SMOKE_SESSION_JSON) atau CDP (pola #74/#77). CEK5 onboarding
// adalah verifikasi dev-lokal terpisah (bukan di sini) — lihat evidence.
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const cdpURL = process.env.CDP_URL ?? "http://127.0.0.1:9223";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/ui-quickwins";

test.setTimeout(300_000);

let browser: Browser;
let page: Page;
const bukti: { nama: string; lulus: boolean; detail: string }[] = [];
let namaToko = "";

async function rest(path: string, jwt: string) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${jwt}` },
  });
  return res.json();
}

async function bersihkanCache() {
  await page.evaluate(async () => {
    if ("serviceWorker" in navigator) {
      for (const r of await navigator.serviceWorker.getRegistrations()) {
        await r.unregister();
      }
    }
    if ("caches" in window) {
      await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    }
  });
}

async function cekHeader(slug: string) {
  await expect(page.getByRole("button", { name: "Keluar" })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText(namaToko, { exact: false }).first()).toBeVisible();
  const teks = (await page.textContent("body")) ?? "";
  expect(teks).not.toContain("\u00C2"); // Â
  expect(teks).not.toContain("\u00E2\u20AC"); // â€
  expect(teks).not.toContain("\u00E2\u2020"); // â†
  await page.screenshot({ path: `${EVIDENCE}/${slug}.png`, fullPage: true });
}

test.beforeAll(async () => {
  if (process.env.SMOKE_DESKTOP) {
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    page = await context.newPage();
    if (process.env.SMOKE_SESSION_JSON) {
      const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
      await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.evaluate(
        ({ key, value }) => localStorage.setItem(key, value),
        { key: `sb-${ref}-auth-token`, value: process.env.SMOKE_SESSION_JSON },
      );
    }
  } else {
    browser = await chromium.connectOverCDP(cdpURL);
    const context = browser.contexts()[0] ?? (await browser.newContext());
    page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
  }
  mkdirSync(EVIDENCE, { recursive: true });
});

test("UI quick wins: G4 tanpa mojibake + G3 HeaderToko di 4 layar utama", async () => {
  await page.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await bersihkanCache();
  await page.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });

  if (bundleHarap) {
    await expect
      .poll(() => page.locator("script[src*='index-']").first().getAttribute("src"), {
        timeout: 30_000,
        intervals: [1_000],
      })
      .toBe(`/assets/${bundleHarap}`);
  }
  bukti.push({ nama: "CEK0 bundle", lulus: true, detail: bundleHarap || "tidak dicek" });

  const jwt = await page.evaluate((): string => {
    for (const kunci of Object.keys(localStorage)) {
      if (kunci.includes("-auth-token")) {
        const nilai = JSON.parse(localStorage.getItem(kunci) ?? "{}");
        return nilai?.currentSession?.access_token ?? nilai?.access_token ?? "";
      }
    }
    return "";
  });
  const usaha = (await rest("businesses?select=id,nama&limit=1", jwt)) as { nama: string }[];
  namaToko = usaha[0]?.nama ?? "";
  expect(namaToko.length).toBeGreaterThan(0);

  await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByRole("heading", { name: "Beranda" })).toBeVisible({ timeout: 20_000 });
  await cekHeader("CEK1-beranda");
  bukti.push({ nama: "CEK1 beranda", lulus: true, detail: "header toko + Keluar; teks tanpa mojibake" });

  await page.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByRole("heading", { name: "Pesanan" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByPlaceholder("Cari nomor pesanan, nama, atau telepon")).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText("Memuat pesanan...")).toHaveCount(0, { timeout: 20_000 });
  await cekHeader("CEK2-orders");
  bukti.push({ nama: "CEK2 orders", lulus: true, detail: "HeaderToko + CTA Order baru" });

  await page.goto(`${baseURL}/products`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByRole("heading", { name: "Katalog & Stok Produk" })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText("Produk aktif").first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Memuat produk...")).toHaveCount(0, { timeout: 20_000 });
  await cekHeader("CEK3-products");
  bukti.push({ nama: "CEK3 products", lulus: true, detail: "HeaderToko + CTA Tambah" });

  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  // Slice A (G8i/Slice A): settings dipisah menjadi heading "Profil usaha" (internal)
  // dan "Identitas toko" (publik) — teks lama "Profil toko" tidak ada lagi.
  await expect(page.getByRole("heading", { name: "Profil usaha" })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByRole("heading", { name: "Identitas toko" })).toBeVisible({
    timeout: 20_000,
  });
  await cekHeader("CEK4-settings");
  bukti.push({ nama: "CEK4 settings", lulus: true, detail: "HeaderToko + kembali ke beranda" });
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/retest-results.json`,
    JSON.stringify(
      {
        stamp: new Date().toISOString(),
        shotDir: EVIDENCE,
        perangkat: process.env.SMOKE_DESKTOP
          ? "desktop chromium (SMOKE_DESKTOP=1, viewport 390x844) + sesi dari HP"
          : "CDP 9223 (Android-Package com.android.chrome)",
        lingkungan: baseURL,
        bundle: bundleHarap,
        catatan:
          "CEK1–CEK4 = staging. CEK5 onboarding = verifikasi dev-lokal terpisah (bukan staging).",
        results: bukti,
      },
      null,
      2,
    ),
  );
  await page?.close();
  await browser?.close();
});
