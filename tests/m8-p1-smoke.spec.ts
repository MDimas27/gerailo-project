// Smoke HP M8 P1 — laporan pembayaran buyer (payment_reports).
// Alur: buyer lapor via FORM UI → kartu "Menunggu konfirmasi" + langkah 3 →
// NEGATIF: laporan TIDAK menulis payments/jurnal/status → seller putuskan →
// NEGATIF: resolve TIDAK menulis uang → seller catat uang via record_payment
// (satu-satunya jalur uang) → chip "Pembayaran dikonfirmasi". Screenshot evidence.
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
const tokenOrder: Record<string, string> = {};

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

async function rpc(nama: string, params: unknown, jwt: string) {
  return await rest("POST", `rpc/${nama}`, jwt, params);
}

test.beforeAll(async () => {
  if (process.env.SMOKE_DESKTOP) {
    browser = await chromium.launch();
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    page = await context.newPage();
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

test("M8 P1 smoke: lapor bayar → menunggu → seller putuskan → uang via record_payment", async () => {
  // --- CEK0: bundle terbaru ter-load di HP ---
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
  bukti.push({ cek: "CEK0", hasil: `${baseURL} live, bundle ${bundleHarap}` });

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
  const businessId = usaha[0]!.id;

  const produkAda = (await rest(
    "GET",
    `products?business_id=eq.${businessId}&select=id,nama&nama=eq.Sosis Smoke M8`,
    jwt,
  )) as { id: string }[];
  const productId = produkAda[0]!.id;

  // Order baru DRAFT (belum dikonfirmasi) — buyer tetap bisa lapor via token
  const orderId = (await rpc(
    "create_manual_order",
    {
      p_items: [{ product_id: productId, qty: 2, harga_satuan: "75000" }],
      p_ongkir: "15000",
      p_dp: "100000",
      p_nama: "Budi Lapor",
      p_telepon: "0815-7777-2222",
      p_alamat: null,
      p_catatan: null,
      p_metode_bayar: ["TRANSFER"],
      p_due_date: null,
    },
    jwt,
  )) as string;
  tokenOrder.order_id = orderId;

  const orderInfo = (
    (await rest("GET", `orders?id=eq.${orderId}&select=nomor,share_token`, jwt)) as {
      nomor: string;
      share_token: string;
    }[]
  )[0]!;
  tokenOrder.nomor = orderInfo.nomor;
  const linkBuyer = `${baseURL}/t/${orderInfo.share_token}`;
  bukti.push({ cek: "CEK0c", hasil: `order ${orderInfo.nomor} dibuat (DRAFT)` });

  // --- CEK1: buyer buka link → tombol satu-ketukan tampil ---
  await page.goto(linkBuyer, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByText("Sudah transfer?")).toBeVisible({
    timeout: 20_000,
  });
  await expect(
    page.getByRole("button", { name: "Saya sudah transfer" }),
  ).toBeVisible();

  // --- CEK2: satu ketukan → laporan DILAPORKAN + WhatsApp prefilled ---
  await page.route(/wa\.me|api\.whatsapp\.com/, (route) => route.abort());
  const waRequest = page.waitForRequest(/wa\.me|api\.whatsapp\.com/, {
    timeout: 20_000,
  });
  await page.getByRole("button", { name: "Saya sudah transfer" }).click();
  const reqWa = await waRequest;
  const teksWa = new URL(reqWa.url()).searchParams.get("text") ?? "";
  expect(teksWa).toContain(orderInfo.nomor);
  expect(teksWa).toContain("Rp165.000");
  await page.unroute(/wa\.me|api\.whatsapp\.com/);
  await page.goto(linkBuyer, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(
    page.getByText("Menunggu konfirmasi — toko memeriksa pembayaranmu"),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Menunggu konfirmasi").first()).toBeVisible();
  await page.screenshot({ path: `${EVIDENCE}/p1-cek2-buyer-menunggu.png` });
  bukti.push({
    cek: "CEK2",
    hasil: "lapor via UI → kartu Menunggu konfirmasi + langkah 3 timeline",
  });

  // --- CEK3 NEGATIF: laporan TIDAK menulis uang/status ---
  const statusAwal = (await rest(
    "GET",
    `orders?id=eq.${orderId}&select=status`, jwt,
  )) as { status: string }[];
  const paymentsAwal = ((await rest(
    "GET",
    `payments?order_id=eq.${orderId}&select=id`,
    jwt,
  )) as unknown[]).length;
  const jurnalAwal = ((await rest(
    "GET",
    `journal_entries?order_id=eq.${orderId}&select=id`,
    jwt,
  )) as unknown[]).length;

  expect(paymentsAwal).toBe(0);
  expect(jurnalAwal).toBe(0);
  expect(statusAwal[0]!.status).toBe("DRAFT");
  bukti.push({ cek: "CEK3", hasil: "NEGATIF: payments 0, jurnal 0, status tetap DRAFT" });

  // --- CEK4: seller lihat kartu laporan → tandai terkonfirmasi ---
  await page.goto(`${baseURL}/orders/${orderId}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await expect(page.getByText("Laporan bayar dari pembeli (1)")).toBeVisible({
    timeout: 20_000,
  });
  await expect(
    page.getByText("Konfirmasi cepat dari halaman transaksi"),
  ).toBeVisible();
  await expect(page.getByText("Rp165.000").first()).toBeVisible();
  await page.screenshot({ path: `${EVIDENCE}/p1-cek4-seller-kartu.png` });
  await page.getByText("Tandai terkonfirmasi").click();
  await expect(
    page.getByText("Laporan ditandai terkonfirmasi", { exact: false }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Laporan bayar dari pembeli (1)")).toHaveCount(0);
  bukti.push({ cek: "CEK4", hasil: "seller tandai terkonfirmasi → kartu hilang" });

  // --- CEK5 NEGATIF: resolve TIDAK menulis uang ---
  const paymentsSetelah = ((await rest(
    "GET",
    `payments?order_id=eq.${orderId}&select=id`,
    jwt,
  )) as unknown[]).length;

  expect(paymentsSetelah).toBe(0);
  bukti.push({ cek: "CEK5", hasil: "NEGATIF: resolve tidak menulis payments" });

  // --- CEK6: uang dicatat HANYA via record_payment (pola M4) ---
  // G8f-1 regresi menangkap test basi kontrak: guard DRAFT 0025 menolak
  // record_payment pada DRAFT — konfirmasi dulu (pola #105, m8-smoke:240).
  await rpc("confirm_order", { p_order_id: orderId }, jwt);
  await rpc(
    "record_payment",
    {
      p_order_id: orderId,
      p_jenis: "DP",
      p_jumlah: "165000",
      p_kanal: "MANUAL",
    },
    jwt,
  );
  const paymentsAkhir = ((await rest(
    "GET",
    `payments?order_id=eq.${orderId}&select=id`,
    jwt,
  )) as unknown[]).length;

  expect(paymentsAkhir).toBe(1);
  bukti.push({ cek: "CEK6", hasil: "uang dicatat via record_payment (1 payments)" });

  // --- CEK7: buyer page — chip Pembayaran dikonfirmasi; menunggu konfirmasi hilang ---
  await page.goto(linkBuyer, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(
    page.getByText("Pembayaran dikonfirmasi").first(),
  ).toBeVisible({ timeout: 20_000 });
  await expect(
    page.getByText("Menunggu konfirmasi — toko memeriksa pembayaranmu"),
  ).toHaveCount(0);
  await page.screenshot({ path: `${EVIDENCE}/p1-cek7-buyer-terkonfirmasi.png` });
  bukti.push({ cek: "CEK7", hasil: "buyer: chip terkonfirmasi, menunggu hilang" });

  // --- Rapikan: order uji dibatalkan (pra-kirim, DP direversi T11) ---
  await rpc("cancel_order", { p_order_id: orderId }, jwt);
  const statusAkhir = ((await rest(
    "GET",
    `orders?id=eq.${orderId}&select=status`,
    jwt,
  )) as { status: string }[])[0]!.status;

  expect(statusAkhir).toBe("BATAL");
  tokenOrder.status = statusAkhir;
  bukti.push({ cek: "CEK8", hasil: "order uji di-cancel (BATAL) — staging bersih" });
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/p1-retest-results.json`,
    JSON.stringify(
      {
        perangkat: "e8c955c3 (CDP 9223, Android-Package com.android.chrome)",
        lingkungan: baseURL,
        bundle: bundleHarap,
        tanggal: new Date().toISOString(),
        order_uji: tokenOrder,
        catatan:
          "Laporan pembayaran = jalur tulis publik satu-satunya; test negatif 2x (lapor & resolve) membuktikan TIDAK menulis payments/jurnal/orders.status; uang HANYA record_payment (pola M4).",
        hasil: bukti,
      },
      null,
      2,
    ),
  );
  await page?.close();
  await browser?.close();
});
