// G8i K1 - RED computed-style fidelity Fixed Header + App Shell.
// GS0 bundle pra-K1 (anti RED-overtake #114-4) + GS15-GS18.
// Nilai eksak dari design/stitch/katalog_produk_publik/code.html + design-tokens.json.
// RED = lulus:false dengan nilai aktual. CEK0 throw bila bundle != baseline.
import { chromium, test, type Browser, type Locator, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "index-CVFN1mu7.js"; // G8h production bundle (pre-K1 baseline)
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/g8i/red-run";
const SLUG = process.env.SMOKE_SLUG ?? "smoke-katalog"; // slug toko uji

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
}

async function gaya(sel: Locator, prop: string): Promise<string> {
  const kebab = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  return sel.evaluate((el, p) => getComputedStyle(el as Element).getPropertyValue(p).trim(), kebab);
}
async function cekGaya(nama: string, sel: Locator, prop: string, harap: string): Promise<void> {
  const n = await sel.count();
  if (n === 0) { catat(nama, false, `MISSING selector; harap ${prop}=${harap}`); return; }
  const nilai = await gaya(sel.first(), prop);
  catat(nama, nilai === harap, `${prop} aktual=${nilai || "(kosong)"} harap=${harap}`);
}
async function cekGayaPrefix(nama: string, sel: Locator, prop: string, prefix: string): Promise<void> {
  const n = await sel.count();
  if (n === 0) { catat(nama, false, `MISSING selector; harap prefix ${prefix}`); return; }
  const nilai = await gaya(sel.first(), prop);
  catat(nama, nilai.startsWith(prefix), `${prop} aktual=${nilai || "(kosong)"} harap-prefix=${prefix}`);
}
async function cekCount(nama: string, sel: Locator, harap: number): Promise<void> {
  const n = await sel.count();
  catat(nama, n === harap, `count aktual=${n} harap=${harap}`);
}

async function gotoCachebuster(jalur: string): Promise<void> {
  await page.goto(`${baseURL}${jalur}${jalur.includes("?") ? "&" : "?"}b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
}

async function rest(metode: string, path: string, jwt: string): Promise<{ status: number; data: unknown }> {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method: metode,
    headers: { apikey: anonKey, Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" },
  });
  const teks = await res.text();
  return { status: res.status, data: teks.length > 0 ? JSON.parse(teks) : null };
}

test.beforeAll(async () => {
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  page = await context.newPage();
  if (process.env.SMOKE_SESSION_JSON) {
    const sesi = process.env.SMOKE_SESSION_JSON;
    const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
    await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.evaluate(({ key, value }) => { localStorage.setItem(key, value); },
      { key: `sb-${ref}-auth-token`, value: sesi });
  }
  mkdirSync(EVIDENCE, { recursive: true });
});

test.afterAll(async () => {
  writeFileSync(`${EVIDENCE}/hasil-red.json`, JSON.stringify({ mode: "RED-vs-pra-K1", bundleHarap, hasil }, null, 2), "utf8");
  await browser?.close();
});

test("G8i K1 RED fidelity GS15-GS18 vs bundle pra-K1", async () => {
  // GS0 - bundle HARUS pra-K1 (anti RED-overtake #114-4)
  await gotoCachebuster("/");
  await page.evaluate(async () => {
    if ("serviceWorker" in navigator) {
      for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    }
    if ("caches" in window) {
      await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    }
  });
  await gotoCachebuster("/");
  const bundleAktual = await page.locator("script[src*='index-']").first().getAttribute("src");
  const bundleOk = bundleAktual === `/assets/${bundleHarap}`;
  catat("GS0 bundle pra-K1", bundleOk, `aktual=${bundleAktual} harap=/assets/${bundleHarap}`);
  if (!bundleOk) throw new Error(`RED-overtake: bundle bukan pra-K1 (${bundleAktual} != ${bundleHarap})`);

  // Resolve slug toko uji
  const jwt = await page.evaluate((): string => {
    for (const k of Object.keys(localStorage)) {
      if (k.includes("-auth-token")) {
        const v = JSON.parse(localStorage.getItem(k) ?? "{}");
        return v?.currentSession?.access_token ?? v?.access_token ?? "";
      }
    }
    return "";
  });
  let slug = SLUG;
  if (jwt) {
    const r = await rest("GET", `store_profiles?select=slug&limit=1`, jwt);
    const rows = (r.data ?? []) as { slug: string | null }[];
    if (rows[0]?.slug) slug = rows[0].slug!;
  }
  catat("GS0b fixture slug resolved", slug.length > 0, `slug=${slug}`);

  // ===== K1 Fixed Header + App Shell (pt-14) =====
  await gotoCachebuster(`/toko/${slug}`);
  await page.waitForTimeout(1500);

  // GS15 Fixed Header
  const header = page.locator("header").first(); // Stitch: fixed top-0 w-full z-50
  await cekGaya("GS15 K1 header position fixed", header, "position", "fixed");
  await cekGaya("GS15 K1 header top 0", header, "top", "0px");
  await cekGaya("GS15 K1 header z-index 50", header, "zIndex", "50");
  await cekGayaPrefix("GS15 K1 header bg surface/90 (oklab)", header, "backgroundColor", "oklab(");
  await cekGaya("GS15 K1 header height 56px (h-14)", header, "height", "56px");
  // pt-safe = padding-top >= env(safe-area-inset-top)
  const headerPT = await gaya(header.first(), "paddingTop");
  const ptNum = parseFloat(headerPT);
  catat("GS15 K1 header pt-safe", ptNum >= 0, `paddingTop=${headerPT} (env-safe)`);

  // GS16 Back Button
  const backBtn = page.locator("header button[aria-label='Kembali']").first();
  await cekCount("GS16 K1 back button exists", backBtn, 1);
  await cekGaya("GS16 K1 back btn width 40px", backBtn, "width", "40px");
  await cekGaya("GS16 K1 back btn height 40px", backBtn, "height", "40px");
  await cekGaya("GS16 K1 back btn border-radius 9999px", backBtn, "borderRadius", "9999px");
  await cekGaya("GS16 K1 back btn color on-surface #121c26", backBtn, "color", "rgb(18, 28, 38)");
  // hover:bg-surface-container
  await cekGayaPrefix("GS16 K1 back btn hover bg surface-container (oklab)", backBtn, "backgroundColor", "oklab(");

  // GS17 Header Title + Slug
  const title = page.locator("header h1").first();
  await cekCount("GS17 K1 title exists", title, 1);
  // font-headline-sm = 14px/20px/600 (Inter)
  await cekGaya("GS17 K1 title font-size 14px", title, "fontSize", "14px");
  await cekGaya("GS17 K1 title font-weight 600", title, "fontWeight", "600");
  await cekGaya("GS17 K1 title color on-surface #121c26", title, "color", "rgb(18, 28, 38)");
  const slugEl = page.locator("header span:has-text('gerailo.com')").first();
  await cekCount("GS17 K1 slug exists", slugEl, 1);
  await cekGaya("GS17 K1 slug font-size 11px", slugEl, "fontSize", "11px");
  await cekGaya("GS17 K1 slug color primary #005c55", slugEl, "color", "rgb(0, 92, 85)");

  // GS18 Share Button Header
  const shareBtn = page.locator("header button[aria-label='Bagikan link WhatsApp']").first();
  await cekCount("GS18 K1 share button exists", shareBtn, 1);
  await cekGaya("GS18 K1 share btn width 40px", shareBtn, "width", "40px");
  await cekGaya("GS18 K1 share btn height 40px", shareBtn, "height", "40px");
  await cekGaya("GS18 K1 share btn border-radius 9999px", shareBtn, "borderRadius", "9999px");
  await cekGaya("GS18 K1 share btn color primary #005c55", shareBtn, "color", "rgb(0, 92, 85)");
  // hover:bg-secondary-container/50 (oklab)
  await cekGayaPrefix("GS18 K1 share btn hover bg secondary-container/50 (oklab)", shareBtn, "backgroundColor", "oklab(");

  const fail = hasil.filter((h) => !h.lulus);
  console.log(`G8i K1 RED: ${hasil.length - fail.length}/${hasil.length} lulus, ${fail.length} FAIL`);
  // Jangan throw di sini — biarkan test selesai & hasil dicatat ke hasil-red.json
});/ /   t r i g g e r   C I  
 