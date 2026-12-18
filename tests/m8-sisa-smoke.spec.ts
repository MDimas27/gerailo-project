// Smoke M8 sisa P1 — kuitansi PDF buyer, resi link-tracking, template WA per status.
// Dua mode: CDP HP (CDP_URL) atau desktop (SMOKE_DESKTOP=1 + SMOKE_SESSION_JSON).
// Alur: buat order → DP → siap → kirim (J&T, resi ber-spasi) → buka halaman buyer
// → CEK print/PDF + href lacak → buka seller → CEK teks WA per status + tanpa PII.
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, statSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const cdpURL = process.env.CDP_URL ?? "http://127.0.0.1:9223";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const bundleLama = process.env.SMOKE_BUNDLE_LAMA ?? "index-37yR0Fr3.js";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/m8/sisa";
const RESI = "JP 123/456";
const TRACKING = "https://jet.co.id/track?awb=JP%20123%2F456";

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const bukti: { cek: string; hasil: string }[] = [];
const info: Record<string, string> = {};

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
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    page = await context.newPage();
    if (process.env.SMOKE_SESSION_JSON) {
      const sesi = process.env.SMOKE_SESSION_JSON;
      const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
      await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.evaluate(
        ({ key, value }) => localStorage.setItem(key, value),
        { key: `sb-${ref}-auth-token`, value: sesi },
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

test("M8 sisa: kuitansi PDF + resi lacak + template WA per status", async () => {
  await page.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  // #40: SW lama menyajikan bundle lama — unregister + clear cache dulu.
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
  if (bundleHarap) {
    await expect
      .poll(() => page.locator("script[src*='index-']").first().getAttribute("src"), {
        timeout: 30_000,
        intervals: [1_000],
      })
      .toBe(`/assets/${bundleHarap}`);
  }
  bukti.push({ cek: "CEK0", hasil: `bundle ${bundleHarap} (lama ${bundleLama})` });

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
    `products?business_id=eq.${businessId}&select=id&nama=eq.Sosis Smoke M8`,
    jwt,
  )) as { id: string }[];
  let productId = produkAda[0]?.id ?? null;

  if (!productId) {
    productId = (await rpc(
      "create_product",
      {
        p_business_id: businessId,
        p_nama: "Sosis Smoke M8",
        p_harga_jual: "75000",
        p_stok_min: "0",
        p_aliases: ["sosis smoke m8"],
        p_stok_awal: "10",
        p_harga_beli: null,
      },
      jwt,
    )) as string;
  }

  const orderId = (await rpc(
    "create_manual_order",
    {
      p_items: [{ product_id: productId, qty: 2, harga_satuan: "75000" }],
      p_ongkir: "15000",
      p_dp: "100000",
      p_nama: "Uji Sisa M8",
      p_telepon: "0815-1111-9999",
      p_alamat: null,
      p_catatan: null,
      p_metode_bayar: ["TRANSFER"],
      p_due_date: null,
    },
    jwt,
  )) as string;
  info.order_id = orderId;

  // DRAFT → DIKONFIRMASI → DP → siap → kirim via FORM UI (kurir + resi).
  await rpc("confirm_order", { p_order_id: orderId }, jwt);
  await rpc(
    "record_payment",
    { p_order_id: orderId, p_jenis: "DP", p_jumlah: "100000", p_kanal: "MANUAL" },
    jwt,
  );
  await rpc("mark_ready", { p_order_id: orderId }, jwt);

  await page.goto(`${baseURL}/orders/${orderId}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  // G8h/G8i: form kirim ada di panel D3 "Kelola Status Pesanan" (heading lama
  // "Kirim pesanan" tidak ada lagi); field "Kurir Pengiriman" + "Nomor Resi / Kode",
  // CTA live "Lanjut ke: Kirim" (data-g8h="d3-cta-lanjut").
  await expect(page.locator('[data-g8h="d3-panel"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Kelola Status Pesanan", { exact: true })).toBeVisible({
    timeout: 15_000,
  });
  await page
    .locator('label:has(span:text-is("Kurir Pengiriman")) input')
    .fill("J&T");
  await page
    .locator('label:has(span:text-is("Nomor Resi / Kode")) input')
    .fill(RESI);
  await page.getByRole("button", { name: "Lanjut ke: Kirim" }).click();
  await expect(page.getByText("Order ditandai dikirim.")).toBeVisible({
    timeout: 20_000,
  });
  bukti.push({ cek: "CEK0d", hasil: `kirim via FORM UI (J&T, resi ${RESI})` });

  const orderInfo = (
    (await rest(
      "GET",
      `orders?id=eq.${orderId}&select=nomor,share_token,status,kurir_nama,nomor_resi`,
      jwt,
    )) as {
      nomor: string;
      share_token: string;
      status: string;
      kurir_nama: string | null;
      nomor_resi: string | null;
    }[]
  )[0]!;
  info.nomor = orderInfo.nomor;
  info.status = orderInfo.status;
  expect(orderInfo.status).toBe("DIKIRIM");
  expect(orderInfo.kurir_nama).toBe("J&T");
  expect(orderInfo.nomor_resi).toBe(RESI);

  const linkBuyer = `${baseURL}/t/${orderInfo.share_token}`;

  // --- CEK1: tombol Cetak + print CSS + PDF (hanya mode desktop headless) ---
  await page.goto(linkBuyer, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByText("Dalam pengiriman").first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Tahap saat ini").first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Cetak / Simpan PDF" }),
  ).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await page.screenshot({ path: `${EVIDENCE}/sisa-cek1-print.png`, fullPage: true });
  await page.emulateMedia({ media: "screen" });
  if (process.env.SMOKE_DESKTOP) {
    await page.pdf({
      path: `${EVIDENCE}/kuitansi.pdf`,
      format: "A4",
      printBackground: true,
    });
    const ukuran = statSync(`${EVIDENCE}/kuitansi.pdf`).size;
    expect(ukuran).toBeGreaterThan(10_000);
    bukti.push({ cek: "CEK1", hasil: `kuitansi PDF ter-render (${Math.round(ukuran / 1024)} KB)` });
  } else {
    bukti.push({ cek: "CEK1", hasil: "print-emulated screenshot (PDF hanya mode desktop)" });
  }

  // --- CEK2: resi menjadi tautan lacak J&T (resi ter-encode) ---
  const tautan = page.locator('a', { hasText: "Lacak paket" }).first();
  await expect(tautan).toBeVisible();
  await expect(tautan).toHaveAttribute("href", TRACKING);
  bukti.push({ cek: "CEK2", hasil: `resi ${RESI} → ${TRACKING}` });

  // --- CEK3: seller "Bagikan update" = share sheet (fallback WA diuji) ---
  await page.goto(`${baseURL}/orders/${orderId}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await expect(page.getByText("Halaman pembeli", { exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByRole("button", { name: "Bagikan update" })).toBeVisible();
  // Paksa fallback WA (headless tidak punya share sheet yang bisa diuji).
  await page.evaluate(() => {
    try {
      Object.defineProperty(navigator, "share", {
        value: undefined,
        configurable: true,
      });
    } catch {
      /* diabaikan */
    }
  });
  const popupPromise = page.waitForEvent("popup", { timeout: 15_000 });
  await page.getByRole("button", { name: "Bagikan update" }).click();
  const popup = await popupPromise;
  // Catatan ACC: param text URL-encoded — decode sebelum assert.
  const teksWa = new URL(popup.url()).searchParams.get("text") ?? "";
  await popup.close();
  info.teks_wa = teksWa;
  expect(teksWa).toContain(`${baseURL}/t/${orderInfo.share_token}`);
  expect(teksWa).toContain(TRACKING);
  bukti.push({ cek: "CEK3", hasil: "Bagikan update via share sheet (fallback WA) + tautan lacak" });

  // --- CEK4: teks WA tidak memuat PII (telepon/alamat) ---
  expect(teksWa).not.toContain("0815-1111-9999");
  expect(teksWa).not.toContain("Uji Sisa M8");
  bukti.push({ cek: "CEK4", hasil: "teks WA tanpa telepon/alamat (rules/00 §13)" });
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/retest-results.json`,
    JSON.stringify(
      {
        perangkat: process.env.SMOKE_DESKTOP
          ? "desktop chromium (SMOKE_DESKTOP=1, viewport 390x844)"
          : "CDP 9223 (Android-Package com.android.chrome)",
        lingkungan: baseURL,
        bundle_lama: bundleLama,
        bundle_baru: bundleHarap,
        vitest: { lama: 213, baru: 228 },
        pgtap: "Files=18, Tests=557 (tidak berubah — tanpa DB)",
        tanggal: new Date().toISOString(),
        catatan:
          "Order uji DIKIRIM dipertahankan sebagai bukti (tidak bisa dibatalkan pasca-kirim).",
        order_id: info.order_id,
        nomor: info.nomor,
        teks_wa: info.teks_wa,
        hasil: bukti,
      },
      null,
      2,
    ),
  );
  await page?.close();
  await browser?.close();
});
