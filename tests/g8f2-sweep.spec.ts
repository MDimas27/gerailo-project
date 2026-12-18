// G8f-2 T1 — RED computed-style Tahap A (sweep Design System ke halaman seller).
// GS0 bundle pra-sweep (anti RED-overtake #115-1) + GS1–GS10 computed-style
// dengan nilai desain eksak (kutip FILE — sampel-desain.json) + fungsi ringan
// per halaman (presence). RED = catat lulus=false dengan nilai lama eksak.
// Halaman: Beranda (GS1–GS4) · Pesanan (GS5–GS7) · Produk (GS8) ·
// Pengaturan (GS9) · Smart Paste (GS10).
// Refresh suite-basi (ACC 18 Des 2026): Tahap B diselaraskan ke implementasi live —
// katalog G8i (strip bg-[#edf4ff]/70 + CTA "Pesan via WA" bg-[#005c55]), chip kurir
// buyer (rounded-full bg-secondary-container), rute auth M1 (/auth/login). Guard
// bundle GS0/GS0b + state-kosong dipertahankan. Tahap C = file terpisah (tidak disentuh).
import { chromium, expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/g8f2/red-run";

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
}

/** Computed style (kebab-case — #117-4a). */
async function gaya(sel: Locator, prop: string): Promise<string> {
  const kebab = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  return sel.evaluate((el, p) => getComputedStyle(el as Element).getPropertyValue(p).trim(), kebab);
}

/** assert nilai eksak; catat lulus=false + nilai aktual bila beda (RED). */
async function cekGaya(
  nama: string,
  sel: Locator,
  prop: string,
  harap: string,
): Promise<void> {
  const nilai = await gaya(sel, prop);
  catat(nama, nilai === harap, `${prop} aktual=${nilai || "(kosong)"} harap=${harap}`);
}

async function gotoCachebuster(jalur: string): Promise<void> {
  await page.goto(`${baseURL}${jalur}?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
}

test.beforeAll(async () => {
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  page = await context.newPage();
  if (process.env.SMOKE_SESSION_JSON) {
    const sesi = process.env.SMOKE_SESSION_JSON;
    const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
    await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.evaluate(
      ({ key, value }) => {
        localStorage.setItem(key, value);
      },
      { key: `sb-${ref}-auth-token`, value: sesi },
    );
  }
  mkdirSync(EVIDENCE, { recursive: true });
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/retest-results.json`,
    JSON.stringify(
      {
        stamp: new Date().toISOString(),
        shotDir: EVIDENCE,
        perangkat: "desktop chromium (SMOKE_DESKTOP=1, viewport 390x844)",
        lingkungan: baseURL,
        bundle: bundleHarap,
        catatan:
          "G8f-2 Tahap A/B refresh suite-basi (ACC 18 Des 2026) — bundle hash GS0/GS0b + computed-style + fungsi ringan; bukan Tahap C.",
        results: hasil,
      },
      null,
      2,
    ),
    "utf8",
  );
  await browser?.close();
});

test("G8f-2 Tahap A: computed-style GS1-GS10 vs bundle staging", async () => {
  // GS0 — bundle HARUS bundle staging yang diverifikasi (anti RED-overtake, #115-1).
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
  const bundleOk = bundleAktual === `/assets/${bundleHarap}`;
  catat("GS0 bundle", bundleOk, `aktual=${bundleAktual} harap=/assets/${bundleHarap}`);
  if (!bundleOk) {
    throw new Error(`Bundle mismatch: ${bundleAktual} != ${bundleHarap}`);
  }

  // ===== Beranda =====
  const beranda = () => page.locator("main");
  await expect(beranda().locator("a[href='/paste']")).toBeVisible({ timeout: 30_000 });

  // GS1 — CTA Smart Paste ala desain: bg-surface + text-primary-container + label-lg 15px/600
  // (beranda_operasional/code.html:104 — bg-surface text-primary-container font-label-lg).
  const ctaPaste = page.locator("main [data-cta-paste]").first();
  await cekGaya("GS1 CTA bg surface putih", ctaPaste, "backgroundColor", "rgb(255, 255, 255)");
  await cekGaya("GS1 CTA teks primary-container", ctaPaste, "color", "rgb(15, 118, 110)");
  await cekGaya("GS1 CTA label-lg 15px", ctaPaste, "fontSize", "15px");
  await cekGaya("GS1 CTA label-lg 600", ctaPaste, "fontWeight", "600");

  // GS2 — hero "Penjualan Hari Ini": kartu bg-surface putih + label text-secondary 13px
  // (code.html:24,32 — bg-surface rounded-2xl; font-label-md text-text-secondary).
  const labelHero = page.getByText("Penjualan Hari Ini", { exact: true });
  await expect(labelHero).toBeVisible({ timeout: 15_000 });
  const kartuHero = labelHero.locator("xpath=ancestor::div[contains(@class,'rounded-2xl')][1]");
  await cekGaya("GS2 hero kartu bg-surface", kartuHero, "backgroundColor", "rgb(255, 255, 255)");
  await cekGaya("GS2 hero label text-secondary", labelHero, "color", "rgb(102, 112, 133)");
  await cekGaya("GS2 hero label label-md 13px", labelHero, "fontSize", "13px");

  // GS3 — heading "Perlu Ditangani Segera": text-on-surface + label-lg 15px/600
  // (code.html:136 — font-label-lg text-label-lg text-on-surface).
  const headingTugas = page.getByText("Perlu Ditangani Segera", { exact: true });
  await cekGaya("GS3 heading on-surface", headingTugas, "color", "rgb(18, 28, 38)");
  await cekGaya("GS3 heading label-lg 15px", headingTugas, "fontSize", "15px");
  await cekGaya("GS3 heading label-lg 600", headingTugas, "fontWeight", "600");

  // GS4 — badge angka merah: bg-status-danger + text-on-primary + label-sm 11px/600
  // (code.html:136 — rounded-full bg-status-danger text-on-primary font-label-sm text-[10px]).
  const badgeAngka = page
    .locator("div:has(> h2:text('Perlu Ditangani Segera')) > span")
    .first();
  if ((await badgeAngka.count()) > 0) {
    await cekGaya("GS4 badge bg-status-danger", badgeAngka, "backgroundColor", "rgb(220, 38, 38)");
    await cekGaya("GS4 badge teks on-primary", badgeAngka, "color", "rgb(255, 255, 255)");
    // skala tidak di-assert: desain eksak memuat font-label-sm + text-[10px]
    // sekaligus (dua utility font-size — urutan CSS ambigu; desain sendiri).
  } else {
    catat("GS4 badge angka", false, "(elemen tidak ada — bucket kosong; guard state-kosong #117-7)");
  }

  // ===== Pesanan =====
  await gotoCachebuster("/orders");
  const tabPertama = page.getByRole("tab").first();
  await expect(tabPertama).toBeVisible({ timeout: 30_000 });

  // GS5 — tab lane nonaktif: bg-surface + text-on-surface-variant + label-md 13px/500 + rounded-full
  // (kelola_pesanan/code.html:43 — shrink-0 h-9 rounded-full bg-surface text-on-surface-variant font-label-md).
  const tabNonaktif = page.getByRole("tab").nth(1);
  await cekGaya("GS5 tab nonaktif bg-surface", tabNonaktif, "backgroundColor", "rgb(255, 255, 255)");
  await cekGaya("GS5 tab nonaktif on-surface-variant", tabNonaktif, "color", "rgb(62, 73, 71)");
  await cekGaya("GS5 tab nonaktif label-md 13px", tabNonaktif, "fontSize", "13px");
  // GS5 — borderRadius: rounded-full di Chrome = calc(infinity*1px) →
  // computed ~3.35e7px (desain memakai rounded-full yang sama) → assert numerik.
  const radiusTab = parseFloat(await gaya(tabNonaktif, "borderRadius"));
  catat(
    "GS5 tab nonaktif rounded-full",
    Number.isFinite(radiusTab) && radiusTab > 1000,
    `borderRadius aktual=${radiusTab}px harap=9999px / pill penuh`,
  );

  // GS6 — badge "Lunas" ala desain: teks text-status-success (transparent bg) label-sm 11px/600
  // (kelola_pesanan/code.html:297 — inline-flex text-status-success font-label-sm).
  // App saat ini: Badge success = bg-primary-soft text-success (#117-7 fallback
  // locator: filter teks eksak — data tergantung status order uji).
  let badgeLunas = page.locator("main span").filter({ hasText: /^Lunas$/i }).first();
  const badgeFallback = page.locator("main span").filter({ hasText: /^(DP|Belum)/i }).first();
  // data order async — tunggu badge muncul (guard: bila bucket kosong, catat jujur)
  await expect
    .poll(async () => Math.min(await badgeLunas.count(), 1), { timeout: 20_000, intervals: [1_000] })
    .toBeGreaterThan(0)
    .catch(() => undefined);
  if ((await badgeLunas.count()) === 0) {
    badgeLunas = badgeFallback;
  }
  if ((await badgeLunas.count()) > 0) {
    const htmlGs6 = await badgeLunas.evaluate((e) => e.outerHTML.slice(0, 160));
    catat("GS6 badge elemen", true, htmlGs6);
    await cekGaya("GS6 badge teks status-success", badgeLunas, "color", "rgb(21, 128, 61)");
    await cekGaya("GS6 badge latar transparan (teks saja)", badgeLunas, "backgroundColor", "rgba(0, 0, 0, 0)");
    await cekGaya("GS6 badge label-sm 11px", badgeLunas, "fontSize", "11px");
  } else {
    catat("GS6 badge status", false, "(badge tidak ditemukan)");
  }

  // GS7 — chip count di tab: bg-surface-container + text-primary label-sm
  // (kelola_pesanan/code.html:45 — rounded-full bg-surface-container text-primary font-label-sm).
  const chipCount = tabNonaktif.locator("span").first();
  if ((await chipCount.count()) > 0) {
    await cekGaya("GS7 chip count bg-surface-container", chipCount, "backgroundColor", "rgb(228, 239, 253)");
    await cekGaya("GS7 chip count text-primary", chipCount, "color", "rgb(0, 92, 85)");
  } else {
    catat("GS7 chip count", false, "(span count tidak ada)");
  }

  // ===== Produk =====
  await gotoCachebuster("/products");
  const chipStok = page.locator("p", { hasText: /^Stok:/ }).first();
  await expect(chipStok).toBeVisible({ timeout: 30_000 });

  // GS8 — chip stok menipis ala desain: bg-surface + text-status-warning + label-md 13px
  // (produk_stok/code.html:92 — rounded-full bg-surface text-status-warning font-label-md).
  await cekGaya("GS8 chip bg-surface", chipStok, "backgroundColor", "rgb(255, 255, 255)");
  await cekGaya("GS8 chip label-md 13px", chipStok, "fontSize", "13px");
  const warnaChip = await gaya(chipStok, "color");
  const warnaSah = ["rgb(21, 128, 61)", "rgb(217, 119, 6)", "rgb(220, 38, 38)"].includes(warnaChip);
  catat(
    "GS8 chip teks status-* sesuai kondisi stok",
    warnaSah,
    `color aktual=${warnaChip} (harap salah satu status-success/warning/danger)`,
  );

  // ===== Pengaturan =====
  await gotoCachebuster("/settings");
  const kartuLangganan = page.getByText("Langganan", { exact: true }).first();
  await expect(kartuLangganan).toBeVisible({ timeout: 30_000 });

  // GS9 — chip status paket: bg-primary-container + text-on-primary + label-sm 11px/600
  // (pengaturan_usaha/code.html:99 — rounded-full bg-primary-container text-on-primary font-label-sm).
  const chipPaket = kartuLangganan.locator("xpath=following-sibling::span[1]");
  if ((await chipPaket.count()) > 0) {
    await cekGaya("GS9 chip bg-primary-container", chipPaket, "backgroundColor", "rgb(15, 118, 110)");
    await cekGaya("GS9 chip teks on-primary", chipPaket, "color", "rgb(255, 255, 255)");
    // skala tidak di-assert: desain eksak font-label-sm + text-[10px] sekaligus.
  } else {
    catat("GS9 chip paket", false, "(chip tidak ditemukan)");
  }

  // ===== Smart Paste =====
  await gotoCachebuster("/paste");
  const textareaPaste = page.getByPlaceholder("Tempel chat pembeli di sini...");
  await expect(textareaPaste).toBeVisible({ timeout: 30_000 });
  const wrapperPaste = textareaPaste.locator("xpath=ancestor::div[1]");

  // GS10 — textarea ala desain: bg-background + text-on-surface + body-sm 12px
  // (smart_paste_whatsapp/code.html:44 — rounded-lg bg-background; font-body-sm text-body-sm text-on-surface).
  await cekGaya("GS10 textarea wrapper bg-background (desain eksak)", wrapperPaste, "backgroundColor", "rgb(247, 248, 250)");
  // fontSize tidak di-assert: Textarea shared + font-body-sm instance = dua
  // utility font-size (urutan CSS ambigu); dinyatakan jujur di evidence.
});

/** T9 — RED Tahap B (publik + auth) vs bundle pra-sweep Tahap B.
 * GS11 katalog CTA · GS12 katalog strip · GS13 /t/ chip kurir (kondisional
 * dalamPengiriman — guard state-kosong #117-7) · GS14 /t/ dot stepper aktif ·
 * auth/mulai fungsi ringan. Token & slug diambil dinamis via REST jwt (scope
 * business_id — #118-5); token TIDAK ditulis utuh ke evidence (mask PII). */
async function restTahapB(metode: string, path: string, jwt: string): Promise<{ status: number; data: unknown }> {
  const res = (await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method: metode,
    headers: { apikey: anonKey, Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" },
  })) as Response;
  const teks = await res.text();
  return { status: res.status, data: teks.length > 0 ? JSON.parse(teks) : null };
}

test("G8f-2 Tahap B: GS11-GS14 + auth ringan vs bundle staging", async () => {
  // GS0b — bundle HARUS bundle staging yang diverifikasi (anti RED-overtake).
  await gotoCachebuster("/");
  const bundleAktualB = await page.locator("script[src*='index-']").first().getAttribute("src");
  const bundleOkB = bundleAktualB === `/assets/${bundleHarap}`;
  catat("GS0b bundle Tahap B", bundleOkB, `aktual=${bundleAktualB} harap=/assets/${bundleHarap}`);
  if (!bundleOkB) {
    throw new Error(`Bundle mismatch Tahap B: ${bundleAktualB} != ${bundleHarap}`);
  }

  // jwt + slug + token (dinamis; scope business_id #118-5)
  const jwt = await page.evaluate((): string => {
    for (const kunci of Object.keys(localStorage)) {
      if (kunci.includes("-auth-token")) {
        const nilai = JSON.parse(localStorage.getItem(kunci) ?? "{}");
        return nilai?.currentSession?.access_token ?? nilai?.access_token ?? "";
      }
    }
    return "";
  });
  let slug = "";
  let tokenMask = "";
  if (jwt) {
    const biz = (await restTahapB("GET", "businesses?select=id&order=created_at.asc", jwt)) as { status: number; data: { id: string }[] };
    if (!Array.isArray(biz.data)) {
      catat("GS-b REST businesses", false, `status=${biz.status} body=${JSON.stringify(biz.data).slice(0, 120)}`);
    }
    const ids = (Array.isArray(biz.data) ? biz.data : []).map((b) => b.id);
    for (const id of ids) {
      const prof = (await restTahapB("GET", `store_profiles?business_id=eq.${id}&select=slug,katalog_aktif`, jwt)) as {
        data: { slug: string | null; katalog_aktif: boolean | null }[];
      };
      const baris = (prof.data ?? [])[0];
      if (baris?.slug && baris.katalog_aktif) {
        slug = baris.slug;
        break;
      }
    }
    for (const status of ["DIKIRIM", "SIAP_DIKIRIM", "DP_DITERIMA", "DIKONFIRMASI"]) {
      if (!ids.length) break;
      const inList = `(${ids.join(",")})`;
      // GS13 chip kurir hanya render saat dalam pengiriman + kurir terisi — pilih
      // order DIKIRIM ber-kurir (guard state-kosong #117-7).
      const filterKurir = status === "DIKIRIM" ? "&kurir_nama=not.is.null" : "";
      const o = (await restTahapB(
        "GET",
        `orders?select=share_token,kurir_nama&business_id=in.${inList}&status=eq.${status}&share_token=not.is.null&order=created_at.desc&limit=1${filterKurir}`,
        jwt,
      )) as { data: { share_token: string; kurir_nama: string | null }[] };
      const ord = (o.data ?? [])[0];
      if (ord?.share_token) {
        tokenMask = ord.share_token.slice(0, 4) + "…(masked)";
        void ord;
        (page as unknown as { __tokenG8f2?: string }).__tokenG8f2 = ord.share_token;
        break;
      }
    }
  }
  catat("GS-b data (slug/token)", slug !== "" && tokenMask !== "", `slug=${slug || "-"} token=${tokenMask || "-"}`);

  // ===== Katalog publik /toko/:slug =====
  if (slug) {
    await gotoCachebuster(`/toko/${slug}`);
    // G8i (katalog fidelity): kartu produk memakai strip bg-[#edf4ff]/70 + CTA
    // "Pesan via WA" bg-[#005c55] text-white (kelas bg-surface-container-low lama
    // tidak ada lagi) — selector diselaraskan ke implementasi live (ACC 18 Des 2026).
    const ctaKatalog = page.locator('a:has-text("Pesan via WA")').first();
    await expect(ctaKatalog).toBeVisible({ timeout: 30_000 });

    // GS11 — CTA ringkas kartu: bg-primary text-on-primary font-label-md 13px
    // (katalog_produk_publik/code.html:123 — h-9 px-3.5 rounded-lg bg-primary text-on-primary).
    await cekGaya("GS11 katalog CTA bg-primary", ctaKatalog, "backgroundColor", "rgb(0, 92, 85)");
    await cekGaya("GS11 katalog CTA teks on-primary", ctaKatalog, "color", "rgb(255, 255, 255)");
    await cekGaya("GS11 katalog CTA label-md 13px", ctaKatalog, "fontSize", "13px");

    // GS12 — strip kartu: bg-surface-container-low/70 (oklab prefix) + chip
    // ketersediaan teks status-success (palet default = RED)
    // (code.html:118 — px-space-md py-2.5 bg-surface-container-low/70; chip teks status).
    const strip = ctaKatalog.locator("xpath=ancestor::div[contains(@class,'justify-between')][1]");
    const warnaStrip = await gaya(strip, "backgroundColor");
    catat(
      "GS12 strip prefix oklab + alpha 0.7",
      warnaStrip.startsWith("oklab(") && warnaStrip.includes("/ 0.7"),
      `backgroundColor aktual=${warnaStrip} harap=oklab(... / 0.7)`,
    );
    const chipStokKatalog = strip.locator("span").first();
    if ((await chipStokKatalog.count()) > 0) {
      const warnaChipK = await gaya(chipStokKatalog, "color");
      catat(
        "GS12 chip ketersediaan teks status-success",
        warnaChipK === "rgb(21, 128, 61)" || warnaChipK === "rgb(217, 119, 6)" || warnaChipK === "rgb(220, 38, 38)",
        `color aktual=${warnaChipK} harap=status-success/warning/danger (bukan palet default)`,
      );
    }
  } else {
    catat("GS11/GS12 katalog", false, "(slug tidak tersedia — katalog_aktif false; state jujur)");
  }

  // ===== Halaman pembeli /t/:token =====
  const tokenG = (page as unknown as { __tokenG8f2?: string }).__tokenG8f2;
  if (tokenG) {
    await gotoCachebuster(`/t/${tokenG}`);
    // Card = <section> (components/ui/card.tsx) — scope ke section yang memuat
    // heading "Status terkini" (bukan div ancestor terluar).
    const kartuStatus = page
      .locator("section", { has: page.getByText("Status terkini", { exact: true }) })
      .first();
    await expect(kartuStatus).toBeVisible({ timeout: 30_000 });

    // GS13 — chip kurir (kondisional): bg-secondary-container text-on-secondary-container
    // (pelacakan_pesanan_pembeli/code.html — bg-secondary-container ... uppercase font-semibold;
    // UI-STITCH-2/G8f-2: chip rounded-full — selector lama span.rounded-md basi).
    const chipKurir = kartuStatus.locator('span[class~="bg-secondary-container"]').first();
    if ((await chipKurir.count()) > 0) {
      await cekGaya("GS13 chip kurir bg-secondary-container", chipKurir, "backgroundColor", "rgb(189, 236, 226)");
      await cekGaya("GS13 chip kurir teks on-secondary-container", chipKurir, "color", "rgb(65, 108, 101)");
      // uppercase = desain eksak (N3); teks assert tetap toLowerCase (#115-5)
    } else {
      catat("GS13 chip kurir", false, "(elemen tidak ada — order tidak dalam pengiriman; guard state-kosong #117-7)");
    }

    // GS14 — badge stepper (selesai/aktif): bg-primary-container (desain
    // pelacakan eksak); dot dalam badge = bg-on-primary (locator basi
    // span.bg-primary diganti ke badge size-6).
    const badgeStep = kartuStatus.locator("ol span.size-6").first();
    if ((await badgeStep.count()) > 0) {
      await cekGaya("GS14 badge stepper bg-primary-container", badgeStep, "backgroundColor", "rgb(15, 118, 110)");
    } else {
      catat("GS14 badge stepper", false, "(elemen tidak ada)");
    }
  } else {
    catat("GS13/GS14 /t/", false, "(token tidak tersedia — tidak ada order aktif; state jujur)");
  }

  // ===== Auth + mulai (fungsi ringan, halaman publik) =====
  // M1 Auth: rute login kini /auth/login (rute /auth lama → NotFound). Konteks utama
  // sudah punya sesi (AuthPage → redirect "/"), jadi uji halaman auth di konteks anon baru.
  const ctxAnon = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageAnon = await ctxAnon.newPage();
  await pageAnon.goto(`${baseURL}/auth/login?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await expect(pageAnon.getByRole("button", { name: /Kirim Kode Masuk/ })).toBeVisible({
    timeout: 20_000,
  });
  const authTeks = (await pageAnon.locator("main, body").first().innerText().catch(() => "")) || "";
  catat("GS-b auth halaman render", authTeks.trim().length > 40, `panjang teks=${authTeks.length}`);
  await ctxAnon.close();
  await gotoCachebuster("/mulai");
  const mulaiTeks = (await page.locator("main, body").first().innerText({ timeout: 20_000 }).catch(() => "")) || "";
  catat("GS-b mulai halaman render", mulaiTeks.trim().length > 20, `panjang teks=${mulaiTeks.length}`);
});
