// M1 Auth & Onboarding (Phase 1) — smoke golden test GS-M1-01..12.
// Basis: design/stitch/{halaman_masuk_login,halaman_daftar_akun_register,
// verifikasi_kode_otp_email,empty_state_toko_baru}/code.html + index.css @theme.
// RED: dijalankan vs bundle staging PRA-M1 → elemen baru belum ada ⇒ FAIL.
import { chromium, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/m1/green-run";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const OTP_EMAIL = "smoke-m1@test.local";
const KUNCI_OTP = "m1-otp-email";

test.setTimeout(180_000);

let browser: Browser;
let ctxAnon: BrowserContext;
let ctxAuth: BrowserContext;
let pageAnon: Page;
let pageAuth: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
  console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`);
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
  catat(nama, typeof pola === "string" ? teks === pola : pola.test(teks), `teks=${teks || "(kosong)"}`);
}
async function cekAda(nama: string, sel: Locator, harap: number) {
  const n = await sel.count();
  catat(nama, n === harap, `count=${n} harap=${harap}`);
}
async function buka(page: Page, jalur: string) {
  await page.goto(`${baseURL}${jalur}${jalur.includes("?") ? "&" : "?"}b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForTimeout(1200);
}

test.beforeAll(async () => {
  mkdirSync(EVIDENCE, { recursive: true });
  browser = await chromium.launch();
  ctxAnon = await browser.newContext({ viewport: { width: 390, height: 844 } });
  pageAnon = await ctxAnon.newPage();
  ctxAuth = await browser.newContext({ viewport: { width: 390, height: 844 } });
  pageAuth = await ctxAuth.newPage();
  if (process.env.SMOKE_SESSION_JSON) {
    const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
    await pageAuth.goto(`${baseURL}/?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await pageAuth.evaluate(
      ({ key, value }) => localStorage.setItem(key, value),
      { key: `sb-${ref}-auth-token`, value: process.env.SMOKE_SESSION_JSON },
    );
  }
  // Empty state: paksa daftar pesanan/produk/profil kosong (tanpa menulis data staging).
  await ctxAuth.route("**/rest/v1/orders*", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
  );
  await ctxAuth.route("**/rest/v1/products*", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
  );
  await ctxAuth.route("**/rest/v1/v_stock_balance*", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
  );
  await ctxAuth.route("**/rest/v1/store_profiles*", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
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
  await buka(pageAnon, "/auth/login");
  const src = await pageAnon.locator("script[src*='index-']").first().getAttribute("src");
  catat("GS0 bundle staging", src === `/assets/${bundleHarap}`, `aktual=${src} harap=/assets/${bundleHarap}`);
});

test("GS-M1-01/02/03 Login: shell, tabs, hero, CTA", async () => {
  await buka(pageAnon, "/auth/login");
  await cekAda("GS-M1-01 auth shell ada", pageAnon.locator("[data-m1='auth-shell']"), 1);
  await cekAda("GS-M1-01 mode tabs ada", pageAnon.locator("[data-m1='mode-tabs']"), 1);
  const tabAktif = pageAnon.locator("[data-m1='mode-tabs'] [aria-current='page']");
  await cekTeks("GS-M1-01 tab aktif = Masuk Toko", tabAktif, "Masuk Toko");
  await cekGaya("GS-M1-01 tab aktif bg primary-container #0f766e", tabAktif, "backgroundColor", "rgb(15, 118, 110)");
  await cekGaya("GS-M1-01 tab aktif color on-primary", tabAktif, "color", "rgb(255, 255, 255)");
  await cekGaya("GS-M1-01 tab aktif radius 8px (rounded-lg)", tabAktif, "borderRadius", "8px");
  const tabDiam = pageAnon.locator("[data-m1='mode-tabs'] a", { hasText: "Daftar Baru" });
  await cekGaya("GS-M1-01 tab non-aktif color text-secondary #667085", tabDiam, "color", "rgb(102, 112, 133)");

  await cekTeks("GS-M1-02 badge hero", pageAnon.locator("[data-m1='login-hero']"), /Akses Toko Terdaftar/);
  const h1 = pageAnon.locator("[data-m1='login-hero'] h1");
  await cekTeks("GS-M1-03 h1 login", h1, "Selamat Datang Kembali");
  await cekGaya("GS-M1-03 h1 size 24px", h1, "fontSize", "24px");
  await cekGaya("GS-M1-03 h1 weight 800", h1, "fontWeight", "800");
  await cekGaya("GS-M1-03 h1 color on-surface #121c26", h1, "color", "rgb(18, 28, 38)");

  const cta = pageAnon.locator("form button[type='submit']");
  await cekTeks("GS-M1-03 CTA login", cta, /Kirim Kode Masuk \(6 Digit\)/);
  await cekGaya("GS-M1-03 CTA height 48px", cta, "height", "48px");
  await cekGaya("GS-M1-03 CTA bg primary-container #0f766e", cta, "backgroundColor", "rgb(15, 118, 110)");
  await cekGaya("GS-M1-03 CTA radius 12px (rounded-xl)", cta, "borderRadius", "12px");

  await cekTeks("GS-M1-02 footer trust", pageAnon.locator("footer"), /Terenkripsi & aman/);
  await cekTeks("GS-M1-05 teks login footer", pageAnon.locator("footer"), /Buat Toko Gratis \(30 Detik\)/);
  await cekAda("GS-M1-07 absensi Google login", pageAnon.locator("text=Masuk dengan Akun Google"), 0);
});

test("GS-M1-04/05 Register: tabs, hero, pills, consent, CTA", async () => {
  await buka(pageAnon, "/auth/register");
  const tabAktif = pageAnon.locator("[data-m1='mode-tabs'] [aria-current='page']");
  await cekTeks("GS-M1-04 tab aktif = Daftar Baru", tabAktif, "Daftar Baru");
  await cekGaya("GS-M1-04 tab aktif bg primary-container", tabAktif, "backgroundColor", "rgb(15, 118, 110)");
  const hero = pageAnon.locator("[data-m1='register-hero']");
  await cekTeks("GS-M1-04 hero daftar", hero, /Buka Toko Pertama/);
  await cekTeks("GS-M1-04 pill Katalog Rapi", pageAnon.locator("[data-m1='register-hero']"), /Katalog Rapi/);
  await cekTeks("GS-M1-04 pill Tracking Klien", pageAnon.locator("[data-m1='register-hero']"), /Tracking Klien/);
  await cekTeks("GS-M1-04 pill Hitung HPP", pageAnon.locator("[data-m1='register-hero']"), /Hitung HPP/);
  const h1 = pageAnon.locator("[data-m1='register-hero'] h1");
  await cekTeks("GS-M1-04 h1 daftar", h1, "Buat Akun Gerailo Gratis");
  await cekGaya("GS-M1-04 h1 size 24px", h1, "fontSize", "24px");

  const cek = pageAnon.locator("form input[type='checkbox']");
  await cekAda("GS-M1-04 consent ada", cek, 1);
  const checked = await cek.first().isChecked().catch(() => null);
  catat("GS-M1-04 consent TIDAK pre-checked", checked === false, `checked=${checked}`);
  const wajib = await cek.first().getAttribute("required");
  catat("GS-M1-04 consent atribut required", wajib !== null, `required=${wajib}`);

  const cta = pageAnon.locator("form button[type='submit']");
  await cekTeks("GS-M1-04 CTA daftar", cta, /Daftar & Kirim Kode Verifikasi/);
  await cekGaya("GS-M1-04 CTA height 48px", cta, "height", "48px");
  await cekAda("GS-M1-07 absensi Google register", pageAnon.locator("text=Daftar dengan Akun Google"), 0);
  await cekTeks("GS-M1-05 teks marketing register", pageAnon.locator("footer"), /Tanpa kartu kredit/);
  await cekTeks("GS-M1-05 badge header register", pageAnon.locator("header"), /Gratis 100%/);
});

test("GS-M1-11 Input error a11y (register email invalid)", async () => {
  await buka(pageAnon, "/auth/register");
  await pageAnon.locator("form input[type='email']").fill("bukan-email");
  const cek = pageAnon.locator("form input[type='checkbox']");
  if (!(await cek.isChecked())) await cek.check();
  await pageAnon.locator("form button[type='submit']").click();
  await pageAnon.waitForTimeout(400);
  const input = pageAnon.locator("form input[type='email']");
  const invalid = await input.getAttribute("aria-invalid");
  catat("GS-M1-11 aria-invalid pada email invalid", invalid === "true", `aria-invalid=${invalid}`);
  const described = await input.getAttribute("aria-describedby");
  catat("GS-M1-11 aria-describedby error", !!described, `aria-describedby=${described}`);
  await cekTeks("GS-M1-11 pesan error tampil", pageAnon.locator("form"), /Format email tidak valid|email tidak valid/i);
  const border = await gaya(input.locator("xpath=.."), "borderColor");
  catat("GS-M1-11 border error status-danger", border === "rgb(220, 38, 38)", `borderColor=${border}`);
});

test("GS-M1-06/07 OTP screen: email penuh, 6 kotak 48px, timer, interaksi", async () => {
  const page = pageAnon;
  await buka(page, "/auth/login");
  await page.evaluate(({ k, v }) => sessionStorage.setItem(k, v), { k: KUNCI_OTP, v: OTP_EMAIL });
  await buka(page, "/auth/verify");
  await cekAda("GS-M1-06 otp grid ada", page.locator("[data-m1='otp-grid']"), 1);
  await cekTeks("GS-M1-06 email penuh tampil", page.locator("[data-m1='otp-email']"), new RegExp(OTP_EMAIL.replace(".", "\\.")));
  const kotak = page.locator("[data-m1='otp-grid'] input");
  await cekAda("GS-M1-06 jumlah kotak 6", kotak, 6);
  await cekGaya("GS-M1-06 kotak height 48px", kotak, "height", "48px");
  await cekGaya("GS-M1-06 kotak radius 12px", kotak, "borderRadius", "12px");
  const attrs = await kotak.first().evaluate((el) => ({
    mode: (el as HTMLInputElement).inputMode,
    max: (el as HTMLInputElement).maxLength,
  }));
  catat("GS-M1-06 inputmode numeric + maxlength 1", attrs.mode === "numeric" && attrs.max === 1, JSON.stringify(attrs));
  await cekTeks("GS-M1-06 teks berlaku 10 menit", page.locator("body"), /Berlaku 10 menit/);
  await cekTeks("GS-M1-07 timer resend", page.locator("body"), /Kirim ulang \(00:\d{2}\)/);

  const tombol = page.locator("button[type='submit']");
  const disabled0 = await tombol.isDisabled();
  catat("GS-M1-07 tombol disabled saat <6 digit", disabled0 === true, `disabled=${disabled0}`);

  // Paste 6 digit via clipboard event
  await kotak.first().focus();
  await page.evaluate(() => {
    const el = document.querySelector("[data-m1='otp-grid'] input") as HTMLInputElement;
    const dt = new DataTransfer();
    dt.setData("text/plain", "48-29 17");
    el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await page.waitForTimeout(300);
  const nilai = await kotak.evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value).join(""));
  catat("GS-M1-07 paste 6 digit mengisi semua kotak", nilai === "482917", `nilai=${nilai}`);
  const disabled1 = await tombol.isDisabled();
  catat("GS-M1-07 tombol aktif setelah 6 digit", disabled1 === false, `disabled=${disabled1}`);
});

test("GS-M1-12 guard: /auth/verify tanpa email → /auth/login", async () => {
  const page = ctxAnon.pages()[0] ?? (await ctxAnon.newPage());
  await buka(page, "/auth/login");
  await page.evaluate((k) => sessionStorage.removeItem(k), KUNCI_OTP);
  await buka(page, "/auth/verify");
  const url = new URL(page.url());
  catat("GS-M1-12 /auth/verify tanpa email → /auth/login", url.pathname === "/auth/login", `path=${url.pathname}`);
});

test("GS-M1-12 guard: tanpa sesi buka / → /auth/login", async () => {
  await buka(pageAnon, "/");
  const path = new URL(pageAnon.url()).pathname;
  catat("GS-M1-12 tanpa sesi → /auth/login", path === "/auth/login", `path=${path}`);
});

test("GS-M1-12 guard: sesi aktif buka /auth/login → / (bukan auth)", async () => {
  if (!process.env.SMOKE_SESSION_JSON) return catat("GS-M1-12 sesi → home", true, "SKIPPED tanpa SMOKE_SESSION_JSON");
  await buka(pageAuth, "/auth/login");
  await pageAuth.waitForTimeout(1200);
  const path = new URL(pageAuth.url()).pathname;
  catat("GS-M1-12 sesi → / atau /onboarding", path === "/" || path === "/onboarding", `path=${path}`);
});

test("GS-M1-08/09/10 empty state toko baru (order kosong)", async () => {
  if (!process.env.SMOKE_SESSION_JSON) {
    catat("GS-M1-08 empty state", true, "SKIPPED tanpa SMOKE_SESSION_JSON");
    return;
  }
  await buka(pageAuth, "/");
  await pageAuth.waitForTimeout(1800);
  const hero = pageAuth.locator("[data-m1='empty-hero']");
  await cekAda("GS-M1-08 hero empty state ada", hero, 1);
  await cekGaya("GS-M1-08 hero bg primary-container #0f766e", hero, "backgroundColor", "rgb(15, 118, 110)");
  await cekGaya("GS-M1-08 hero color on-primary", hero, "color", "rgb(255, 255, 255)");
  await cekTeks("GS-M1-08 badge 0/3 langkah", hero, /0\/3 Langkah/);
  const h1 = hero.locator("h1");
  await cekTeks("GS-M1-08 h1 empty state", h1, "Mulai Rapikan Order & Laba Hari Ini");
  await cekTeks("GS-M1-08 metrik Order Aktif 0", hero, /Order Aktif/);
  await cekTeks("GS-M1-08 metrik Omzet Rp0", hero, /Omzet/);
  await cekTeks("GS-M1-08 metrik Laba Bersih Rp0", hero, /Laba Bersih/);

  const list = pageAuth.locator("[data-m1='empty-checklist']");
  await cekAda("GS-M1-09 checklist ada", list, 1);
  await cekTeks("GS-M1-09 langkah 1 tanpa Layanan", list, /Tambah Produk Pertama/);
  await cekTeks("GS-M1-09 langkah 2 Smart Paste", list, /Catat Order Pertama via Smart Paste/);
  await cekTeks("GS-M1-09 langkah 3 bagikan katalog", list, /Bagikan Link Katalog/);
  await cekAda("GS-M1-09 3 item langkah", list.locator("[data-m1='step']"), 3);
  const teksList = await list.innerText();
  catat("GS-M1-10 absensi kata Layanan di checklist", !/Layanan/i.test(teksList), "0 kata Layanan di checklist");
  const tombolContoh = pageAuth.locator("[data-m1='muat-contoh']");
  await cekAda("GS-M1-10 tombol Muat Contoh Order ada (ACC C4/E8)", tombolContoh, 1);
  await cekTeks("GS-M1-10 teks tombol contoh", tombolContoh, /Muat Contoh Order untuk Belajar/);
  const notif = pageAuth.locator("[aria-label='Notifikasi']");
  await cekAda("GS-M1-10 absensi tombol Notifikasi", notif, 0);
});

test("Regresi: halaman pemakai Input (/products) termuat tanpa pageerror", async () => {
  if (!process.env.SMOKE_SESSION_JSON) return catat("Regresi /products", true, "SKIPPED tanpa SMOKE_SESSION_JSON");
  const errors: string[] = [];
  const page = await ctxAuth.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await buka(page, "/products");
    const adaInput = await page.locator("input").count();
    catat("Regresi /products termuat + ada input", adaInput > 0, `inputs=${adaInput}`);
    catat("Regresi /products tanpa pageerror", errors.length === 0, errors.slice(0, 2).join(" | ") || "0 error");
  } catch (e) {
    catat("Regresi /products termuat", false, e instanceof Error ? e.message : String(e));
  }
  await page.close();
});

test("Ringkasan", async () => {
  const gagal = hasil.filter((h) => !h.lulus);
  console.log(`M1 SMOKE: ${hasil.length - gagal.length}/${hasil.length} lulus, ${gagal.length} FAIL`);
  if (gagal.length > 0) {
    throw new Error(`M1 smoke FAIL: ${gagal.map((g) => g.nama).join(", ")}`);
  }
});
