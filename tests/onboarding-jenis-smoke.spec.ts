// W4-0033 — smoke golden GS-F1..GS-F4: Onboarding Cepat 3 jenis usaha (Stitch).
// Fixture: design/stitch/onboarding_cepat_30_detik/code.html (default Keduanya = 'campur').
// RPC di-intercept (tidak menulis data staging); kebenaran DB diuji pgTAP 0033 (CI).
// Jalankan serial: --workers=1.
import { chromium, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { mkdirSync, appendFileSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/0033/smoke";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const MOCK_BIZ = "33333333-3333-3333-3333-333333333333";

test.setTimeout(180_000);

let browser: Browser;
let ctx: BrowserContext;
let page: Page;
let sudahBuat = false;
const panggilan: { path: string; method: string; body: unknown }[] = [];
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
  console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`);
  try {
    appendFileSync(`${EVIDENCE}/hasil-assertions.ndjson`, `${JSON.stringify({ nama, lulus, detail })}\n`, "utf8");
  } catch {
    // direktori belum ada
  }
}

async function cekAda(nama: string, sel: Locator, harap: number) {
  const n = await sel.count();
  catat(nama, n === harap, `count=${n} harap=${harap}`);
}

async function cekTeks(nama: string, sel: Locator, pola: RegExp | string) {
  if ((await sel.count()) === 0) return catat(nama, false, `MISSING selector; harap teks ${pola}`);
  const teks = ((await sel.first().textContent()) ?? "").trim();
  catat(nama, typeof pola === "string" ? teks === pola : pola.test(teks), `teks=${teks.slice(0, 80) || "(kosong)"}`);
}

async function gaya(sel: Locator, prop: string): Promise<string> {
  const kebab = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  return sel.evaluate((el, p) => getComputedStyle(el as Element).getPropertyValue(p).trim(), kebab);
}

async function buka(jalur: string) {
  sudahBuat = false;
  panggilan.length = 0;
  await page.goto(`${baseURL}${jalur}${jalur.includes("?") ? "&" : "?"}b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForTimeout(1200);
}

test.beforeAll(async () => {
  mkdirSync(EVIDENCE, { recursive: true });
  writeFileSync(`${EVIDENCE}/hasil-assertions.ndjson`, "", "utf8");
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
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          sudahBuat
            ? [
                {
                  id: MOCK_BIZ,
                  nama: "Toko Uji 0033",
                  jenis: "campur",
                  metode_bayar: "TRANSFER",
                  onboarding_selesai: true,
                  onboarding_step: 1,
                },
              ]
            : [],
        ),
      });
    }
    if (path.startsWith("businesses") && method === "PATCH") {
      return route.fulfill({ status: 204, body: "" });
    }
    if (path.startsWith("rpc/create_business")) {
      panggilan.push({ path: "rpc/create_business", method, body });
      sudahBuat = true;
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(MOCK_BIZ) });
    }
    if (path.startsWith("rpc/trial_start")) {
      return route.fulfill({ status: 200, contentType: "application/json", body: "null" });
    }
    if (path.startsWith("rpc/set_onboarding_step")) {
      return route.fulfill({ status: 204, body: "" });
    }
    if (path.startsWith("rpc/create_sample_order")) {
      return route.fulfill({ status: 200, contentType: "application/json", body: "null" });
    }
    if (path.startsWith("store_profiles")) {
      if (method === "GET") {
        return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
      }
      return route.fulfill({ status: 201, contentType: "application/json", body: "[]" });
    }
    if (["products", "orders", "customers", "order_items", "payments", "payment_reports", "v_stock_balance"].includes(path) && method === "GET") {
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    }
    return route.continue();
  });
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

test("GS-F1 3 radio jenis tampil dengan label, ikon, badge Populer", async () => {
  await buka("/onboarding-cepat");
  const produkJenis = page.locator("[data-m1='mode-produk']");
  const jasa = page.locator("[data-m1='mode-jasa']");
  const campur = page.locator("[data-m1='mode-campur']");

  await cekAda("GS-F1 radio Jual Produk ada", produkJenis, 1);
  await cekAda("GS-F1 radio Jasa & Proyek ada", jasa, 1);
  await cekAda("GS-F1 radio Keduanya ada", campur, 1);
  await cekTeks("GS-F1 label Jual Produk", produkJenis, /Jual Produk/);
  await cekTeks("GS-F1 subteks Jual Produk", produkJenis, /Kuliner, fashion, hampers, stok & resi/);
  await cekTeks("GS-F1 label Jasa & Proyek", jasa, /Jasa & Proyek/);
  await cekTeks("GS-F1 subteks Jasa & Proyek", jasa, /Servis AC, bengkel, desain, kontraktor/);
  await cekTeks("GS-F1 label Keduanya (Produk + Jasa)", campur, /Keduanya \(Produk \+ Jasa\)/);
  await cekTeks("GS-F1 badge Populer", campur, /Populer/);
  await cekTeks("GS-F1 subteks Keduanya", campur, /Satu pintu untuk order barang & pengerjaan/);
  await cekAda("GS-F1 ikon shopping_bag", page.locator("[data-m1='mode-produk'] [data-icon='shopping_bag']"), 1);
  await cekAda("GS-F1 ikon engineering", page.locator("[data-m1='mode-jasa'] [data-icon='engineering']"), 1);
  await cekAda("GS-F1 ikon layers", page.locator("[data-m1='mode-campur'] [data-icon='layers']"), 1);
});

test("GS-F2 default Keduanya terpilih + klik radio mengubah state visual", async () => {
  await buka("/onboarding-cepat");
  const produkJenis = page.locator("[data-m1='mode-produk']");
  const jasa = page.locator("[data-m1='mode-jasa']");
  const campur = page.locator("[data-m1='mode-campur']");

  catat(
    "GS-F2 default Keduanya aria-checked=true",
    (await campur.getAttribute("aria-checked")) === "true",
    `aria-checked=${await campur.getAttribute("aria-checked")}`,
  );
  const kelasCampur = (await campur.getAttribute("class")) ?? "";
  catat(
    "GS-F2 default Keduanya border-2 border-primary-container bg-secondary-container/40",
    kelasCampur.includes("border-2") &&
      kelasCampur.includes("border-primary-container") &&
      kelasCampur.includes("bg-secondary-container/40"),
    kelasCampur.slice(0, 120),
  );
  catat(
    "GS-F2 default Keduanya border width 2px",
    (await gaya(campur, "borderTopWidth")) === "2px",
    `borderTopWidth=${await gaya(campur, "borderTopWidth")}`,
  );
  await cekAda("GS-F2 default check_circle hanya di Keduanya", page.locator("[role='radio'] [data-icon='check_circle']"), 1);
  await cekAda(
    "GS-F2 default check_circle di Keduanya",
    page.locator("[data-m1='mode-campur'] [data-icon='check_circle']"),
    1,
  );

  await jasa.click();
  catat(
    "GS-F2 klik Jasa & Proyek -> Jasa aktif",
    (await jasa.getAttribute("aria-checked")) === "true" &&
      (await campur.getAttribute("aria-checked")) === "false",
    `jasa=${await jasa.getAttribute("aria-checked")} campur=${await campur.getAttribute("aria-checked")}`,
  );
  catat(
    "GS-F2 klik Jasa & Proyek -> kelas terpilih pindah",
    ((await jasa.getAttribute("class")) ?? "").includes("border-2") &&
      ((await jasa.getAttribute("class")) ?? "").includes("bg-secondary-container/40") &&
      !((await campur.getAttribute("class")) ?? "").includes("border-2"),
    "border-2 pindah ke Jasa",
  );
  await cekAda("GS-F2 check_circle ikut pindah ke Jasa", page.locator("[data-m1='mode-jasa'] [data-icon='check_circle']"), 1);
  await cekAda("GS-F2 check_circle lepas dari Keduanya", page.locator("[data-m1='mode-campur'] [data-icon='check_circle']"), 0);

  await produkJenis.click();
  catat(
    "GS-F2 klik Jual Produk -> Produk aktif",
    (await produkJenis.getAttribute("aria-checked")) === "true" &&
      (await jasa.getAttribute("aria-checked")) === "false",
    `produk=${await produkJenis.getAttribute("aria-checked")}`,
  );

  await campur.click();
  catat(
    "GS-F2 klik Keduanya -> kembali aktif",
    (await campur.getAttribute("aria-checked")) === "true",
    `aria-checked=${await campur.getAttribute("aria-checked")}`,
  );
});

async function submitDenganJenis(nama: string, jenis: "produk" | "jasa" | "campur", klik: boolean) {
  await buka("/onboarding-cepat");
  if (klik) await page.locator(`[data-m1='mode-${jenis}']`).click();
  await page.locator("#biz-name").fill(nama);
  await page.locator("#biz-wa").fill("0812-3456-7890");
  await page.locator("form button[type='submit']").click();
  await page.waitForTimeout(1800);
  const cb = panggilan.find((p) => p.path === "rpc/create_business");
  catat(
    `GS-F3 submit ${jenis} -> p_jenis=${jenis}`,
    !!cb &&
      JSON.stringify(cb.body) ===
        JSON.stringify({ p_nama: nama, p_jenis: jenis, p_metode_bayar: "TRANSFER" }),
    JSON.stringify(cb?.body ?? null),
  );
  return cb?.body;
}

test("GS-F3 submit 3 pilihan mengirim p_jenis terpilih (default campur)", async () => {
  const bodyDefault = await submitDenganJenis("Toko Uji F3 Default", "campur", false);
  catat(
    "GS-F3 default submit -> kembali ke /",
    new URL(page.url()).pathname === "/",
    `path=${new URL(page.url()).pathname}`,
  );
  const bodyProduk = await submitDenganJenis("Toko Uji F3 Produk", "produk", true);
  const bodyJasa = await submitDenganJenis("Toko Uji F3 Jasa", "jasa", true);

  // GS-F4 — nilai p_jenis yang dikirim = nilai enum DB (penyimpanan DB diverifikasi pgTAP 0033 PT3/PT5/PT6).
  const nilai = [bodyDefault, bodyProduk, bodyJasa].map(
    (b) => (b as { p_jenis?: string } | null)?.p_jenis,
  );
  catat(
    "GS-F4 nilai p_jenis = enum DB (campur/produk/jasa; DB via pgTAP 0033 PT3/PT5/PT6)",
    JSON.stringify(nilai) === JSON.stringify(["campur", "produk", "jasa"]),
    JSON.stringify(nilai),
  );
});

test("Ringkasan", async () => {
  const gagal = hasil.filter((h) => !h.lulus);
  console.log(`ONBOARDING JENIS SMOKE: ${hasil.length - gagal.length}/${hasil.length} lulus, ${gagal.length} FAIL`);
  if (gagal.length > 0) throw new Error(`Onboarding jenis smoke FAIL: ${gagal.map((g) => g.nama).join(", ")}`);
});
