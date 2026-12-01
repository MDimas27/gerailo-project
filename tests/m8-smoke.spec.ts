// Smoke HP M8 — perangkat e8c955c3 via CDP 9223 (WAJIB Android-Package, #46).
// Satu halaman, navigasi seller↔buyer: kartu halaman pembeli → identitas +
// rekening + salin + masking → status berubah di LINK YANG SAMA ≥4 tahap (RPC
// owner via REST, RLS aktif) → rotasi → link lama 404. Screenshot ke evidence.
// Secret: HANYA kredensial publik (VITE_*) dari env; JWT dari localStorage HP.
// Nilai tidak pernah di-print (incl. token).
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const cdpURL = process.env.CDP_URL ?? "http://127.0.0.1:9223";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "index-BZCE2EPd.js";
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
      ...(body
        ? { Prefer: "resolution=merge-duplicates,return=representation" }
        : {}),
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
  // rest() melempar error bila HTTP tidak ok (mencakup kode RPC).
  return await rest("POST", `rpc/${nama}`, jwt, params);
}

async function bukaBuyer(link: string) {
  // Setiap bukaan = navigasi penuh ke LINK YANG SAMA (aturan M8).
  await page.goto(link, { waitUntil: "domcontentloaded", timeout: 60_000 });
}

test.beforeAll(async () => {
  if (process.env.SMOKE_DESKTOP) {
    browser = await chromium.launch();
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    await context.grantPermissions(["clipboard-write", "clipboard-read"], {
      origin: baseURL,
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

test("M8 smoke penuh: share → status di link sama → rotasi 404", async () => {
  // --- CEK0: staging live + bundle deploy-staging ter-load di HP ---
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

  // --- Ambil JWT owner dari runtime HP (RLS owner, tanpa service_role) ---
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

  // --- Data uji: usaha pertama milik owner ---
  const usaha = (await rest("GET", "businesses?select=id,nama&limit=1", jwt)) as {
    id: string;
    nama: string;
  }[];
  expect(usaha.length).toBeGreaterThan(0);
  const businessId = usaha[0]!.id;
  const namaToko = usaha[0]!.nama;
  bukti.push({ cek: "CEK0b", hasil: `usaha: ${usaha[0]!.nama}` });

  // Identitas toko + rekening (RLS owner, pola UI Task 5b)
  await rest("POST", "store_profiles?on_conflict=business_id", jwt, {
    business_id: businessId,
    nama_toko: namaToko,
    kontak: "0812-9999-8888",
    alamat_singkat: "Jl. Smoke 1",
  });
  const rekening = (await rest("GET", `bank_accounts?business_id=eq.${businessId}`, jwt)) as unknown[];
  if (rekening.length === 0) {
    await rest("POST", "bank_accounts", jwt, {
      business_id: businessId,
      bank: "BCA",
      nomor_rekening: "777888999",
      atas_nama: namaToko,
      aktif: true,
    });
  }

  // Produk (buat bila belum ada) + stok 10 untuk pengiriman
  const produkAda = (await rest(
    "GET",
    `products?business_id=eq.${businessId}&select=id,nama,harga_jual&nama=eq.Sosis Smoke M8`,
    jwt,
  )) as { id: string }[];
  let productId = produkAda[0]?.id ?? null;

  if (!productId) {
    const baru = (await rpc(
      "create_product",
      {
        p_business_id: businessId,
        p_nama: "Sosis Smoke M8",
        p_harga_jual: "75000",
        p_stok_min: "0",
        p_aliases: ["sosis smoke m8"],
        p_stok_awal: "10",
        p_harga_beli: "50000",
      },
      jwt,
    )) as string;
    productId = baru;
  }

  // Order baru: 2x75000 + ongkir 15000 = 165.000, DP 100.000 → sisa 65.000
  const orderId = (await rpc(
    "create_manual_order",
    {
      p_items: [{ product_id: productId, qty: 2, harga_satuan: "75000" }],
      p_ongkir: "15000",
      p_dp: "100000",
      p_nama: "Siti M8",
      p_telepon: "0813-1234-5678",
      p_alamat: "Jl. Smoke 1",
      p_catatan: null,
      p_metode_bayar: ["TRANSFER"],
      p_due_date: null,
    },
    jwt,
  )) as string;
  expect(orderId).toMatch(/^[\w-]{36}$/);
  tokenOrder.order_id = orderId;

  const orderInfo = (
    (await rest("GET", `orders?id=eq.${orderId}&select=nomor,share_token`, jwt)) as {
      nomor: string;
      share_token: string;
    }[]
  )[0]!;
  const linkBuyer = `${baseURL}/t/${orderInfo.share_token}`;
  tokenOrder.nomor = orderInfo.nomor;
  bukti.push({ cek: "CEK0c", hasil: `order ${orderInfo.nomor} dibuat` });

  // --- CEK1: kartu halaman pembeli di detail seller ---
  await page.goto(`${baseURL}/orders/${orderId}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByText("Halaman pembeli", { exact: true })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText("Rotasi/cabut link")).toBeVisible();
  await page.screenshot({ path: `${EVIDENCE}/cek1-seller-kartu.png` });
  bukti.push({ cek: "CEK1", hasil: "kartu Halaman pembeli + rotasi tampil" });

  // --- CEK2: halaman buyer — identitas, rekening, salin, masking ---
  await bukaBuyer(linkBuyer);
  await expect(page.getByText(namaToko, { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Menunggu pembayaran").first()).toBeVisible();
  await expect(page.getByText("777888999")).toBeVisible();
  await page.screenshot({ path: `${EVIDENCE}/cek2-buyer-menunggu.png` });

  const teksBuyer = await page.textContent("body");
  // Masking: nomor penuh TIDAK PERNAH tampil (telepon ter-masked tampil di
  // kartu pengiriman — kondisi 3 UI-UX §8.4).
  expect(teksBuyer).not.toContain("6281312345678");
  await page.getByText("Salin nomor").first().click();
  await expect(page.getByText("Tersalin ✓").first()).toBeVisible();
  bukti.push({
    cek: "CEK2",
    hasil: "identitas + rekening + salin + masking telepon 0813-****-5678",
  });

  // --- CEK3a: konfirmasi (DRAFT → DIKONFIRMASI) di link yang sama ---
  await rpc("confirm_order", { p_order_id: orderId }, jwt);
  await bukaBuyer(linkBuyer);
  await expect(page.getByText("Menunggu pembayaran").first()).toBeVisible({
    timeout: 20_000,
  });

  // --- CEK3b: DP 100.000 → Pembayaran dikonfirmasi + panel sisa ---
  await rpc(
    "record_payment",
    {
      p_order_id: orderId,
      p_jenis: "DP",
      p_jumlah: "100000",
      p_kanal: "MANUAL",
    },
    jwt,
  );
  await bukaBuyer(linkBuyer);
  await expect(page.getByText("Pembayaran dikonfirmasi").first()).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText("Menunggu pelunasan").first()).toBeVisible();
  // v3: halaman buyer menampilkan "Sisa Rp65.000" dan nominal di panel yang
  // sama → dua elemen; cukup salah satu terlihat (bukan duplikasi data).
  await expect(page.getByText("Rp65.000").first()).toBeVisible();
  await page.screenshot({ path: `${EVIDENCE}/cek3b-buyer-dp.png` });
  bukti.push({ cek: "CEK3b", hasil: "DP → chip terkonfirmasi + panel sisa 65.000" });

  // --- CEK3c: pelunasan → panel hilang ---
  await rpc(
    "record_payment",
    {
      p_order_id: orderId,
      p_jenis: "PELUNASAN",
      p_jumlah: "65000",
      p_kanal: "MANUAL",
    },
    jwt,
  );
  await bukaBuyer(linkBuyer);
  await expect(page.getByText("Menunggu pelunasan")).toHaveCount(0, {
    timeout: 20_000,
  });

  // --- CEK3d: mark_ready → Siap dikirim ---
  await rpc("mark_ready", { p_order_id: orderId }, jwt);
  await bukaBuyer(linkBuyer);
  await expect(page.getByText("Siap dikirim").first()).toBeVisible({
    timeout: 20_000,
  });

  // --- CEK3e: kirim + resi → Dalam pengiriman ---
  await rpc(
    "ship_order",
    {
      p_order_id: orderId,
      p_kurir_nama: "JNE",
      p_nomor_resi: "JP999888777",
      p_biaya_kurir: "0",
    },
    jwt,
  );
  await bukaBuyer(linkBuyer);
  await expect(page.getByText("Dalam pengiriman").first()).toBeVisible({
    timeout: 20_000,
  });
  // v3: resi muncul di baris kurir dan di tautan lacak → dua elemen.
  await expect(page.getByText("JP999888777").first()).toBeVisible();
  const teksKirim = await page.textContent("body");
  expect(teksKirim).toContain("0813-****-5678");
  expect(teksKirim).not.toContain("6281312345678");
  await page.screenshot({ path: `${EVIDENCE}/cek3e-buyer-kirim.png` });
  bukti.push({
    cek: "CEK3",
    hasil: "4+ tahap di LINK SAMA: menunggu → DP → siap → dikirim (resi tampil)",
  });

  // --- CEK3f: terima → SELESAI ---
  await rpc("receive_order", { p_order_id: orderId }, jwt);
  await bukaBuyer(linkBuyer);
  await expect(page.getByText("Terkirim · Pesanan selesai").first()).toBeVisible({
    timeout: 20_000,
  });

  // --- CEK4: rotasi → link lama 404 ---
  await rpc("rotate_share_token", { p_order_id: orderId }, jwt);
  await bukaBuyer(linkBuyer);
  await expect(
    page.getByText("Halaman transaksi tidak ditemukan").first(),
  ).toBeVisible({ timeout: 20_000 });
  await page.screenshot({ path: `${EVIDENCE}/cek4-buyer-rotasi-404.png` });
  bukti.push({ cek: "CEK4", hasil: "rotasi → link lama 404 di tab yang sama" });
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/retest-results.json`,
    JSON.stringify(
      {
        perangkat: "e8c955c3 (CDP 9223, Android-Package com.android.chrome)",
        staging: baseURL,
        bundle: bundleHarap,
        tanggal: new Date().toISOString(),
        order_uji: tokenOrder,
        catatan:
          "Order uji sengaja dipertahankan sebagai bukti (SELESAI); data uji = Warung Smoke M8 pada usaha owner HP; identitas toko + rekening di-setup via REST RLS-owner (pola UI Task 5b). Masking PII terverifikasi.",
        hasil: bukti,
      },
      null,
      2,
    ),
  );
  await page?.close();
  await browser?.close();
});
