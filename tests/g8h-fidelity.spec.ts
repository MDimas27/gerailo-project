// G8h T1 - RED computed-style fidelity (Detail Order D1-D9, Piutang P1-P5, Rekap R1-R4).
// GS0 bundle pra-sweep (anti RED-overtake #114-4) + GS15-GS31.
// Nilai eksak dari design/stitch/*/code.html (paritas 3/3 identik, N1).
// RED = lulus:false dengan nilai aktual. CEK0 throw bila bundle != baseline.
import { chromium, test, type Browser, type Locator, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "index-D9bh9K52.js";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/g8h/red-run";
const ORDER_ID = process.env.SMOKE_ORDER_ID ?? ""; // ORD-20261211-006 id (sisa>0)

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
}

async function gaya(sel: Locator, prop: string): Promise<string> {
  const kebab = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  return sel.evaluate((el, p) => getComputedStyle(el as Element).getPropertyValue(p).trim(), kebab);
}
async function cekGaya(nama: string, sel: Locator, prop: string, harap: string): Promise<void> {
  const n = await sel.count();
  if (n === 0) { catat(nama, false, `MISSING selector; harap ${prop}=${harap}`); return; }
  const nilai = await gaya(sel.first(), prop);
  catat(nama, nilai === harap, `${prop} aktual=${nilai || "(kosong)"} harap=${harap}`);
}
async function cekGayaPrefix(nama: string, sel: Locator, prop: string, prefix: string): Promise<void> {
  const n = await sel.count();
  if (n === 0) { catat(nama, false, `MISSING selector; harap prefix ${prefix}`); return; }
  const nilai = await gaya(sel.first(), prop);
  catat(nama, nilai.startsWith(prefix), `${prop} aktual=${nilai || "(kosong)"} harap-prefix=${prefix}`);
}

async function gotoCachebuster(jalur: string): Promise<void> {
  await page.goto(`${baseURL}${jalur}${jalur.includes("?") ? "&" : "?"}b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
}

async function rest(metode: string, path: string, jwt: string): Promise<{ status: number; data: unknown }> {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method: metode,
    headers: { apikey: anonKey, Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" },
  });
  const teks = await res.text();
  return { status: res.status, data: teks.length > 0 ? JSON.parse(teks) : null };
}

test.beforeAll(async () => {
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  page = await context.newPage();
  if (process.env.SMOKE_SESSION_JSON) {
    const sesi = process.env.SMOKE_SESSION_JSON;
    const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
    await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.evaluate(({ key, value }) => { localStorage.setItem(key, value); },
      { key: `sb-${ref}-auth-token`, value: sesi });
  }
  mkdirSync(EVIDENCE, { recursive: true });
});

test.afterAll(async () => {
  writeFileSync(`${EVIDENCE}/hasil-red.json`, JSON.stringify({ mode: "RED-vs-pra-sweep", bundleHarap, hasil }, null, 2), "utf8");
  await browser?.close();
});

test("G8h RED fidelity GS15-GS31 vs bundle pra-sweep", async () => {
  // GS0 - bundle HARUS pra-sweep (anti RED-overtake #114-4)
  await gotoCachebuster("/");
  await page.evaluate(async () => {
    if ("serviceWorker" in navigator) {
      for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    }
    if ("caches" in window) {
      await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    }
  });
  await gotoCachebuster("/");
  const bundleAktual = await page.locator("script[src*='index-']").first().getAttribute("src");
  const bundleOk = bundleAktual === `/assets/${bundleHarap}`;
  catat("GS0 bundle pra-sweep", bundleOk, `aktual=${bundleAktual} harap=/assets/${bundleHarap}`);
  if (!bundleOk) throw new Error(`RED-overtake: bundle bukan pra-sweep (${bundleAktual} != ${bundleHarap})`);

  // resolve order id (ORD-20261211-006, sisa>0)
  const jwt = await page.evaluate((): string => {
    for (const k of Object.keys(localStorage)) {
      if (k.includes("-auth-token")) {
        const v = JSON.parse(localStorage.getItem(k) ?? "{}");
        return v?.currentSession?.access_token ?? v?.access_token ?? "";
      }
    }
    return "";
  });
  let orderId = ORDER_ID;
  if (!orderId && jwt) {
    const r = await rest("GET", "orders?select=id,nomor&nomor=eq.ORD-20261211-006&limit=1", jwt);
    const rows = (r.data ?? []) as { id: string }[];
    orderId = rows[0]?.id ?? "";
  }
  catat("GS0b fixture order resolved", orderId.length > 0, `orderId=${orderId ? orderId.slice(0, 8) + "…" : "MISSING"}`);

  // ===== DETAIL ORDER (D1-D9) =====
  if (orderId) {
    await gotoCachebuster(`/orders/${orderId}`);
    await page.waitForTimeout(1500);

    // GS15 D1 header pill
    const pillStatus = page.locator("[data-g8h='d1-pill']").first();
    await cekGaya("GS15 D1 pill bg amber-50", pillStatus, "backgroundColor", "rgb(255, 251, 235)");
    await cekGaya("GS15 D1 pill color warning", pillStatus, "color", "rgb(217, 119, 6)");
    const kartuHeader = page.locator("[data-g8h='d1-header-card']").first();
    await cekGaya("GS15 D1 header card bg surface", kartuHeader, "backgroundColor", "rgb(255, 255, 255)");
    const salinBtn = page.locator("[data-g8h='d1-salin-nomor']").first();
    catat("GS15 D1 tombol salin nomor ada", (await salinBtn.count()) > 0, `count=${await salinBtn.count()}`);

    // GS16 D2 stepper
    const dotDone = page.locator("[data-g8h='d2-dot-done']").first();
    await cekGaya("GS16 D2 dot selesai bg primary-container", dotDone, "backgroundColor", "rgb(15, 118, 110)");
    await cekGaya("GS16 D2 dot selesai color white", dotDone, "color", "rgb(255, 255, 255)");
    const dotActive = page.locator("[data-g8h='d2-dot-active']").first();
    await cekGaya("GS16 D2 dot aktif bg warning", dotActive, "backgroundColor", "rgb(245, 158, 11)");
    const badgeStep = page.locator("[data-g8h='d2-badge-langkah']").first();
    await cekGaya("GS16 D2 badge bg amber-50", badgeStep, "backgroundColor", "rgb(255, 251, 235)");
    await cekGaya("GS16 D2 badge color warning", badgeStep, "color", "rgb(217, 119, 6)");

    // GS17 D3 panel kelola status
    const pillAktif = page.locator("[data-g8h='d3-pill-aktif']").first();
    await cekGaya("GS17 D3 pill aktif border primary-container", pillAktif, "borderColor", "rgb(15, 118, 110)");
    await cekGaya("GS17 D3 pill aktif text primary", pillAktif, "color", "rgb(0, 92, 85)");
    const barisTahapAktif = page.locator("[data-g8h='d3-tahap-aktif']").first();
    await cekGayaPrefix("GS17 D3 tahap aktif bg oklab", barisTahapAktif, "backgroundColor", "oklab(");
    const ctaLanjut = page.locator("[data-g8h='d3-cta-lanjut']").first();
    await cekGaya("GS17 D3 CTA lanjut bg primary-container", ctaLanjut, "backgroundColor", "rgb(15, 118, 110)");
    await cekGaya("GS17 D3 CTA lanjut color white", ctaLanjut, "color", "rgb(255, 255, 255)");

    // GS18 D4 pelanggan
    const avatar = page.locator("[data-g8h='d4-avatar']").first();
    await cekGaya("GS18 D4 avatar bg secondary-container", avatar, "backgroundColor", "rgb(189, 236, 226)");
    await cekGaya("GS18 D4 avatar color on-secondary", avatar, "color", "rgb(65, 108, 101)");
    const avatarW = await (async () => { const n = await avatar.count(); return n ? await gaya(avatar.first(), "width") : "MISSING"; })();
    catat("GS18 D4 avatar width 44px", avatarW === "44px", `width aktual=${avatarW} harap=44px`);
    const waBtn = page.locator("[data-g8h='d4-wa']").first();
    await cekGaya("GS18 D4 WA bg emerald-50", waBtn, "backgroundColor", "rgb(236, 253, 245)");
    await cekGaya("GS18 D4 WA color success", waBtn, "color", "rgb(21, 128, 61)");
    const blokAlamat = page.locator("[data-g8h='d4-alamat']").first();
    await cekGaya("GS18 D4 alamat bg background", blokAlamat, "backgroundColor", "rgb(247, 248, 250)");

    // GS19 D5 item
    const foto = page.locator("[data-g8h='d5-foto']").first();
    const fotoW = await (async () => { const n = await foto.count(); return n ? await gaya(foto.first(), "width") : "MISSING"; })();
    const fotoH = await (async () => { const n = await foto.count(); return n ? await gaya(foto.first(), "height") : "MISSING"; })();
    catat("GS19 D5 foto 64x64", fotoW === "64px" && fotoH === "64px", `aktual=${fotoW}x${fotoH} harap=64pxx64px`);
    const chipVarian = page.locator("[data-g8h='d5-chip-varian']").first();
    await cekGaya("GS19 D5 chip varian bg surface-container", chipVarian, "backgroundColor", "rgb(228, 239, 253)");
    await cekGaya("GS19 D5 chip varian color on-surface-variant", chipVarian, "color", "rgb(62, 73, 71)");
    const badgeStok = page.locator("[data-g8h='d5-badge-stok']").first();
    await cekGaya("GS19 D5 badge stok bg emerald-50", badgeStok, "backgroundColor", "rgb(236, 253, 245)");
    await cekGaya("GS19 D5 badge stok color success", badgeStok, "color", "rgb(21, 128, 61)");

    // GS20 D6 rincian+audit
    const audit = page.locator("[data-g8h='d6-audit']").first();
    await cekGaya("GS20 D6 audit bg surface-container-low", audit, "backgroundColor", "rgb(237, 244, 255)");
    const totalNilai = page.locator("[data-g8h='d6-total']").first();
    await cekGaya("GS20 D6 total color primary-container", totalNilai, "color", "rgb(15, 118, 110)");
    const bodyText = (await page.locator("main").innerText()).toLowerCase();
    for (const forbidden of ["gajian", "#trx-", "divalidasi oleh", "diverifikasi"]) {
      catat(`GS20 D6 absen '${forbidden}'`, !bodyText.includes(forbidden), `ditemukan=${bodyText.includes(forbidden)}`);
    }

    // GS21 D7 callout piutang
    const callout = page.locator("[data-g8h='d7-callout']").first();
    await cekGaya("GS21 D7 callout bg amber-50", callout, "backgroundColor", "rgb(255, 251, 235)");
    const angkaPiutang = page.locator("[data-g8h='d7-angka']").first();
    await cekGaya("GS21 D7 angka color warning", angkaPiutang, "color", "rgb(217, 119, 6)");

    // GS22 D8 sticky bar
    const sticky = page.locator("[data-g8h='d8-sticky']").first();
    const pos = await (async () => { const n = await sticky.count(); return n ? await gaya(sticky.first(), "position") : "MISSING"; })();
    catat("GS22 D8 sticky fixed/sticky", pos === "fixed" || pos === "sticky", `position=${pos}`);
    const tagihWa = page.locator("[data-g8h='d8-tagih-wa']").first();
    await cekGaya("GS22 D8 tagih bg secondary-container", tagihWa, "backgroundColor", "rgb(189, 236, 226)");
    await cekGaya("GS22 D8 tagih color on-secondary", tagihWa, "color", "rgb(65, 108, 101)");
    const catatLunas = page.locator("[data-g8h='d8-catat-lunas']").first();
    await cekGaya("GS22 D8 catat bg primary-container", catatLunas, "backgroundColor", "rgb(15, 118, 110)");
    await cekGaya("GS22 D8 catat color white", catatLunas, "color", "rgb(255, 255, 255)");

    // GS23 D9 modal (buka dulu)
    if ((await catatLunas.count()) > 0) {
      await catatLunas.first().click().catch(() => {});
      await page.waitForTimeout(400);
    }
    const sheet = page.locator("[data-g8h='d9-sheet']").first();
    const sheetRad = await (async () => { const n = await sheet.count(); return n ? await gaya(sheet.first(), "borderTopLeftRadius") : "MISSING"; })();
    catat("GS23 D9 sheet radius 16px", sheetRad === "16px", `borderTopLeftRadius=${sheetRad}`);
    const panelSisa = page.locator("[data-g8h='d9-sisa-panel']").first();
    await cekGaya("GS23 D9 panel sisa bg surface-container-low", panelSisa, "backgroundColor", "rgb(237, 244, 255)");
    const badgePelunasan = page.locator("[data-g8h='d9-badge-pelunasan']").first();
    await cekGaya("GS23 D9 badge bg amber-100", badgePelunasan, "backgroundColor", "rgb(254, 243, 199)");
    await cekGaya("GS23 D9 badge color warning", badgePelunasan, "color", "rgb(217, 119, 6)");
    const bodyAll = (await page.content()).toLowerCase();
    catat("GS23 D9 ref transfer absen", !bodyAll.includes("no. referensi") && !bodyAll.includes("referensi transfer"), `adaRef=${bodyAll.includes("referensi")}`);

    // GS31 (sebagian: sticky harus ada pada sisa>0)
    catat("GS31 sticky tampil saat sisa>0", (await sticky.count()) > 0, `count=${await sticky.count()}`);
  } else {
    catat("DETAIL ORDER SKIP", false, "orderId tidak ditemukan");
  }

  // ===== PIUTANG (P1-P5) =====
  await gotoCachebuster("/reports/daily");
  await page.waitForTimeout(1500);
  // klik tab Piutang & UMP
  const tabPiutang = page.getByRole("button", { name: /piutang/i }).first();
  if ((await tabPiutang.count()) > 0) await tabPiutang.click();
  await page.waitForTimeout(800);

  const kartuPiutang = page.locator("[data-g8h='p1-piutang']").first();
  const blw = await (async () => { const n = await kartuPiutang.count(); return n ? await gaya(kartuPiutang.first(), "borderLeftWidth") : "MISSING"; })();
  catat("GS24 P1 border-left 4px", blw === "4px", `borderLeftWidth=${blw}`);
  await cekGaya("GS24 P1 border-left amber", kartuPiutang, "borderLeftColor", "rgb(217, 119, 6)");
  const angkaPiutangCard = page.locator("[data-g8h='p1-piutang-angka']").first();
  await cekGaya("GS24 P1 angka warning", angkaPiutangCard, "color", "rgb(217, 119, 6)");
  const kartuUmp = page.locator("[data-g8h='p1-ump']").first();
  await cekGaya("GS24 P1 UMP border primary", kartuUmp, "borderLeftColor", "rgb(0, 92, 85)");

  const chipAktif = page.locator("[data-g8h='p2-chip-aktif']").first();
  await cekGaya("GS25 P2 chip aktif bg primary-container", chipAktif, "backgroundColor", "rgb(15, 118, 110)");
  await cekGaya("GS25 P2 chip aktif color white", chipAktif, "color", "rgb(255, 255, 255)");
  const chipNon = page.locator("[data-g8h='p2-chip-nonaktif']").first();
  await cekGaya("GS25 P2 chip nonaktif bg surface", chipNon, "backgroundColor", "rgb(255, 255, 255)");
  await cekGaya("GS25 P2 chip nonaktif color on-surface-variant", chipNon, "color", "rgb(62, 73, 71)");

  const avatarP = page.locator("[data-g8h='p3-avatar']").first();
  const aw = await (async () => { const n = await avatarP.count(); return n ? await gaya(avatarP.first(), "width") : "MISSING"; })();
  catat("GS26 P3 avatar 40px", aw === "40px", `width=${aw}`);
  await cekGaya("GS26 P3 avatar bg secondary-container", avatarP, "backgroundColor", "rgb(189, 236, 226)");
  const badgeDp = page.locator("[data-g8h='p3-badge-dp']").first();
  await cekGaya("GS26 P3 badge DP bg amber-100", badgeDp, "backgroundColor", "rgb(254, 243, 199)");
  await cekGaya("GS26 P3 badge DP color warning", badgeDp, "color", "rgb(217, 119, 6)");
  const stripInfo = page.locator("[data-g8h='p3-strip']").first();
  await cekGaya("GS26 P3 strip bg surface-container-low", stripInfo, "backgroundColor", "rgb(237, 244, 255)");
  const ctaTagih = page.locator("[data-g8h='p4-tagih']").first();
  await cekGaya("GS26 P4 Tagih bg primary-container", ctaTagih, "backgroundColor", "rgb(15, 118, 110)");
  const ctaTagihH = await (async () => { const n = await ctaTagih.count(); return n ? parseFloat(await gaya(ctaTagih.first(), "minHeight")) : NaN; })();
  catat("GS26 P4 Tagih minHeight>=42", Number.isFinite(ctaTagihH) && ctaTagihH >= 42, `minHeight=${ctaTagihH}`);
  const ctaCatat = page.locator("[data-g8h='p4-catat']").first();
  await cekGaya("GS26 P4 Catat bg surface-container", ctaCatat, "backgroundColor", "rgb(228, 239, 253)");
  await cekGaya("GS26 P4 Catat color primary", ctaCatat, "color", "rgb(0, 92, 85)");

  const infoBox = page.locator("[data-g8h='p5-info']").first();
  await cekGayaPrefix("GS27 P5 info bg oklab alpha", infoBox, "backgroundColor", "oklab(");
  const infoIcon = page.locator("[data-g8h='p5-info-icon']").first();
  await cekGaya("GS27 P5 ikon color primary", infoIcon, "color", "rgb(0, 92, 85)");

  // ===== REKAP HARIAN (R1-R4) =====
  const tabRekap = page.getByRole("button", { name: /rekap harian/i }).first();
  if ((await tabRekap.count()) > 0) await tabRekap.click();
  await page.waitForTimeout(800);

  const labelKas = page.locator("[data-g8h='r1-label-kas']").first();
  await cekGaya("GS28 R1 label uppercase", labelKas, "textTransform", "uppercase");
  await cekGaya("GS28 R1 label color primary", labelKas, "color", "rgb(0, 92, 85)");
  const chipOrder = page.locator("[data-g8h='r1-chip-order']").first();
  await cekGaya("GS28 R1 chip bg secondary-container", chipOrder, "backgroundColor", "rgb(189, 236, 226)");
  await cekGaya("GS28 R1 chip color primary", chipOrder, "color", "rgb(0, 92, 85)");
  const selSelisih = page.locator("[data-g8h='r1-selisih']").first();
  await cekGayaPrefix("GS28 R1 selisih bg oklab", selSelisih, "backgroundColor", "oklab(");
  const ctaWa = page.locator("[data-g8h='r1-cta-wa']").first();
  await cekGaya("GS28 R1 CTA bg primary-container", ctaWa, "backgroundColor", "rgb(15, 118, 110)");
  const ctaWaH = await (async () => { const n = await ctaWa.count(); return n ? parseFloat(await gaya(ctaWa.first(), "minHeight")) : NaN; })();
  catat("GS28 R1 CTA minHeight>=44", Number.isFinite(ctaWaH) && ctaWaH >= 44, `minHeight=${ctaWaH}`);

  const subBaris = page.locator("[data-g8h='r3-subbaris']").first();
  const subTxt = (await subBaris.count()) > 0 ? ((await subBaris.first().innerText()).toLowerCase()) : "MISSING";
  catat("GS29 R3 subbaris order+pengeluaran", /order/.test(subTxt) && /pengeluaran/.test(subTxt), `teks=${subTxt}`);
  const masukVal = page.locator("[data-g8h='r3-masuk']").first();
  await cekGaya("GS29 R3 masuk color success", masukVal, "color", "rgb(21, 128, 61)");
  const keluarVal = page.locator("[data-g8h='r3-keluar']").first();
  await cekGaya("GS29 R3 keluar color danger", keluarVal, "color", "rgb(220, 38, 38)");
  const gridHari = page.locator("[data-g8h='r3-grid']").first();
  await cekGaya("GS29 R3 grid border-top", gridHari, "borderTopColor", "rgb(230, 233, 237)");
  const pageText = (await page.locator("main").innerText()).toLowerCase();
  catat("GS29 R3 absen 'seimbang'", !pageText.includes("seimbang"), `adaSeimbang=${pageText.includes("seimbang")}`);

  // GS30 guard kejujuran (lintas halaman - cek halaman detail yg masih terbuka sebelumnya? buka lagi)
  if (orderId) {
    await gotoCachebuster(`/orders/${orderId}`);
    await page.waitForTimeout(1000);
    const t = (await page.locator("main").innerText()).toLowerCase();
    for (const bad of ["gajian", "#trx-", "divalidasi oleh", "diverifikasi", "loyal", "order ke-", "catatan tahap ini", "koreksi ke tahap sebelumnya", "pesanan via whatsapp"]) {
      catat(`GS30 absen '${bad}'`, !t.includes(bad), `ditemukan=${t.includes(bad)}`);
    }
  }

  const fail = hasil.filter((h) => !h.lulus);
  console.log(`G8h RED: ${hasil.length - fail.length}/${hasil.length} lulus, ${fail.length} FAIL`);
});
