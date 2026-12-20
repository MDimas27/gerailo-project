// Modul 4 Fase 0 — Landing v4 (/mulai) — GS-L0–GS-L15.
// RED-first: jalankan terhadap bundle pra-implementasi (SMOKE_EXPECT_BUNDLE)
// SEBELUM T2 di-push. Assertion dicatat lulus=false tanpa throw agar red-run
// selalu menghasilkan JSON utuh; GS-L0 tetap throw bila bundle salah.
// Fixture: design/stitch/landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm/code.html
// + docs/UI-UX.md §2 + Gerailo_Blueprint v2.8 §12.2 + kontrak copy plan.
import { chromium, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL =
  process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE =
  process.env.SMOKE_EVIDENCE ?? "docs/evidence/fase-0-landing-v4/red-run";
const SHOT_DIR = process.env.SMOKE_SHOT_DIR ?? EVIDENCE;
const NAMA_HASIL = process.env.SMOKE_EVIDENCE_FILE ?? "hasil-red.json";
const SHOT_PREFIX = process.env.SMOKE_SHOT_PREFIX ?? "BEFORE";

type Hasil = { nama: string; lulus: boolean; detail: string };

test.setTimeout(240_000);

let browser: Browser;
let desktop: Page;
let hp: Page;
const hasil: Hasil[] = [];
const consoleErrors: string[] = [];
const pageErrors: string[] = [];
const apiRequests: string[] = [];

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

async function teks(page: Page): Promise<string> {
  return ((await page.locator("body").innerText().catch(() => "")) || "").replace(/\s+/g, " ").trim();
}

async function jumlah(page: Page, selector: string): Promise<number> {
  return page.locator(selector).count();
}

async function atribut(page: Page, selector: string, nama: string): Promise<string> {
  if ((await page.locator(selector).count()) === 0) return "";
  return (await page.locator(selector).first().getAttribute(nama)) ?? "";
}

async function gaya(page: Page, selector: string, prop: string): Promise<string> {
  if ((await page.locator(selector).count()) === 0) return "";
  const kebab = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  return (
    (await page
      .locator(selector)
      .first()
      .evaluate(
        (node, p) => getComputedStyle(node as Element).getPropertyValue(p).trim(),
        kebab,
      )
      .catch(() => "")) || ""
  );
}

async function ukuran(page: Page, selector: string): Promise<{ w: number; h: number }> {
  const el = page.locator(selector).first();
  if ((await page.locator(selector).count()) === 0) return { w: 0, h: 0 };
  const box = await el.boundingBox().catch(() => null);
  return { w: box?.width ?? 0, h: box?.height ?? 0 };
}

async function potret(page: Page, nama: string): Promise<void> {
  try {
    await page.screenshot({ path: `${SHOT_DIR}/${nama}`, fullPage: true });
  } catch {
    // screenshot pelengkap
  }
}

async function potretElemen(page: Page, selector: string, nama: string): Promise<void> {
  try {
    const el = page.locator(selector).first();
    if ((await el.count()) === 0) return;
    await el.scrollIntoViewIfNeeded().catch(() => undefined);
    await page.waitForTimeout(120);
    await el.screenshot({ path: `${SHOT_DIR}/${nama}` });
  } catch {
    // screenshot pelengkap
  }
}

test.beforeAll(async () => {
  mkdirSync(EVIDENCE, { recursive: true });
  mkdirSync(SHOT_DIR, { recursive: true });
  browser = await chromium.launch();
  const ctxDesktop = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const ctxHp = await browser.newContext({ viewport: { width: 390, height: 844 } });
  desktop = await ctxDesktop.newPage();
  hp = await ctxHp.newPage();
  desktop.setDefaultTimeout(1500);
  hp.setDefaultTimeout(1500);
  for (const p of [desktop, hp]) {
    p.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text().slice(0, 260));
    });
    p.on("pageerror", (e) => pageErrors.push(String(e).slice(0, 260)));
    p.on("request", (r) => {
      const u = r.url();
      if (u.includes("/rest/v1/") || u.includes("/rpc/")) apiRequests.push(u.slice(0, 160));
    });
  }
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/${NAMA_HASIL}`,
    JSON.stringify(
      {
        mode: "RED-vs-mulai-minimal",
        stamp: new Date().toISOString(),
        bundleHarap,
        hasil,
        consoleErrors,
        pageErrors,
        apiRequests,
      },
      null,
      2,
    ),
    "utf8",
  );
  await browser?.close();
});

test("Landing v4 — GS-L0–GS-L15 vs /mulai minimal pra-implementasi", async () => {
  // ===== GS-L0 — bundle gate (anti RED-overtake) =====
  await desktop.goto(`${baseURL}/mulai?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await desktop.waitForTimeout(1200);
  const bundleAktual =
    (await desktop.locator("script[src*='index-']").first().getAttribute("src")) ?? "";
  const bundleOk = bundleHarap !== "" && bundleAktual === `/assets/${bundleHarap}`;
  catat("GS-L0 bundle pra-implementasi", bundleOk, `aktual=${bundleAktual} harap=/assets/${bundleHarap}`);
  if (!bundleOk) {
    throw new Error(`RED-overtake: bundle bukan pra-implementasi (${bundleAktual} != /assets/${bundleHarap})`);
  }
  await hp.goto(`${baseURL}/mulai?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await hp.waitForTimeout(1200);
  await potret(desktop, `${SHOT_PREFIX}-mulai-desktop.png`);
  await potret(hp, `${SHOT_PREFIX}-mulai-hp.png`);

  // ===== GS-L1 — header/nav + anchor + CTA =====
  await cek("GS-L1a header sticky + brand", async () => {
    const hdr = '[data-landing="header"]';
    const n = await jumlah(desktop, hdr);
    const pos = await gaya(desktop, hdr, "position");
    const hrefBrand = await atribut(desktop, `${hdr} a[data-landing="brand"]`, "href");
    const logo = await desktop
      .locator(`${hdr} a[data-landing="brand"] img`)
      .first()
      .evaluate((el) => ({
        src: el.getAttribute("src") ?? "",
        naturalWidth: (el as HTMLImageElement).naturalWidth,
      }))
      .catch(() => ({ src: "", naturalWidth: 0 }));
    const logoOk = logo.src === "/icons/icon-192.png" && logo.naturalWidth > 0;
    catat(
      "GS-L1a header sticky + brand",
      n > 0 && pos === "sticky" && hrefBrand === "/mulai" && logoOk,
      `header=${n} position=${pos} brandHref=${hrefBrand} logo=${logo.src}/natural=${logo.naturalWidth}`,
    );
  });
  await cek("GS-L1b nav anchors lengkap", async () => {
    const anchors = ["#akar-masalah", "#sebelum-sesudah", "#pilar-solusi", "#harga"];
    const hdr = 'header[data-landing="header"]';
    const ada = await Promise.all(
      anchors.map(async (a) => (await jumlah(desktop, `${hdr} a[href="${a}"]`)) > 0),
    );
    catat(
      "GS-L1b nav anchors lengkap",
      ada.every(Boolean),
      anchors.map((a, i) => `${a}=${ada[i]}`).join(" "),
    );
  });
  await cek("GS-L1c link Masuk & CTA header", async () => {
    const hdr = 'header[data-landing="header"]';
    const masuk = await atribut(desktop, `${hdr} a[data-landing="cta-masuk"]`, "href");
    const cta = await atribut(desktop, `${hdr} a[data-landing="cta-header"]`, "href");
    const ctaText = (
      await desktop.locator(`${hdr} [data-landing="cta-header"]`).first().innerText().catch(() => "")
    ).trim();
    const ctaVisibleHp = await hp.locator(`${hdr} [data-landing="cta-header"]`).first().isVisible().catch(() => false);
    catat(
      "GS-L1c link Masuk & CTA header",
      masuk === "/auth/login" && cta === "/auth/register" && /Mulai Gratis/i.test(ctaText) && ctaVisibleHp,
      `masuk=${masuk} cta=${cta} text="${ctaText}" visibleHp=${ctaVisibleHp}`,
    );
  });

  // ===== GS-L2 — hero + trust =====
  await cek("GS-L2a hero H1 + subteks", async () => {
    const h1 = ((await desktop.locator('[data-landing="hero"] h1').first().innerText().catch(() => "")) || "").replace(/\s+/g, " ").trim();
    const sub = ((await desktop.locator('[data-landing="hero-sub"]').first().innerText().catch(() => "")) || "").replace(/\s+/g, " ").trim();
    catat(
      "GS-L2a hero H1 + subteks",
      h1.includes("Mulai & Besarkan Usaha Tanpa Takut Salah Hitung, Tanpa Terlihat Kecil.") &&
        /chat WhatsApp/i.test(sub),
      `h1="${h1.slice(0, 100)}" sub=${sub.slice(0, 80)}`,
    );
  });
  await cek("GS-L2b badge trust hero", async () => {
    const t = await desktop.locator('[data-landing="hero"]').first().innerText().catch(() => "");
    catat(
      "GS-L2b badge trust hero",
      /Tanpa rumus Excel/i.test(t) && /Pembayaran langsung ke rekeningmu/i.test(t),
      `trustExcel=${/Tanpa rumus Excel/i.test(t)} trustBayar=${/Pembayaran langsung ke rekeningmu/i.test(t)}`,
    );
  });
  await cek("GS-L2c CTA hero + sekunder", async () => {
    const cta = await atribut(desktop, 'a[data-landing="cta-hero"]', "href");
    const ctaText = ((await desktop.locator('a[data-landing="cta-hero"]').first().innerText().catch(() => "")) || "").trim();
    const lihat = await atribut(desktop, 'a[data-landing="cta-lihat"]', "href");
    catat(
      "GS-L2c CTA hero + sekunder",
      cta === "/auth/register" && /Mulai Gratis Sekarang/i.test(ctaText) && lihat === "#sebelum-sesudah",
      `cta=${cta} text="${ctaText}" lihat=${lihat}`,
    );
  });

  // ===== GS-L3 — akar masalah =====
  await cek("GS-L3a heading akar masalah", async () => {
    const t = await desktop.locator("#akar-masalah").innerText().catch(() => "");
    catat(
      "GS-L3a heading akar masalah",
      t.includes("Banyak Usaha Bagus Gagal Bertahan Bukan Karena Sepi Pembeli, Tapi Karena 3 Hal Ini"),
      `akarMasalah=${(await jumlah(desktop, "#akar-masalah"))}`,
    );
  });
  await cek("GS-L3b tiga kartu masalah", async () => {
    const t = await desktop.locator("#akar-masalah").innerText().catch(() => "");
    const n = await jumlah(desktop, '#akar-masalah [data-landing="masalah-card"]');
    const judul = [
      "Takut Salah Hitung HPP & Uang Tercampur",
      "Pembeli Ragu Karena Terlihat",
      "Operasional Keteteran & Tagihan Terlupa",
    ];
    catat(
      "GS-L3b tiga kartu masalah",
      n === 3 && judul.every((j) => t.includes(j)),
      `cards=${n} judul=${judul.map((j) => t.includes(j)).join(",")}`,
    );
  });

  // ===== GS-L4 — sebelum vs sesudah =====
  await cek("GS-L4a heading sebelum-sesudah", async () => {
    const t = await desktop.locator("#sebelum-sesudah").innerText().catch(() => "");
    catat(
      "GS-L4a heading sebelum-sesudah",
      t.includes("Kendala Sebelum vs Ketenangan Sesudah Pakai Gerailo"),
      `sebelumSesudah=${(await jumlah(desktop, "#sebelum-sesudah"))}`,
    );
  });
  await cek("GS-L4b kolom sebelum + sesudah", async () => {
    const t = await desktop.locator("#sebelum-sesudah").innerText().catch(() => "");
    const sebelum = await jumlah(desktop, '#sebelum-sesudah [data-landing="sebelum"]');
    const sesudah = await jumlah(desktop, '#sebelum-sesudah [data-landing="sesudah"]');
    catat(
      "GS-L4b kolom sebelum + sesudah",
      sebelum > 0 && sesudah > 0 && /sebelum/i.test(t) && /sesudah/i.test(t),
      `sebelum=${sebelum} sesudah=${sesudah}`,
    );
  });

  await potretElemen(desktop, "#sebelum-sesudah", "CEK3-sesudah-tanpa-segera-hadir-desktop.png");
  await potretElemen(hp, "#sebelum-sesudah", "CEK3-sesudah-tanpa-segera-hadir-hp.png");

  // ===== GS-L5 — pilar solusi + Work Mode live (pasca Work Order produksi) =====
  await cek("GS-L5a heading pilar solusi", async () => {
    const t = await desktop.locator("#pilar-solusi").innerText().catch(() => "");
    catat(
      "GS-L5a heading pilar solusi",
      t.includes("Dirancang Agar Pemula Merasa Mampu, dan Klien Merasa Yakin"),
      `pilar=${(await jumlah(desktop, "#pilar-solusi"))}`,
    );
  });
  await cek("GS-L5b tiga kartu pilar", async () => {
    const t = await desktop.locator("#pilar-solusi").innerText().catch(() => "");
    const n = await jumlah(desktop, '#pilar-solusi [data-landing="pilar-card"]');
    const judul = [
      "Pencatatan Keuangan & HPP untuk Orang Awam",
      "Katalog, Transaksi & Tracking Sekelas Brand",
      "Kelola Pesanan & Pengerjaan Bertahap dalam Satu Pintu",
    ];
    catat(
      "GS-L5b tiga kartu pilar",
      n === 3 && judul.every((j) => t.includes(j)),
      `cards=${n} judul=${judul.map((j) => t.includes(j)).join(",")}`,
    );
  });
  await cek("GS-L5c Pilar 3 Work Mode live tanpa Segera hadir", async () => {
    const t = await desktop.locator("#pilar-solusi").innerText().catch(() => "");
    const badge = await jumlah(desktop, '#pilar-solusi [data-landing="segera-hadir"]');
    const liveOk =
      /jasa & proyek/i.test(t) &&
      /checklist/i.test(t) &&
      /foto progres/i.test(t) &&
      /serah terima/i.test(t);
    catat(
      "GS-L5c Pilar 3 Work Mode live tanpa Segera hadir",
      badge === 0 && !/Segera hadir/i.test(t) && liveOk,
      `badge=${badge} segera=${/Segera hadir/i.test(t)} jasaProyek=${/jasa & proyek/i.test(t)} live=${liveOk}`,
    );
  });
  await potretElemen(desktop, "#pilar-solusi", "CEK1-pilar-workmode-live-desktop.png");
  await potretElemen(hp, "#pilar-solusi", "CEK1-pilar-workmode-live-hp.png");

  // ===== GS-L6 — kredibilitas / contoh perhitungan =====
  await cek("GS-L6a heading kredibilitas", async () => {
    const t = await desktop.locator('[data-landing="kredibilitas"]').innerText().catch(() => "");
    const has = (await jumlah(desktop, '[data-landing="kredibilitas"]')) > 0;
    catat(
      "GS-L6a heading kredibilitas",
      has && t.includes("Satu Order Masuk") && /Dua Dampak Sekaligus Otomatis/i.test(t),
      `ada=${has} heading=${/Dua Dampak Sekaligus Otomatis/i.test(t)}`,
    );
  });
  await cek("GS-L6b contoh perhitungan statis", async () => {
    const t = await desktop.locator('[data-landing="kredibilitas"]').innerText().catch(() => "");
    const ok =
      /Contoh perhitungan/i.test(t) &&
      t.includes("Rp450.000") &&
      t.includes("Rp260.000") &&
      t.includes("Rp190.000");
    catat("GS-L6b contoh perhitungan statis", ok, `contoh=${/Contoh perhitungan/i.test(t)} angka=${t.includes("Rp450.000")}/${t.includes("Rp260.000")}/${t.includes("Rp190.000")}`);
  });

  // ===== GS-L7 — trust "Contoh Alur" anonim =====
  await cek("GS-L7a heading trust", async () => {
    const t = await desktop.locator('[data-landing="trust"]').innerText().catch(() => "");
    catat(
      "GS-L7a heading trust",
      t.includes("Bagaimana Gerailo Membantu Usaha Sehari-hari"),
      `ada=${await jumlah(desktop, '[data-landing="trust"]')}`,
    );
  });
  await cek("GS-L7b tiga kartu Contoh Alur", async () => {
    const n = await jumlah(desktop, '[data-landing="contoh-alur"]');
    const t = await desktop.locator('[data-landing="trust"]').innerText().catch(() => "");
    catat(
      "GS-L7b tiga kartu Contoh Alur",
      n === 3 && (t.match(/Contoh Alur/gi) ?? []).length >= 3,
      `cards=${n} labelCount=${(t.match(/Contoh Alur/gi) ?? []).length}`,
    );
  });
  await cek("GS-L7c tanpa testimoni bernama / foto progres", async () => {
    const trust = await desktop.locator('[data-landing="trust"]').innerText().catch(() => "");
    const page = await teks(desktop);
    const namaLama = /\bBu Rena\b|\bHendra\b|\bNadia\b/i.test(page);
    const fotoProgresTrust = /foto progres/i.test(trust);
    catat(
      "GS-L7c tanpa testimoni bernama / foto progres",
      !namaLama && !fotoProgresTrust,
      `namaLama=${namaLama} fotoProgresTrust=${fotoProgresTrust}`,
    );
  });

  // ===== GS-L8 — #harga OPSI B =====
  await cek("GS-L8a heading harga OPSI B", async () => {
    const t = await desktop.locator("#harga").innerText().catch(() => "");
    catat(
      "GS-L8a heading harga OPSI B",
      t.includes("Mulai Gratis untuk Usaha Pertama Anda"),
      `harga=${await jumlah(desktop, "#harga")}`,
    );
  });
  await cek("GS-L8b tanpa angka/harga spesifik", async () => {
    const t = await desktop.locator("#harga").innerText().catch(() => "");
    const terlarang = [
      /selamanya/i,
      /Rp\s?0\b/i,
      /Rp\s?49\.000/i,
      /Rp\s?39\.000/i,
      /Rp\s?468\.000/i,
      /30\s*order/i,
      /10\s*item/i,
      /14\s*hari/i,
      /Coba Pro Gratis/i,
    ];
    const bocor = terlarang.filter((re) => re.test(t)).map((re) => re.source);
    catat("GS-L8b tanpa angka/harga spesifik", bocor.length === 0, `bocor=${bocor.join(",") || "0"}`);
  });
  await cek("GS-L8c kartu Starter + CTA", async () => {
    const t = await desktop.locator('#harga [data-landing="harga-starter"]').innerText().catch(() => "");
    const cta = await atribut(desktop, '#harga a[data-landing="cta-starter"]', "href");
    const badge = await jumlah(desktop, '#harga [data-landing="harga-starter"] [data-landing="segera-hadir"]');
    catat(
      "GS-L8c kartu Starter + CTA",
      /Starter/i.test(t) && /Untuk Memulai/i.test(t) && /Segera hadir/i.test(t) && badge > 0 && cta === "/auth/register",
      `starter=${/Starter/i.test(t)} badge=${badge} cta=${cta}`,
    );
  });
  await cek("GS-L8d kartu Pro Segera hadir + CTA non-link", async () => {
    const pro = await desktop.locator('#harga [data-landing="harga-pro"]').first().innerText().catch(() => "");
    const badge = await jumlah(desktop, '#harga [data-landing="harga-pro"] [data-landing="segera-hadir"]');
    const ctaTag = await desktop
      .locator('[data-landing="cta-pro"]')
      .first()
      .evaluate((el) => el.tagName)
      .catch(() => "");
    const ariaDisabled = await atribut(desktop, '[data-landing="cta-pro"]', "aria-disabled");
    const ctaProAnchor = await jumlah(desktop, 'a[data-landing="cta-pro"]');
    const ctaText = ((await desktop.locator('[data-landing="cta-pro"]').first().innerText().catch(() => "")) || "").trim();
    catat(
      "GS-L8d kartu Pro Segera hadir + CTA non-link",
      /Pro/i.test(pro) && /Segera hadir/i.test(pro) && badge > 0 && ctaTag !== "A" && ctaProAnchor === 0 && ariaDisabled === "true" && /Segera hadir/i.test(ctaText),
      `pro=${/Pro/i.test(pro)} badge=${badge} tag=${ctaTag} anchor=${ctaProAnchor} ariaDisabled=${ariaDisabled} text="${ctaText}"`,
    );
  });
  await cek("GS-L8e fitur Pro Work Mode live (tanpa Segera hadir)", async () => {
    const items = await desktop
      .locator('#harga [data-landing="harga-pro"] li')
      .evaluateAll((els) => els.map((e) => (e.textContent ?? "").replace(/\s+/g, " ").trim()))
      .catch(() => [] as string[]);
    const item = items.find((x) => /Foto progres pengerjaan/i.test(x)) ?? "";
    const ok =
      item.includes("Foto progres pengerjaan, bukti serah terima & multi-status") &&
      !/Segera hadir/i.test(item);
    catat(
      "GS-L8e fitur Pro Work Mode live (tanpa Segera hadir)",
      ok,
      `item="${item.slice(0, 90)}"`,
    );
  });
  await potretElemen(desktop, '#harga [data-landing="harga-pro"]', "CEK2-harga-pro-segera-hadir-desktop.png");
  await potretElemen(hp, '#harga [data-landing="harga-pro"]', "CEK2-harga-pro-segera-hadir-hp.png");

  // ===== GS-L9 — CTA akhir + footer legal =====
  await cek("GS-L9a CTA akhir + catatan", async () => {
    const href = await atribut(desktop, 'a[data-landing="cta-akhir"]', "href");
    const text = ((await desktop.locator('a[data-landing="cta-akhir"]').first().innerText().catch(() => "")) || "").trim();
    const catatan = ((await desktop.locator('[data-landing="catatan-akhir"]').first().innerText().catch(() => "")) || "").trim();
    catat(
      "GS-L9a CTA akhir + catatan",
      href === "/auth/register" && /Buat Toko Pertama Anda/i.test(text) && /Bisa langsung coba dengan data contoh/i.test(catatan),
      `href=${href} text="${text}" catatan="${catatan.slice(0, 80)}"`,
    );
  });
  await cek("GS-L9b footer legal", async () => {
    const privasi = await jumlah(desktop, 'footer[data-landing="footer"] a[href="/privasi"]');
    const syarat = await jumlah(desktop, 'footer[data-landing="footer"] a[href="/syarat"]');
    const t = await desktop.locator('footer[data-landing="footer"]').innerText().catch(() => "");
    catat(
      "GS-L9b footer legal",
      privasi > 0 && syarat > 0 && t.includes("2026 Gerailo"),
      `privasi=${privasi} syarat=${syarat} copy=${t.includes("2026 Gerailo")}`,
    );
  });
  await cek("GS-L9c tanpa dead link", async () => {
    const hrefs = await desktop.locator("a").evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""));
    const dead = hrefs.filter((h) => h === "#" || /\.html/i.test(h) || h.startsWith("../"));
    catat("GS-L9c tanpa dead link", dead.length === 0, `dead=${dead.slice(0, 5).join("|") || "0"}`);
  });

  // ===== GS-L10 — guard klaim terlarang pagewide =====
  await cek("GS-L10a klaim/numerik/nama terlarang absen", async () => {
    const t = await teks(desktop);
    const terlarang: Array<[string, RegExp]> = [
      ["Gratis selamanya", /Gratis selamanya/i],
      ["Gratis 100%", /Gratis 100%/i],
      ["selamanya", /selamanya/i],
      ["Tanpa kartu kredit", /Tanpa kartu kredit/i],
      ["Mulai 14 hari", /Mulai 14 hari/i],
      ["Coba Pro Gratis", /Coba Pro Gratis/i],
      ["14 hari", /14\s*hari/i],
      ["Rp49.000", /Rp\s?49\.000/i],
      ["Rp39.000", /Rp\s?39\.000/i],
      ["Rp468.000", /Rp\s?468\.000/i],
      ["30 order", /30\s*order/i],
      ["10 item", /10\s*item/i],
      ["Mode Jasa", /Mode Jasa/i],
      ["Garansi", /Garansi/i],
      ["nama testimoni lama", /\bBu Rena\b|\bHendra\b|\bNadia\b/i],
    ];
    const bocor = terlarang.filter(([, re]) => re.test(t)).map(([n]) => n);
    catat("GS-L10a klaim/numerik/nama terlarang absen", bocor.length === 0, `bocor=${bocor.join(", ") || "0"}`);
  });
  await cek("GS-L10b badge Segera hadir hanya area harga (Starter+Pro)", async () => {
    const n = await jumlah(desktop, '[data-landing="segera-hadir"]');
    const harga = await jumlah(desktop, '#harga [data-landing="segera-hadir"]');
    const pilar = await jumlah(desktop, '#pilar-solusi [data-landing="segera-hadir"]');
    const sesudah = await jumlah(desktop, '[data-landing="sesudah"] [data-landing="segera-hadir"]');
    catat(
      "GS-L10b badge Segera hadir hanya area harga (Starter+Pro)",
      n === 2 && harga === 2 && pilar === 0 && sesudah === 0,
      `count=${n} harga=${harga} pilar=${pilar} sesudah=${sesudah} (harap 2/2/0/0)`,
    );
  });

  // ===== GS-L11 — guard ikon Lucide =====
  await cek("GS-L11a nol Material Symbols", async () => {
    const material = await jumlah(desktop, ".material-symbols-outlined");
    const anyMaterial = await jumlah(desktop, '[class*="material-symbols"]');
    catat("GS-L11a nol Material Symbols", material === 0 && anyMaterial === 0, `material=${material} any=${anyMaterial}`);
  });
  await cek("GS-L11b Lucide data-icon + tanpa ligatur", async () => {
    const lucide = await jumlah(desktop, "[data-icon]");
    const t = await teks(desktop);
    const ligatur = [
      "arrow_forward",
      "check_circle",
      "workspace_premium",
      "inbox_customize",
      "psychology_alt",
      "verified_user",
      "tune",
    ];
    const bocor = ligatur.filter((x) => t.includes(x));
    catat(
      "GS-L11b Lucide data-icon + tanpa ligatur",
      lucide >= 18 && bocor.length === 0,
      `lucide=${lucide} ligatur=${bocor.join(",") || "0"}`,
    );
  });

  // ===== GS-L12 — token/computed visual =====
  await cek("GS-L12a H1 token", async () => {
    const color = await gaya(desktop, '[data-landing="hero-title"]', "color");
    const size = parseFloat((await gaya(desktop, '[data-landing="hero-title"]', "fontSize")) || "0");
    const weight = parseInt((await gaya(desktop, '[data-landing="hero-title"]', "fontWeight")) || "0", 10);
    catat(
      "GS-L12a H1 token",
      color === "rgb(18, 28, 38)" && size >= 30 && weight >= 700,
      `color=${color} size=${size} weight=${weight}`,
    );
  });
  await cek("GS-L12b CTA token + tinggi", async () => {
    const bg = await gaya(desktop, 'a[data-landing="cta-hero"]', "backgroundColor");
    const color = await gaya(desktop, 'a[data-landing="cta-hero"]', "color");
    const uk = await ukuran(desktop, 'a[data-landing="cta-hero"]');
    catat(
      "GS-L12b CTA token + tinggi",
      bg === "rgb(15, 118, 110)" && color === "rgb(255, 255, 255)" && uk.h >= 44,
      `bg=${bg} color=${color} h=${Math.round(uk.h)}`,
    );
  });
  await cek("GS-L12c background + hero surface", async () => {
    const landingBg = await gaya(desktop, 'main[data-landing="landing"]', "backgroundColor");
    const heroBg = await gaya(desktop, '[data-landing="hero"]', "backgroundColor");
    catat(
      "GS-L12c background + hero surface",
      landingBg === "rgb(247, 248, 250)" && heroBg === "rgb(255, 255, 255)",
      `landing=${landingBg} hero=${heroBg}`,
    );
  });
  await cek("GS-L12d teks sekunder + border", async () => {
    const sub = await gaya(desktop, '[data-landing="hero-sub"]', "color");
    const border = await gaya(desktop, '[data-landing="masalah-card"]', "borderTopColor");
    catat(
      "GS-L12d teks sekunder + border",
      sub === "rgb(102, 112, 133)" && border === "rgb(230, 233, 237)",
      `sub=${sub} border=${border}`,
    );
  });

  // ===== GS-L13 — responsif + overflow =====
  await cek("GS-L13a desktop tanpa overflow", async () => {
    const m = await desktop.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
    }));
    const anchor = await Promise.all(
      ["#akar-masalah", "#sebelum-sesudah", "#pilar-solusi", "#harga"].map(async (s) => (await jumlah(desktop, s)) > 0),
    );
    catat(
      "GS-L13a desktop tanpa overflow",
      m.sw <= m.iw + 1 && anchor.every(Boolean),
      `scrollW=${m.sw} innerW=${m.iw} anchors=${anchor.map((x) => (x ? 1 : 0)).join("")}`,
    );
  });
  await cek("GS-L13b HP tanpa overflow + CTA terlihat", async () => {
    const m = await hp.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
    }));
    const ctaVisible = await hp.locator('[data-landing="cta-header"]').first().isVisible().catch(() => false);
    const footerVisible = await hp.locator('[data-landing="footer"]').first().isVisible().catch(() => false);
    catat(
      "GS-L13b HP tanpa overflow + CTA terlihat",
      m.sw <= m.iw + 1 && ctaVisible && footerVisible,
      `scrollW=${m.sw} innerW=${m.iw} cta=${ctaVisible} footer=${footerVisible}`,
    );
  });

  // ===== GS-L14 — static/no data + console =====
  const restReq = apiRequests.filter((u) => u.includes("/rest/v1/") || u.includes("/rpc/"));
  const consoleFiltered = consoleErrors.filter((t) => !/(posthog|sentry)/i.test(t));
  await cek("GS-L14a anon tanpa sesi tetap render", async () => {
    const url = new URL(desktop.url());
    const h1 = await jumlah(desktop, "h1");
    const aset = await desktop.evaluate(() => {
      const fav64 = Boolean(document.querySelector('link[rel="icon"][href*="favicon.png"]'));
      const fav32 = Boolean(document.querySelector('link[rel="icon"][href*="favicon-32.png"]'));
      const apple = Boolean(
        document.querySelector('link[rel="apple-touch-icon"][href*="/icons/apple-touch-icon.png"]'),
      );
      const splash = document.getElementById("pwa-splash");
      const normalDisplay = splash ? getComputedStyle(splash).display : "";
      let standaloneDisplay = "";
      let bg = "";
      if (splash) {
        const root = document.documentElement;
        const hadStandalone = root.classList.contains("pwa-standalone");
        const hadSiap = root.classList.contains("pwa-siap");
        root.classList.add("pwa-standalone");
        root.classList.remove("pwa-siap");
        const cs = getComputedStyle(splash);
        standaloneDisplay = cs.display;
        bg = cs.backgroundImage || "";
        if (hadStandalone) root.classList.add("pwa-standalone");
        else root.classList.remove("pwa-standalone");
        if (hadSiap) root.classList.add("pwa-siap");
      }
      return { fav64, fav32, apple, normalDisplay, standaloneDisplay, bg };
    });
    const asetOk =
      aset.fav64 &&
      aset.fav32 &&
      aset.apple &&
      aset.normalDisplay === "none" &&
      aset.standaloneDisplay !== "none" &&
      aset.bg.includes("/branding/splash.png");
    catat(
      "GS-L14a anon tanpa sesi tetap render",
      url.pathname === "/mulai" && h1 > 0 && asetOk,
      `path=${url.pathname} h1=${h1} favicon=${aset.fav64}/${aset.fav32}/${aset.apple} splashNormal=${aset.normalDisplay} splashStandalone=${aset.standaloneDisplay} splashBg=${aset.bg.slice(0, 80)}`,
    );
  });
  await cek("GS-L14b nol request REST/RPC", async () => {
    catat("GS-L14b nol request REST/RPC", restReq.length === 0, `restRpc=${restReq.length} sample=${restReq[0] ?? "-"}`);
  });
  await cek("GS-L14c nol pageerror/console error", async () => {
    catat(
      "GS-L14c nol pageerror/console error",
      pageErrors.length === 0 && consoleFiltered.length === 0,
      `pageErrors=${pageErrors.length} consoleErrors=${consoleFiltered.length} rawConsole=${consoleErrors.length}${pageErrors[0] ? ` | ${pageErrors[0]}` : ""}${consoleFiltered[0] ? ` | ${consoleFiltered[0]}` : ""}`,
    );
  });

  // ===== GS-L15 — anchor scroll + /daftar redirect =====
  await cek("GS-L15a anchor link berfungsi", async () => {
    const link = desktop.locator('header[data-landing="header"] a[href="#akar-masalah"]').first();
    const ada = (await desktop.locator('header[data-landing="header"] a[href="#akar-masalah"]').count()) > 0;
    if (ada) {
      await link.click();
      await desktop.waitForTimeout(500);
    }
    const hash = new URL(desktop.url()).hash;
    const target = (await jumlah(desktop, "#akar-masalah")) > 0;
    catat("GS-L15a anchor link berfungsi", ada && target && hash === "#akar-masalah", `ada=${ada} target=${target} hash=${hash}`);
  });
  await cek("GS-L15b /daftar tetap redirect /auth/register", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    const p = await ctx.newPage();
    await p.goto(`${baseURL}/daftar?b=${Date.now()}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await p.waitForTimeout(1200);
    const path = new URL(p.url()).pathname;
    await ctx.close();
    catat("GS-L15b /daftar tetap redirect /auth/register", path === "/auth/register", `path=${path}`);
  });
});
