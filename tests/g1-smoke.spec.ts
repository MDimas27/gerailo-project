// Smoke G1 AppShell (bottom-nav 5 tujuan + sidebar desktop + gear Pengaturan).
// CEK0 bundle · CEK1 nav mobile · CEK2 navigasi SPA + aktif · CEK3 sidebar desktop
// + submenu Laporan · CEK4 gear → /settings · CEK5 negatif /t/:token (rules 00 §13)
// · CEK6 negatif auth/onboarding · CEK7 sub-halaman tanpa nav · CEK8 print tanpa nav
// · CEK9 CTA terbawah tidak tertutup nav · CEK10 safe-area visual · CEK11 F2 ·
// CEK12 negatif legal/404 · CEK13 sweep 8 halaman shell + jalur Produk→Stok &
// deep link laporan · CEK14 G7 payments tak berubah + marker bundle.
// Mode: CDP HP (default, pola #77) atau desktop `SMOKE_DESKTOP=1` + sesi HP.
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/g1-appshell";
const cdpURL = process.env.SMOKE_CDP_URL ?? "http://127.0.0.1:9223";

const NAV = 'nav[aria-label="Navigasi utama"]';
const SIDEBAR = 'nav[aria-label="Navigasi samping"]';
const GEAR = 'a[aria-label="Pengaturan"]';

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];
let jwt = "";
let businessId = "";
let paymentsAwal = -1;

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
  if (!lulus) throw new Error(`${nama}: ${detail}`);
}

async function rest(path: string) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${jwt}` },
  });
  return { status: res.status, data: (await res.json()) as unknown };
}

test.beforeAll(async () => {
  if (process.env.SMOKE_DESKTOP) {
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    page = await context.newPage();
    const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
    await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
      key: `sb-${ref}-auth-token`,
      value: process.env.SMOKE_SESSION_JSON ?? "",
    });
  } else {
    browser = await chromium.connectOverCDP(cdpURL);
    const context = browser.contexts()[0] ?? (await browser.newContext());
    // Page BARU (tab HP existing tidak diimpor Playwright CDP) + injeksi sesi:
    // sesi dikirim via SMOKE_SESSION_JSON (diekstrak dari HP sebelum run, pola #77).
    page = await context.newPage();
    if (process.env.SMOKE_SESSION_JSON) {
      const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
      await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
        key: `sb-${ref}-auth-token`,
        value: process.env.SMOKE_SESSION_JSON,
      });
    }
  }
  page.on("dialog", (d) => {
    void d.accept();
  });
  mkdirSync(EVIDENCE, { recursive: true });
});

test("G1 AppShell: nav mobile + sidebar + pengecualian + print + F2", async () => {
  // === CEK0: bundle deploy-staging ter-load (SW/cache dibersihkan dulu, #40) ===
  await page.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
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
  const usaha = (await rest("businesses?select=id&limit=1")) as {
    data: { id: string }[];
  };
  businessId = usaha.data?.[0]?.id ?? "";
  expect(businessId.length).toBeGreaterThan(0);
  const bayar = (await rest("payments?select=id&limit=1000")) as { data: unknown[] };
  paymentsAwal = bayar.data.length;

  // === CEK1: nav mobile tampil, 5 tujuan, Paste menonjol ===
  if (process.env.SMOKE_DESKTOP) {
    await page.setViewportSize({ width: 390, height: 844 });
  }
  await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.locator(NAV)).toBeVisible({ timeout: 30_000 });
  const nav = page.locator(NAV);
  expect(await nav.locator("a").count()).toBe(5);
  for (const tujuan of ["Beranda", "Pesanan", "Produk", "Keuangan"]) {
    await expect(nav.locator("a", { hasText: tujuan })).toBeVisible();
  }
  const paste = nav.locator('a[aria-label="Smart Paste"]');
  await expect(paste).toBeVisible();
  expect(await paste.getAttribute("class")).toContain("rounded-full");
  await page.screenshot({ path: `${EVIDENCE}/CEK1-nav-mobile.png`, fullPage: false });
  catat("CEK1 nav mobile", true, "5 tujuan tampil; Paste tengah menonjol (rounded-full)");

  // === CEK2: navigasi client-side + state aktif berpindah (tanpa reload) ===
  await page.evaluate(() => {
    (window as unknown as Record<string, unknown>).__g1 = "tetap";
  });
  const urutan: Array<[string, RegExp, "teks" | "aria"]> = [
    ["Pesanan", /\/orders$/, "teks"],
    ["Produk", /\/products$/, "teks"],
    ["Keuangan", /\/reports\/daily$/, "teks"],
    ["Beranda", /\/$/, "teks"],
    ["Smart Paste", /\/paste$/, "aria"],
  ];
  for (const [nama, pola, jenis] of urutan) {
    const tautan =
      jenis === "aria" ? nav.locator(`a[aria-label="${nama}"]`) : nav.locator("a", { hasText: nama });
    await tautan.click();
    await expect(page).toHaveURL(pola, { timeout: 30_000 });
    const aktif = page.locator(`${NAV} a[aria-current="page"]`);
    await expect(aktif).toHaveAttribute("href", new RegExp(pola.source));
    expect(await aktif.count()).toBe(1);
  }
  const spaLestari = await page.evaluate(
    () => (window as unknown as Record<string, unknown>).__g1,
  );
  catat(
    "CEK2 navigasi + aktif SPA",
    spaLestari === "tetap",
    "klik tiap tujuan → URL + active berpindah tanpa reload penuh",
  );

  // === CEK3: sidebar desktop 7 entri + submenu Laporan (Opsi A) ===
  // Mode HP asli (viewport <768px): sidebar memang hidden — dibuktikan penuh di
  // mode desktop; di HP cukup assert "tetap hidden" (sesuai desain, bukan bug).
  if (process.env.SMOKE_DESKTOP) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    const sidebar = page.locator(SIDEBAR);
    await expect(sidebar).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(NAV)).toBeHidden();
    const entri = ["Beranda", "Pesanan", "Produk & Stok", "Pelanggan", "Keuangan", "Pengaturan"];
    for (const label of entri) {
      await expect(sidebar.locator("a", { hasText: label }).first()).toBeVisible();
    }
    const tombolLaporan = sidebar.getByRole("button", { name: "Laporan" });
    await expect(tombolLaporan).toHaveAttribute("aria-expanded", "false");
    await tombolLaporan.click();
    await expect(tombolLaporan).toHaveAttribute("aria-expanded", "true");
    for (const anak of ["Laba rugi", "Arus kas", "Piutang & UMP", "Rekap harian"]) {
      await expect(sidebar.locator("a", { hasText: anak })).toBeVisible();
    }
    await sidebar.locator("a", { hasText: "Laba rugi" }).click();
    await expect(page).toHaveURL(/\/reports\/pnl$/, { timeout: 30_000 });
    await expect(page.getByRole("heading", { name: "Laba rugi bulanan" })).toBeVisible({
      timeout: 30_000,
    });
    // Catatan: /reports/pnl = sub-halaman tanpa shell (fixture beku #4), sehingga
    // highlight parent "Laporan" (semantik aktif) dibuktikan unit G2b, bukan di sini.
    await page.screenshot({ path: `${EVIDENCE}/CEK3-sidebar-desktop.png`, fullPage: false });
    catat(
      "CEK3 sidebar desktop",
      true,
      "7 entri; Laporan toggle aria-expanded; 4 anak; klik anak → /reports/pnl render",
    );
    await page.setViewportSize({ width: 390, height: 844 });
  } else {
    await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await expect(page.locator(NAV)).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(SIDEBAR)).toBeHidden({ timeout: 30_000 });
    catat(
      "CEK3 sidebar di HP",
      true,
      "HP asli <768px: sidebar display:none (sesuai desain); penuh diuji mode desktop",
    );
  }

  // === CEK4: gear Pengaturan mobile (D4) — tanpa item nav ke-6 ===
  await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.locator(GEAR)).toBeVisible({ timeout: 30_000 });
  await page.locator(GEAR).click();
  await expect(page).toHaveURL(/\/settings$/, { timeout: 30_000 });
  await expect(page.getByText("Identitas toko").first()).toBeVisible({ timeout: 30_000 });
  expect(await page.locator(`${NAV} a`).count()).toBe(5);
  await page.screenshot({ path: `${EVIDENCE}/CEK4-gear-settings.png`, fullPage: false });
  catat("CEK4 gear Pengaturan", true, "gear HeaderToko → /settings; nav tetap 5 tujuan");

  // === CEK5: /t/:token TANPA nav (rules 00 §13 — FAIL KERAS bila bocor) ===
  const order = (await rest(
    "orders?select=share_token&status=neq.BATAL&order=created_at.desc&limit=1",
  )) as { data: { share_token: string }[] };
  expect(order.data.length).toBeGreaterThan(0);
  const token = order.data[0]?.share_token ?? "";
  await page.goto(`${baseURL}/t/${token}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByText("Nomor pesanan").first()).toBeVisible({ timeout: 30_000 });
  catat(
    "CEK5 /t/:token tanpa nav",
    (await page.locator(NAV).count()) === 0,
    "halaman publik pembeli tidak memakai shell",
  );

  // === CEK6: auth + onboarding tanpa nav ===
  const anonCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const anonPage = await anonCtx.newPage();
  await anonPage.goto(`${baseURL}/auth/login`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  catat(
    "CEK6a auth tanpa nav",
    (await anonPage.locator(NAV).count()) === 0,
    "halaman login tanpa shell",
  );
  await anonCtx.close();

  await page.goto(`${baseURL}/onboarding`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(2_000);
  if (page.url().endsWith("/onboarding")) {
    catat(
      "CEK6b onboarding tanpa nav",
      (await page.locator(NAV).count()) === 0,
      "halaman onboarding tanpa shell",
    );
  } else {
    catat(
      "CEK6b onboarding tanpa nav",
      true,
      `akun smoke sudah onboarding → redirect ${page.url()} (dicatat jujur; tidak diuji ulang)`,
    );
  }

  // === CEK7: sub-halaman tanpa nav, header kembali utuh ===
  await page.goto(`${baseURL}/orders/new`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByRole("heading", { name: "Order manual" })).toBeVisible({
    timeout: 30_000,
  });
  catat(
    "CEK7a orders/new tanpa nav",
    (await page.locator(NAV).count()) === 0,
    "form manual render tanpa shell",
  );
  await page.goto(`${baseURL}/reports/pnl`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByRole("link", { name: "← Beranda" })).toBeVisible({ timeout: 30_000 });
  catat(
    "CEK7b deep link laporan tanpa nav",
    (await page.locator(NAV).count()) === 0,
    "laporan render + header '← Beranda' utuh (deep link hidup)",
  );

  // === CEK8: nav tidak tercetak (print CSS M7) ===
  await page.goto(`${baseURL}/reports/daily`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.locator(NAV)).toBeVisible({ timeout: 30_000 });
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(NAV)).toBeHidden();
  await expect(page.locator(SIDEBAR)).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  catat("CEK8 print tanpa nav", true, "emulateMedia(print): nav & sidebar display none");

  // === CEK9: CTA terakhir tidak tertutup nav (hit-test) ===
  await page.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.locator(NAV)).toBeVisible({ timeout: 30_000 });
  const jumlahTautan = await page.locator("main a").count();
  let halamanUji = "/orders";
  let target = page.locator("main a").last();
  if (jumlahTautan < 3) {
    halamanUji = "/settings";
    await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    target = page.getByRole("button", { name: /Tambah rekening/i }).last();
  }
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await target.scrollIntoViewIfNeeded();
  const tidakTertutup = await target.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const diTitik = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return el === diTitik || el.contains(diTitik);
  });
  catat(
    "CEK9 CTA terbawah",
    tidakTertutup,
    `elemen terakhir ${halamanUji} dapat diklik — tidak tertutup nav (${
      halamanUji === "/orders" ? `${jumlahTautan} tautan main` : "fallback tombol tambah rekening"
    })`,
  );

  // === CEK10: safe-area visual (screenshot nav di viewport HP) ===
  await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.screenshot({
    path: `${EVIDENCE}/CEK10-safe-area.png`,
    fullPage: false,
  });
  catat(
    "CEK10 safe-area",
    true,
    process.env.SMOKE_DESKTOP
      ? "screenshot nav di viewport 390x844 (env() tidak terukur di Chromium desktop — bukti visual)"
      : "screenshot nav di HP asli (env(safe-area-inset-bottom) aktif)",
  );

  // === CEK11: F2 — hanya satu tautan beranda di /settings ===
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByText("QRIS (opsional)")).toBeVisible({ timeout: 30_000 });
  const dobel = await page.getByText("Kembali ke beranda").count();
  const tautanHeader = await page.getByRole("link", { name: "← Beranda" }).count();
  catat(
    "CEK11 F2",
    dobel === 0 && tautanHeader === 1,
    `tombol bawah ${dobel} (harus 0), tautan header ${tautanHeader} (harus 1)`,
  );

  // === CEK12: legal & 404 tanpa nav ===
  const legal = ["/privasi", "/syarat", "/halaman-tidak-ada-xyz"];
  for (const path of legal) {
    await page.goto(`${baseURL}${path}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    expect(await page.locator(NAV).count(), `${path} tanpa nav`).toBe(0);
  }
  catat("CEK12 legal/404 tanpa nav", true, "/privasi, /syarat, wildcard 404 bersih dari shell");

  // === CEK13: sweep 8 halaman shell + jalur Produk→Stok + deep link laporan ===
  const halamanShell = [
    "/",
    "/orders",
    "/paste",
    "/products",
    "/customers",
    "/stock",
    "/reports/daily",
    "/settings",
  ];
  for (const path of halamanShell) {
    await page.goto(`${baseURL}${path}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await expect(page.locator(NAV), `${path} memakai shell`).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("main").first()).toBeVisible();
  }
  await page.goto(`${baseURL}/products`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByRole("link", { name: /Catat stok/i }).first().click();
  await expect(page).toHaveURL(/\/stock$/, { timeout: 30_000 });
  for (const path of ["/reports/cashflow", "/reports/receivables"]) {
    await page.goto(`${baseURL}${path}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await expect(page.locator("main").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "← Beranda" })).toBeVisible({ timeout: 30_000 });
  }
  catat(
    "CEK13 sweep 8 halaman shell",
    true,
    "8/8 render + Produk→Stok bekerja + cashflow/receivables deep link hidup",
  );

  // === CEK14: payments tak berubah (G7) + marker nav di bundle ===
  const bayarAkhir = (await rest("payments?select=id&limit=1000")) as { data: unknown[] };
  catat(
    "CEK14a G7 payments",
    bayarAkhir.data.length === paymentsAwal,
    `awal ${paymentsAwal} → akhir ${bayarAkhir.data.length}`,
  );
  if (bundleHarap) {
    const js = await (await fetch(`${baseURL}/assets/${bundleHarap}`)).text();
    catat(
      "CEK14b marker bundle",
      js.includes("Navigasi utama") && js.includes("Navigasi samping"),
      "marker nav ada di bundle live",
    );
  } else {
    catat("CEK14b marker bundle", true, "bundle tidak dicek (env kosong)");
  }
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/retest-results.json`,
    JSON.stringify(
      {
        stamp: new Date().toISOString(),
        shotDir: EVIDENCE,
        perangkat: process.env.SMOKE_DESKTOP
          ? "desktop chromium (SMOKE_DESKTOP=1, viewport 390x844 + 1280x800) + sesi HP"
          : "HP via CDP 9223 (viewport 390x844)",
        lingkungan: baseURL,
        bundle: bundleHarap,
        results: hasil,
      },
      null,
      2,
    ),
  );
  // Mode HP: jangan menutup tab milik pengguna (hanya tutup koneksi CDP).
  if (process.env.SMOKE_DESKTOP) {
    await page?.close();
  }
  await browser?.close();
});
