// GAP Visual Kritis (Modul 3 / Prioritas 1 audit Fase 3) — GS-V0–GS-V33.
// RED-first: jalankan terhadap bundle pra-implementasi (SMOKE_EXPECT_BUNDLE)
// SEBELUM T2 di-push. Assertion dicatat lulus=false tanpa throw agar red-run
// selalu menghasilkan JSON utuh; GS-V0 tetap throw bila bundle salah.
// Fixture = route intercept REST (tanpa tulis DB) + fixture Siti (ACCOUNTING-RULES).
import {
  chromium,
  test,
  type Browser,
  type Locator,
  type Page,
  type Route,
} from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const baseURL =
  process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/gap-visual-kritis/red-run";
const NAMA_HASIL = process.env.SMOKE_EVIDENCE_FILE ?? "hasil-red.json";

const BIZ = "11111111-1111-1111-1111-111111111111";
const ORDER_A = "22222222-2222-2222-2222-222222222222";
const ORDER_B = "33333333-3333-3333-3333-333333333333";
const CUSTOMER_A = "44444444-4444-4444-4444-444444444444";
const CUSTOMER_B = "55555555-5555-5555-5555-555555555555";
const PRODUCT_A = "66666666-6666-6666-6666-666666666666";
const PAYMENT_A = "77777777-7777-7777-7777-777777777777";
const ITEM_A = "88888888-8888-8888-8888-888888888888";

const nowIso = new Date().toISOString();
const nowLokal = new Date();
const hariIniLokal = `${nowLokal.getFullYear()}-${String(nowLokal.getMonth() + 1).padStart(2, "0")}-15`;
const bulanLokal = hariIniLokal.slice(0, 7);
const kemarinIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,HEAD,OPTIONS",
  "access-control-allow-headers":
    "apikey,authorization,content-type,accept,accept-profile,content-profile,prefer,range,x-client-info",
};

type Mode = "order" | "reports";
type Hasil = { nama: string; lulus: boolean; detail: string };

let browser: Browser;
let page: Page;
let mode: Mode = "order";
let orderStatus = "DIKONFIRMASI";
let orderPaid = 100000;
const hasil: Hasil[] = [];

function catat(nama: string, lulus: boolean, detail: string): void {
  hasil.push({ nama, lulus, detail });
}

async function cek(nama: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
  } catch (error) {
    catat(nama, false, `error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function siap(sel: Locator): Promise<{ cls: string; el: Locator }> {
  const el = sel.first();
  await el.waitFor({ state: "attached", timeout: 12_000 });
  const cls = (await el.getAttribute("class")) ?? "";
  return { cls, el };
}

async function cekToken(
  nama: string,
  sel: Locator,
  wajib: string[],
  larang: string[] = [],
  gaya: Record<string, string> = {},
): Promise<void> {
  const { cls, el } = await siap(sel);
  const tokens = cls.split(/\s+/).filter(Boolean);
  const wajibOk = wajib.every((t) => tokens.includes(t));
  const larangOk = larang.every((t) => !tokens.includes(t));
  let gayaOk = true;
  const detailGaya: string[] = [];
  for (const [prop, harap] of Object.entries(gaya)) {
    const kebab = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
    const aktual = await el.evaluate(
      (node, p) => getComputedStyle(node as Element).getPropertyValue(p).trim(),
      kebab,
    );
    const ok = harap.startsWith("prefix:")
      ? aktual.includes(harap.slice(7))
      : aktual === harap;
    if (!ok) gayaOk = false;
    detailGaya.push(`${prop}=${aktual}${ok ? "" : ` (harap ${harap})`}`);
  }
  catat(
    nama,
    wajibOk && larangOk && gayaOk,
    `wajib=${wajibOk} larang=${larangOk} class=${cls.slice(0, 170)}${
      detailGaya.length > 0 ? ` | ${detailGaya.join(" ")}` : ""
    }`,
  );
}

async function potret(nama: string): Promise<void> {
  try {
    await page.screenshot({ path: `${EVIDENCE}/${nama}`, fullPage: true });
  } catch {
    // screenshot pelengkap
  }
}

async function halamanOrder(): Promise<void> {
  mode = "order";
  await page.goto(`${baseURL}/orders/${ORDER_A}?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.locator('[data-g8h="d1-header-card"]').waitFor({ timeout: 30_000 });
}

async function gantiStatusOrder(status: string, paid: number): Promise<void> {
  orderStatus = status;
  orderPaid = paid;
  await halamanOrder();
}

async function halamanRekap(tab: "piutang-ump" | "rekap-harian"): Promise<void> {
  mode = "reports";
  await page.goto(`${baseURL}/reports/daily?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  const chip = page.locator(`[data-tab-chip="${tab}"]`);
  await chip.waitFor({ timeout: 30_000 });
  await chip.click();
  await page.waitForTimeout(400);
}

function barisJson(table: string, url: URL): unknown {
  if (table === "businesses") {
    return [
      {
        id: BIZ,
        nama: "Dapur Uji",
        jenis: "campur",
        metode_bayar: "TRANSFER",
        onboarding_selesai: true,
        onboarding_step: 2,
      },
    ];
  }
  if (table === "v_stock_balance") return [{ product_id: PRODUCT_A, saldo: "12" }];
  if (table === "payment_reports") return [];
  if (table === "journal_bukti") return [];
  if (table === "accounts") return [];
  if (table === "v_arus_kas") return [];

  if (mode === "order") {
    if (table === "orders") {
      return [
        {
          id: ORDER_A,
          nomor: "ORD-20261217-001",
          share_token: "a".repeat(32),
          status: orderStatus,
          created_at: nowIso,
          due_date: kemarinIso,
          customer_id: CUSTOMER_A,
          ongkir: "15000",
          dp: "100000",
          metode_bayar: ["TRANSFER"],
          kurir_nama: "J&T Express",
          nomor_resi: "JP123456789",
        },
      ];
    }
    if (table === "customers") {
      return [
        {
          id: CUSTOMER_A,
          nama: "Maya Uji",
          telepon: "081234567890",
          alamat: "Jl. Melati No. 45, Kemang, Jakarta Selatan",
        },
      ];
    }
    if (table === "order_items") {
      return [
        {
          id: ITEM_A,
          order_id: ORDER_A,
          product_id: PRODUCT_A,
          qty: 3,
          harga_satuan: "75000",
          nama_produk: "Sambal Uji",
          subtotal: "225000",
          products: { nama: "Sambal Uji", foto_paths: [] },
        },
      ];
    }
    if (table === "payments") {
      return orderPaid > 0
        ? [
            {
              id: PAYMENT_A,
              order_id: ORDER_A,
              jenis: orderPaid >= 240000 ? "PELUNASAN" : "DP",
              jumlah: String(orderPaid),
              kanal: "MANUAL",
              bukti_path: null,
              created_at: nowIso,
            },
          ]
        : [];
    }
    if (table === "products") {
      return [
        {
          id: PRODUCT_A,
          nama: "Sambal Uji",
          harga_jual: "75000",
          harga_promo: null,
          stok_min: 5,
          aktif: true,
          tampil_katalog: true,
          foto_paths: [],
          created_at: nowIso,
          product_aliases: [],
        },
      ];
    }
    return [];
  }

  // mode reports
  if (table === "orders") {
    return [
      {
        id: ORDER_A,
        nomor: "ORD-20261217-001",
        share_token: "a".repeat(32),
        status: "DIKIRIM",
        created_at: nowIso,
        due_date: kemarinIso,
        customer_id: CUSTOMER_A,
        ongkir: "15000",
        dp: "100000",
        metode_bayar: ["TRANSFER"],
        kurir_nama: "J&T Express",
        nomor_resi: "JP123456789",
      },
      {
        id: ORDER_B,
        nomor: "ORD-20261217-002",
        share_token: "b".repeat(32),
        status: "DIKONFIRMASI",
        created_at: kemarinIso,
        due_date: null,
        customer_id: CUSTOMER_B,
        ongkir: "0",
        dp: "100000",
        metode_bayar: ["TRANSFER"],
        kurir_nama: null,
        nomor_resi: null,
      },
    ];
  }
  if (table === "order_items") {
    return [
      {
        id: ITEM_A,
        order_id: ORDER_A,
        product_id: PRODUCT_A,
        qty: 3,
        harga_satuan: "75000",
        nama_produk: "Sambal Uji",
        subtotal: "225000",
        products: { nama: "Sambal Uji", foto_paths: [] },
        orders: { business_id: BIZ },
      },
      {
        id: "99999999-9999-9999-9999-999999999999",
        order_id: ORDER_B,
        product_id: PRODUCT_A,
        qty: 1,
        harga_satuan: "120000",
        nama_produk: "Paket Uji",
        subtotal: "120000",
        products: { nama: "Paket Uji", foto_paths: [] },
        orders: { business_id: BIZ },
      },
    ];
  }
  if (table === "v_piutang_ump") {
    return [
      {
        business_id: BIZ,
        order_id: ORDER_A,
        nomor: "ORD-20261217-001",
        status: "DIKIRIM",
        created_at: nowIso,
        customer_nama: "Maya Uji",
        customer_telepon: "081234567890",
        total: "240000",
        piutang: "140000",
        uang_muka: "0",
      },
      {
        business_id: BIZ,
        order_id: ORDER_B,
        nomor: "ORD-20261217-002",
        status: "DIKONFIRMASI",
        created_at: kemarinIso,
        customer_nama: "Budi Uji",
        customer_telepon: "081234567891",
        total: "120000",
        piutang: "0",
        uang_muka: "100000",
      },
    ];
  }
  if (table === "v_rekap_harian") {
    return [
      {
        business_id: BIZ,
        tanggal: hariIniLokal,
        pendapatan: "240000",
        hpp: "165000",
        laba_kotor: "75000",
        kas_masuk: "240000",
        piutang: "0",
        uang_muka: "0",
        beban: "0",
      },
    ];
  }
  if (table === "v_pnl_bulan") {
    return [
      {
        business_id: BIZ,
        bulan: `${bulanLokal}-01`,
        pendapatan: "240000",
        hpp: "165000",
        beban: "0",
        laba_kotor: "75000",
      },
    ];
  }
  if (table === "v_saldo_akun") {
    return [
      { akun_kode: "1-1010", akun_nama: "Kas", saldo: "100000" },
      { akun_kode: "1-1020", akun_nama: "Bank / e-wallet", saldo: "140000" },
    ];
  }
  if (table === "payments") {
    return [{ kanal: "TRANSFER", jumlah: "240000", created_at: nowIso }];
  }
  if (table === "journal_lines") {
    const baris = [
      {
        id: "jl-today",
        entry_id: "entry-today",
        tanggal: nowIso,
        debit: "240000",
        kredit: "0",
        accounts: { kode: "1-1010", nama: "Kas" },
        journal_entries: {
          kejadian: "T2",
          reversi_dari_id: null,
          keterangan: "Pelunasan",
          order_id: ORDER_A,
          orders: { nomor: "ORD-20261217-001" },
        },
      },
      {
        id: "jl-yesterday",
        entry_id: "entry-yesterday",
        tanggal: kemarinIso,
        debit: "0",
        kredit: "100000",
        accounts: { kode: "1-1010", nama: "Kas" },
        journal_entries: {
          kejadian: "T9",
          reversi_dari_id: null,
          keterangan: "Bahan baku",
          order_id: null,
          orders: null,
        },
      },
    ];
    const entryFilter = url.searchParams.get("entry_id");
    if (entryFilter && entryFilter.startsWith("in.")) {
      return baris;
    }
    return baris;
  }
  return [];
}

test.setTimeout(600_000);

test.beforeAll(async () => {
  mkdirSync(EVIDENCE, { recursive: true });
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  page = await context.newPage();
  await page.goto(`${baseURL}/?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  if (process.env.SMOKE_SESSION_JSON) {
    const sesi = process.env.SMOKE_SESSION_JSON;
    const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
    await page.evaluate(
      ({ key, value }) => localStorage.setItem(key, value),
      { key: `sb-${ref}-auth-token`, value: sesi },
    );
  }
  await page.route("**/rest/v1/**", (route: Route) => {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: CORS, body: "" });
    }
    const url = new URL(route.request().url());
    const table = url.pathname.split("/rest/v1/")[1]?.split("/")[0] ?? "";
    return route.fulfill({
      status: 200,
      headers: CORS,
      contentType: "application/json",
      body: JSON.stringify(barisJson(table, url)),
    });
  });
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/${NAMA_HASIL}`,
    JSON.stringify(
      {
        mode: "RED-vs-bundle-pra-implementasi",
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

test("GAP Visual Kritis — GS-V0–GS-V33 vs bundle pra-implementasi", async () => {
  // ===== GS-V0 — bundle HARUS pra-implementasi (anti RED-overtake) =====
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
  const bundleAktual = await page
    .locator("script[src*='index-']")
    .first()
    .getAttribute("src");
  const bundleOk = bundleHarap !== "" && bundleAktual === `/assets/${bundleHarap}`;
  catat(
    "GS-V0 bundle pra-implementasi",
    bundleOk,
    `aktual=${bundleAktual} harap=/assets/${bundleHarap}`,
  );
  if (!bundleOk) {
    throw new Error(`RED-overtake: bundle bukan pra-implementasi (${bundleAktual} != ${bundleHarap})`);
  }

  // ===== GS-V1–V14 — orders-detail.tsx =====
  orderStatus = "DIKONFIRMASI";
  orderPaid = 100000;
  await halamanOrder();
  await potret("BEFORE-orders-detail.png");

  await cek("GS-V1 detail-header-title", async () => {
    await cekToken(
      "GS-V1 detail-header-title",
      page.locator('[data-g8h="d1-header-card"] h1'),
      ["font-currency-display", "text-headline-sm", "text-on-surface", "tracking-tight"],
      ["font-headline-md", "text-headline-md"],
      { color: "rgb(18, 28, 38)" },
    );
  });

  await cek("GS-V2 detail-status-pill", async () => {
    const pill = page.locator('[data-g8h="d1-pill"]');
    await cekToken(
      "GS-V2 detail-status-pill",
      pill,
      ["rounded-md", "bg-amber-50", "text-status-warning", "font-label-sm", "text-label-sm"],
      ["rounded-full", "bg-[#fffbeb]", "text-[#d97706]"],
      { color: "rgb(217, 119, 6)" },
    );
    // varian Lunas & Batal — token status, tanpa hex
    await gantiStatusOrder("DIKIRIM", 240000);
    const lunas = page.locator('[data-g8h="d1-pill"]');
    const clsLunas = (await siap(lunas)).cls;
    const okLunas =
      clsLunas.includes("text-status-success") &&
      !/text-\[#|bg-\[#/.test(clsLunas);
    catat("GS-V2 varian Lunas", okLunas, `class=${clsLunas.slice(0, 150)}`);
    await gantiStatusOrder("BATAL", 100000);
    const batal = page.locator('[data-g8h="d1-pill"]');
    const clsBatal = (await siap(batal)).cls;
    const okBatal =
      clsBatal.includes("text-status-danger") &&
      !/text-\[#|bg-\[#/.test(clsBatal);
    catat("GS-V2 varian Batal", okBatal, `class=${clsBatal.slice(0, 150)}`);
    // gabungkan status V2 utama: jika subvarian gagal, detail sudah tercatat
    if (!okLunas || !okBatal) {
      const idx = hasil.findIndex((h) => h.nama === "GS-V2 detail-status-pill");
      if (idx >= 0) {
        hasil[idx].lulus = false;
        hasil[idx].detail += ` | Lunas=${okLunas} Batal=${okBatal}`;
      }
    }
    await gantiStatusOrder("DIKONFIRMASI", 100000);
  });

  await cek("GS-V3 stepper-dot-active", async () => {
    await cekToken(
      "GS-V3 stepper-dot-active",
      page.locator('[data-g8h="d2-dot-active"]'),
      ["w-7", "h-7", "rounded-full", "bg-amber-500", "text-on-primary", "shadow-md"],
      ["size-9", "bg-[#f59e0b]", "text-white"],
      { width: "28px", height: "28px" },
    );
  });

  await cek("GS-V4 pay-pill-active", async () => {
    await cekToken(
      "GS-V4 pay-pill-active",
      page.locator('[data-g8h="d3-pill-aktif"]'),
      [
        "h-9",
        "px-2.5",
        "rounded-lg",
        "border-primary-container",
        "bg-secondary-container/60",
        "text-primary",
        "font-label-sm",
        "text-label-sm",
      ],
      ["bg-white", "text-sm"],
      { color: "rgb(0, 92, 85)" },
    );
  });

  await cek("GS-V5 cancel-order-button", async () => {
    await cekToken(
      "GS-V5 cancel-order-button",
      page.getByRole("button", { name: "Batalkan Pesanan" }),
      [
        "h-11",
        "px-3",
        "rounded-xl",
        "bg-error-container/50",
        "text-status-danger",
        "font-label-md",
      ],
      ["bg-transparent"],
      { color: "rgb(220, 38, 38)" },
    );
  });

  await cek("GS-V6 customer-avatar", async () => {
    await cekToken(
      "GS-V6 customer-avatar",
      page.locator('[data-g8h="d4-avatar"]'),
      ["w-11", "h-11", "rounded-full", "bg-secondary-container", "font-headline-sm", "text-headline-sm"],
      ["font-label-lg"],
    );
  });

  await cek("GS-V7 customer-wa-link", async () => {
    await cekToken(
      "GS-V7 customer-wa-link",
      page.locator('[data-g8h="d4-wa"]'),
      ["h-11", "px-3", "rounded-lg", "bg-emerald-50", "text-status-success", "font-label-md"],
      ["bg-[#ecfdf5]", "text-[#15803d]", "min-h-9"],
      { color: "rgb(21, 128, 61)" },
    );
  });

  await cek("GS-V8 shipping-address-box", async () => {
    const box = page.locator('[data-g8h="d4-alamat"]');
    const { cls } = await siap(box);
    const ok = ["p-space-md", "bg-background", "rounded-lg"].every((t) =>
      cls.split(/\s+/).includes(t),
    );
    const tolak = ["rounded-xl", "p-3"].some((t) => cls.split(/\s+/).includes(t));
    catat("GS-V8 shipping-address-box", ok && !tolak, `class=${cls.slice(0, 170)}`);
  });

  await cek("GS-V9 total-row", async () => {
    const row = page.getByText("Total Tagihan", { exact: true }).locator("..");
    await cekToken(
      "GS-V9 total-row",
      row,
      ["pt-2", "flex", "justify-between", "items-center", "font-headline-sm", "text-headline-sm"],
      ["text-sm"],
    );
  });

  await cek("GS-V10 piutang-callout", async () => {
    await cekToken(
      "GS-V10 piutang-callout",
      page.locator('[data-g8h="d7-callout"]'),
      ["bg-amber-50", "rounded-xl", "p-space-md", "flex", "flex-col", "gap-1.5"],
      ["border-[#fcd6a5]", "bg-[#fffbeb]", "p-4"],
    );
  });

  await cek("GS-V11 bottom-sticky-bar", async () => {
    const bar = page.locator('[data-g8h="d8-sticky"]');
    await cekToken(
      "GS-V11 bottom-sticky-bar",
      bar,
      [
        "fixed",
        "bottom-0",
        "left-0",
        "right-0",
        "z-40",
        "bg-surface/95",
        "backdrop-blur-lg",
        "p-space-md",
        "shadow-[0_-4px_20px_rgba(0,0,0,0.08)]",
      ],
      ["border-t", "px-4", "py-3"],
      { boxShadow: "prefix:rgba(0, 0, 0, 0.08)" },
    );
  });

  await cek("GS-V12 bottom-tagih-wa", async () => {
    const el = page.locator('[data-g8h="d8-tagih-wa"]');
    await cekToken(
      "GS-V12 bottom-tagih-wa",
      el,
      [
        "flex-1",
        "h-12",
        "rounded-xl",
        "bg-secondary-container",
        "text-on-secondary-container",
        "font-label-lg",
        "gap-1.5",
        "shadow-sm",
      ],
      ["min-h-11"],
      { backgroundColor: "rgb(189, 236, 226)", color: "rgb(65, 108, 101)" },
    );
    const style = await el.getAttribute("style");
    if (style && /#bdecf2|#415e5b/i.test(style)) {
      const idx = hasil.findIndex((h) => h.nama === "GS-V12 bottom-tagih-wa");
      if (idx >= 0) {
        hasil[idx].lulus = false;
        hasil[idx].detail += ` | style inline hex=${style}`;
      }
    }
  });

  await cek("GS-V13 bottom-catat-lunas", async () => {
    const el = page.locator('[data-g8h="d8-catat-lunas"]');
    await cekToken(
      "GS-V13 bottom-catat-lunas",
      el,
      [
        "flex-[1.4]",
        "h-12",
        "rounded-xl",
        "bg-primary-container",
        "text-on-primary",
        "font-label-lg",
        "shadow-md",
      ],
      ["flex-1", "bg-[#0f766e]", "text-white", "font-label-md"],
      { backgroundColor: "rgb(15, 118, 110)", color: "rgb(255, 255, 255)" },
    );
  });

  await cek("GS-V14 copy-literal-question", async () => {
    const sumber = readFileSync("apps/web/src/routes/orders-detail.tsx", "utf8");
    const pola = [
      /\? Daftar pesanan/g,
      /Pesanan dibatalkan \? alur kerja/g,
      /disalin \? salin manual/g,
      /\{tglDibuat\}\s*\?\s*\{/g,
      /\{order\.nama_pelanggan\}\s*\?\s*\{/g,
      /Kurir: \{order\.kurir_nama \?\? "-"\}\s*\?\s*Resi:/g,
      /\{payment\.jenis\}\s*\?\s*\{payment\.kanal\}/g,
    ];
    const hitung = pola.reduce((n, re) => n + (sumber.match(re)?.length ?? 0), 0);
    const teks = await page.locator("main").innerText();
    const domBocor = /\?\s+(Daftar|salin|alur|Resi)|Kurir: .* \? Resi/.test(teks);
    catat(
      "GS-V14 copy-literal-question",
      hitung === 0 && !domBocor,
      `sumberMatches=${hitung} (harap 0) domBocor=${domBocor}`,
    );
  });

  // ===== GS-V15–V24 — tab-piutang-ump.tsx =====
  await halamanRekap("piutang-ump");
  await page.locator("[data-piutang-item]").first().waitFor({ timeout: 30_000 });
  await potret("BEFORE-tab-piutang-ump.png");

  await cek("GS-V15 summary-card-piutang", async () => {
    await cekToken(
      "GS-V15 summary-card-piutang",
      page.locator('[data-kartu="piutang"] > div').first(),
      ["rounded-xl", "bg-surface", "p-4", "shadow-sm", "border-l-4", "border-status-warning"],
      ["rounded-card", "border-border", "p-3"],
    );
  });

  await cek("GS-V16 piutang-amount", async () => {
    await cekToken(
      "GS-V16 piutang-amount",
      page.locator('[data-nilai="piutang"]'),
      ["font-currency-display", "text-xl", "text-status-warning", "font-bold", "tabular-nums"],
      ["text-lg", "text-[#dc2626]"],
      { color: "rgb(217, 119, 6)" },
    );
  });

  await cek("GS-V17 ump-amount", async () => {
    await cekToken(
      "GS-V17 ump-amount",
      page.locator('[data-nilai="ump"]'),
      ["font-currency-display", "text-xl", "text-primary", "font-bold", "tabular-nums"],
      ["text-lg", "text-on-surface"],
      { color: "rgb(0, 92, 85)" },
    );
  });

  await cek("GS-V18 filter-chip-active", async () => {
    await cekToken(
      "GS-V18 filter-chip-active",
      page.locator('[data-filter-piutang="SEMUA"]'),
      [
        "px-3.5",
        "py-1.5",
        "rounded-full",
        "bg-primary-container",
        "text-on-primary",
        "font-label-md",
        "shrink-0",
        "shadow-sm",
      ],
      ["bg-primary", "text-xs", "text-white"],
      { backgroundColor: "rgb(15, 118, 110)" },
    );
  });

  await cek("GS-V19 filter-chip-inactive", async () => {
    await cekToken(
      "GS-V19 filter-chip-inactive",
      page.locator('[data-filter-piutang="JATUH_TEMPO"]'),
      [
        "px-3.5",
        "py-1.5",
        "rounded-full",
        "bg-surface",
        "text-on-surface-variant",
        "font-label-md",
        "border",
        "border-border",
      ],
      ["text-text-secondary", "text-xs"],
      { backgroundColor: "rgb(255, 255, 255)", color: "rgb(62, 73, 71)" },
    );
  });

  await cek("GS-V20 piutang-item-card", async () => {
    await cekToken(
      "GS-V20 piutang-item-card",
      page.locator("[data-piutang-item]").first(),
      ["rounded-xl", "bg-surface", "p-space-lg", "shadow-sm", "flex", "flex-col", "space-y-3"],
      ["rounded-card", "border-border", "p-4"],
    );
  });

  await cek("GS-V21 item-badge-tone", async () => {
    const badges = page.locator('[data-g8h="p3-badge"]');
    await badges.nth(0).waitFor({ state: "attached", timeout: 10_000 });
    const clsDanger = (await badges.nth(0).getAttribute("class")) ?? "";
    const clsWarning = (await badges.nth(1).getAttribute("class")) ?? "";
    const okDanger =
      clsDanger.includes("bg-[#FEE2E2]") &&
      clsDanger.includes("text-status-danger") &&
      !clsDanger.includes("text-[#dc2626]");
    const okWarning =
      clsWarning.includes("bg-[#FEF3C7]") &&
      clsWarning.includes("text-status-warning") &&
      !clsWarning.includes("text-[#d97706]");
    catat(
      "GS-V21 item-badge-tone",
      okDanger && okWarning,
      `danger=${okDanger} warning=${okWarning} cls0=${clsDanger.slice(0, 100)} cls1=${clsWarning.slice(0, 100)}`,
    );
  });

  await cek("GS-V22 item-action-tagih", async () => {
    await cekToken(
      "GS-V22 item-action-tagih",
      page.locator('[data-g8h="p4-tagih"]').first(),
      [
        "min-h-[42px]",
        "px-3",
        "py-2",
        "rounded-lg",
        "bg-primary-container",
        "text-on-primary",
        "font-label-md",
        "shadow-sm",
      ],
      ["bg-[#0f766e]", "text-xs", "rounded-xl"],
      { backgroundColor: "rgb(15, 118, 110)" },
    );
  });

  await cek("GS-V23 item-action-catat-lunas", async () => {
    await cekToken(
      "GS-V23 item-action-catat-lunas",
      page.locator('[data-g8h="p4-catat"]').first(),
      [
        "min-h-[42px]",
        "px-3",
        "py-2",
        "rounded-lg",
        "bg-surface-container",
        "text-primary",
        "font-label-md",
      ],
      ["bg-[#e4ebf5]", "text-[#0f766e]", "text-xs", "rounded-xl"],
      { backgroundColor: "rgb(228, 239, 253)", color: "rgb(0, 92, 85)" },
    );
  });

  await cek("GS-V24 beginner-note", async () => {
    const note = page
      .locator("p")
      .filter({ hasText: "Catatan: UMP adalah uang muka" })
      .first();
    await cekToken(
      "GS-V24 beginner-note",
      note,
      ["rounded-xl", "bg-secondary-container/40", "p-4", "flex", "items-start", "gap-2.5"],
      ["rounded-control", "bg-secondary-container/50", "px-3", "py-2"],
    );
  });

  // ===== GS-V25–V33 — tab-rekap-harian.tsx =====
  await halamanRekap("rekap-harian");
  await page.locator('[data-g8h="r1-hero"]').waitFor({ timeout: 30_000 });
  await page.locator("[data-metode-rekap]").first().waitFor({ timeout: 30_000 }).catch(() => null);
  await potret("BEFORE-tab-rekap-harian.png");

  await cek("GS-V25 tutup-kas-card", async () => {
    await cekToken(
      "GS-V25 tutup-kas-card",
      page.locator('[data-g8h="r1-hero"]'),
      ["rounded-xl", "bg-surface", "p-space-lg", "shadow-sm", "space-y-4"],
      ["rounded-card", "border-border", "p-4"],
    );
  });

  await cek("GS-V26 tutup-kas-label", async () => {
    await cekToken(
      "GS-V26 tutup-kas-label",
      page.locator('[data-g8h="r1-label-kas"]'),
      ["text-[11px]", "font-bold", "uppercase", "tracking-wider", "text-primary"],
      ["text-[#0f766e]"],
      { color: "rgb(0, 92, 85)" },
    );
  });

  await cek("GS-V27 order-count-chip", async () => {
    await cekToken(
      "GS-V27 order-count-chip",
      page.locator('[data-g8h="r1-chip-order"]'),
      ["px-2.5", "py-1", "rounded-full", "bg-secondary-container", "text-primary", "text-xs", "font-bold"],
      ["bg-[#bdecf2]", "text-[#0f766e]", "text-[10px]"],
      { backgroundColor: "rgb(189, 236, 226)", color: "rgb(0, 92, 85)", fontSize: "12px" },
    );
  });

  await cek("GS-V28 masuk-amount", async () => {
    await cekToken(
      "GS-V28 masuk-amount",
      page.locator("[data-rekap-masuk]"),
      ["font-bold", "text-[12px]", "text-status-success", "tabular-nums", "whitespace-nowrap"],
      ["text-[#15803d]", "text-sm"],
      { color: "rgb(21, 128, 61)", fontSize: "12px" },
    );
  });

  await cek("GS-V29 keluar-amount", async () => {
    await cekToken(
      "GS-V29 keluar-amount",
      page.locator("[data-rekap-keluar]"),
      ["font-bold", "text-[12px]", "text-status-danger", "tabular-nums", "whitespace-nowrap"],
      ["text-[#dc2626]", "text-sm"],
      { color: "rgb(220, 38, 38)", fontSize: "12px" },
    );
  });

  await cek("GS-V30 metode-list-row", async () => {
    await cekToken(
      "GS-V30 metode-list-row",
      page.locator("[data-metode-rekap]").first(),
      ["flex", "items-center", "justify-between", "text-text-secondary"],
      ["rounded-control", "border", "border-border", "px-3", "py-2"],
    );
  });

  await cek("GS-V31 kirim-wa-cta", async () => {
    const el = page.locator('[data-g8h="r1-cta-wa"]');
    await cekToken(
      "GS-V31 kirim-wa-cta",
      el,
      [
        "w-full",
        "min-h-[44px]",
        "rounded-xl",
        "bg-primary-container",
        "hover:bg-primary",
        "text-on-primary",
        "font-label-md",
        "font-semibold",
        "shadow-sm",
      ],
      ["bg-[#0f766e]", "hover:bg-[#0d6b64]", "min-h-10"],
      { backgroundColor: "rgb(15, 118, 110)" },
    );
    const minHeight = await el.evaluate((node) => getComputedStyle(node as Element).minHeight);
    const idx = hasil.findIndex((h) => h.nama === "GS-V31 kirim-wa-cta");
    if (minHeight !== "44px") {
      if (idx >= 0) {
        hasil[idx].lulus = false;
        hasil[idx].detail += ` | minHeight=${minHeight} (harap 44px)`;
      }
    }
    if (idx >= 0 && minHeight === "44px") {
      hasil[idx].detail += ` | minHeight=${minHeight}`;
    }
  });

  await cek("GS-V32 riwayat-day-card", async () => {
    await cekToken(
      "GS-V32 riwayat-day-card",
      page.locator("[data-rekap-hari]").first(),
      ["rounded-xl", "bg-surface", "p-4", "shadow-sm", "space-y-2"],
      ["rounded-card", "border-border"],
    );
  });

  await cek("GS-V33 riwayat-masuk-keluar + guard badge Seimbang", async () => {
    const masuk = page.locator('[data-g8h="r3-masuk"]').first();
    const keluar = page.locator('[data-g8h="r3-keluar"]').first();
    const selisih = page.locator("[data-hari-selisih]").first();
    await cekToken(
      "GS-V33 riwayat masuk",
      masuk,
      ["text-status-success"],
      ["text-[#15803d]"],
      { color: "rgb(21, 128, 61)" },
    );
    await cekToken(
      "GS-V33 riwayat keluar",
      keluar,
      ["text-status-danger"],
      ["text-[#dc2626]"],
      { color: "rgb(220, 38, 38)" },
    );
    await cekToken(
      "GS-V33 riwayat selisih",
      selisih,
      ["text-on-surface"],
      ["text-[#333333]"],
      { color: "rgb(18, 28, 38)" },
    );
    const badge = await page.getByText("Seimbang", { exact: true }).count();
    const okGuard = badge === 0;
    catat(
      "GS-V33 guard absensi badge Seimbang",
      okGuard,
      `count=${badge} (harap 0; FITUR-BARU backlog C)`,
    );
    const idx = hasil.findIndex((h) => h.nama === "GS-V33 riwayat-masuk-keluar + guard badge Seimbang");
    if (idx >= 0 && !okGuard) {
      hasil[idx].lulus = false;
      hasil[idx].detail += ` | guard badge Seimbang count=${badge}`;
    }
  });
});
