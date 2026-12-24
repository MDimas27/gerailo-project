// Track B-3 Partial - OPSI Custom smoke (OP-7..OP-9: 3 CEK, keputusan founder "DB+OTP saja")
// Menguji DB/REST JSONB + RPC admin (TANPA UI kuota/toggle/gating Mode Switcher).
// Env: PWA_BASE_URL, SMOKE_SUPABASE_URL, SMOKE_ANON_KEY, SMOKE_SERVICE_ROLE,
//      SMOKE_JWT_SECRET, SMOKE_EVIDENCE.
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { createHmac } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "http://127.0.0.1:5173";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "http://127.0.0.1:54321";
const anonKey =
  process.env.SMOKE_ANON_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0";
const serviceRole =
  process.env.SMOKE_SERVICE_ROLE ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";
const jwtSecret =
  process.env.SMOKE_JWT_SECRET ?? "super-secret-jwt-token-with-at-least-32-characters-long";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/opsi-custom/staging";

test.setTimeout(180_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
}

function jwtUser(sub: string): string {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const hdr = b64({ alg: "HS256", typ: "JWT" });
  const payload = b64({
    iss: "supabase-demo",
    sub,
    role: "authenticated",
    aud: "authenticated",
    exp: Math.floor(Date.now() / 1000) + 3600,
  });
  const sig = createHmac("sha256", jwtSecret).update(`${hdr}.${payload}`).digest("base64url");
  return `${hdr}.${payload}.${sig}`;
}

async function rest<T>(path: string, jwt: string, init: RequestInit = {}): Promise<{ status: number; body: T }> {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${jwt}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const teks = await res.text();
  let body: T;
  try {
    body = teks ? (JSON.parse(teks) as T) : ({} as T);
  } catch {
    body = { raw: teks } as unknown as T;
  }
  return { status: res.status, body };
}

test.beforeAll(async () => {
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  page = await context.newPage();
  mkdirSync(EVIDENCE, { recursive: true });
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/hasil-smoke.json`,
    JSON.stringify(
      { stamp: new Date().toISOString(), baseURL, supabaseUrl, hasil },
      null,
      2,
    ),
  );
  await browser?.close();
  const gagal = hasil.filter((h) => !h.lulus);
  expect(gagal, JSON.stringify(gagal)).toEqual([]);
});

test("OPSI Custom: DB/REST JSONB + RPC admin (tanpa gating UI)", async () => {
  const suffix = `${Date.now()}`;
  const ownerId = `33333333-3333-4333-8333-${suffix.slice(0, 12).padStart(12, "0")}`;
  const adminId = `44444444-4444-4444-8444-${suffix.slice(0, 12).padStart(12, "0")}`;

  // Seed 2 user auth via Admin API service_role (hanya untuk fixture smoketest).
  const ownerEmail = `b3owner-${suffix}@gerailo.test`;
  const sandi = "B3Smoke!2026";
  for (const [id, email] of [
    [ownerId, ownerEmail],
    [adminId, `b3admin-${suffix}@gerailo.test`],
  ]) {
    const r = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
      method: "POST",
      headers: { apikey: serviceRole, Authorization: `Bearer ${serviceRole}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id, email, email_confirm: true, password: sandi }),
    });
    expect(r.status, `seed user ${email}: ${await r.text()}`).toBe(200);
  }
  const adminSeed = await rest("app_admins", serviceRole, {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ user_id: adminId }),
  });
  expect(adminSeed.status, `seed app_admins: ${JSON.stringify(adminSeed.body)}`).toBe(201);

  const ownerJwt = jwtUser(ownerId);
  const adminJwt = jwtUser(adminId);
  const made = await rest<string | { id: string }>("rpc/create_business", ownerJwt, {
    method: "POST",
    body: JSON.stringify({ p_nama: `B3 OPSI ${suffix}`, p_jenis: "campur" }),
  });
  expect(made.status, `create_business: ${JSON.stringify(made.body)}`).toBe(200);
  const businessId = typeof made.body === "string" ? made.body : made.body.id;

  // CEK1 - STARTER default: ai_quota_daily = 0, feature_flags 2 flag false.
  const awal = await rest<Array<{ ai_quota_daily: number; feature_flags: Record<string, boolean> }>>(
    `app_settings?business_id=eq.${businessId}&select=ai_quota_daily,feature_flags`,
    ownerJwt,
  );
  const cek1 =
    awal.status === 200 &&
    awal.body.length === 1 &&
    awal.body[0].ai_quota_daily === 0 &&
    awal.body[0].feature_flags?.work_mode_enabled === false &&
    awal.body[0].feature_flags?.advanced_reports === false;
  catat(
    "CEK1 STARTER default ai_quota_daily=0 + 2 flag false",
    cek1,
    `status=${awal.status} data=${JSON.stringify(awal.body[0] ?? null)}`,
  );
  expect(cek1, `CEK1 gagal: ${JSON.stringify(awal)}`).toBe(true);

  // CEK2 - admin RPC 6-arg: kuota AI > 0 + metadata terisi; non-admin ditolak 42501.
  const ditolak = await rest<{ message?: string }>("rpc/admin_aktifkan_langganan", ownerJwt, {
    method: "POST",
    body: JSON.stringify({
      p_business_id: businessId,
      p_status: "AKTIF",
      p_durasi_hari: 30,
      p_kuota_ai_daily: 25,
      p_feature_flags: { work_mode_enabled: true, advanced_reports: false },
    }),
  });
  const upgrade = await rest<{ metadata: Record<string, unknown> }>("rpc/admin_aktifkan_langganan", adminJwt, {
    method: "POST",
    body: JSON.stringify({
      p_business_id: businessId,
      p_status: "AKTIF",
      p_durasi_hari: 30,
      p_catatan: "smoke b3p",
      p_kuota_ai_daily: 25,
      p_feature_flags: { work_mode_enabled: true, advanced_reports: false },
    }),
  });
  const setelah = await rest<Array<{ ai_quota_daily: number; feature_flags: Record<string, boolean> }>>(
    `app_settings?business_id=eq.${businessId}&select=ai_quota_daily,feature_flags`,
    ownerJwt,
  );
  const meta = upgrade.body?.metadata ?? {};
  const cek2 =
    (ditolak.status === 403 || ditolak.status === 42501) &&
    upgrade.status === 200 &&
    meta.paket === "STARTER" &&
    meta.kuota_ai === 25 &&
    (meta.features as Record<string, boolean> | undefined)?.work_mode_enabled === true &&
    typeof meta.berakhir === "string" &&
    setelah.status === 200 &&
    setelah.body[0]?.ai_quota_daily === 25 &&
    setelah.body[0]?.feature_flags?.work_mode_enabled === true &&
    setelah.body[0]?.feature_flags?.advanced_reports === false;
  catat(
    "CEK2 admin RPC 6-arg -> metadata + app_settings (non-admin 42501)",
    cek2,
    `non-admin=${ditolak.status} admin=${upgrade.status} metadata=${JSON.stringify(meta)} app_settings=${JSON.stringify(setelah.body[0] ?? null)}`,
  );
  expect(cek2, `CEK2 gagal: ditolak=${JSON.stringify(ditolak)} upgrade=${JSON.stringify(upgrade)} setelah=${JSON.stringify(setelah)}`).toBe(true);

  // CEK3 - work_mode_enabled=false tidak meng-gate UI (keputusan "DB+OTP saja"):
  // /orders Mode Switcher tetap tampil, tidak ada UI kuota AI / toggle flag di /settings.
  const nonaktifkan = await rest("rpc/admin_aktifkan_langganan", adminJwt, {
    method: "POST",
    body: JSON.stringify({
      p_business_id: businessId,
      p_status: "AKTIF",
      p_durasi_hari: 1,
      p_kuota_ai_daily: 0,
      p_feature_flags: { work_mode_enabled: false, advanced_reports: false },
    }),
  });
  expect(nonaktifkan.status, `nonaktifkan flag: ${JSON.stringify(nonaktifkan.body)}`).toBe(200);
  // Sesi owner nyata supaya /orders tidak redirect ke /auth/login.
  const sesiRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: anonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email: ownerEmail, password: sandi }),
  });
  expect(sesiRes.status, `login owner: ${await sesiRes.clone().text()}`).toBe(200);
  const sesi = await sesiRes.json();
  const ref = new URL(supabaseUrl).hostname.split(".")[0];
  await page.goto(baseURL, { waitUntil: "domcontentloaded" });
  await page.evaluate(
    ({ key, value }) => localStorage.setItem(key, value),
    { key: `sb-${ref}-auth-token`, value: JSON.stringify(sesi) },
  );
  await page.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded" });
  const modeSwitcher = page.getByText(/Mode Pesanan|Work Mode|Pesanan Baru|Jasa & Proyek/i).first();
  await expect(modeSwitcher).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${EVIDENCE}/hp-orders-switcher.png`, fullPage: true });
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.screenshot({ path: `${EVIDENCE}/desktop-orders-switcher.png`, fullPage: true });
  const cek3 = page.url().includes("/orders") && (await modeSwitcher.isVisible());
  catat(
    "CEK3 flag work_mode_enabled=false tanpa gating UI",
    cek3,
    `url=${page.url().replace(baseURL, "")} switcher visible=${await modeSwitcher.isVisible()} (DB+OTP saja)`,
  );
  expect(cek3).toBe(true);
});
