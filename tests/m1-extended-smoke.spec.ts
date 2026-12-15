// M1 Extended — smoke golden test GS-E1..GS-E15 + GS-M1-12 (Onboarding Cepat 30 Detik,
// Empty State Progressive + Contoh Order, OTP Polish).
// Basis: design/stitch/{onboarding_cepat_30_detik,empty_state_toko_baru,verifikasi_kode_otp_email}/code.html
// + index.css @theme. Flow RPC diuji dengan route intercept (tidak menulis data staging);
// RPC nyata diuji pgTAP/CI. Jalankan serial: --workers=1.
import { chromium, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { mkdirSync, appendFileSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/m1/extended/green-run";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const MOCK_BIZ = "11111111-1111-1111-1111-111111111111";

test.setTimeout(180_000);

let browser: Browser;
let ctx: BrowserContext;
let page: Page;
let sudahBuat = false;
let bisnisVerify: Array<Record<string, unknown>> = [];
let bisnisFull: Array<Record<string, unknown>> = [];
let produkMock: Array<Record<string, unknown>> = [];
let orderMock: Array<Record<string, unknown>> = [];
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
const panggilan: { path: string; method: string; body: unknown }[] = [];
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
  console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`);
  try {
    appendFileSync(
      `${EVIDENCE}/hasil-assertions.ndjson`,
      `${JSON.stringify({ nama, lulus, detail })}\n`,
      "utf8",
    );
  } catch {
    // direktori belum ada
  }
}

async function gaya(sel: Locator, prop: string): Promise<string> {
  const kebab = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  return sel.evaluate((el, p) => getComputedStyle(el as Element).getPropertyValue(p).trim(), kebab);
}
async function cekGaya(nama: string, sel: Locator, prop: string, harap: string) {
  if ((await sel.count()) === 0) return catat(nama, false, `MISSING selector; harap ${prop}=${harap}`);
  const nilai = await gaya(sel.first(), prop);
  catat(nama, nilai === harap, `${prop} aktual=${nilai || "(kosong)"} harap=${harap}`);
}
async function cekTeks(nama: string, sel: Locator, pola: RegExp | string) {
  if ((await sel.count()) === 0) return catat(nama, false, `MISSING selector; harap teks ${pola}`);
  const teks = ((await sel.first().textContent()) ?? "").trim();
  catat(nama, typeof pola === "string" ? teks === pola : pola.test(teks), `teks=${teks.slice(0, 80) || "(kosong)"}`);
}
async function cekAda(nama: string, sel: Locator, harap: number) {
  const n = await sel.count();
  catat(nama, n === harap, `count=${n} harap=${harap}`);
}
async function buka(jalur: string, pageArg: Page = page) {
  sudahBuat = false;
  bisnisVerify = [];
  bisnisFull = [];
  produkMock = [];
  orderMock = [];
  await pageArg.goto(`${baseURL}${jalur}${jalur.includes("?") ? "&" : "?"}b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pageArg.waitForTimeout(1200);
}

async function bukaOtp() {
  await buka("/privasi");
  await page.evaluate(() => sessionStorage.setItem("m1-otp-email", "smoke-m1@test.local"));
  await page.goto(`${baseURL}/auth/verify?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(1200);
}

async function bukaBeranda(
  produk: Array<Record<string, unknown>>,
  order: Array<Record<string, unknown>>,
  bisnis: Array<Record<string, unknown>> = [BIZ_ROW],
) {
  await buka("/privasi");
  bisnisFull = bisnis;
  produkMock = produk;
  orderMock = order;
  await page.goto(`${baseURL}/?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(1800);
}

test.beforeAll(async () => {
  mkdirSync(EVIDENCE, { recursive: true });
  browser = await chromium.launch();
  ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  page = await ctx.newPage();

  if (process.env.SMOKE_SESSION_JSON) {
    const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
    await page.goto(`${baseURL}/?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.evaluate(
      ({ key, value }) => localStorage.setItem(key, value),
      { key: `sb-${ref}-auth-token`, value: process.env.SMOKE_SESSION_JSON },
    );
  }

  // Intercept ringan: useBusinesses → [] sebelum submit (agar form tampil pada user uji),
  // dan rekam RPC submit tanpa menulis data staging.
  await ctx.route("**/rest/v1/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace("/rest/v1/", "");
    const method = req.method();
    let body: unknown;
    try {
      body = req.postDataJSON();
    } catch {
      body = req.postData();
    }
    if (path.startsWith("businesses") && method === "GET") {
      const select = url.searchParams.get("select") ?? "";
      if (select.includes("onboarding_selesai") && !select.includes("nama")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(bisnisVerify),
        });
      }
      if (select.includes("onboarding_selesai")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(
            bisnisFull.length > 0
              ? bisnisFull
              : sudahBuat
                ? [
                    {
                      id: MOCK_BIZ,
                      nama: "Warung Uji M1x",
                      jenis: "lainnya",
                      metode_bayar: "TRANSFER",
                      onboarding_selesai: true,
                      onboarding_step: 1,
                    },
                  ]
                : [],
          ),
        });
      }
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    }
    if (path.startsWith("rpc/create_business")) {
      panggilan.push({ path: "rpc/create_business", method, body });
      sudahBuat = true;
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(MOCK_BIZ) });
    }
    if (path.startsWith("rpc/trial_start")) {
      panggilan.push({ path: "rpc/trial_start", method, body });
      return route.fulfill({ status: 200, contentType: "application/json", body: "null" });
    }
    if (path.startsWith("rpc/set_onboarding_step")) {
      panggilan.push({ path: "rpc/set_onboarding_step", method, body });
      return route.fulfill({ status: 204, body: "" });
    }
    if (path.startsWith("rpc/create_sample_order")) {
      panggilan.push({ path: "rpc/create_sample_order", method, body });
      orderMock = [SAMPLE_ROW];
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SAMPLE_ROW.id) });
    }
    if (path.startsWith("rpc/hapus_sample_order")) {
      panggilan.push({ path: "rpc/hapus_sample_order", method, body });
      orderMock = [];
      return route.fulfill({ status: 204, body: "" });
    }
    if (path.startsWith("store_profiles")) {
      if (method === "GET") {
        return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
      }
      panggilan.push({ path: "store_profiles", method, body });
      return route.fulfill({ status: 201, contentType: "application/json", body: "[]" });
    }
    if (path === "orders" && method === "GET") {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(orderMock) });
    }
    if (path === "products" && method === "GET") {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(produkMock) });
    }
    if (
      ["customers", "order_items", "payments", "payment_reports", "v_stock_balance"].includes(path) &&
      method === "GET"
    ) {
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    }
    if (path.startsWith("businesses") && method === "PATCH") {
      return route.fulfill({ status: 204, body: "" });
    }
    return route.continue();
  });

  // Mock verifyOtp (POST /auth/v1/verify) untuk uji redirect pasca-OTP (GS-M1-12).
  await ctx.route("**/auth/v1/verify**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        access_token: "token-uji",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        refresh_token: "refresh-uji",
        user: {
          id: "00000000-0000-0000-0000-000000000001",
          email: "smoke-m1@test.local",
          aud: "authenticated",
          role: "authenticated",
        },
      }),
    }),
  );
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/hasil.json`,
    JSON.stringify({ mode: EVIDENCE.includes("red") ? "RED" : "GREEN", bundleHarap, hasil }, null, 2),
    "utf8",
  );
  await browser?.close();
});

test("GS0 bundle staging (opsional)", async () => {
  if (!bundleHarap) return catat("GS0 bundle", true, "SMOKE_EXPECT_BUNDLE tidak diset — dilewati");
  await buka("/auth/login");
  const src = await page.locator("script[src*='index-']").first().getAttribute("src");
  catat("GS0 bundle staging", src === `/assets/${bundleHarap}`, `aktual=${src} harap=/assets/${bundleHarap}`);
});

test("GS-E1 header Lewati dulu + badge Setup Cepat", async () => {
  await buka("/onboarding-cepat");
  await cekTeks("GS-E1 h1 onboarding cepat", page.locator("h1"), "Siapkan Toko WhatsApp Anda");
  await cekTeks("GS-E1 badge setup cepat", page.locator("body"), /Setup Cepat • Cuma 30 Detik/);
  const lewati = page.locator("a:has-text('Lewati dulu'), button:has-text('Lewati dulu')");
  await cekAda("GS-E1 tombol Lewati dulu ada", lewati, 1);
  await cekTeks("GS-E1 header Gerailo", page.locator("header"), /Gerailo/);
});

test("GS-E2 nama usaha + preview slug real-time", async () => {
  await buka("/onboarding-cepat");
  const input = page.locator("#biz-name");
  await cekAda("GS-E2 input nama ada", input, 1);
  await cekTeks("GS-E2 label nama", page.locator("label[for='biz-name']"), "1. Nama Usaha / Toko");
  await cekGaya("GS-E2 input nama height 48px", input, "height", "48px");
  await cekGaya("GS-E2 input nama radius 12px", input, "borderRadius", "12px");
  await input.fill("Dapur Bu Rena!");
  await page.waitForTimeout(150);
  await cekTeks("GS-E2 preview slug real-time", page.locator("[data-m1='slug-preview']"), /gerailo\.com\/toko\/dapur-bu-rena/);
  await cekAda("GS-E2 ikon check_circle Lucide", page.locator("[data-m1='slug-preview'] [data-icon='check_circle']"), 1);
});

test("GS-E3 nomor WhatsApp (+62 prefix)", async () => {
  await buka("/onboarding-cepat");
  const wa = page.locator("#biz-wa");
  await cekAda("GS-E3 input WA ada", wa, 1);
  await cekTeks("GS-E3 label WA", page.locator("label[for='biz-wa']"), "2. Nomor WhatsApp Bisnis");
  await cekTeks("GS-E3 prefix +62", page.locator("body"), /\+62/);
  const attrs = await wa.evaluate((el) => ({
    type: (el as HTMLInputElement).type,
    placeholder: (el as HTMLInputElement).placeholder,
  }));
  catat("GS-E3 input tel placeholder", attrs.type === "tel" && /812/.test(attrs.placeholder), JSON.stringify(attrs));
  await cekGaya("GS-E3 input WA height 48px", wa, "height", "48px");
  await cekTeks("GS-E3 helper teks WA", page.locator("body"), /Dipakai untuk menerima pesanan/);
});

test("GS-E4 hanya kartu Jual Produk (Work Mode dipotong)", async () => {
  await buka("/onboarding-cepat");
  const mode = page.locator("[data-m1='mode-produk']");
  await cekAda("GS-E4 kartu Jual Produk ada", mode, 1);
  await cekTeks("GS-E4 teks Jual Produk", mode, /Jual Produk/);
  const bodyText = await page.locator("body").innerText();
  catat("GS-E4 absensi Jasa & Proyek", !/Jasa & Proyek/i.test(bodyText), "0 teks Jasa & Proyek");
  catat("GS-E4 absensi Keduanya", !/Keduanya/i.test(bodyText), "0 teks Keduanya");
  catat("GS-E4 absensi Layanan", !/Layanan/i.test(bodyText), "0 teks Layanan");
});

test("GS-E5 checkbox contoh order default false", async () => {
  await buka("/onboarding-cepat");
  const cek = page.locator("form input[type='checkbox']");
  await cekAda("GS-E5 checkbox ada", cek, 1);
  const checked = await cek.first().isChecked().catch(() => null);
  catat("GS-E5 default tidak dicentang", checked === false, `checked=${checked}`);
  await cekTeks("GS-E5 label contoh order", page.locator("body"), /Isi contoh order & produk awal/);
  await cekTeks("GS-E5 subteks bisa dihapus", page.locator("body"), /bisa dihapus/);
});

test("GS-E6 submit flow: create_business + store_profiles + trial_start + step + sample", async () => {
  panggilan.length = 0;
  sudahBuat = false;
  await buka("/onboarding-cepat");
  const input = page.locator("#biz-name");
  if ((await input.count()) === 0) {
    catat("GS-E6 form onboarding ada", false, "rute /onboarding-cepat belum ada di bundle");
    return;
  }
  await input.fill("Warung Uji M1x");
  await page.locator("#biz-wa").fill("0812-3456-7890");
  await page.locator("form input[type='checkbox']").check();
  const cta = page.locator("form button[type='submit']");
  await cekTeks("GS-E6 CTA submit", cta, /Buat Toko & Mulai Sekarang/);
  await cekGaya("GS-E6 CTA bg primary-container", cta, "backgroundColor", "rgb(15, 118, 110)");
  await cta.click();
  await page.waitForTimeout(1800);

  const cb = panggilan.find((p) => p.path === "rpc/create_business");
  catat(
    "GS-E6 create_business dipanggil payload benar",
    !!cb &&
      JSON.stringify(cb.body) ===
        JSON.stringify({ p_nama: "Warung Uji M1x", p_jenis: "lainnya", p_metode_bayar: "TRANSFER" }),
    JSON.stringify(cb?.body ?? null),
  );
  const sp = panggilan.find((p) => p.path === "store_profiles");
  const spStr = JSON.stringify(sp?.body ?? null);
  catat(
    "GS-E6 store_profiles body (nama/kontak/slug)",
    spStr.includes("Warung Uji M1x") && spStr.includes("6281234567890") && spStr.includes("warung-uji-m1x"),
    spStr.slice(0, 160),
  );
  catat("GS-E6 trial_start dipanggil", panggilan.some((p) => p.path === "rpc/trial_start"), `${panggilan.length} panggilan`);
  const step = panggilan.find((p) => p.path === "rpc/set_onboarding_step");
  catat(
    "GS-E6 set_onboarding_step(1) dipanggil",
    !!step && JSON.stringify(step.body) === JSON.stringify({ p_business_id: MOCK_BIZ, p_step: 1 }),
    JSON.stringify(step?.body ?? null),
  );
  catat("GS-E6 create_sample_order dipanggil (checkbox dicentang)", panggilan.some((p) => p.path === "rpc/create_sample_order"), "sample order");
  const path = new URL(page.url()).pathname;
  catat("GS-E6 selesai → kembali ke /", path === "/", `path=${path}`);
});

test("GS-E7 Lewati dulu → /onboarding (wizard lama)", async () => {
  await buka("/onboarding-cepat");
  const lewati = page.locator("a:has-text('Lewati dulu'), button:has-text('Lewati dulu')").first();
  const href = await lewati.getAttribute("href");
  if (await lewati.evaluate((el) => el.tagName.toLowerCase()) === "a") {
    catat("GS-E7 href Lewati dulu = /onboarding", href === "/onboarding", `href=${href}`);
    await lewati.click();
    await page.waitForTimeout(1000);
    catat("GS-E7 klik Lewati → /onboarding", new URL(page.url()).pathname === "/onboarding", new URL(page.url()).pathname);
  } else {
    await lewati.click();
    await page.waitForTimeout(1000);
    catat("GS-E7 klik Lewati → /onboarding", new URL(page.url()).pathname === "/onboarding", new URL(page.url()).pathname);
  }
});

async function cekRedirectOtp(
  nama: string,
  verify: { onboarding_selesai: boolean; onboarding_step: number },
  full: Array<Record<string, unknown>>,
  harap: string,
) {
  // Buka halaman publik dulu untuk set sessionStorage (pending email OTP) di origin yang sama.
  await page.goto(`${baseURL}/privasi?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.evaluate(() => sessionStorage.setItem("m1-otp-email", "smoke-m1@test.local"));
  bisnisVerify = [{ id: MOCK_BIZ, ...verify }];
  bisnisFull = full;
  sudahBuat = false;
  await page.goto(`${baseURL}/auth/verify?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(1200);
  const kotak = page.locator("[data-m1='otp-grid'] input");
  if ((await kotak.count()) !== 6) {
    catat(nama, false, `otp grid tidak ada (count=${await kotak.count()})`);
    return;
  }
  const kode = "482917";
  for (let i = 0; i < 6; i += 1) {
    await kotak.nth(i).fill(kode[i] ?? "");
  }
  await page.locator("form button[type='submit']").click();
  await page.waitForTimeout(1800);
  const path = new URL(page.url()).pathname;
  catat(nama, path === harap, `path=${path} harap=${harap}`);
}

test("GS-M1-12 redirect post-OTP: step 0 belum setup → /onboarding-cepat", async () => {
  await cekRedirectOtp(
    "GS-M1-12 step 0 → /onboarding-cepat",
    { onboarding_selesai: false, onboarding_step: 0 },
    [],
    "/onboarding-cepat",
  );
});

test("GS-M1-12 redirect post-OTP: legacy step 1/2 belum selesai → /onboarding", async () => {
  await cekRedirectOtp(
    "GS-M1-12 step 1 → /onboarding",
    { onboarding_selesai: false, onboarding_step: 1 },
    [],
    "/onboarding",
  );
});

test("GS-M1-12 redirect post-OTP: onboarding selesai → /", async () => {
  await cekRedirectOtp(
    "GS-M1-12 selesai → /",
    { onboarding_selesai: true, onboarding_step: 1 },
    [
      {
        id: MOCK_BIZ,
        nama: "Warung Uji M1x",
        jenis: "lainnya",
        metode_bayar: "TRANSFER",
        onboarding_selesai: true,
        onboarding_step: 1,
      },
    ],
    "/",
  );
});

test("GS-E8 empty state hero", async () => {
  await bukaBeranda([], []);
  const hero = page.locator("[data-m1='empty-hero']");
  await cekAda("GS-E8 hero ada", hero, 1);
  await cekGaya("GS-E8 hero bg primary-container", hero, "backgroundColor", "rgb(15, 118, 110)");
  await cekGaya("GS-E8 hero color on-primary", hero, "color", "rgb(255, 255, 255)");
  await cekTeks("GS-E8 badge 0/3 langkah", hero.locator("[data-m1='empty-step-badge']"), "0/3 Langkah");
  await cekTeks("GS-E8 h1 empty state", hero.locator("h1"), "Mulai Rapikan Order & Laba Hari Ini");
  await cekTeks("GS-E8 metrik nol", hero, /Order Aktif[\s\S]*Omzet[\s\S]*Laba Bersih/);
});

test("GS-E9 checklist progressive highlight", async () => {
  const PRODUK_ROW = {
    id: "55555555-5555-5555-5555-555555555555",
    nama: "Produk Uji",
    harga_jual: "10000",
    harga_promo: null,
    stok_min: 0,
    aktif: true,
    tampil_katalog: false,
    foto_paths: [],
    created_at: new Date().toISOString(),
    product_aliases: [],
  };
  await bukaBeranda([PRODUK_ROW], []);
  const list = page.locator("[data-m1='empty-checklist']");
  await cekAda("GS-E9 checklist ada", list, 1);
  await cekAda("GS-E9 3 langkah", list.locator("[data-m1='step']"), 3);
  await cekTeks("GS-E9 badge 1/3 langkah", page.locator("[data-m1='empty-step-badge']"), "1/3 Langkah");
  const step1 = list.locator("[data-m1='step']").nth(0);
  const step2 = list.locator("[data-m1='step']").nth(1);
  const st1 = await step1.getAttribute("data-status");
  const st2 = await step2.getAttribute("data-status");
  catat("GS-E9 step1 selesai", st1 === "selesai", `status=${st1}`);
  catat("GS-E9 step2 aktif", st2 === "aktif", `status=${st2}`);
  await cekGaya("GS-E9 step aktif bg primary-container", step2, "backgroundColor", "rgb(15, 118, 110)");
  await cekGaya("GS-E9 step aktif border primary", step2, "borderColor", "rgb(0, 92, 85)");
  const ceklis = step1.locator("[data-icon='check_circle']");
  await cekAda("GS-E9 ceklis hijau step selesai", ceklis, 1);
  await cekGaya("GS-E9 ceklis warna status-success", ceklis, "color", "rgb(21, 128, 61)");
  const judul1 = step1.locator("p").first();
  const deco = await gaya(judul1, "textDecoration");
  catat("GS-E9 judul selesai line-through", deco.includes("line-through"), `textDecoration=${deco}`);
  const listText = await list.innerText();
  catat("GS-E9 tanpa kata Layanan", !/Layanan/i.test(listText), "0 kata Layanan");
});

test("GS-E10 Muat Contoh Order → create_sample_order → hapus_sample_order", async () => {
  panggilan.length = 0;
  await bukaBeranda([], []);
  const btn = page.locator("[data-m1='muat-contoh']");
  await cekAda("GS-E10 tombol muat contoh ada", btn, 1);
  await cekTeks("GS-E10 teks tombol", btn, /Muat Contoh Order untuk Belajar/);
  await cekGaya("GS-E10 bg secondary-container", btn, "backgroundColor", "rgb(189, 236, 226)");
  await cekGaya("GS-E10 color primary", btn, "color", "rgb(0, 92, 85)");
  await cekAda("GS-E10 ikon auto_awesome", btn.locator("[data-icon='auto_awesome']"), 1);
  await btn.click();
  await page.waitForTimeout(1600);
  catat(
    "GS-E10 create_sample_order dipanggil",
    panggilan.some((p) => p.path === "rpc/create_sample_order"),
    `${panggilan.length} panggilan`,
  );
  await cekTeks("GS-E10 pesan sukses dimuat", page.locator("[role='status']"), /berhasil dimuat/);
  const hapus = page.locator("[data-m1='hapus-contoh']");
  await cekAda("GS-E10 tombol Hapus Contoh muncul", hapus, 1);
  await hapus.click();
  await page.waitForTimeout(1600);
  const h = panggilan.find((p) => p.path === "rpc/hapus_sample_order");
  catat(
    "GS-E10 hapus_sample_order dipanggil",
    !!h && JSON.stringify(h.body) === JSON.stringify({ p_order_id: SAMPLE_ROW.id }),
    JSON.stringify(h?.body ?? null),
  );
  await cekTeks("GS-E10 pesan sukses hapus", page.locator("[role='status']"), /dihapus/);
  await cekAda("GS-E10 tombol muat kembali muncul", page.locator("[data-m1='muat-contoh']"), 1);
});

test("GS-E11..E15 OTP polish kartu Promosi/Spam", async () => {
  await bukaOtp();
  const kartu = page.locator("[data-m1='otp-info-card']");
  await cekAda("GS-E11 kartu info OTP ada", kartu, 1);

  if ((await kartu.count()) === 0) return;

  // GS-E11 container: p-3 rounded-xl bg-background border border-border flex items-start gap-2
  await cekGaya("GS-E11 kartu radius 12px (rounded-xl)", kartu, "borderRadius", "12px");
  await cekGaya("GS-E11 kartu bg background", kartu, "backgroundColor", "rgb(247, 248, 250)");
  await cekGaya("GS-E11 kartu border", kartu, "borderTopColor", "rgb(230, 233, 237)");
  await cekGaya("GS-E11 kartu padding 12px (p-3)", kartu, "paddingTop", "12px");
  await cekGaya("GS-E11 kartu display flex", kartu, "display", "flex");
  const alignKartu = await gaya(kartu, "alignItems");
  catat(
    "GS-E11 kartu align-items flex-start",
    alignKartu === "flex-start" || alignKartu === "flow-start",
    `alignItems=${alignKartu}`,
  );
  await cekGaya("GS-E11 kartu gap 8px (gap-2)", kartu, "rowGap", "8px");

  // GS-E12 ikon Info Lucide data-icon="info" 16px primary
  const ikon = kartu.locator("[data-icon='info']");
  await cekAda("GS-E12 ikon info Lucide ada", ikon, 1);
  await cekGaya("GS-E12 ikon lebar 16px", ikon, "width", "16px");
  await cekGaya("GS-E12 ikon tinggi 16px", ikon, "height", "16px");
  await cekGaya("GS-E12 ikon color primary", ikon, "color", "rgb(0, 92, 85)");

  // GS-E13 teks 11px text-text-secondary + strong Promosi/Spam
  await cekGaya("GS-E13 teks font-size 11px", kartu, "fontSize", "11px");
  await cekGaya("GS-E13 teks color text-secondary #667085", kartu, "color", "rgb(102, 112, 133)");
  const teksKartu = (await kartu.innerText()).replace(/\s+/g, " ").trim();
  catat(
    "GS-E13 teks info lengkap",
    teksKartu ===
      "Jika belum terlihat di kotak masuk utama, cek folder Promosi atau Spam Anda.",
    teksKartu,
  );
  const strongs = await kartu.locator("strong").allTextContents();
  catat(
    "GS-E13 strong Promosi & Spam",
    JSON.stringify(strongs) === JSON.stringify(["Promosi", "Spam"]),
    JSON.stringify(strongs),
  );

  // GS-E14 posisi: di bawah OTP boxes, di atas tombol Kirim ulang
  const gridBox = await page.locator("[data-m1='otp-grid']").boundingBox();
  const kartuBox = await kartu.boundingBox();
  const resendBtn = page.locator("button:has-text('Kirim ulang')").first();
  const resendBox = await resendBtn.boundingBox();
  catat(
    "GS-E14 kartu di bawah OTP boxes",
    !!gridBox && !!kartuBox && kartuBox.y >= gridBox.y + gridBox.height - 2,
    `gridY=${gridBox?.y} cardY=${kartuBox?.y}`,
  );
  catat(
    "GS-E14 kartu di atas tombol Kirim ulang",
    !!kartuBox && !!resendBox && kartuBox.y + kartuBox.height <= resendBox.y + 2,
    `cardBottom=${kartuBox ? kartuBox.y + kartuBox.height : null} resendY=${resendBox?.y}`,
  );

  // GS-E15 border-t border-border memisahkan dari OTP boxes (parent wrapper)
  const pembungkus = kartu.locator("xpath=..");
  await cekGaya("GS-E15 border-top width 1px", pembungkus, "borderTopWidth", "1px");
  await cekGaya("GS-E15 border-top style solid", pembungkus, "borderTopStyle", "solid");
  await cekGaya("GS-E15 border-top color border", pembungkus, "borderTopColor", "rgb(230, 233, 237)");
});

test("Ringkasan", async () => {
  const gagal = hasil.filter((h) => !h.lulus);
  console.log(`M1 EXT SMOKE: ${hasil.length - gagal.length}/${hasil.length} lulus, ${gagal.length} FAIL`);
  if (gagal.length > 0) throw new Error(`M1 ext smoke FAIL: ${gagal.map((g) => g.nama).join(", ")}`);
});
