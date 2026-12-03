// Smoke Task ① legal PDP (W4-LEGAL-PDP) — halaman publik + link.
// CEK1 /privasi 200 + konten • CEK2 /syarat 200 + pilot • CEK3 footer buyer
// link Privasi/Syarat • CEK4 Pengaturan link Privasi/Syarat • CEK5 cross-link.
// Mode: desktop default (SMOKE_DESKTOP=1) atau CDP HP (SMOKE_CDP_URL).
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/legal";
const cdpURL = process.env.SMOKE_CDP_URL ?? "http://127.0.0.1:9223";

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];
let slugDipakai: string | null = null;
let slugAsli: string | null = null;
let businessId = "";

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
  if (!lulus) throw new Error(`${nama}: ${detail}`);
}

async function rest(path: string, metode = "GET", body?: unknown) {
  const sesi = JSON.parse(process.env.SMOKE_SESSION_JSON ?? "{}");
  const dalam = sesi.currentSession ?? sesi;
  const jwt = dalam?.access_token ?? "";
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method: metode,
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${jwt}`,
      "Content-Type": "application/json",
      Prefer: metode === "GET" ? "" : "return=representation",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, data: res.status === 204 ? null : ((await res.json()) as unknown) };
}

test.beforeAll(async () => {
  if (process.env.SMOKE_DESKTOP || !process.env.SMOKE_CDP_URL) {
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 1366, height: 850 } });
    page = await context.newPage();
    const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
    if (process.env.SMOKE_SESSION_JSON) {
      await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
        key: `sb-${ref}-auth-token`,
        value: process.env.SMOKE_SESSION_JSON,
      });
    }
  } else {
    browser = await chromium.connectOverCDP(cdpURL);
    const context = browser.contexts()[0] ?? (await browser.newContext());
    page = await context.newPage();
  }
  mkdirSync(EVIDENCE, { recursive: true });
});

test.afterAll(async () => {
  // Restore slug uji bila smoke mengisinya.
  if (slugDipakai && slugAsli !== slugDipakai && businessId) {
    await rest(`store_profiles?business_id=eq.${businessId}`, "PATCH", { slug: slugAsli });
    hasil.push({ nama: "restore slug", lulus: true, detail: `${slugDipakai} → ${slugAsli}` });
  }
  writeFileSync(`${EVIDENCE}/hasil-smoke.json`, JSON.stringify({ stamp: new Date().toISOString(), baseURL, hasil }, null, 2));
  await browser?.close();
});

test("Task ① legal PDP: halaman + link", async () => {
  // CEK1 — /privasi 200 + konten kunci + tanpa placeholder.
  await page.goto(`${baseURL}/privasi`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByRole("heading", { name: "Kebijakan Privasi" })).toBeVisible({ timeout: 30_000 });
  const isiPrivasi = await page.locator("main").innerText();
  catat("CEK1 privasi", isiPrivasi.includes("UU PDP No. 27/2022") && !isiPrivasi.includes("Dokumen lengkap akan tayang"), "heading + PDP + tanpa placeholder");

  // CEK2 — /syarat 200 + status pilot.
  await page.goto(`${baseURL}/syarat`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByRole("heading", { name: "Syarat Layanan" })).toBeVisible({ timeout: 30_000 });
  const isiSyarat = await page.locator("main").innerText();
  catat("CEK2 syarat", isiSyarat.toLowerCase().includes("pilot"), "heading + pilot");

  // CEK3 — footer buyer /toko/{slug} link Privasi & Syarat (slug via sesi owner).
  const daftar = (await rest("store_profiles?select=business_id,slug&limit=50")).data as Array<{ business_id: string; slug: string | null }>;
  let profil = daftar.find((p) => p.slug);
  if (!profil) {
    profil = daftar[0];
    businessId = profil.business_id;
    slugAsli = profil.slug;
    slugDipakai = `ujilegal-${Date.now().toString(36)}`;
    const simpan = await rest(`store_profiles?business_id=eq.${businessId}`, "PATCH", { slug: slugDipakai });
    catat("CEK3 prep slug", simpan.status === 200, `set slug uji ${slugDipakai}`);
  } else {
    businessId = profil.business_id;
    slugAsli = profil.slug;
    slugDipakai = profil.slug;
  }
  await page.goto(`${baseURL}/toko/${slugDipakai}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.locator("footer")).toBeVisible({ timeout: 30_000 });
  const footer = await page.locator("footer").innerText();
  catat("CEK3 footer buyer", footer.includes("Privasi") && footer.includes("Syarat"), `slug=${slugDipakai}`);

  // CEK4 — Pengaturan memuat tautan Privasi & Syarat.
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(2_000);
  const isiSettings = await page.locator("body").innerText();
  catat("CEK4 settings", isiSettings.includes("Privasi") && isiSettings.includes("Syarat"), "tautan legal di Pengaturan");

  // CEK5 — cross-link privasi ↔ syarat.
  await page.goto(`${baseURL}/privasi`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  const tautanKeSyarat = await page.locator('a[href="/syarat"]').count();
  await page.goto(`${baseURL}/syarat`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  const tautanKePrivasi = await page.locator('a[href="/privasi"]').count();
  catat("CEK5 cross-link", tautanKeSyarat > 0 && tautanKePrivasi > 0, `privasi→syarat=${tautanKeSyarat}, syarat→privasi=${tautanKePrivasi}`);
});
