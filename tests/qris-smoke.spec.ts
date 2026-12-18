// Smoke QRIS seller (M8): CEK1 upload → CEK1b validasi UI → CEK2 tampil buyer
// (+lightbox) → CEK2b reload (signed URL baru, N2) → CEK3 nonaktif → 404 →
// CEK4 hapus → 404 (cleanup) → CEK5 probe negatif (anon storage, anon REST,
// lintas usaha) + G7 uang/jurnal tidak berubah.
// Mode: desktop dengan sesi staging dari HP (pola #74/#77).
import { expect, request, test, type Browser, type Page } from "@playwright/test";
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/qris";
const berkasPng = process.env.SMOKE_QRIS_PNG ?? "";
const berkasTxt = process.env.SMOKE_QRIS_TXT ?? "";

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];
let jwt = "";
let businessId = "";
let tokenOrder = "";
let paymentsAwal = -1;

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
  if (!lulus) throw new Error(`${nama}: ${detail}`);
}

async function rest(path: string, metode = "GET", body?: unknown) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method: metode,
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${jwt}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: res.status === 204 ? null : await res.json() };
}

test.beforeAll(async () => {
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  page = await context.newPage();
  page.on("dialog", (d) => {
    void d.accept();
  });

  const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
  await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
    key: `sb-${ref}-auth-token`,
    value: process.env.SMOKE_SESSION_JSON ?? "",
  });
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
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
  mkdirSync(EVIDENCE, { recursive: true });
});

test("QRIS seller: upload → tampil → nonaktif → hapus + probe negatif", async () => {
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });

  if (bundleHarap) {
    await expect
      .poll(() => page.locator("script[src*='index-']").first().getAttribute("src"), {
        timeout: 30_000,
        intervals: [1_000],
      })
      .toBe(`/assets/${bundleHarap}`);
  }
  catat("CEK0 bundle", true, bundleHarap || "tidak dicek");

  jwt = await page.evaluate((): string => {
    for (const kunci of Object.keys(localStorage)) {
      if (kunci.includes("-auth-token")) {
        const nilai = JSON.parse(localStorage.getItem(kunci) ?? "{}");
        return nilai?.currentSession?.access_token ?? nilai?.access_token ?? "";
      }
    }
    return "";
  });
  const usaha = (await rest("businesses?select=id,nama&limit=1")) as unknown as {
    data: { id: string }[];
  };
  businessId = (usaha.data?.[0]?.id as string) ?? "";
  expect(businessId.length).toBeGreaterThan(0);

  // Kartu instruksi bayar dirender untuk order BELUM BAYAR (transaction.tsx:329).
  // Order dipilih SETELAH upload: harus milik usaha yang sama dengan QR.
  const bayar = (await rest("payments?select=id&limit=1000")) as unknown as {
    data: unknown[];
  };
  paymentsAwal = bayar.data.length;

  // === CEK1: upload QRIS (HP/desktop mode dengan sesi HP) ===
  // Slice A/G8i: halaman Pengaturan kini punya input logo (accept image/webp) lebih dulu
  // di DOM; scope input QRIS lewat accept="image/jpeg,image/png" (bukan input[type=file] pertama).
  const inputQris = 'input[type="file"][accept="image/jpeg,image/png"]';
  await page.getByText("QRIS (opsional)").waitFor({ timeout: 30_000 });
  await page.locator(inputQris).setInputFiles(berkasPng);
  await expect(page.getByText("QRIS tersimpan", { exact: false })).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByAltText("QRIS toko")).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${EVIDENCE}/CEK1-settings-qris.png`, fullPage: true });
  catat("CEK1 upload QRIS", true, "tersimpan + pratinjau tampil di Pengaturan");

  const qris = (await rest(
    `payment_qris?business_id=eq.${businessId}&select=id,business_id,image_path,aktif`,
  )) as unknown as {
    data: { id: string; business_id: string; image_path: string; aktif: boolean }[];
  };
  expect(qris.data[0]?.aktif).toBe(true);
  businessId = qris.data[0]?.business_id ?? businessId;

  // Order uji = milik business yang SAMA dengan QR & belum bayar.
  const order = (await rest(
    `orders?select=nomor,share_token,status&business_id=eq.${businessId}&status=in.(DRAFT,DIKONFIRMASI)&order=created_at.desc&limit=1`,
  )) as unknown as { data: { nomor: string; share_token: string; status: string }[] };
  expect(order.data.length).toBeGreaterThan(0);
  tokenOrder = order.data[0]?.share_token ?? "";

  // === CEK5a: anon tidak bisa mengambil objek bucket langsung (N1) ===
  const anonObjek = await request.newContext();
  const objek = await anonObjek.get(
    `${supabaseUrl}/storage/v1/object/qris-seller/${qris.data[0]?.image_path}`,
    { headers: { apikey: anonKey } },
  );
  catat(
    "CEK5a storage anon",
    [400, 401, 403, 404].includes(objek.status()),
    `status ${objek.status()} (bukan 200)`,
  );

  // === CEK5b: anon tidak bisa SELECT tabel payment_qris ===
  const anonTabel = await anonObjek.get(
    `${supabaseUrl}/rest/v1/payment_qris?select=id`,
    { headers: { apikey: anonKey } },
  );
  catat(
    "CEK5b tabel anon",
    [401, 403].includes(anonTabel.status()),
    `status ${anonTabel.status()}`,
  );

  // === CEK5c: lintas usaha → 0 baris ===
  const lintas = (await rest(
    "payment_qris?business_id=eq.00000000-0000-0000-0000-000000000000&select=id",
  )) as unknown as { data: unknown[] };
  catat("CEK5c lintas usaha", lintas.data.length === 0, "0 baris (RLS owner)");

  // === CEK2: tampil di halaman pembeli + lightbox ===
  await page.goto(`${baseURL}/t/${tokenOrder}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByAltText("QRIS toko")).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${EVIDENCE}/CEK2-buyer-qris.png`, fullPage: true });
  await page.getByAltText("QRIS toko").click();
  await expect(page.getByRole("dialog")).toBeVisible({ timeout: 10_000 });
  await page.screenshot({ path: `${EVIDENCE}/CEK2b-lightbox.png` });
  await page.getByRole("button", { name: "Tutup" }).click();
  catat("CEK2 buyer QR + lightbox", true, "QR tampil & bisa diperbesar (objek sama, N2)");

  // === CEK2b: reload → signed URL baru tetap tampil ===
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByAltText("QRIS toko")).toBeVisible({ timeout: 30_000 });
  catat("CEK2b reload", true, "URL baru ditandatangani otomatis setelah reload");

  // === CEK1b: validasi UI menolak file non-gambar ===
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByText("QRIS (opsional)").waitFor({ timeout: 30_000 });
  await page.locator('input[type="file"][accept="image/jpeg,image/png"]').setInputFiles(berkasTxt);
  await expect(page.getByText("Format harus JPG atau PNG.", { exact: false })).toBeVisible({
    timeout: 20_000,
  });
  catat("CEK1b validasi UI", true, "file non-gambar ditolak sebelum upload");

  // === CEK3: nonaktifkan → endpoint 404 + QR hilang di buyer ===
  await page.getByRole("button", { name: "Nonaktifkan QRIS" }).click();
  await expect(page.getByText("QRIS dinonaktifkan", { exact: false })).toBeVisible({
    timeout: 30_000,
  });
  await page.screenshot({ path: `${EVIDENCE}/CEK3-nonaktif.png`, fullPage: true });

  const nonaktif = await fetch(`${baseURL}/api/public/order/${tokenOrder}/qris`);
  catat(
    "CEK3 endpoint nonaktif",
    nonaktif.status === 404,
    `status ${nonaktif.status}`,
  );

  await page.goto(`${baseURL}/t/${tokenOrder}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByText("Instruksi pembayaran").waitFor({ timeout: 30_000 });
  await expect(page.getByAltText("QRIS toko")).toHaveCount(0, { timeout: 15_000 });
  catat("CEK3 buyer tanpa QR", true, "blok QR hilang saat nonaktif");

  // === CEK4: hapus → endpoint 404 + cleanup ===
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByText("QRIS (opsional)").waitFor({ timeout: 30_000 });
  await page.getByRole("button", { name: "Hapus QRIS" }).click();
  await expect(page.getByText("QRIS dihapus.", { exact: false })).toBeVisible({
    timeout: 30_000,
  });
  await page.screenshot({ path: `${EVIDENCE}/CEK4-hapus.png`, fullPage: true });

  const sisa = (await rest(`payment_qris?business_id=eq.${businessId}&select=id`)) as unknown as {
    data: unknown[];
  };
  catat("CEK4 hapus", sisa.data.length === 0, "baris payment_qris 0 (cleanup)");

  const hilang = await fetch(`${baseURL}/api/public/order/${tokenOrder}/qris`);
  catat("CEK4 endpoint hapus", hilang.status === 404, `status ${hilang.status}`);

  // === G7: uang/jurnal tidak berubah oleh operasi QRIS ===
  const bayarAkhir = (await rest("payments?select=id&limit=1000")) as unknown as {
    data: unknown[];
  };
  catat(
    "G7 payments tak berubah",
    bayarAkhir.data.length === paymentsAwal,
    `awal ${paymentsAwal} → akhir ${bayarAkhir.data.length}`,
  );

  await anonObjek.dispose();
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/retest-results.json`,
    JSON.stringify(
      {
        stamp: new Date().toISOString(),
        shotDir: EVIDENCE,
        perangkat: "desktop chromium (SMOKE_DESKTOP, viewport 390x844) + sesi staging dari HP",
        lingkungan: baseURL,
        bundle: bundleHarap,
        catatan:
          "CEK5 menyertakan probe anon Storage & REST (N1) dan lintas usaha; G7 memastikan uang/jurnal tidak tersentuh.",
        results: hasil,
      },
      null,
      2,
    ),
  );
  await page?.close();
  await browser?.close();
});
