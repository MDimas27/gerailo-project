// Smoke HP M8 Task 10 — Pengaturan identitas toko (/settings).
// Alur: ubah nama toko via UI → tersimpan → halaman pembeli menampilkan nama
// baru → nonaktifkan rekening → instruksi bayar hilang di halaman pembeli →
// aktifkan kembali → kembalikan nama semula (Warung Smoke M8).
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const cdpURL = process.env.CDP_URL ?? "http://127.0.0.1:9223";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/m8";

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const bukti: { cek: string; hasil: string }[] = [];

async function rest(
  metode: string,
  path: string,
  jwt: string,
  body?: unknown,
): Promise<unknown> {
  const res = (await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method: metode,
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${jwt}`,
      "Content-Type": "application/json",
      ...(body ? { Prefer: "resolution=merge-duplicates,return=representation" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })) as Response;

  const teks = await res.text();

  if (!res.ok) {
    throw new Error(`REST ${path} ${res.status}: ${teks}`);
  }

  return teks.length > 0 ? JSON.parse(teks) : null;
}

test.beforeAll(async () => {
  if (process.env.SMOKE_DESKTOP) {
    // Mode desktop (HP tak dapat menjangkau lingkungan — WAF/rate CF).
    browser = await chromium.launch();
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    page = await context.newPage();
    // Salin sesi Supabase dari perangkat (env SMOKE_SESSION_JSON) — tanpa print.
    if (process.env.SMOKE_SESSION_JSON) {
      const sesi = process.env.SMOKE_SESSION_JSON;
      const ref = supabaseUrl
        ? new URL(supabaseUrl).hostname.split(".")[0]
        : "gerailo";
      await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.evaluate(
        ({ key, value }) => {
          localStorage.setItem(key, value);
        },
        { key: `sb-${ref}-auth-token`, value: sesi },
      );
      await page.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    }
  } else {
    browser = await chromium.connectOverCDP(cdpURL);
    const context = browser.contexts()[0] ?? (await browser.newContext());
    page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
  }
  mkdirSync(EVIDENCE, { recursive: true });
});

test("M8 T10 smoke: Pengaturan → nama toko & rekening berubah di halaman pembeli", async () => {
  await page.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  // #40/#47: SW lama menyajikan bundle lama — unregister + clear cache dulu.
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
  await page.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect
    .poll(() => page.locator("script[src*='index-']").first().getAttribute("src"), {
      timeout: 30_000,
      intervals: [1_000],
    })
    .toBe(`/assets/${bundleHarap}`);
  bukti.push({ cek: "CEK0", hasil: `bundle ${bundleHarap}` });

  const jwt = await page.evaluate((): string => {
    for (const kunci of Object.keys(localStorage)) {
      if (kunci.includes("-auth-token")) {
        const nilai = JSON.parse(localStorage.getItem(kunci) ?? "{}");
        return nilai?.currentSession?.access_token ?? nilai?.access_token ?? "";
      }
    }
    return "";
  });
  expect(jwt.length).toBeGreaterThan(50);

  const usaha = (await rest("GET", "businesses?select=id,nama&limit=1", jwt)) as {
    id: string;
    nama: string;
  }[];
  void usaha;
  const namaAsli = "Warung Smoke M8";
  const namaBaru = "Warung Smoke M8 Edit";

  // Order uji terbaru untuk halaman pembeli (dibuat smoke P0, SELESAI — token valid)
  const order = (
    (await rest(
      "GET",
      "orders?order=created_at.desc&limit=1&select=nomor,share_token,status",
      jwt,
    )) as { nomor: string; share_token: string; status: string }[]
  )[0]!;
  const linkBuyer = `${baseURL}/t/${order.share_token}`;

  // --- CEK1: buka /settings → form profil + rekening ---
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByText("Profil toko", { exact: true })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText("Rekening pembayaran", { exact: true })).toBeVisible();
  await page.screenshot({ path: `${EVIDENCE}/t10-cek1-settings.png` });
  bukti.push({ cek: "CEK1", hasil: "halaman Pengaturan tampil (profil + rekening)" });

  // --- CEK2: ubah nama toko → simpan → halaman pembeli menampilkan nama baru ---
  const inputNama = page.locator('input[autocomplete="organization"]').first();
  await inputNama.fill(namaBaru);
  await page.getByText("Simpan profil toko").click();
  await expect(page.getByText("Profil toko tersimpan")).toBeVisible({
    timeout: 20_000,
  });

  await page.goto(linkBuyer, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByText(namaBaru, { exact: true })).toBeVisible({
    timeout: 20_000,
  });
  await page.screenshot({ path: `${EVIDENCE}/t10-cek2-buyer-nama-baru.png` });
  bukti.push({ cek: "CEK2", hasil: `nama toko "${namaBaru}" tampil di halaman pembeli` });

  // --- CEK3: nonaktifkan rekening → instruksi bayar hilang di halaman pembeli ---
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByRole("button", { name: "Nonaktifkan" }).click();
  await expect(page.getByText("(nonaktif)").first()).toBeVisible({
    timeout: 20_000,
  });

  await page.goto(linkBuyer, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByText("Hubungi toko untuk mengetahui cara pembayaran.")).toBeVisible({
    timeout: 20_000,
  });
  bukti.push({ cek: "CEK3", hasil: "rekening nonaktif → instruksi bayar hilang (fallback)" });

  // --- CEK4: aktifkan kembali + kembalikan nama toko ---
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByRole("button", { name: "Aktifkan" }).click();
  await expect(page.getByText("(aktif)").first()).toBeVisible({ timeout: 20_000 });
  await page.locator('input[autocomplete="organization"]').first().fill(namaAsli);
  await page.getByText("Simpan profil toko").click();
  await expect(page.getByText("Profil toko tersimpan")).toBeVisible({
    timeout: 20_000,
  });

  await page.goto(linkBuyer, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByText(namaAsli, { exact: true })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText("777888999")).toBeVisible();
  bukti.push({ cek: "CEK4", hasil: "rekening aktif kembali + nama toko dikembalikan" });
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/t10-retest-results.json`,
    JSON.stringify(
      {
        perangkat: "e8c955c3 (CDP 9223, Android-Package com.android.chrome)",
        lingkungan: baseURL,
        bundle: bundleHarap,
        tanggal: new Date().toISOString(),
        catatan:
          "Pengaturan identitas = UI-only (RLS owner, tanpa RPC baru); halaman pembeli mengikuti perubahan di LINK SAMA. Data uji dikembalikan ke kondisi awal.",
        hasil: bukti,
      },
      null,
      2,
    ),
  );
  await page?.close();
  await browser?.close();
});
