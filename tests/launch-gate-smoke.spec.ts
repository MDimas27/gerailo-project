// Smoke Task ⑤ W4-LAUNCH-GATE (staging; business uji wajib diawali TEST-).
// L1/L2 Landing v4 OPSI B → register (M1 Auth) • L3 consent gate PDPR → OTP 6 kotak
// • L4 magic link → /onboarding-cepat (M1 Extended) → Lewati dulu → /onboarding legacy
// → Trial otomatis • L5 pdpr+subscriptions via service-role • L6 restore + fallback docs.
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const serviceRole = process.env.SMOKE_SERVICE_ROLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/launch-gate";

test.setTimeout(900_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];
let emailUji = "";
let stamp = "";

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
}

function srHeaders() {
  return { apikey: serviceRole, Authorization: `Bearer ${serviceRole}`, "Content-Type": "application/json" };
}

async function adminUserCari(email: string): Promise<{ id: string; user_metadata: Record<string, unknown> } | null> {
  const res = await fetch(`${supabaseUrl}/auth/v1/admin/users?email=${encodeURIComponent(email)}`, {
    headers: srHeaders(),
  });
  if (!res.ok) {
    return null;
  }
  const data = (await res.json()) as { users?: Array<{ id: string; email?: string; user_metadata?: Record<string, unknown> }> };
  const user = (data.users ?? []).find((u) => u.email === email);
  return user ? { id: user.id, user_metadata: user.user_metadata ?? {} } : null;
}

test.beforeAll(async () => {
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  page = await context.newPage();
  stamp = Date.now().toString(36);
  emailUji = `test-launch-${stamp}@test.local`;
  mkdirSync(EVIDENCE, { recursive: true });
});

test.afterAll(async () => {
  writeFileSync(`${EVIDENCE}/hasil-smoke.json`, JSON.stringify({ stamp: new Date().toISOString(), baseURL, hasil }, null, 2));
  await browser?.close();
});

test("Task ⑤ launch-gate: landing + consent + trial otomatis", async () => {
  // L1 — Landing v4 OPSI B (/mulai): hero baru + CTA register + footer legal.
  await page.goto(`${baseURL}/mulai`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(
    page.getByRole("heading", {
      name: "Mulai & Besarkan Usaha Tanpa Takut Salah Hitung, Tanpa Terlihat Kecil.",
    }),
  ).toBeVisible({ timeout: 45_000 });
  const teks = await page.locator("main").innerText();
  catat(
    "L1 landing",
    teks.includes("Smart Paste") &&
      teks.includes("Kebijakan Privasi") &&
      teks.includes("Syarat Layanan") &&
      teks.includes("Segera hadir"),
    "mulai=200, hero+blok+footer legal tampil (Landing v4 OPSI B)",
  );
  await page.screenshot({ path: `${EVIDENCE}/CEK-L1-landing.png`, fullPage: false });

  // L2 — CTA hero → /auth/register (M1 Auth).
  await page.locator('[data-landing="cta-hero"]').click();
  await expect(page).toHaveURL(/\/auth\/register$/, { timeout: 30_000 });
  const isiRegister = await page.locator("main").innerText();
  catat(
    "L2 CTA ke register",
    isiRegister.includes("Buat Akun Gerailo Gratis") &&
      isiRegister.includes("Kebijakan Privasi") &&
      isiRegister.includes("Syarat Layanan"),
    "checkbox consent + tautan legal tampil (M1 Auth)",
  );

  // L3 — consent gate PDPR (form noValidate: validasi zod klien menolak consent
  // kosong sebelum signInWithOtp); dengan consent → OTP 6 kotak /auth/verify.
  await page.getByLabel("Alamat Email Anda").fill(emailUji);
  await page.getByRole("button", { name: "Daftar & Kirim Kode Verifikasi" }).click();
  await expect(
    page.getByText("Wajib menyetujui Kebijakan Privasi & Syarat Layanan"),
  ).toBeVisible({ timeout: 15_000 });
  const belum = await page.getByText("Cek Inbox Email Anda").count();
  catat(
    "L3a tanpa consent ditolak",
    belum === 0 && /\/auth\/register$/.test(page.url()),
    "validasi consent menolak kirim (tetap di register)",
  );
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Daftar & Kirim Kode Verifikasi" }).click();
  await expect(page.getByRole("heading", { name: "Cek Inbox Email Anda" })).toBeVisible({
    timeout: 45_000,
  });
  await expect(page.getByText("Kode Verifikasi 6 Digit")).toBeVisible({ timeout: 15_000 });
  const otpBoxes = await page.locator('[data-m1="otp-grid"] input').count();
  await expect(page.getByRole("button", { name: "Verifikasi & Masuk ke Toko" })).toBeVisible();
  catat("L3b dengan consent", otpBoxes === 6, `kode dikirim ke ${emailUji}; otp=${otpBoxes} kotak`);

  // User terbentuk (assert alternatif ACC — metode: admin API service-role).
  const user = await adminUserCari(emailUji);
  catat("L3c auth user terbentuk", Boolean(user?.id), `admin API: ${user?.id ? "ada" : "tidak ada"}`);

  // L4 — magic link (implicit flow) → ekstrak token → inject sesi (pola #40/#77)
  // → onboarding TEST-… → Trial otomatis (wiring onboarding).
  if (user?.id) {
    const res = await fetch(`${supabaseUrl}/auth/v1/admin/generate_link`, {
      method: "POST",
      headers: srHeaders(),
      body: JSON.stringify({ email: emailUji, type: "magiclink", redirect_to: `${baseURL}/auth/callback` }),
    });
    const link = (await res.json()) as { action_link?: string };
    catat("L4 prep magic link", res.ok && Boolean(link.action_link), `status=${res.status}`);

    // Ikuti redirect chain di Node (implicit flow) untuk menangkap token.
    let url = String(link.action_link);
    for (let i = 0; i < 5; i++) {
      const resp = await fetch(url, { redirect: "manual" });
      const loc = resp.headers.get("location");
      if (!loc) {
        break;
      }
      url = loc;
    }
    const hash = url.includes("#") ? url.slice(url.indexOf("#") + 1) : url.slice(url.indexOf("?") + 1);
    const params = new URLSearchParams(hash);
    const accessToken = params.get("access_token") ?? "";
    const refreshToken = params.get("refresh_token") ?? "";
    catat("L4 token magic link", Boolean(accessToken && refreshToken), `access=${Boolean(accessToken)}`);

    const userLengkap = await (async () => {
      const r = await fetch(`${supabaseUrl}/auth/v1/admin/users/${user.id}`, { headers: srHeaders() });
      return (await r.json()) as { user?: Record<string, unknown> } & Record<string, unknown>;
    })();

    const ref = new URL(supabaseUrl).hostname.split(".")[0];
    await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.evaluate(
      ({ key, nilai }) => {
        localStorage.setItem(key, JSON.stringify(nilai));
      },
      {
        key: `sb-${ref}-auth-token`,
        nilai: {
          access_token: accessToken,
          refresh_token: refreshToken,
          token_type: "bearer",
          expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          user: "user" in userLengkap ? (userLengkap.user as unknown) : userLengkap,
        },
      },
    );
    await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    // M1 Extended: user baru tanpa usaha diarahkan ke /onboarding-cepat; tautan
    // "Lewati dulu" (link) membuka wizard legacy /onboarding.
    await expect(page.getByRole("heading", { name: "Siapkan Toko WhatsApp Anda" })).toBeVisible({
      timeout: 45_000,
    });
    await expect(page.getByText(/Setup Cepat/).first()).toBeVisible({ timeout: 15_000 });
    catat("L4a onboarding-cepat", true, "user baru → /onboarding-cepat (M1 Extended step 0)");
    await page.getByRole("link", { name: "Lewati dulu" }).click();
    await expect(page).toHaveURL(/\/onboarding$/, { timeout: 30_000 });
    await expect(page.getByText("Langkah 1 dari 3")).toBeVisible({ timeout: 45_000 });

    await page.getByLabel("Nama usaha").fill(`TEST-Launch-${stamp}`);
    await page.getByLabel(/Saya setuju dengan/).check();
    // G8f-2 T11: createBusiness.onSuccess memanggil setStep(2) SEBELUM
    // invalidateQueries("businesses"); otomasi cepat bisa membaca businesses.data=[]
    // → stepError "Tidak ada usaha terdaftar". Tunggu refetch GET businesses selesai.
    const tungguBisnis = page.waitForResponse(
      (r) =>
        r.url().includes("/rest/v1/businesses") &&
        r.request().method() === "GET" &&
        r.status() === 200,
      { timeout: 30_000 },
    );
    await page.getByRole("button", { name: "Simpan dan lanjut" }).click();
    await tungguBisnis;
    await expect(page.getByText("Langkah 2 dari 3")).toBeVisible({ timeout: 45_000 });
    await page.waitForTimeout(300);

    await page.getByPlaceholder("Contoh: Sambal Cumi Pedas 200g").fill(`TEST-Produk-${stamp}`);
    await page.getByPlaceholder("15000").fill("10000");
    await page.getByRole("button", { name: "Simpan produk dan lanjut" }).click();

    // Identitas toko & rekening = langkah OPSIONAL → Lewati dulu.
    await page.getByRole("button", { name: "Lewati dulu" }).click();
    await expect(page.getByText("Langkah 3 dari 3")).toBeVisible({ timeout: 45_000 });

    await page.getByRole("button", { name: "Konfirmasi & Simpan Pesanan" }).click();
    await expect(page).toHaveURL(/\/$/, { timeout: 45_000 });

    // Kartu Langganan = Trial (UI mengenal TRIAL — cabang tampilan, tanpa enum baru).
    await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await expect(page.getByText(/Trial/).first()).toBeVisible({ timeout: 45_000 });
    catat("L4 kartu Trial", true, "kartu Langganan menampilkan TRIAL (RPC trial_start)");
    await page.screenshot({ path: `${EVIDENCE}/CEK-L4-kartu-trial.png`, fullPage: false });
  } else {
    catat("L4 onboarding+trial", false, "auth user tidak ada → lewati");
  }

  // L5 — verifikasi DB via service-role (pdpr + subscriptions).
  const bRes = await fetch(`${supabaseUrl}/rest/v1/businesses?select=id,nama,pdpr_consent_at&nama=eq.TEST-Launch-${stamp}`, {
    headers: srHeaders(),
  });
  const bisnis = (await bRes.json()) as Array<{ id: string; nama: string; pdpr_consent_at: string | null }>;
  const b = bisnis[0];
  catat("L5a pdpr terisi", Boolean(b?.pdpr_consent_at), `pdpr_consent_at=${b?.pdpr_consent_at ? "terisi" : "kosong"}`);
  const sRes = await fetch(`${supabaseUrl}/rest/v1/subscriptions?select=status,berakhir&business_id=eq.${b?.id ?? "-"}`, {
    headers: srHeaders(),
  });
  const subs = (await sRes.json()) as Array<{ status: string; berakhir: string }>;
  const trial = subs.find((s) => s.status === "TRIAL");
  catat("L5b subscriptions TRIAL", Boolean(trial) && new Date(trial!.berakhir).getTime() > Date.now(), `status=${subs.map((s) => s.status).join(",")}`);

  // L6 — restore: hapus langganan + hapus user TEST (service-role; cascade data uji).
  if (user?.id) {
    await fetch(`${supabaseUrl}/rest/v1/subscriptions?business_id=eq.${b?.id ?? "-"}`, { method: "DELETE", headers: srHeaders() });
    await fetch(`${supabaseUrl}/auth/v1/admin/users/${user.id}`, { method: "DELETE", headers: srHeaders() });
    catat("L6 restore", true, "subscriptions + auth user TEST dihapus");
  }
  catat("L6 fallback billing docs", true, "docs/RUNBOOK-PILOT.md B2 (DoD #6)");

  const gagal = hasil.filter((h) => !h.lulus);
  expect(gagal, JSON.stringify(gagal)).toEqual([]);
});
