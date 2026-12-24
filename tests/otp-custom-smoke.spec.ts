// Track B-3 Partial - OTP Custom smoke (OT-5..OT-8: 4 CEK)
// Menjalankan alur nyata: Supabase Auth -> email OTP 6 digit -> UI /auth/verify -> /onboarding-cepat.
// Env: PWA_BASE_URL, SMOKE_SUPABASE_URL, SMOKE_ANON_KEY, SMOKE_MAILPIT_URL, SMOKE_EVIDENCE.
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "http://127.0.0.1:5173";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "http://127.0.0.1:54321";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const mailpit = process.env.SMOKE_MAILPIT_URL ?? "http://127.0.0.1:54324";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/otp-custom/staging";

test.setTimeout(180_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
}

async function kirimOtp(email: string) {
  const res = await fetch(`${supabaseUrl}/auth/v1/otp`, {
    method: "POST",
    headers: { apikey: anonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email, create_user: true }),
  });
  expect(res.status, `OTP request status=${res.status}`).toBe(200);
}

async function bacaKodeOtp(email: string): Promise<{ subject: string; html: string; kode: string }> {
  for (let i = 0; i < 20; i += 1) {
    const daftar = (await (await fetch(`${mailpit}/api/v1/messages`)).json()) as {
      messages: Array<{ ID: string; To: Array<{ Address: string }> }>;
    };
    const msg = (daftar.messages ?? []).find((m) =>
      (m.To ?? []).some((t) => t.Address.toLowerCase() === email.toLowerCase()),
    );
    if (msg) {
      const detail = (await (await fetch(`${mailpit}/api/v1/message/${msg.ID}`)).json()) as {
        Subject: string;
        HTML: string;
        Text: string;
      };
      const html = detail.HTML ?? "";
      const teks = detail.Text ?? "";
      const m = html.replace(/<[^>]+>/g, "").match(/\b(\d{6})\b/) ?? teks.match(/\b(\d{6})\b/);
      return { subject: detail.Subject ?? "", html, kode: m?.[1] ?? "" };
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Email OTP tidak ditemukan di Mailpit untuk ${email}`);
}

test.beforeAll(async () => {
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  page = await context.newPage();
  mkdirSync(EVIDENCE, { recursive: true });
});

test.afterAll(async () => {
  const gagal = hasil.filter((h) => !h.lulus);
  writeFileSync(
    `${EVIDENCE}/hasil-smoke.json`,
    JSON.stringify({ stamp: new Date().toISOString(), baseURL, supabaseUrl, hasil }, null, 2),
  );
  await browser?.close();
  expect(gagal, JSON.stringify(gagal)).toEqual([]);
});

test("OTP Custom: 6 digit {{ .Token }} tanpa magic link", async () => {
  const email = `b3otp-${Date.now()}@gerailo.test`;

  // CEK1 - email OTP diterima dengan subjek "Kode Verifikasi Gerailo", isi kode 6 digit tanpa tautan.
  await kirimOtp(email);
  const pesan = await bacaKodeOtp(email);
  const cek1 =
    pesan.subject === "Kode Verifikasi Gerailo" &&
    /^\d{6}$/.test(pesan.kode) &&
    !pesan.html.toLowerCase().includes("http");
  catat(
    "CEK1 email OTP 6 digit",
    cek1,
    `subject="${pesan.subject}" kode=${"*".repeat(pesan.kode.length)} link=${pesan.html.toLowerCase().includes("http")}`,
  );
  expect(cek1, `CEK1 gagal: subject=${pesan.subject} html=${pesan.html}`).toBe(true);

  await page.goto(baseURL, { waitUntil: "domcontentloaded" });
  await page.evaluate((e) => sessionStorage.setItem("m1-otp-email", e), email);
  await page.goto(`${baseURL}/auth/verify`, { waitUntil: "domcontentloaded" });
  await expect(page.getByText("Kode Verifikasi 6 Digit")).toBeVisible({ timeout: 30_000 });
  const kotak = page.locator('input[inputmode="numeric"]');
  await expect(kotak).toHaveCount(6);
  await page.screenshot({ path: `${EVIDENCE}/hp-otp-verify.png`, fullPage: true });
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.screenshot({ path: `${EVIDENCE}/desktop-otp-verify.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });

  // CEK2 - input 6 digit benar -> verifikasi berhasil (sesi terbentuk, tanpa error).
  for (let i = 0; i < 6; i += 1) {
    await kotak.nth(i).fill(pesan.kode[i] ?? "");
  }
  await page.getByRole("button", { name: "Verifikasi & Masuk ke Toko" }).click();
  await page.waitForURL(/\/onboarding-cepat/, { timeout: 45_000 });
  const sesi = await page.evaluate(() => {
    const kunci = Object.keys(localStorage).find((k) => k.startsWith("sb-") && k.endsWith("-auth-token"));
    return kunci ? JSON.parse(localStorage.getItem(kunci) ?? "{}") : {};
  });
  const cek2 = Boolean(sesi?.currentSession?.access_token ?? sesi?.access_token);
  catat("CEK2 kode 6 digit valid -> sesi", cek2, "sesi access_token terbentuk; UI redirect langsung tanpa toast");
  expect(cek2).toBe(true);

  // CEK3 - redirect ke /onboarding-cepat (step 0).
  const cek3 = page.url().includes("/onboarding-cepat");
  catat("CEK3 redirect /onboarding-cepat", cek3, page.url().replace(baseURL, ""));
  expect(cek3).toBe(true);

  // CEK4 - kode salah -> error "Kode tidak valid", tetap di /auth/verify.
  await kirimOtp(email);
  const pesan2 = await bacaKodeOtp(email);
  const salah = pesan2.kode === "000000" ? "111111" : "000000";
  await page.goto(baseURL, { waitUntil: "domcontentloaded" });
  await page.evaluate((e) => sessionStorage.setItem("m1-otp-email", e), email);
  await page.goto(`${baseURL}/auth/verify`, { waitUntil: "domcontentloaded" });
  const kotakSalah = page.locator('input[inputmode="numeric"]');
  for (let i = 0; i < 6; i += 1) {
    await kotakSalah.nth(i).fill(salah[i] ?? "");
  }
  await page.getByRole("button", { name: "Verifikasi & Masuk ke Toko" }).click();
  await expect(page.getByText(/Kode tidak valid/)).toBeVisible({ timeout: 30_000 });
  const cek4 = page.url().includes("/auth/verify");
  catat("CEK4 kode salah ditolak", cek4, `error tampil, url=${page.url().replace(baseURL, "")}`);
  expect(cek4).toBe(true);
});
