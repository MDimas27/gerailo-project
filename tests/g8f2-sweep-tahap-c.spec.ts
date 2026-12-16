// G8f-2 T13b — RED Tahap C (sweep token sisa routes: reports-*/tab-arus-kas/
// auth/katalog wrapper). Spec Playwright (bukan Vitest — N6).
// GS-C0 bundle pra-Tahap C (anti RED-overtake #115-1) + GS-C1..GS-C11.
// Kejujuran RED (#119): token 7-legacy berwarna sudah dipetakan ke nilai
// identik sejak G8f-1 (#667085/#dc2626/#15803d/#d97706) -> RED memakai
// class-guard (kelas lama absen / kelas baru hadir) + computed sebagai kunci
// nilai HIJAU. Computed MERAH hanya bila nilai berubah: ring primary-soft
// #ccfbf1 -> primary-container #0f766e (GS-C8/C9) dan penghapusan
// bg-background wrapper (GS-C10).
// Data-state jujur: kegagalan assert dicatat lulus=false (tidak throw) supaya
// red-run selalu menghasilkan JSON utuh; screenshot pelengkap aman.
// Jalankan (RED): SMOKE_EXPECT_BUNDLE=<bundle pra-Tahap C> SMOKE_SESSION_JSON=<sesi>
//   npx playwright test tests/g8f2-sweep-tahap-c.spec.ts --workers=1 --reporter=line
import {
  chromium,
  test,
  type Browser,
  type Locator,
  type Page,
} from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL =
  process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/g8f2/red-run-c";
const NAMA_HASIL = process.env.SMOKE_EVIDENCE_FILE ?? "hasil-red.json";

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];

function catat(nama: string, lulus: boolean, detail: string): void {
  hasil.push({ nama, lulus, detail });
}

/** Computed style (kebab-case — #117-4a). */
async function gaya(sel: Locator, prop: string): Promise<string> {
  const kebab = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  return sel.evaluate(
    (el, p) => getComputedStyle(el as Element).getPropertyValue(p).trim(),
    kebab,
  );
}

async function kelas(sel: Locator): Promise<string> {
  return sel.evaluate((el) => el.getAttribute("class") ?? "");
}

/** Class-guard: wajib hadir semua pola, larang hadir semua pola. */
async function cekKelas(
  nama: string,
  sel: Locator,
  wajib: RegExp[],
  larang: RegExp[],
): Promise<void> {
  const cls = await kelas(sel);
  const wajibOk = wajib.every((re) => re.test(cls));
  const larangOk = larang.every((re) => !re.test(cls));
  catat(
    nama,
    wajibOk && larangOk,
    `wajibOk=${wajibOk} larangOk=${larangOk} class=${cls.slice(0, 180)}`,
  );
}

async function cekGaya(
  nama: string,
  sel: Locator,
  prop: string,
  harap: string,
): Promise<void> {
  const nilai = await gaya(sel, prop);
  catat(
    nama,
    nilai === harap,
    `${prop} aktual=${nilai || "(kosong)"} harap=${harap}`,
  );
}

async function tunggu(sel: Locator, timeout = 25_000): Promise<boolean> {
  try {
    await sel.first().waitFor({ state: "visible", timeout });
    return true;
  } catch {
    return false;
  }
}

async function gotoCachebuster(jalur: string): Promise<void> {
  await page.goto(`${baseURL}${jalur}?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
}

/** Screenshot pelengkap — kegagalan tidak boleh menggagalkan RED run. */
async function potret(nama: string, sel?: Locator): Promise<void> {
  try {
    if (sel) await sel.first().screenshot({ path: `${EVIDENCE}/${nama}` });
    else await page.screenshot({ path: `${EVIDENCE}/${nama}` });
  } catch {
    // abaikan — screenshot hanya bukti pelengkap
  }
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,HEAD,OPTIONS",
  "access-control-allow-headers":
    "apikey,authorization,content-type,accept,accept-profile,content-profile,prefer,range,x-client-info",
};

async function mockJson(pola: string, body: string): Promise<void> {
  await page.route(pola, (route) => {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: CORS, body: "" });
    }
    return route.fulfill({
      status: 200,
      headers: CORS,
      contentType: "application/json",
      body,
    });
  });
}

async function mockGagal(pola: string): Promise<void> {
  await page.route(pola, (route) => {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: CORS, body: "" });
    }
    return route.abort("failed");
  });
}

test.beforeAll(async () => {
  mkdirSync(EVIDENCE, { recursive: true });
  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  page = await context.newPage();
  if (process.env.SMOKE_SESSION_JSON) {
    const sesi = process.env.SMOKE_SESSION_JSON;
    const ref = supabaseUrl
      ? new URL(supabaseUrl).hostname.split(".")[0]
      : "gerailo";
    await page.goto(`${baseURL}/?b=${Date.now()}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.evaluate(
      ({ key, value }) => {
        localStorage.setItem(key, value);
      },
      { key: `sb-${ref}-auth-token`, value: sesi },
    );
  }
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/${NAMA_HASIL}`,
    JSON.stringify(
      {
        mode: "RED-vs-pra-Tahap-C",
        stamp: new Date().toISOString(),
        bundleHarap,
        hasil,
      },
      null,
      2,
    ),
    "utf8",
  );
  await browser?.close();
});

test("G8f-2 RED Tahap C: GS-C0–GS-C11 vs bundle pra-Tahap C", async () => {
  // ===== GS-C0 — bundle HARUS pra-Tahap C (anti RED-overtake #115-1) =====
  await gotoCachebuster("/");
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
  await gotoCachebuster("/");
  const bundleAktual = await page
    .locator("script[src*='index-']")
    .first()
    .getAttribute("src");
  const bundleOk = bundleHarap !== "" && bundleAktual === `/assets/${bundleHarap}`;
  catat(
    "GS-C0 bundle pra-Tahap C",
    bundleOk,
    `aktual=${bundleAktual} harap=/assets/${bundleHarap}`,
  );
  if (!bundleOk) {
    throw new Error(
      `RED-overtake Tahap C: bundle bukan pra-Tahap C (${bundleAktual} != ${bundleHarap})`,
    );
  }

  const sekarang = new Date();
  const ym = `${sekarang.getFullYear()}-${String(sekarang.getMonth() + 1).padStart(2, "0")}`;

  // ===== /reports/pnl — GS-C1 (empty) & GS-C2 (error) =====
  await mockJson("**/rest/v1/v_pnl_bulan*", "[]");
  await gotoCachebuster("/reports/pnl");
  const pnlEmpty = page
    .getByText("Belum ada pengakuan pendapatan", { exact: false })
    .first();
  if (await tunggu(pnlEmpty)) {
    await cekKelas("GS-C1 pnl empty class", pnlEmpty, [/\btext-text-secondary\b/], [/\btext-muted\b/]);
    await cekGaya("GS-C1 pnl empty color", pnlEmpty, "color", "rgb(102, 112, 133)");
    await potret("GS-C1-pnl-empty.png");
  } else {
    catat("GS-C1 pnl empty", false, "(elemen state-kosong tidak muncul)");
  }
  await page.unroute("**/rest/v1/v_pnl_bulan*");

  await mockGagal("**/rest/v1/v_pnl_bulan*");
  await gotoCachebuster("/reports/pnl");
  const pnlAlert = page
    .getByRole("alert")
    .filter({ hasText: "Gagal memuat laba rugi" })
    .first();
  if (await tunggu(pnlAlert, 45_000)) {
    await cekKelas("GS-C2 pnl error class", pnlAlert, [/\btext-status-danger\b/], [/\btext-danger\b/]);
    await cekGaya("GS-C2 pnl error color", pnlAlert, "color", "rgb(220, 38, 38)");
    await potret("GS-C2-pnl-error.png");
  } else {
    catat("GS-C2 pnl error", false, "(alert error tidak muncul)");
  }
  await page.unroute("**/rest/v1/v_pnl_bulan*");

  // ===== /reports/cashflow — GS-C3 (empty) & GS-C4 (tabel fixture) =====
  await mockJson("**/rest/v1/v_arus_kas*", "[]");
  await gotoCachebuster("/reports/cashflow");
  const arusEmpty = page
    .getByText("Belum ada pergerakan kas", { exact: false })
    .first();
  if (await tunggu(arusEmpty)) {
    await cekKelas("GS-C3 cashflow empty class", arusEmpty, [/\btext-text-secondary\b/], [/\btext-muted\b/]);
    await cekGaya("GS-C3 cashflow empty color", arusEmpty, "color", "rgb(102, 112, 133)");
    await potret("GS-C3-cashflow-empty.png");
  } else {
    catat("GS-C3 cashflow empty", false, "(elemen state-kosong tidak muncul)");
  }
  await page.unroute("**/rest/v1/v_arus_kas*");

  const barisArus = [
    {
      tanggal: `${ym}-01`,
      akun_kode: "1-1010",
      akun_nama: "Kas",
      masuk: "50000",
      keluar: "50000",
    },
  ];
  await mockJson("**/rest/v1/v_arus_kas*", JSON.stringify(barisArus));
  await gotoCachebuster("/reports/cashflow");
  const selKasArus = page.getByText("Kas (1-1010)", { exact: false }).first();
  if (await tunggu(selKasArus)) {
    const trArus = page.locator("table tbody tr").first();
    const tdsArus = trArus.locator("td");
    const tdMasuk = tdsArus.nth(2);
    const tdKeluar = tdsArus.nth(3);
    await cekKelas("GS-C4 cashflow masuk class", tdMasuk, [/\btext-status-success\b/], [/\btext-success\b/]);
    await cekGaya("GS-C4 cashflow masuk color", tdMasuk, "color", "rgb(21, 128, 61)");
    await cekKelas("GS-C4 cashflow keluar class", tdKeluar, [/\btext-status-danger\b/], [/\btext-danger\b/]);
    await cekGaya("GS-C4 cashflow keluar color", tdKeluar, "color", "rgb(220, 38, 38)");
    await potret("GS-C4-cashflow-tabel.png");
  } else {
    catat("GS-C4 cashflow tabel", false, "(baris fixture tidak muncul)");
  }
  await page.unroute("**/rest/v1/v_arus_kas*");

  // ===== /reports/receivables — GS-C5 (empty), C6 (error), C7 (UMP warning) =====
  await mockJson("**/rest/v1/v_piutang_ump*", "[]");
  await gotoCachebuster("/reports/receivables");
  const piutangEmpty = page
    .getByText("Tidak ada piutang atau uang muka", { exact: false })
    .first();
  if (await tunggu(piutangEmpty)) {
    await cekKelas("GS-C5 receivables empty class", piutangEmpty, [/\btext-text-secondary\b/], [/\btext-muted\b/]);
    await cekGaya("GS-C5 receivables empty color", piutangEmpty, "color", "rgb(102, 112, 133)");
    await potret("GS-C5-receivables-empty.png");
  } else {
    catat("GS-C5 receivables empty", false, "(elemen state-kosong tidak muncul)");
  }
  await page.unroute("**/rest/v1/v_piutang_ump*");

  await mockGagal("**/rest/v1/v_piutang_ump*");
  await gotoCachebuster("/reports/receivables");
  const piutangAlert = page
    .getByRole("alert")
    .filter({ hasText: "Gagal memuat piutang" })
    .first();
  if (await tunggu(piutangAlert, 45_000)) {
    await cekKelas("GS-C6 receivables error class", piutangAlert, [/\btext-status-danger\b/], [/\btext-danger\b/]);
    await cekGaya("GS-C6 receivables error color", piutangAlert, "color", "rgb(220, 38, 38)");
    await potret("GS-C6-receivables-error.png");
  } else {
    catat("GS-C6 receivables error", false, "(alert error tidak muncul)");
  }
  await page.unroute("**/rest/v1/v_piutang_ump*");

  const barisUmp = [
    {
      business_id: "00000000-0000-0000-0000-000000000000",
      order_id: "11111111-1111-1111-1111-111111111111",
      nomor: "ORD-UJI-C7",
      status: "DIKIRIM",
      customer_nama: "Pembeli Uji",
      customer_telepon: null,
      total: "10000",
      piutang: "0",
      uang_muka: "10000",
      created_at: "2026-12-01T00:00:00.000Z",
    },
  ];
  await mockJson("**/rest/v1/v_piutang_ump*", JSON.stringify(barisUmp));
  await gotoCachebuster("/reports/receivables");
  const umpWarning = page.getByText("UMP tertahan", { exact: false }).first();
  if (await tunggu(umpWarning)) {
    await cekKelas(
      "GS-C7 ump warning class",
      umpWarning,
      [/\bbg-status-warning\/10\b/, /\btext-status-warning\b/],
      [/\bbg-warning\b/, /\btext-warning\b/],
    );
    await cekGaya("GS-C7 ump warning color", umpWarning, "color", "rgb(217, 119, 6)");
    const bgUmp = await gaya(umpWarning, "backgroundColor");
    catat(
      "GS-C7 ump warning bg alpha prefix oklab",
      bgUmp.startsWith("oklab("),
      `backgroundColor aktual=${bgUmp} harap=oklab(... / 0.1)`,
    );
    await potret("GS-C7-ump-warning.png");
  } else {
    catat("GS-C7 ump warning", false, "(paragraf UMP tertahan tidak muncul)");
  }
  await page.unroute("**/rest/v1/v_piutang_ump*");

  // ===== GS-C8 — /reports/daily modal Catat Keluar: date input focus ring =====
  await gotoCachebuster("/reports/daily");
  const tombolKeluar = page.locator('[data-cta="catat-keluar"]').first();
  if (await tunggu(tombolKeluar, 30_000)) {
    await tombolKeluar.click();
    const dialog = page
      .locator('[role="dialog"][aria-label="Catat Uang Keluar"]')
      .first();
    if (await tunggu(dialog, 15_000)) {
      const tombolUbah = dialog
        .getByRole("button", { name: "Ubah", exact: true })
        .first();
      if (await tunggu(tombolUbah, 10_000)) {
        await tombolUbah.click();
        const inputTgl = dialog.locator('input[type="date"]').first();
        if (await tunggu(inputTgl, 10_000)) {
          await cekKelas(
            "GS-C8 date input class",
            inputTgl,
            [/focus:ring-primary-container/],
            [/primary-soft/],
          );
          await inputTgl.focus();
          const bs8 = await gaya(inputTgl, "boxShadow");
          catat(
            "GS-C8 focus ring computed",
            bs8.includes("rgb(15, 118, 110)"),
            `boxShadow=${bs8}`,
          );
          await potret("GS-C8-date-input-focus.png", inputTgl);
        } else {
          catat("GS-C8 date input", false, "(input date tidak muncul setelah Ubah)");
        }
      } else {
        catat("GS-C8 tombol Ubah", false, "(tombol Ubah tidak ada)");
      }
    } else {
      catat("GS-C8 modal", false, "(dialog Catat Uang Keluar tidak muncul)");
    }
  } else {
    catat("GS-C8 daily", false, "(CTA Catat Keluar tidak ada)");
  }

  // ===== GS-C9 — tab Arus Kas: chip Pilih Tanggal date input focus ring =====
  await gotoCachebuster("/reports/daily");
  const chipTanggal = page
    .locator('[data-chip-periode="PILIH_TANGGAL"]')
    .first();
  if (await tunggu(chipTanggal, 30_000)) {
    await chipTanggal.click();
    const inputPeriode = page
      .locator('input[aria-label="Pilih tanggal periode"]')
      .first();
    if (await tunggu(inputPeriode, 10_000)) {
      await cekKelas(
        "GS-C9 date input class",
        inputPeriode,
        [/focus:ring-primary-container/],
        [/primary-soft/],
      );
      await inputPeriode.focus();
      const bs9 = await gaya(inputPeriode, "boxShadow");
      catat(
        "GS-C9 focus ring computed",
        bs9.includes("rgb(15, 118, 110)"),
        `boxShadow=${bs9}`,
      );
      await potret("GS-C9-date-input-focus.png", inputPeriode);
    } else {
      catat("GS-C9 date input", false, "(input date tidak muncul)");
    }
  } else {
    catat("GS-C9 chip Pilih Tanggal", false, "(chip tidak ada)");
  }

  // ===== GS-C10 — katalog wrapper bare bg-background (404 deterministik) =====
  await gotoCachebuster(`/toko/tidak-ada-${Date.now()}`);
  const notFound = page
    .getByText("Halaman tidak ditemukan", { exact: false })
    .first();
  if (await tunggu(notFound, 30_000)) {
    const wrapper = page.locator("#root > div.min-h-screen").first();
    if ((await wrapper.count()) > 0) {
      await cekKelas("GS-C10 wrapper class", wrapper, [], [/\bbg-background\b/]);
      const bgWrapper = await gaya(wrapper, "backgroundColor");
      catat(
        "GS-C10 wrapper transparan",
        bgWrapper === "rgba(0, 0, 0, 0)",
        `backgroundColor=${bgWrapper} harap=rgba(0, 0, 0, 0)`,
      );
      const bgBody = await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor,
      );
      catat(
        "GS-C10 body global bg-background",
        bgBody === "rgb(247, 248, 250)",
        `body=${bgBody} harap=rgb(247, 248, 250)`,
      );
      await potret("GS-C10-katalog-404.png");
    } else {
      catat("GS-C10 wrapper", false, "(wrapper root min-h-screen tidak ditemukan)");
    }
  } else {
    catat("GS-C10 katalog 404", false, "(NotFound tidak muncul)");
  }

  // ===== GS-C11 — /auth loading "Memuat sesi..." (drift M1) via delay REST =====
  let lepas: (() => void) | undefined;
  const tahanan = new Promise<void>((resolve) => {
    lepas = resolve;
  });
  await page.route("**/rest/v1/businesses*", async (route) => {
    await tahanan;
    await route.continue();
  });
  try {
    await gotoCachebuster("/auth/login");
    const memuatSesi = page
      .getByText("Memuat sesi...", { exact: true })
      .first();
    if (await tunggu(memuatSesi, 20_000)) {
      await cekKelas("GS-C11 auth loading class", memuatSesi, [/\btext-text-secondary\b/], [/\btext-muted\b/]);
      await cekGaya("GS-C11 auth loading color", memuatSesi, "color", "rgb(102, 112, 133)");
      await potret("GS-C11-auth-loading.png");
    } else {
      catat("GS-C11 auth loading", false, "(teks Memuat sesi... tidak muncul)");
    }
  } finally {
    lepas?.();
    await new Promise((r) => setTimeout(r, 300));
    await page.unroute("**/rest/v1/businesses*");
  }
});
