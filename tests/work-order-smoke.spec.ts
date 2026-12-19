// Smoke Fase 7 Work Order (Jasa & Proyek) — staging, business uji TEST-UI-* baru.
// Golden WO-20 (UI Work Mode end-to-end) + WO-19 (Worker endpoint publik) +
// WO-17 (tombol WA 4 template di UI). Kontrak lengkap: plans/W4-WORK-ORDER.md.
//
// Data uji self-bootstrap via service role (auth admin) + RPC pengguna:
//   owner "Toko WO Smoke <stamp>" + teknisi "Budi Smoke" (business_members).
// Fixture Siti: total 500.000, DP 100.000, material 150.000, fee 100.000.
// Env: PWA_BASE_URL, SMOKE_SUPABASE_URL, SMOKE_ANON_KEY, SMOKE_SERVICE_ROLE,
//      SMOKE_EXPECT_BUNDLE, SMOKE_EVIDENCE (default docs/evidence/work-order-dev).
// Hasil: <SMOKE_EVIDENCE>/retest-results.json (stamp/shotDir/results[]) +
//        screenshot HP 390x844 & desktop 1366x900 di <SMOKE_EVIDENCE>/screenshots.
// PII/token: email & token penuh TIDAK dicetak ke log/evidence (prefix saja).
import { chromium, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import http from "node:http";
import https from "node:https";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** GET status via satu koneksi keep-alive (isolate Worker konsisten). */
function statusKeepAlive(urlStr: string, agent: http.Agent): Promise<number> {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const lib = u.protocol === "https:" ? https : http;
    const req = lib.request(
      u,
      { method: "GET", agent, headers: { Accept: "application/json" } },
      (res) => {
        res.resume();
        res.on("end", () => resolve(res.statusCode ?? 0));
      },
    );
    req.on("error", reject);
    req.end();
  });
}

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const serviceRole = process.env.SMOKE_SERVICE_ROLE ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/work-order-dev";
const SHOT_DIR = join(EVIDENCE, "screenshots");
const PASSWORD = "SmokeWorkOrder#2026";
const PNG_1X1 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

test.setTimeout(900_000);

type Sesi = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  expires_at: number;
  user: Record<string, unknown>;
};
type Akun = { id: string; email: string; sesi: Sesi };
type Hasil = { nama: string; lulus: boolean; detail: string };
type WoRow = { id: string; nomor: string; share_token: string; status: string };

const hasil: Hasil[] = [];
let browser: Browser;
let owner: Akun;
let teknisi: Akun;
let businessId = "";
let woSiti: WoRow | null = null;
let woId = "";
let nomorWo = "";
let shareToken = "";
let ownerPage: Page;
let ownerCtx: BrowserContext;
let techPage: Page;
let techCtx: BrowserContext;
let pubPage: Page;
let pubCtx: BrowserContext;
const errors: string[] = [];

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
}
function cek(nama: string, lulus: boolean, detail: string) {
  catat(nama, lulus, detail);
  if (!lulus) throw new Error(`${nama}: ${detail}`);
}

function srHeaders() {
  return {
    apikey: serviceRole,
    Authorization: `Bearer ${serviceRole}`,
    "Content-Type": "application/json",
  };
}

async function restUser(jwt: string, method: string, path: string, body?: unknown) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${jwt}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await res.text();
  if (!res.ok) {
    throw new Error(`REST ${method} ${path} -> ${res.status} ${teks.slice(0, 200)}`);
  }
  return teks ? (JSON.parse(teks) as unknown) : null;
}

async function rpc(jwt: string, nama: string, body: Record<string, unknown>) {
  return restUser(jwt, "POST", `rpc/${nama}`, body);
}

async function buatAkun(email: string): Promise<Akun> {
  const cr = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
    method: "POST",
    headers: srHeaders(),
    body: JSON.stringify({ email, password: PASSWORD, email_confirm: true }),
  });
  const dibuat = (await cr.json()) as { id?: string };
  if (!cr.ok || !dibuat.id) throw new Error(`create user gagal ${cr.status}`);

  const tok = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: anonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  const sesiMentah = (await tok.json()) as Record<string, unknown>;
  if (!tok.ok || !sesiMentah.access_token) throw new Error(`password grant gagal ${tok.status}`);

  return {
    id: dibuat.id,
    email,
    sesi: {
      access_token: String(sesiMentah.access_token),
      refresh_token: String(sesiMentah.refresh_token),
      token_type: String(sesiMentah.token_type ?? "bearer"),
      expires_in: Number(sesiMentah.expires_in ?? 3600),
      expires_at: Number(sesiMentah.expires_at ?? Math.floor(Date.now() / 1000) + 3600),
      user: (sesiMentah.user as Record<string, unknown>) ?? { id: dibuat.id, email },
    },
  };
}

async function pasangSesi(page: Page, sesi: Sesi) {
  const ref = new URL(supabaseUrl).hostname.split(".")[0];
  await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.evaluate(
    ({ key, nilai }) => localStorage.setItem(key, JSON.stringify(nilai)),
    { key: `sb-${ref}-auth-token`, nilai: sesi },
  );
}

async function bersihkanCache(page: Page) {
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
}

function pantau(page: Page, label: string) {
  page.on("pageerror", (e) => errors.push(`${label}:pageerror:${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`${label}:console:${m.text()}`);
  });
}

async function tampak(page: Page, testid: string, timeout = 20_000) {
  try {
    await page.locator(`[data-testid="${testid}"]`).first().waitFor({ state: "visible", timeout });
    return true;
  } catch {
    return false;
  }
}

async function foto(page: Page, nama: string) {
  mkdirSync(SHOT_DIR, { recursive: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: join(SHOT_DIR, `${nama}-hp.png`), fullPage: true });
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.screenshot({ path: join(SHOT_DIR, `${nama}-desktop.png`), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
}

/** Klik tombol WA → tangkap window.open (wa.me?text=...) → dekode teks template. */
async function teksWa(page: Page, testid: string): Promise<string> {
  await page.evaluate(() => {
    const w = window as unknown as { __woWaUrl?: string | null; open: (u: string) => null };
    w.__woWaUrl = null;
    w.open = (u: string) => {
      w.__woWaUrl = u;
      return null;
    };
  });
  await page.locator(`[data-testid="${testid}"]`).click();
  const url = await page.evaluate(() => {
    const w = window as unknown as { __woWaUrl?: string | null };
    return w.__woWaUrl ?? "";
  });
  if (!url) return "";
  return new URL(url).searchParams.get("text") ?? "";
}

test.beforeAll(async () => {
  if (!supabaseUrl || !anonKey || !serviceRole) {
    throw new Error("butuh SMOKE_SUPABASE_URL, SMOKE_ANON_KEY, SMOKE_SERVICE_ROLE");
  }
  const stamp = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
  mkdirSync(SHOT_DIR, { recursive: true });

  owner = await buatAkun(`wo-smoke-owner-${stamp}@test.local`);
  teknisi = await buatAkun(`wo-smoke-teknisi-${stamp}@test.local`);

  const biz = (await rpc(owner.sesi.access_token, "create_business", {
    p_nama: `Toko WO Smoke ${stamp}`,
    p_jenis: "jasa",
    p_metode_bayar: "TRANSFER",
  })) as unknown as string;
  businessId = typeof biz === "string" ? biz : String((biz as { id?: string })?.id ?? "");
  if (!businessId) throw new Error("create_business tidak mengembalikan business_id");

  await restUser(owner.sesi.access_token, "POST", "business_members", {
    business_id: businessId,
    user_id: teknisi.id,
    nama: "Budi Smoke",
    role: "technician",
    accepted_at: new Date().toISOString(),
  });

  // Work order kedua (tanpa teknisi) untuk guard RLS UI: teknisi TIDAK boleh melihatnya.
  await rpc(owner.sesi.access_token, "create_work_order", {
    p_business_id: businessId,
    p_title: "Servis Lain Smoke",
    p_description: null,
    p_location: null,
    p_pic_name: "Budi Lain",
    p_pic_phone: "081200000002",
    p_customer_id: null,
    p_target_date: null,
    p_target_time: null,
    p_estimated_total: "100000",
    p_material_cost: "0",
    p_technician_fee: "0",
    p_checklist: [],
  });

  browser = await chromium.launch();

  ownerCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  ownerPage = await ownerCtx.newPage();
  pantau(ownerPage, "owner");
  await pasangSesi(ownerPage, owner.sesi);
  await ownerPage.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await bersihkanCache(ownerPage);
  await ownerPage.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });

  techCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  techPage = await techCtx.newPage();
  pantau(techPage, "teknisi");
  await pasangSesi(techPage, teknisi.sesi);

  pubCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  pubPage = await pubCtx.newPage();
  pantau(pubPage, "publik");
});

test.afterAll(async () => {
  writeFileSync(
    join(EVIDENCE, "retest-results.json"),
    JSON.stringify({ stamp: new Date().toISOString().slice(11, 19).replace(/:/g, ""), shotDir: "screenshots", results: hasil }, null, 2),
  );
  await browser?.close();
});

test("WO: Work Mode owner + teknisi + pelacakan publik /t/wrk_ (CEK0-CEK13)", async () => {
  // ============ CEK0 — bundle staging ============
  const html = await ownerPage.content();
  const m = /\/assets\/(index-[A-Za-z0-9_-]+\.js)/.exec(html);
  cek("CEK0 bundle staging", Boolean(m), m?.[1] ?? "bundle tidak ditemukan");
  if (bundleHarap) {
    cek("CEK0b bundle = CI", m?.[1] === bundleHarap, `${m?.[1]} vs ${bundleHarap}`);
  }

  // ============ CEK1 — Mode Switcher /orders (Semua | Produk | Jasa & Proyek) ============
  await ownerPage.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  const switcherOk = await tampak(ownerPage, "mode-switcher");
  const switcherText = switcherOk ? await ownerPage.locator('[data-testid="mode-switcher"]').innerText() : "";
  cek(
    "CEK1 mode switcher tampil",
    switcherOk && /Semua/.test(switcherText) && /Produk/.test(switcherText) && /Jasa & Proyek/.test(switcherText),
    `teks="${switcherText.replace(/\s+/g, " ").slice(0, 90)}"`,
  );

  // Mode Produk menjaga perilaku order existing (heading Pesanan + tombol order baru).
  await ownerPage.locator('[data-testid="mode-produk"]').click();
  const produkModeOk = await tampak(ownerPage, "order-mode-heading");
  cek("CEK1b mode Produk existing utuh", produkModeOk, "heading mode order existing tampil");

  // Mode Jasa & Proyek → dashboard work order.
  await ownerPage.locator('[data-testid="mode-jasa"]').click();
  const dashOk = await tampak(ownerPage, "wo-dashboard");
  await ownerPage
    .locator('[data-testid="wo-card"]')
    .first()
    .waitFor({ state: "visible", timeout: 20_000 })
    .catch(() => undefined);
  const dashText = dashOk ? await ownerPage.locator('[data-testid="wo-dashboard"]').innerText() : "";
  cek("CEK2 dashboard Jasa & Proyek + Jadwal Hari Ini", dashOk && /Jadwal Hari Ini/.test(dashText), `teks="${dashText.replace(/\s+/g, " ").slice(0, 90)}"`);
  cek(
    "CEK2b owner melihat work order usaha sendiri",
    dashText.includes("Servis Lain Smoke"),
    "work order milik usaha tampil di dashboard owner",
  );
  await foto(ownerPage, "01-orders-work-mode");

  // ============ CEK3 — Owner buat work order Siti lewat form ============
  await ownerPage.goto(`${baseURL}/work-orders/new`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  cek("CEK3 form buat work order tampil", await tampak(ownerPage, "wo-submit"), "form /work-orders/new");

  const isi = async (testid: string, nilai: string) => {
    const loc = ownerPage.locator(`[data-testid="${testid}"]`).first();
    await loc.waitFor({ state: "visible", timeout: 10_000 });
    await loc.fill(nilai);
  };
  await isi("wo-title", "Servis AC Siti Smoke");
  await isi("wo-description", "Cuci AC 2 unit");
  await isi("wo-location", "Jl. Melati No. 45");
  await isi("wo-pic-name", "Siti");
  await isi("wo-pic-phone", "6281234567890");
  await isi("wo-target-date", "2026-12-21");
  await isi("wo-target-time", "10:00");
  await isi("wo-estimated-total", "500000");
  await isi("wo-material-cost", "150000");
  await isi("wo-technician-fee", "100000");
  await isi("wo-checklist-input", "Cek unit");
  await ownerPage.locator('[data-testid="wo-checklist-add"]').click();
  await isi("wo-checklist-input", "Bersihkan filter");
  await ownerPage.locator('[data-testid="wo-checklist-add"]').click();
  const formText = await ownerPage.locator("body").innerText();
  cek("CEK3b checklist awal 2 item", formText.includes("Cek unit") && formText.includes("Bersihkan filter"), "2 item checklist tampil di form");
  await foto(ownerPage, "02-work-order-new");

  await ownerPage.locator('[data-testid="wo-submit"]').click();
  await ownerPage.waitForURL(/\/work-orders\/[0-9a-f-]{36}/, { timeout: 30_000 });
  woId = /\/work-orders\/([0-9a-f-]{36})/.exec(ownerPage.url())?.[1] ?? "";
  cek("CEK4 work order tersimpan + navigasi detail", Boolean(woId), `id=${woId.slice(0, 8)}…`);

  const rows = (await restUser(
    owner.sesi.access_token,
    "GET",
    `work_orders?id=eq.${woId}&select=id,nomor,share_token,status,business_id`,
  )) as WoRow[];
  woSiti = rows?.[0] ?? null;
  cek(
    "CEK4b row DB: nomor WRK- + token wrk_ + status survey",
    Boolean(woSiti && /^WRK-\d{8}-\d{3,}$/.test(woSiti.nomor) && /^wrk_[0-9a-f]{32}$/.test(woSiti.share_token) && woSiti.status === "survey"),
    woSiti ? `${woSiti.nomor} status=${woSiti.status} token=wrk_****` : "row tidak ditemukan",
  );
  nomorWo = woSiti?.nomor ?? "";
  shareToken = woSiti?.share_token ?? "";

  // ============ CEK5 — Detail owner: status survey, panel keuangan, WA penawaran ============
  cek("CEK5 detail work order tampil", await tampak(ownerPage, "wo-detail"), "halaman /work-orders/:id");
  const statusSurvey =
    (await ownerPage.locator('[data-testid="wo-status"]').first().getAttribute("data-status")) === "survey";
  cek("CEK5b status awal survey", statusSurvey, "data-status=survey");
  cek("CEK5c nomor + judul tampil", (await ownerPage.locator("body").innerText()).includes(nomorWo), nomorWo);
  const waPenawaran = await teksWa(ownerPage, "wo-wa-penawaran");
  cek(
    "CEK5d WA penawaran: estimasi Rp500.000 + DP + link, tanpa PII/HPP",
    waPenawaran.includes(nomorWo) &&
      waPenawaran.includes("Rp500.000") &&
      /DP/i.test(waPenawaran) &&
      waPenawaran.includes(`/t/${shareToken}`) &&
      !/Jl\. Melati|6281234567890|material_cost|technician_fee|hpp/i.test(waPenawaran),
    waPenawaran.replace(/wrk_[0-9a-f]{32}/g, "wrk_****").slice(0, 140),
  );

  // ============ CEK6 — Assign teknisi + tanggal → scheduled + WA dijadwalkan ============
  await ownerPage.locator('[data-testid="wo-assign-technician"]').selectOption({ label: "Budi Smoke" });
  await isi("wo-detail-target-date", "2026-12-21");
  await isi("wo-detail-target-time", "10:00");
  await ownerPage.locator('[data-testid="wo-assign-submit"]').click();
  await ownerPage
    .locator('[data-testid="wo-status"][data-status="scheduled"]')
    .first()
    .waitFor({ state: "visible", timeout: 20_000 })
    .catch(() => undefined);
  const statusScheduled =
    (await ownerPage.locator('[data-testid="wo-status"]').first().getAttribute("data-status")) === "scheduled";
  cek("CEK6 assign teknisi → scheduled", statusScheduled, "data-status=scheduled");
  const waDijadwalkan = await teksWa(ownerPage, "wo-wa-dijadwalkan");
  cek(
    "CEK6b WA dijadwalkan: jadwal + teknisi Budi Smoke + link",
    waDijadwalkan.includes(nomorWo) &&
      waDijadwalkan.includes("Budi Smoke") &&
      /21 Des 2026/.test(waDijadwalkan) &&
      waDijadwalkan.includes(`/t/${shareToken}`),
    waDijadwalkan.replace(/wrk_[0-9a-f]{32}/g, "wrk_****").slice(0, 140),
  );

  // ============ CEK7 — Owner catat DP 100.000 (Tj1) ============
  await ownerPage.locator('[data-testid="wo-catat-pembayaran"]').click();
  cek("CEK7 modal pembayaran tampil", await tampak(ownerPage, "wo-pay-jumlah"), "modal catat pembayaran");
  await ownerPage.locator('[data-testid="wo-pay-tipe"]').selectOption("dp");
  await ownerPage.locator('[data-testid="wo-pay-jumlah"]').fill("100000");
  await ownerPage.locator('[data-testid="wo-pay-sumber"]').selectOption("KAS");
  await ownerPage.locator('[data-testid="wo-pay-metode"]').selectOption("TRANSFER");
  await ownerPage.locator('[data-testid="wo-pay-keterangan"]').fill("DP Siti");
  await ownerPage.locator('[data-testid="wo-pay-submit"]').click();
  await ownerPage
    .locator('[data-testid="wo-payment-badge"][data-payment-status="dp_received"]')
    .first()
    .waitFor({ state: "visible", timeout: 20_000 })
    .catch(() => undefined);
  const dpStatus =
    (await ownerPage.locator('[data-testid="wo-payment-badge"]').first().getAttribute("data-payment-status")) ===
    "dp_received";
  cek("CEK7b DP tercatat → payment_status dp_received", dpStatus, "data-payment-status=dp_received");
  await foto(ownerPage, "03-work-order-detail-owner");

  // ============ CEK8 — Teknisi: hanya tugasnya, tanpa keuangan/HPP, mulai kerja ============
  await techPage.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await bersihkanCache(techPage);
  await techPage.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  const techDashOk = await tampak(techPage, "wo-dashboard");
  await techPage
    .locator('[data-testid="wo-card"]')
    .first()
    .waitFor({ state: "visible", timeout: 20_000 })
    .catch(() => undefined);
  const techText = techDashOk ? await techPage.locator("body").innerText() : "";
  cek(
    "CEK8 teknisi melihat tugasnya saja (RLS UI)",
    techDashOk && (await techText.includes("Servis AC Siti Smoke")) && !techText.includes("Servis Lain Smoke"),
    "hanya work order assigned tampil",
  );
  const techKeuanganBocor = /Laba Rugi|\bHPP\b|Catat Pembayaran|Tandai Selesai/.test(techText);
  cek("CEK8b teknisi TANPA menu/angka Keuangan/HPP", !techKeuanganBocor, "nol elemen keuangan di dashboard teknisi");

  await techPage.getByText("Servis AC Siti Smoke").first().click();
  await techPage.waitForURL(/\/work-orders\/[0-9a-f-]{36}/, { timeout: 30_000 });
  cek("CEK8c detail teknisi tampil", await tampak(techPage, "wo-detail"), "halaman detail teknisi");
  const techDetailText = await techPage.locator("body").innerText();
  cek(
    "CEK8d fokus lokasi + PIC; tanpa panel keuangan owner",
    techDetailText.includes("Jl. Melati No. 45") &&
      techDetailText.includes("Siti") &&
      !/Laba Rugi|\bHPP\b|Catat Pembayaran|Tandai Selesai/.test(techDetailText) &&
      (await techPage.locator('[data-testid="wo-keuangan"]').count()) === 0,
    "lokasi/PIC tampil; panel keuangan absen",
  );

  await techPage.locator('[data-testid="wo-mulai-kerja"]').click();
  await techPage
    .locator('[data-testid="wo-status"][data-status="in_progress"]')
    .first()
    .waitFor({ state: "visible", timeout: 20_000 })
    .catch(() => undefined);
  const techProgress =
    (await techPage.locator('[data-testid="wo-status"]').first().getAttribute("data-status")) === "in_progress";
  cek("CEK8e teknisi mulai kerja → in_progress", techProgress, "data-status=in_progress");

  // ============ CEK9 — Teknisi: checklist kustom + centang, catatan, foto before/after ============
  await techPage.locator('[data-testid="wo-checklist-check"]').first().click();
  await techPage
    .waitForFunction(
      () => Boolean(document.querySelector<HTMLInputElement>('[data-testid="wo-checklist-check"]')?.checked),
      null,
      { timeout: 15_000 },
    )
    .catch(() => undefined);
  await techPage.waitForTimeout(300);
  await techPage.locator('[data-testid="wo-checklist-add-input"]').fill("Pasang pipa");
  await techPage.locator('[data-testid="wo-checklist-add-btn"]').click();
  const checkOk = await techPage
    .getByText("Pasang pipa")
    .first()
    .waitFor({ state: "visible", timeout: 20_000 })
    .then(() => true)
    .catch(() => false);
  cek("CEK9 checklist kustom tersimpan", checkOk, "item 'Pasang pipa' tampil");

  await techPage.locator('[data-testid="wo-progress-note"]').fill("Unit dicek, filter dibersihkan");
  await techPage.locator('[data-testid="wo-progress-save"]').click();
  await techPage.waitForTimeout(1_200);

  const fotoBuffer = Buffer.from(PNG_1X1, "base64");
  await techPage.locator('[data-testid="wo-photo-before"]').setInputFiles({
    name: "before.png",
    mimeType: "image/png",
    buffer: fotoBuffer,
  });
  await techPage.locator('[data-testid="wo-photo-after"]').setInputFiles({
    name: "after.png",
    mimeType: "image/png",
    buffer: fotoBuffer,
  });
  const fotoOk = await techPage
    .locator('[data-testid="wo-photo-item"]')
    .nth(1)
    .waitFor({ state: "visible", timeout: 45_000 })
    .then(() => true)
    .catch(() => false);
  cek("CEK9b foto before + after terunggah (≥2 item)", fotoOk, "2 item foto lapangan");
  await foto(techPage, "04-work-order-detail-teknisi");

  // ============ CEK10 — Teknisi Ajukan Selesai (proof) → status tetap in_progress ============
  await techPage.locator('[data-testid="wo-received-by"]').fill("Ibu Ratna");
  await techPage.locator('[data-testid="wo-submit-proof"]').click();
  const proofOk = await tampak(techPage, "wo-proof-submitted", 20_000);
  const statusAfterProof =
    (await techPage.locator('[data-testid="wo-status"]').first().getAttribute("data-status")) === "in_progress";
  cek("CEK10 Ajukan Selesai: proof_submitted + status tetap in_progress", proofOk && statusAfterProof, "proof_submitted_at terisi");
  cek("CEK10b teknisi tidak punya aksi Tandai Selesai", (await techPage.locator('[data-testid="wo-mark-completed"]').count()) === 0, "tombol owner absen");

  // ============ CEK11 — Owner Tandai Selesai → completed + serah terima + WA + keuangan ============
  await ownerPage.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  cek("CEK11 owner melihat tombol Tandai Selesai", await tampak(ownerPage, "wo-mark-completed"), "tombol owner tampil");
  await ownerPage.locator('[data-testid="wo-mark-completed"]').click();
  await ownerPage
    .locator('[data-testid="wo-status"][data-status="completed"]')
    .first()
    .waitFor({ state: "visible", timeout: 30_000 })
    .catch(() => undefined);
  const statusCompleted =
    (await ownerPage.locator('[data-testid="wo-status"]').first().getAttribute("data-status")) === "completed";
  cek("CEK11b status completed", statusCompleted, "data-status=completed");

  const ownerDetailText = await ownerPage.locator("body").innerText();
  const panelKeuangan = await tampak(ownerPage, "wo-keuangan");
  cek(
    "CEK11c Serah terima (Ibu Ratna + stempel waktu) + panel keuangan owner",
    ownerDetailText.includes("Ibu Ratna") &&
      (await tampak(ownerPage, "wo-completed-at")) &&
      panelKeuangan &&
      ownerDetailText.includes("Rp500.000"),
    "received_by + completed_at + panel keuangan",
  );
  const waSelesai = await teksWa(ownerPage, "wo-wa-selesai");
  cek(
    "CEK11d WA selesai: Ibu Ratna + stempel waktu + sisa Rp400.000 + link",
    waSelesai.includes("Ibu Ratna") &&
      waSelesai.includes("Rp400.000") &&
      waSelesai.includes(`/t/${shareToken}`),
    waSelesai.replace(/wrk_[0-9a-f]{32}/g, "wrk_****").slice(0, 160),
  );
  await ownerPage.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  const waProgres = await teksWa(ownerPage, "wo-wa-progres");
  cek(
    "CEK11e WA progres: checklist selesai/total + link",
    /\d+\/\d+/.test(waProgres) && waProgres.includes(`/t/${shareToken}`),
    waProgres.replace(/wrk_[0-9a-f]{32}/g, "wrk_****").slice(0, 140),
  );
  await foto(ownerPage, "05-work-order-detail-selesai");

  // ============ CEK12 — Owner pelunasan 400.000 (Tj4) + biaya operasional 50.000 (Tj5) ============
  await ownerPage.locator('[data-testid="wo-catat-pembayaran"]').click();
  await ownerPage.locator('[data-testid="wo-pay-tipe"]').selectOption("payment");
  await ownerPage.locator('[data-testid="wo-pay-jumlah"]').fill("400000");
  await ownerPage.locator('[data-testid="wo-pay-sumber"]').selectOption("KAS");
  await ownerPage.locator('[data-testid="wo-pay-metode"]').selectOption("TRANSFER");
  await ownerPage.locator('[data-testid="wo-pay-keterangan"]').fill("Pelunasan Siti");
  await ownerPage.locator('[data-testid="wo-pay-submit"]').click();
  await ownerPage
    .locator('[data-testid="wo-payment-badge"][data-payment-status="paid"]')
    .first()
    .waitFor({ state: "visible", timeout: 20_000 })
    .catch(() => undefined);
  const paidOk =
    (await ownerPage.locator('[data-testid="wo-payment-badge"]').first().getAttribute("data-payment-status")) ===
    "paid";
  cek("CEK12 pelunasan → payment_status paid", paidOk, "data-payment-status=paid");

  await ownerPage.locator('[data-testid="wo-catat-biaya"]').click();
  cek("CEK12b modal catat biaya tampil", await tampak(ownerPage, "wo-expense-jumlah"), "modal biaya operasional");
  await ownerPage.locator('[data-testid="wo-expense-jumlah"]').fill("50000");
  await ownerPage.locator('[data-testid="wo-expense-beban"]').selectOption("6-6040");
  await ownerPage.locator('[data-testid="wo-expense-sumber"]').selectOption("KAS");
  await ownerPage.locator('[data-testid="wo-expense-keterangan"]').fill("Transport");
  await ownerPage.locator('[data-testid="wo-expense-submit"]').click();
  const expenseOk = await ownerPage
    .locator('[data-testid="wo-payment-item"]')
    .filter({ hasText: "Transport" })
    .first()
    .waitFor({ state: "visible", timeout: 20_000 })
    .then(() => true)
    .catch(() => false);
  cek("CEK12c biaya operasional tercatat (Tj5) tanpa ubah status paid", expenseOk, "baris biaya Transport tampil");
  const stillPaid =
    (await ownerPage.locator('[data-testid="wo-payment-badge"]').first().getAttribute("data-payment-status")) ===
    "paid";
  cek("CEK12d status pembayaran tetap paid setelah expense", stillPaid, "data-payment-status=paid");

  // ============ CEK13 — Pelacakan publik /t/{token} + Worker endpoint (WO-19) ============
  await pubPage.goto(`${baseURL}/t/${shareToken}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  cek("CEK13 halaman publik /t/wrk_… tampil", await tampak(pubPage, "wo-tracking"), "root wo-tracking");
  const pubText = await pubPage.locator("body").innerText();
  const pubStatus =
    (await pubPage.locator('[data-testid="wo-tracking"]').first().getAttribute("data-status")) === "completed";
  cek("CEK13b status completed + 4 tahap", pubStatus && (await tampak(pubPage, "wo-tracking-stepper")), "progress 4 tahap");
  cek(
    "CEK13c checklist + penerima Ibu Ratna + lunas",
    pubText.includes("Ibu Ratna") && /lunas/i.test(pubText) && (await tampak(pubPage, "wo-tracking-checklist")),
    "serah terima + checklist + lunas",
  );
  cek("CEK13d telepon PIC termasking 0812-****-7890", pubText.includes("0812-****-7890"), "masking telepon");
  const pubFoto = pubPage.locator('[data-testid="wo-tracking-photo"]');
  const pubFotoCount = await pubFoto.count();
  const pubFotoSrc = pubFotoCount > 0 ? (await pubFoto.first().getAttribute("src")) ?? "" : "";
  cek(
    "CEK13e foto signed URL (bukan path mentah) tampil ≥2",
    pubFotoCount >= 2 && /\/storage\/v1\/object\/sign\//.test(pubFotoSrc),
    `foto=${pubFotoCount} signed=${/object\/sign\//.test(pubFotoSrc)}`,
  );
  cek(
    "CEK13f TANPA HPP/material/alamat/telepon penuh/keuangan internal",
    !/Jl\. Melati|6281234567890|081234567890|material_cost|technician_fee|Laba Rugi|\bHPP\b|Rp150\.000|Rp100\.000/.test(pubText),
    "nol data internal/PII penuh",
  );
  await foto(pubPage, "06-work-order-tracking");

  // Worker endpoint langsung (tanpa auth) — kontrak T6.2.
  const apiUrl = `${baseURL}/api/public/work-order/${shareToken}`;
  const apiRes = await fetch(apiUrl, { headers: { Accept: "application/json" } });
  const apiText = await apiRes.text();
  const apiJson = (() => {
    try {
      return JSON.parse(apiText) as Record<string, unknown>;
    } catch {
      return null;
    }
  })();
  const apiPhotos = Array.isArray(apiJson?.photos) ? (apiJson?.photos as Record<string, unknown>[]) : [];
  const apiSigned =
    apiPhotos.length >= 2 &&
    apiPhotos.every((p) => typeof p.url === "string" && /^https?:\/\//.test(p.url) && !("storage_path" in p));
  cek(
    "CEK13g Worker GET /api/public/work-order/:token 200 + no-store",
    apiRes.status === 200 && /no-store/i.test(apiRes.headers.get("cache-control") ?? ""),
    `status=${apiRes.status} cache=${apiRes.headers.get("cache-control") ?? "-"}`,
  );
  cek(
    "CEK13h respons API: foto signed (storage_path dibuang) + tanpa HPP/alamat/HP penuh",
    Boolean(apiJson) &&
      apiSigned &&
      !("storage_path" in (apiJson ?? {})) &&
      !apiText.includes("storage_path") &&
      !apiText.includes("Jl. Melati") &&
      !apiText.includes("6281234567890") &&
      !apiText.includes("material_cost") &&
      !apiText.includes("technician_fee") &&
      !apiText.includes("location"),
    `photos=${apiPhotos.length} signed=${apiSigned}`,
  );

  const invalidRes = await fetch(`${baseURL}/api/public/work-order/wrk_00000000000000000000000000000000`, {
    headers: { Accept: "application/json" },
  });
  cek("CEK13i token invalid → 404 JSON (paritas)", invalidRes.status === 404, `status=${invalidRes.status}`);

  // Rotasi token: link lama mati (404), link baru hidup (200).
  const tokenBaru = (await rpc(owner.sesi.access_token, "rotate_work_share_token", {
    p_work_order_id: woId,
  })) as unknown as string;
  const tokenBaruStr = typeof tokenBaru === "string" ? tokenBaru : "";
  const lamaRes = await fetch(`${baseURL}/api/public/work-order/${shareToken}`, {
    headers: { Accept: "application/json" },
  });
  const baruRes = await fetch(`${baseURL}/api/public/work-order/${tokenBaruStr}`, {
    headers: { Accept: "application/json" },
  });
  cek(
    "CEK13j rotasi token: lama 404 + baru 200 (format wrk_ 32 hex)",
    /^wrk_[0-9a-f]{32}$/.test(tokenBaruStr) && lamaRes.status === 404 && baruRes.status === 200,
    `format=${/^wrk_[0-9a-f]{32}$/.test(tokenBaruStr)} lama=${lamaRes.status} baru=${baruRes.status}`,
  );

  // Guard nol console error pada alur utama owner/teknisi/publik.
  const errorBersih = errors.filter((e) => !e.includes("favicon"));
  cek(
    "CEK14 zero console/page error alur utama",
    errorBersih.length === 0,
    errorBersih.length === 0 ? "0 error" : errorBersih.slice(0, 3).join(" | ").slice(0, 280),
  );

  // Rate limit 30/menit (ip+token): token valid-format tak terdaftar (kunci terpisah).
  // Limiter in-memory per isolate Worker → gunakan satu koneksi keep-alive agar
  // request konsisten mencapai isolate yang sama (pola fallback public-order).
  const tokenUjiLimit = "wrk_ffffffffffffffffffffffffffffffff";
  const agentLimit = new https.Agent({ keepAlive: true, maxSockets: 1 });
  let kenaLimit = 0;
  let statusAkhir = 0;
  try {
    for (let i = 0; i < 34; i += 1) {
      const status = await statusKeepAlive(
        `${baseURL}/api/public/work-order/${tokenUjiLimit}`,
        agentLimit,
      );
      statusAkhir = status;
      if (status === 429) {
        kenaLimit += 1;
      }
    }
  } finally {
    agentLimit.destroy();
  }
  cek(
    "CEK15 rate limit 30/menit → 429",
    kenaLimit >= 1 && statusAkhir === 429,
    `429=${kenaLimit} status_akhir=${statusAkhir}`,
  );
});
