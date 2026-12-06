// Smoke Task ④ billing (W4-BILLING §3c) — guard admin + aktivasi manual + soft.
// Butuh SMOKE_SERVICE_ROLE (seed app_admins & restore baris langganan uji).
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const serviceRole = process.env.SMOKE_SERVICE_ROLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/billing";
const cdpURL = process.env.SMOKE_CDP_URL ?? "http://127.0.0.1:9223";

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];
let businessId = "";
let namaUsaha = "";
let sub = "";

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
}

function ambilSub(jwt: string): string {
  try {
    const payload = jwt.split(".")[1] ?? "";
    const json = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return String(json.sub ?? "");
  } catch {
    return "";
  }
}

async function rest(
  path: string,
  metode = "GET",
  body?: unknown,
  opts: { apikey?: string; bearer?: string } = {},
) {
  const apikey = opts.apikey ?? serviceRole;
  const bearer = opts.bearer ?? serviceRole;
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method: metode,
    headers: {
      apikey,
      Authorization: `Bearer ${bearer}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, data: res.status === 204 ? null : ((await res.json()) as unknown) };
}

test.beforeAll(async () => {
  if (process.env.SMOKE_DESKTOP || !process.env.SMOKE_CDP_URL) {
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    page = await context.newPage();
    const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
    if (process.env.SMOKE_SESSION_JSON) {
      await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
        key: `sb-${ref}-auth-token`,
        value: process.env.SMOKE_SESSION_JSON,
      });
    }
  } else {
    browser = await chromium.connectOverCDP(cdpURL);
    const context = browser.contexts()[0] ?? (await browser.newContext());
    page = await context.newPage();
  }
  mkdirSync(EVIDENCE, { recursive: true });
});

test.afterAll(async () => {
  // Restore: hapus baris langganan uji milik usaha ini (service_role).
  if (businessId) {
    await rest(`subscriptions?business_id=eq.${businessId}`, "DELETE");
  }
  writeFileSync(
    `${EVIDENCE}/hasil-smoke.json`,
    JSON.stringify({ stamp: new Date().toISOString(), baseURL, hasil }, null, 2),
  );
  await browser?.close();
});

test("Task ④ billing: guard admin + aktivasi manual + soft", async () => {
  const sesi = JSON.parse(process.env.SMOKE_SESSION_JSON ?? "{}");
  const jwt = (sesi.currentSession ?? sesi)?.access_token ?? "";
  sub = ambilSub(jwt);

  // Fixture: usaha milik sesi (JWT owner) + seed admin (idempoten).
  const bisnis = await rest("businesses?select=id,nama&limit=1", "GET", undefined, {
    apikey: anonKey,
    bearer: jwt,
  });
  const daftar = bisnis.data as Array<{ id: string; nama: string }>;
  businessId = daftar[0]?.id ?? "";
  namaUsaha = daftar[0]?.nama ?? "";
  const seed = await rest("app_admins", "POST", [{ user_id: sub }]);
  let seedBody = "";
  if (seed.status !== 201 && seed.status !== 409) {
    seedBody = JSON.stringify(seed.data).slice(0, 140);
  }
  catat("prep admin", seed.status === 201 || seed.status === 409, `seed sub=${sub.slice(0, 8)}… status=${seed.status} ${seedBody}`);

  // CEK1 — anon ditolak. Desktop: context anon → redirect login.
  // Mode CDP HP: Android tidak mendukung context baru → uji RPC anon via REST.
  if (process.env.SMOKE_DESKTOP || !process.env.SMOKE_CDP_URL) {
    const anon = await browser.newContext();
    const anonPage = await anon.newPage();
    await anonPage.goto(`${baseURL}/admin/billing`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await anonPage.waitForTimeout(1_500);
    const anonUrl = anonPage.url();
    catat("CEK1 anon ditolak", !anonUrl.includes("/admin/billing"), anonUrl.replace(baseURL, ""));
    await anon.close();
  } else {
    const anonRes = await fetch(`${supabaseUrl}/rest/v1/rpc/is_app_admin`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    catat("CEK1 anon ditolak (RPC)", anonRes.status >= 400, `status=${anonRes.status}`);
  }

  // CEK2 — admin melihat daftar pelanggan.
  await page.goto(`${baseURL}/admin/billing`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByRole("heading", { name: "Billing langganan" })).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText(namaUsaha).first()).toBeVisible({ timeout: 45_000 });
  catat("CEK2 admin daftar", true, `usaha tampil: ${namaUsaha}`);

  // CEK3 — aktivasi TRIAL 14 → badge Trial; owner melihat di Pengaturan.
  const kartu = page.locator(`[data-business-id="${businessId}"]`);
  await kartu.getByRole("button", { name: "Aktifkan / perpanjang" }).click();
  await expect(kartu.getByText(/Trial ·/)).toBeVisible({ timeout: 45_000 });
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(2_000);
  const isiSettings = await page.locator("main").innerText();
  catat("CEK3 aktivasi+soft", isiSettings.includes("Trial") && isiSettings.includes("fitur tetap bisa dipakai"), "status Trial tampil di Pengaturan");

  // CEK4 — restore menghapus langganan uji → "Belum aktif".
  await rest(`subscriptions?business_id=eq.${businessId}`, "DELETE");
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(2_000);
  const isiSetelah = await page.locator("main").innerText();
  catat("CEK4 restore", isiSetelah.includes("Belum aktif"), "status kembali Belum aktif");

  const gagal = hasil.filter((h) => !h.lulus);
  expect(gagal, JSON.stringify(gagal)).toEqual([]);
});
