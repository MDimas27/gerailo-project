// Cycle B-1 T2 — smoke staging read-only pasca migrasi 0038 (WIB 3 view +
// REVOKE bank_accounts). Menjaga konsumen view (tab Rekap Harian + export CSV
// Worker) tetap hidup dan jalur anon buyer (RPC SECURITY DEFINER) tidak putus.
// Env: PWA_BASE_URL, SMOKE_SUPABASE_URL, SMOKE_ANON_KEY, SMOKE_SESSION_JSON,
//      SMOKE_EXPECT_BUNDLE, SMOKE_EVIDENCE, SMOKE_EVIDENCE_FILE, SMOKE_CI_RUN,
//      SMOKE_WORKER_VERSION.
// Konvensi hasil: docs/evidence/README.md (stamp/shotDir/results[]).
// Nol tulis DB/data; token buyer di-mask di detail.
import { chromium, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL =
  process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const sesiMentah = process.env.SMOKE_SESSION_JSON ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/wib-rekap/green-run";
const NAMA_HASIL = process.env.SMOKE_EVIDENCE_FILE ?? "retest-results.json";
const ciRun = process.env.SMOKE_CI_RUN ?? "";
const versionId = process.env.SMOKE_WORKER_VERSION ?? "";

test.setTimeout(600_000);

type Hasil = { nama: string; lulus: boolean; detail: string };
const hasil: Hasil[] = [];
let browser: Browser;
let page: Page;
let jwt = "";
const consoleErrors: string[] = [];
const pageErrors: string[] = [];

function catat(nama: string, lulus: boolean, detail: string): void {
  hasil.push({ nama, lulus, detail });
  console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`);
}

async function cek(nama: string, fn: () => Promise<string>): Promise<void> {
  try {
    const detail = await fn();
    catat(nama, true, detail);
  } catch (error) {
    catat(nama, false, `error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function bulanWibSekarang(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  }).format(new Date());
}

type ResponsRest = { status: number; data: unknown };

async function restJwt(path: string): Promise<ResponsRest> {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${jwt}` },
  });
  const teks = await res.text();
  let data: unknown;
  try {
    data = teks ? JSON.parse(teks) : null;
  } catch {
    data = teks;
  }
  return { status: res.status, data };
}

test.beforeAll(async () => {
  mkdirSync(EVIDENCE, { recursive: true });
  if (sesiMentah) {
    try {
      jwt = String((JSON.parse(sesiMentah) as { access_token?: string }).access_token ?? "");
    } catch {
      jwt = "";
    }
  }
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  page = await context.newPage();
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  if (sesiMentah) {
    const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
    await page.goto(`${baseURL}/?b=${Date.now()}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.evaluate(
      ({ key, value }) => {
        localStorage.setItem(key, value);
      },
      { key: `sb-${ref}-auth-token`, value: sesiMentah },
    );
  }
});

test.afterAll(async () => {
  const gagal = hasil.filter((h) => !h.lulus).length;
  writeFileSync(
    `${EVIDENCE}/${NAMA_HASIL}`,
    JSON.stringify(
      {
        stamp: new Date().toISOString(),
        shotDir: EVIDENCE,
        device: "Playwright HP 390x844 + desktop 1366x900 (read-only)",
        bundle: bundleHarap,
        ciRun,
        versionId,
        catatan:
          "Smoke staging Cycle B-1 (0038): tab Rekap Harian + export CSV rekap-harian + jalur anon buyer/katalog + anon REST bank_accounts ditolak. Read-only, nol tulis DB; token buyer di-mask.",
        results: hasil,
        ringkasan: { total: hasil.length, lulus: hasil.length - gagal, gagal },
      },
      null,
      2,
    ),
    "utf8",
  );
  await browser?.close();
});

test("wib-rekap-smoke: CEK0-CEK5 pasca 0038", async () => {
  // ===== CEK0 — bundle staging terverifikasi (anti salah env) =====
  await cek("CEK0 bundle staging", async () => {
    await page.goto(`${baseURL}/?b=${Date.now()}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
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
    await page.goto(`${baseURL}/?b=${Date.now()}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    const aktual = await page
      .locator("script[src*='index-']")
      .first()
      .getAttribute("src");
    assert(bundleHarap !== "", "SMOKE_EXPECT_BUNDLE kosong");
    assert(
      aktual === `/assets/${bundleHarap}`,
      `bundle aktual=${aktual} harap=/assets/${bundleHarap}`,
    );
    return `bundle=${aktual}`;
  });

  // ===== CEK1 — /reports/daily tab Rekap Harian (HP + desktop) =====
  await cek("CEK1 tab Rekap Harian + tabel rekap bulanan", async () => {
    await page.goto(`${baseURL}/reports/daily?b=${Date.now()}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.locator("[data-bar-tab]").first().waitFor({ state: "visible", timeout: 30_000 });
    await page.locator("[data-tab-chip='rekap-harian']").first().click({ timeout: 15_000 });
    const panel = page.locator("[data-tab-panel='rekap-harian']:not([hidden])").first();
    await panel.waitFor({ state: "visible", timeout: 20_000 });
    const teksPanel = (await panel.innerText()).replace(/\s+/g, " ").trim().toLowerCase();
    assert(
      teksPanel.includes("tutup kas hari ini"),
      "panel Rekap Harian tanpa kartu Tutup Kas",
    );

    const toggle = page.locator("[data-toggle='rekap-harian']").first();
    await toggle.waitFor({ state: "visible", timeout: 15_000 });
    const ariaBuka = await toggle.getAttribute("aria-expanded");
    if (ariaBuka !== "true") {
      await toggle.click({ timeout: 15_000 });
    }
    await page.locator("[data-tabel-rekap]").first().waitFor({ state: "visible", timeout: 15_000 });
    await page.waitForTimeout(600);
    const tabelTeks = (await page.locator("[data-tabel-rekap]").first().innerText())
      .replace(/\s+/g, " ")
      .trim();
    const tanggalValid = /^\d{4}-\d{2}-\d{2}$/;
    const selTanggal = await page
      .locator("[data-tabel-rekap] tbody tr td:first-child")
      .allInnerTexts();
    const sampel = selTanggal.map((t) => t.trim()).filter((t) => t.length > 0);
    const semuaValid = sampel.every((t) => tanggalValid.test(t));
    assert(semuaValid, `format tanggal tidak valid: ${sampel.slice(0, 3).join(",")}`);

    await page.screenshot({
      path: `${EVIDENCE}/screenshots/CEK1-rekap-harian-hp.png`,
      fullPage: false,
    });
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.waitForTimeout(400);
    await page.screenshot({
      path: `${EVIDENCE}/screenshots/CEK1-rekap-harian-desktop.png`,
      fullPage: false,
    });
    await page.setViewportSize({ width: 390, height: 844 });

    const bagian =
      sampel.length > 0
        ? `baris_tanggal=${sampel.length} sampel=${sampel[0]}`
        : `tabel kosong untuk bulan ${bulanWibSekarang()} (state fixture, dinyatakan jujur)`;
    return `panel ok; ${bagian}; panjang=${tabelTeks.length}`;
  });

  // ===== CEK2 — export CSV rekap-harian (Worker, JWT owner) =====
  await cek("CEK2 export CSV rekap-harian", async () => {
    assert(jwt !== "", "JWT sesi kosong (SMOKE_SESSION_JSON)");
    const bulan = bulanWibSekarang();
    const res = await fetch(`${baseURL}/api/export/rekap-harian?bulan=${bulan}`, {
      headers: { Authorization: `Bearer ${jwt}` },
    });
    const teks = await res.text();
    assert(res.status === 200, `status=${res.status} body=${teks.slice(0, 120)}`);
    assert(
      (res.headers.get("content-type") ?? "").includes("text/csv"),
      `content-type=${res.headers.get("content-type")}`,
    );
    const baris = teks.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.length > 0);
    assert(baris.length >= 1, "CSV kosong");
    const header = baris[0];
    const headerHarap =
      "tanggal,pendapatan,hpp,laba_kotor,kas_masuk,piutang,uang_muka,beban";
    assert(header === headerHarap, `header=${header}`);
    const data = baris.slice(1);
    const tanggalValid = /^\d{4}-\d{2}-\d{2}$/;
    const tanggal = data.map((l) => l.split(",")[0] ?? "").filter((t) => t.length > 0);
    assert(
      tanggal.every((t) => tanggalValid.test(t)),
      `tanggal tidak valid: ${tanggal.slice(0, 3).join(",")}`,
    );
    return `bulan=${bulan} header_ok baris_data=${data.length} sampel_tanggal=${tanggal[0] ?? "(kosong)"}`;
  });

  // ===== CEK3 — jalur anon buyer /t/:token + katalog /toko/:slug tetap hidup =====
  await cek("CEK3 buyer /t/:token + katalog /toko/:slug (anon)", async () => {
    assert(jwt !== "", "JWT sesi kosong");
    // Katalog: pilih slug aktif ber-produk (pola smoke-tahap-c-ringan).
    const profil = await restJwt(
      "store_profiles?select=slug,katalog_aktif&katalog_aktif=eq.true&slug=not.is.null&limit=50",
    );
    const daftarSlug = Array.isArray(profil.data)
      ? (profil.data as { slug: string }[])
      : [];
    let slugUji = "";
    for (const row of daftarSlug) {
      const api = await fetch(`${baseURL}/api/public/catalog/${row.slug}`);
      if (api.status === 200) {
        const badan = (await api.json()) as { produk?: unknown[] };
        if ((badan.produk ?? []).length > 0) {
          slugUji = row.slug;
          break;
        }
      }
    }
    assert(slugUji !== "", "tidak ada katalog aktif ber-produk untuk sesi smoke");

    const tokenOrder = await restJwt(
      "orders?select=share_token,nomor&share_token=not.is.null&limit=50",
    );
    const daftarOrder = Array.isArray(tokenOrder.data)
      ? (tokenOrder.data as { share_token?: string; nomor?: string }[])
      : [];
    const token = daftarOrder.find((o) => typeof o.share_token === "string")?.share_token ?? "";
    assert(token !== "", "tidak ada order ber-share_token untuk sesi smoke");

    const ctxAnon = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageAnon = await ctxAnon.newPage();
    pageAnon.on("pageerror", (err) => pageErrors.push(`anon: ${String(err)}`));
    pageAnon.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(`anon: ${msg.text()}`);
    });

    const respKatalog = await pageAnon.goto(`${baseURL}/toko/${slugUji}?b=${Date.now()}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await pageAnon.locator("h1").first().waitFor({ state: "visible", timeout: 30_000 });
    const statusKatalog = respKatalog?.status() ?? 0;
    assert(statusKatalog === 200, `katalog status=${statusKatalog}`);

    const respOrderPromise = pageAnon
      .waitForResponse((r) => r.url().includes("/api/public/order/"), { timeout: 30_000 })
      .catch(() => null);
    await pageAnon.goto(`${baseURL}/t/${token}?b=${Date.now()}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    const respOrder = await respOrderPromise;
    const statusOrder = respOrder ? respOrder.status() : 0;
    assert(statusOrder === 200, `buyer order API status=${statusOrder}`);
    await ctxAnon.close();
    return `katalog=${slugUji} status=${statusKatalog}; buyer token_len=${token.length} suffix=${token.slice(-4)} status_api=${statusOrder}`;
  });

  // ===== CEK4 — anon REST bank_accounts ditolak (REVOKE 0038) =====
  await cek("CEK4 anon REST bank_accounts ditolak", async () => {
    assert(anonKey !== "", "SMOKE_ANON_KEY kosong");
    const res = await fetch(`${supabaseUrl}/rest/v1/bank_accounts?select=id&limit=1`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
    });
    const teks = await res.text();
    let kode = "";
    try {
      const data = JSON.parse(teks) as { code?: string };
      kode = String(data.code ?? "");
    } catch {
      // bukan JSON
    }
    assert(
      res.status === 401 || res.status === 403,
      `status=${res.status} kode=${kode || "-"} (harus 401/403)`,
    );
    return `status=${res.status} kode=${kode || "-"}`;
  });

  // ===== CEK5 — nol console error / page error =====
  await cek("CEK5 console & page errors", async () => {
    assert(consoleErrors.length === 0, `consoleErrors=${consoleErrors.length}: ${consoleErrors.slice(0, 3).join(" | ")}`);
    assert(pageErrors.length === 0, `pageErrors=${pageErrors.length}: ${pageErrors.slice(0, 3).join(" | ")}`);
    return "consoleErrors=0 pageErrors=0";
  });

  const gagal = hasil.filter((h) => !h.lulus);
  if (gagal.length > 0) {
    throw new Error(`Smoke gagal ${gagal.length}/${hasil.length}: ${gagal.map((g) => g.nama).join(", ")}`);
  }
});
