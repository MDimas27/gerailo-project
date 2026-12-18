// F-DEV1 fix — GS-F0–GS-F4: query produkPiutang pada tab Piutang & UMP (/reports/daily).
// RED-first test-only: fixture Siti (docs/ACCOUNTING-RULES.md) via route intercept REST
// schema-akurat (order_items tidak punya nama_produk/subtotal). Mock meniru PostgREST:
// select invalid -> HTTP 400 42703; select valid -> 200 baris schema 0003.
// Jalankan vs bundle staging live (SMOKE_EXPECT_BUNDLE); nol tulis DB.
import { chromium, expect, test, type Browser, type Page, type Route } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL =
  process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/f-dev1-fix/red-run";
const NAMA_HASIL = process.env.SMOKE_EVIDENCE_FILE ?? "hasil-red.json";
const NAMA_SHOT = process.env.SMOKE_SHOT_NAME ?? "BEFORE-piutang-ump.png";

const BIZ = "11111111-1111-1111-1111-111111111111";
const ORDER_A = "22222222-2222-2222-2222-222222222222";
const ORDER_B = "33333333-3333-3333-3333-333333333333";
const PRODUCT_A = "66666666-6666-6666-6666-666666666666";
const PRODUCT_B = "77777777-7777-7777-7777-777777777777";

const nowIso = new Date().toISOString();

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,HEAD,OPTIONS",
  "access-control-allow-headers":
    "apikey,authorization,content-type,accept,accept-profile,content-profile,prefer,range,x-client-info",
  "access-control-expose-headers": "content-range",
};

const PNG_SINTETIS = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

type Hasil = { nama: string; lulus: boolean; detail: string };
const hasil: Hasil[] = [];
let browser: Browser;
let page: Page;
let consoleErrors: string[] = [];
let orderItems400: string[] = [];
let orderItemsRequests: { select: string; status: number }[] = [];

function catat(nama: string, lulus: boolean, detail: string): void {
  hasil.push({ nama, lulus, detail });
  console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`);
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function cek(nama: string, fn: () => Promise<string>): Promise<void> {
  try {
    const detail = await fn();
    catat(nama, true, detail);
  } catch (error) {
    catat(nama, false, `error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** Pecah token select PostgREST di level atas (abaikan koma dalam kurung). */
function tokenSelect(select: string): string[] {
  const tokens: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of select) {
    if (ch === "(") depth += 1;
    if (ch === ")") depth -= 1;
    if (ch === "," && depth === 0) {
      if (cur.trim() !== "") tokens.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim() !== "") tokens.push(cur.trim());
  return tokens;
}

/** Fixture order_items schema-akurat (0003): tanpa nama_produk/subtotal. */
function barisOrderItems(select: string, url: URL): Record<string, unknown>[] {
  const tokens = tokenSelect(select);
  const prodToken = tokens.find((t) => t.startsWith("products("));
  const inner = prodToken ? prodToken.slice("products(".length, -1) : "";
  const prodFields = inner.split(",").map((s) => s.trim());

  const semua = [
    {
      order_id: ORDER_A,
      product_id: PRODUCT_A,
      qty: 3,
      harga_satuan: "75000",
      nama: "Sambal Uji",
      foto_paths: ["siti/sambal-1.jpg"],
    },
    {
      order_id: ORDER_B,
      product_id: PRODUCT_B,
      qty: 1,
      harga_satuan: "100000",
      nama: "Produk Tanpa Foto",
      foto_paths: [],
    },
  ];
  const filter = url.searchParams.get("order_id") ?? "";
  const diminta = filter.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi) ?? [];
  const pilih = diminta.length > 0 ? semua.filter((r) => diminta.includes(r.order_id)) : semua;

  return pilih.map((row) => {
    const out: Record<string, unknown> = {};
    for (const token of tokens) {
      if (token === "*") {
        out.order_id = row.order_id;
        out.product_id = row.product_id;
        out.qty = row.qty;
        out.harga_satuan = row.harga_satuan;
        continue;
      }
      if (token === "order_id") out.order_id = row.order_id;
      if (token === "product_id") out.product_id = row.product_id;
      if (token === "qty") out.qty = row.qty;
      if (token === "harga_satuan") out.harga_satuan = row.harga_satuan;
      if (token.startsWith("orders")) out.orders = { business_id: BIZ };
    }
    if (prodToken) {
      const produk: Record<string, unknown> = {};
      if (prodFields.includes("nama")) produk.nama = row.nama;
      if (prodFields.includes("foto_paths")) produk.foto_paths = row.foto_paths;
      out.products = produk;
    }
    return out;
  });
}

function barisJson(table: string, url: URL): unknown[] {
  if (url.pathname.includes("/rest/v1/rpc/")) return [];
  if (table === "businesses") {
    return [
      {
        id: BIZ,
        nama: "Dapur Uji",
        jenis: "campur",
        metode_bayar: "TRANSFER",
        onboarding_selesai: true,
        onboarding_step: 2,
      },
    ];
  }
  if (table === "v_piutang_ump") {
    return [
      {
        business_id: BIZ,
        order_id: ORDER_A,
        nomor: "ORD-20261218-001",
        status: "DIKIRIM",
        created_at: nowIso,
        customer_nama: "Maya Uji",
        customer_telepon: "081200000001",
        total: "240000",
        piutang: "140000",
        uang_muka: "0",
      },
      {
        business_id: BIZ,
        order_id: ORDER_B,
        nomor: "ORD-20261218-002",
        status: "DIKONFIRMASI",
        created_at: nowIso,
        customer_nama: "Budi Uji",
        customer_telepon: "081200000002",
        total: "100000",
        piutang: "0",
        uang_muka: "100000",
      },
    ];
  }
  if (table === "orders") {
    const select = url.searchParams.get("select") ?? "";
    if (select.includes("due_date")) {
      return [
        { id: ORDER_A, due_date: null, metode_bayar: ["TRANSFER"] },
        { id: ORDER_B, due_date: null, metode_bayar: ["TRANSFER"] },
      ];
    }
    return [];
  }
  return [];
}

async function handleRest(route: Route): Promise<void> {
  const req = route.request();
  if (req.method() === "OPTIONS") {
    await route.fulfill({ status: 204, headers: CORS, body: "" });
    return;
  }
  const url = new URL(req.url());
  const table = url.pathname.split("/rest/v1/")[1]?.split("/")[0] ?? "";
  if (url.pathname.includes("/rest/v1/rpc/")) {
    await route.fulfill({
      status: 200,
      headers: CORS,
      contentType: "application/json",
      body: "[]",
    });
    return;
  }
  if (table === "order_items") {
    const select = url.searchParams.get("select") ?? "";
    const invalid = /(^|[,(])\s*(nama_produk|subtotal)\b/.test(select);
    if (invalid) {
      orderItems400.push(select);
      orderItemsRequests.push({ select, status: 400 });
      await route.fulfill({
        status: 400,
        headers: CORS,
        contentType: "application/json",
        body: JSON.stringify({
          code: "42703",
          message: "column order_items.nama_produk does not exist",
        }),
      });
      return;
    }
    const rows = barisOrderItems(select, url);
    orderItemsRequests.push({ select, status: 200 });
    await route.fulfill({
      status: 200,
      headers: CORS,
      contentType: "application/json",
      body: JSON.stringify(rows),
    });
    return;
  }
  const rows = barisJson(table, url);
  await route.fulfill({
    status: 200,
    headers: CORS,
    contentType: "application/json",
    body: JSON.stringify(rows),
  });
}

test.setTimeout(180_000);

test.beforeAll(async () => {
  mkdirSync(EVIDENCE, { recursive: true });
  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    serviceWorkers: "block",
  });
  if (process.env.SMOKE_SESSION_JSON) {
    const sesi = process.env.SMOKE_SESSION_JSON;
    const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
    const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
    await context.addInitScript(
      ({ key, value }) => localStorage.setItem(key, value),
      { key: `sb-${ref}-auth-token`, value: sesi },
    );
  }
  page = await context.newPage();
  await page.route("**/rest/v1/**", handleRest);
  await page.route("**/storage/v1/object/public/**", (route) =>
    route.fulfill({
      status: 200,
      headers: { ...CORS, "content-type": "image/png" },
      body: PNG_SINTETIS,
    }),
  );
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/${NAMA_HASIL}`,
    JSON.stringify(
      {
        stamp: new Date().toISOString(),
        shotDir: `${EVIDENCE}/`,
        bundleHarap,
        hasil,
      },
      null,
      2,
    ),
    "utf8",
  );
  await browser?.close();
});

test("F-DEV1 fix — GS-F0–GS-F4 query produkPiutang", async () => {
  // GS-F0 — bundle HARUS pra-fix (anti RED-overtake); dicek di halaman statis /mulai.
  await page.goto(`${baseURL}/mulai?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  const bundleAktual = await page
    .locator("script[src*='index-']")
    .first()
    .getAttribute("src");
  const bundleOk = bundleHarap !== "" && bundleAktual === `/assets/${bundleHarap}`;
  catat(
    "GS-F0 bundle pra-fix",
    bundleOk,
    `aktual=${bundleAktual} harap=/assets/${bundleHarap}`,
  );
  if (!bundleOk) {
    throw new Error(
      `RED-overtake: bundle bukan pra-fix (${bundleAktual} != ${bundleHarap})`,
    );
  }

  // Reset hitungan setelah GS-F0 (listener dipasang sebelum buka /reports/daily).
  consoleErrors = [];
  orderItems400 = [];
  orderItemsRequests = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("response", (res) => {
    if (res.status() === 400 && res.url().includes("/rest/v1/order_items")) {
      orderItems400.push(res.url());
    }
  });

  await page.goto(`${baseURL}/reports/daily?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  const chip = page.locator('[data-tab-chip="piutang-ump"]').first();
  await chip.waitFor({ state: "visible", timeout: 30_000 });
  await chip.click({ timeout: 15_000 });
  await page.locator("[data-piutang-item]").first().waitFor({
    state: "visible",
    timeout: 30_000,
  });
  // Beri waktu retry React Query / respons async settle (baseline 3x 400).
  await page.waitForTimeout(4500);
  await page
    .screenshot({ path: `${EVIDENCE}/${NAMA_SHOT}`, fullPage: true })
    .catch(() => undefined);

  // GS-F1 — tidak ada console error / HTTP 400 order_items.
  await cek("GS-F1 console/HTTP 400 = 0", async () => {
    const selects = orderItemsRequests.map((r) => `${r.status}:${r.select.slice(0, 120)}`).join(" ; ");
    assert(
      consoleErrors.length === 0,
      `consoleErrors=${consoleErrors.length}: ${consoleErrors.slice(0, 3).join(" | ").slice(0, 260)}`,
    );
    assert(orderItems400.length === 0, `orderItems400=${orderItems400.length}`);
    return `consoleErrors=0 orderItems400=0 requests=${orderItemsRequests.length} | ${selects}`;
  });

  const itemA = page
    .locator("[data-piutang-item]", { hasText: "ORD-20261218-001" })
    .first();
  await itemA.waitFor({ state: "visible", timeout: 15_000 });

  // GS-F2 — nama produk piutang tampil (bukan fallback Order #).
  await cek("GS-F2 produk piutang tampil", async () => {
    const strip = (
      await itemA.locator('[data-g8h="p3-strip"]').innerText({ timeout: 15_000 })
    )
      .replace(/\s+/g, " ")
      .trim();
    assert(strip.includes("Sambal Uji"), `strip="${strip.slice(0, 140)}"`);
    assert(!/Order #/.test(strip), `fallback Order # masih tampil: "${strip.slice(0, 140)}"`);
    return `strip="${strip.slice(0, 140)}"`;
  });

  // GS-F3 — subtotal = qty x harga_satuan via money.ts = 3 x 75000 = Rp225.000.
  await cek("GS-F3 subtotal Rp225.000 (money.ts BIGINT)", async () => {
    const total = (
      await itemA.locator('[data-g8h="p4-total"]').innerText({ timeout: 15_000 })
    ).trim();
    assert(
      total === "Rp225.000",
      `total="${total}" harap="Rp225.000" (75000 x 3 via money.ts)`,
    );
    return `total=${total} (75000 x 3 = 225000)`;
  });

  // GS-F4 — foto produk via join products(foto_paths) tampil; produk tanpa foto graceful.
  await cek("GS-F4 foto produk + null graceful", async () => {
    const img = itemA.locator('[data-g8h="p3-strip"] img');
    const jumlahImg = await img.count();
    assert(jumlahImg === 1, `img count=${jumlahImg} (harap 1 dari foto_paths[0])`);
    const src = (await img.first().getAttribute("src")) ?? "";
    assert(src.includes("siti/sambal-1.jpg"), `src="${src}"`);
    const natural = await img
      .first()
      .evaluate((el) => (el as HTMLImageElement).naturalWidth);
    assert(natural > 0, `naturalWidth=${natural}`);

    const itemB = page
      .locator("[data-piutang-item]", { hasText: "ORD-20261218-002" })
      .first();
    await itemB.waitFor({ state: "visible", timeout: 15_000 });
    const stripB = (
      await itemB.locator('[data-g8h="p3-strip"]').innerText({ timeout: 15_000 })
    )
      .replace(/\s+/g, " ")
      .trim();
    assert(stripB.includes("Produk Tanpa Foto"), `stripB="${stripB.slice(0, 120)}"`);
    const imgB = await itemB.locator('[data-g8h="p3-strip"] img').count();
    assert(imgB === 0, `produk tanpa foto harus tanpa img (count=${imgB})`);
    return `imgA=1 natural=${natural} src=${src} | B tanpa img=${imgB} stripB="${stripB.slice(0, 80)}"`;
  });

  const gagal = hasil.filter((row) => !row.lulus);
  expect(gagal, JSON.stringify(gagal)).toHaveLength(0);
});
