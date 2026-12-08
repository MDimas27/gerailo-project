// Smoke UI-STITCH-4 — Pengaturan lanjutan (/settings).
// CEK1 drift label (Identitas toko / Rekening pembayaran) · CEK2 kartu WA usaha
// (MERAH sebelum poles T3) · CEK2b empty-state kontak kosong (tanpa fabrikasi) ·
// CEK3 kartu profil · CEK4 absensi elemen terlarang (kutipan desain = RED probe,
// putusan Q3) · CEK5 viewport HP. Fixture: bisnis TEST-UI (state.json UI-STITCH-2),
// kontak terverifikasi T1d "0812-9999-8888" (tanpa PII nyata).
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const cdpURL = process.env.CDP_URL ?? "http://127.0.0.1:9223";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/ui-stitch-4";

const KONTAK_FIXTURE = process.env.SMOKE_KONTAK ?? "0812-9999-8888";
// Kontrak wa.me = format internasional: "08…"→"62 8…", "8…"→"62 8…", "62…" tetap
// (bug device 8 Des: link lokal 0812→WA salah interpretasi; LESSONS #108).
const DIGIT_LOKAL = KONTAK_FIXTURE.replace(/\D/g, "");
const DIGIT_FIXTURE = DIGIT_LOKAL.startsWith("0")
  ? `62${DIGIT_LOKAL.slice(1)}`
  : DIGIT_LOKAL.startsWith("8")
    ? `62${DIGIT_LOKAL}`
    : DIGIT_LOKAL;
// Nama toko fixture (staging: "Warung Smoke M8"; produksi: dari state.json ENV).
const NAMA_TOKO = process.env.SMOKE_NAMA_TOKO ?? "Warung Smoke M8";

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
}

async function rest(metode: string, path: string, jwt: string, body?: unknown): Promise<unknown> {
  const res = (await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method: metode,
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${jwt}`,
      "Content-Type": "application/json",
      ...(body ? { Prefer: "resolution=merge-duplicates,return=representation" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })) as Response;

  const teks = await res.text();

  if (!res.ok) {
    throw new Error(`REST ${path} ${res.status}: ${teks}`);
  }

  return teks.length > 0 ? JSON.parse(teks) : null;
}

test.beforeAll(async () => {
  if (process.env.SMOKE_DESKTOP) {
    // Mode desktop (HP tak dapat menjangkau lingkungan — WAF/rate CF).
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
  } else {
    browser = await chromium.connectOverCDP(cdpURL);
    const context = browser.contexts()[0] ?? (await browser.newContext());
    page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
  }
  mkdirSync(`${EVIDENCE}/after`, { recursive: true });
});

test("UI-STITCH-4: Pengaturan — kartu WA + profil + absensi elemen terlarang", async () => {
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  // #40/#96: SW lama menyajikan bundle lama — unregister + clear cache dulu.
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
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect
    .poll(() => page.locator("script[src*='index-']").first().getAttribute("src"), {
      timeout: 30_000,
      intervals: [1_000],
    })
    .toBe(`/assets/${bundleHarap}`);
  catat("CEK0 bundle", true, bundleHarap);

  // Tunggu render seksi (query profil bisa pending setelah SW cleanup).
  await page
    .getByText("Profil usaha", { exact: true })
    .waitFor({ timeout: 20_000 })
    .catch(() => {});

  // CEK1 — drift label: seksi yang diuji smoke m8-t10 / katalog harus tetap ada.
  let adaIdentitas = true;
  let adaRekening = true;
  try {
    await expect(page.getByText("Identitas toko", { exact: true })).toBeVisible({ timeout: 20_000 });
  } catch {
    adaIdentitas = false;
  }
  try {
    await expect(page.getByText("Rekening pembayaran", { exact: true })).toBeVisible({ timeout: 20_000 });
  } catch {
    adaRekening = false;
  }
  catat(
    "CEK1 label seksi tetap",
    adaIdentitas && adaRekening,
    `Identitas toko=${adaIdentitas} · Rekening pembayaran=${adaRekening}`,
  );

  // CEK2 — kartu WA usaha (MERAH sebelum poles T3).
  const kartuWa = page.locator("section", { hasText: "Nomor WhatsApp Usaha" });
  let adaJudulWa = true;
  try {
    await expect(kartuWa.getByText("Nomor WhatsApp Usaha", { exact: true })).toBeVisible({ timeout: 10_000 });
  } catch {
    adaJudulWa = false;
  }
  const tautanWa = kartuWa.locator(`a[href^="https://wa.me/${DIGIT_FIXTURE}"]`);
  const adaTautanWa = (await tautanWa.count()) > 0;
  const tombolSalin = kartuWa.getByRole("button", { name: /salin/i }).first();
  const adaSalin = await tombolSalin.isVisible().catch(() => false);
  catat(
    "CEK2 kartu WA usaha",
    adaJudulWa && adaTautanWa && adaSalin,
    `judul=${adaJudulWa} tautan wa.me/${DIGIT_FIXTURE}=${adaTautanWa} salin=${adaSalin}`,
  );

  // CEK2b — kontak kosong: empty-state jujur, tanpa tautan karangan; restore afterAll.
  const jwt = await page.evaluate((): string => {
    for (const kunci of Object.keys(localStorage)) {
      if (kunci.includes("-auth-token")) {
        const nilai = JSON.parse(localStorage.getItem(kunci) ?? "{}");
        return nilai?.currentSession?.access_token ?? nilai?.access_token ?? "";
      }
    }
    return "";
  });
  expect(jwt.length).toBeGreaterThan(50);
  const usaha = (await rest("GET", "businesses?select=id&limit=1", jwt)) as { id: string }[];
  const businessId = usaha[0]!.id;
  const cekKontakKosong = async () => {
    try {
      await rest("PATCH", `store_profiles?business_id=eq.${businessId}`, jwt, { kontak: null });
      await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.waitForTimeout(1500);
      // Tunggu kartu WA render (heading) sebelum menilai empty-state.
      await page
        .getByText("Nomor WhatsApp Usaha", { exact: true })
        .waitFor({ timeout: 10_000 })
        .catch(() => {});
      const emptyState = (await page.getByText(/Belum diisi/).count()) > 0;
      const tanpaTautan =
        (await page
          .locator("section", { hasText: "Nomor WhatsApp Usaha" })
          .locator('a[href^="https://wa.me/"]')
          .count()) === 0;
      return { emptyState, tanpaTautan };
    } finally {
      await rest("PATCH", `store_profiles?business_id=eq.${businessId}`, jwt, {
        kontak: KONTAK_FIXTURE,
      });
      await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.waitForTimeout(1500);
    }
  };
  const { emptyState, tanpaTautan } = await cekKontakKosong();
  catat(
    "CEK2b kontak kosong",
    emptyState && tanpaTautan,
    `empty-state "Belum diisi"=${emptyState} · tanpa tautan wa.me=${tanpaTautan}; kontak fixture di-restore`,
  );

  // CEK3 — kartu profil (nama toko + status katalog existing tetap).
  const teks = await page.locator("main").innerText();
  const adaNama = teks.includes(NAMA_TOKO);
  const adaStatus = /Katalog publik (aktif|nonaktif)/.test(teks);
  catat("CEK3 kartu profil", adaNama && adaStatus, `nama=${adaNama} status katalog=${adaStatus}`);

  // CEK4 — absensi elemen terlarang (RED probe desain = kutipan code.html, putusan Q3).
  const terlarang = ["Mode Operasional", "Pustaka Template", "Jam Operasional", "Toko Resmi Aktif", "Kuota Smart Paste"];
  const ditemukan = terlarang.filter((pola) => teks.includes(pola));
  catat(
    "CEK4 absensi elemen terlarang",
    ditemukan.length === 0,
    ditemukan.length === 0 ? `nol dari ${terlarang.length} pola` : `DITEMUKAN: ${ditemukan.join(", ")}`,
  );

  // CEK5 — viewport HP: kartu WA + profil tetap tampil di 390px.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(1500);
  const hpWa = await page.getByText("Nomor WhatsApp Usaha", { exact: true }).isVisible().catch(() => false);
  const hpTeks = await page.locator("main").innerText();
  const hpProfil = hpTeks.includes(NAMA_TOKO);
  await page.screenshot({ path: `${EVIDENCE}/after/pengaturan-smoke-hp.png`, fullPage: true });
  catat("CEK5 viewport HP", hpWa && hpProfil, `kartu WA=${hpWa} profil=${hpProfil}`);

  writeFileSync(
    `${EVIDENCE}/smoke-results.json`,
    JSON.stringify(
      {
        stamp: new Date().toISOString().slice(11, 16).replace(":", ""),
        shotDir: `${EVIDENCE}/`,
        bundle: bundleHarap,
        env: baseURL,
        results: hasil,
        tanpa_pii: true,
      },
      null,
      2,
    ),
  );

  const gagal = hasil.filter((row) => !row.lulus);
  expect(gagal, JSON.stringify(gagal)).toHaveLength(0);
});

test.afterAll(async () => {
  await browser?.close();
});
