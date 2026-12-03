// Smoke Beranda G2 (W4-G2-BERANDA §3) — hero, pulse, aksi cepat, perlu
// ditangani, aktivitas + ringkasan kompres. Desktop default / CDP HP via env.
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/g2-beranda";
const cdpURL = process.env.SMOKE_CDP_URL ?? "http://127.0.0.1:9223";

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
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
  writeFileSync(
    `${EVIDENCE}/hasil-smoke.json`,
    JSON.stringify({ stamp: new Date().toISOString(), baseURL, hasil }, null, 2),
  );
  await browser?.close();
});

test("G2 Beranda: hero + pulse + aksi + perlu ditangani + aktivitas", async () => {
  // Nama usaha dari sesi owner (fixture assert hero).
  const sesi = JSON.parse(process.env.SMOKE_SESSION_JSON ?? "{}");
  const jwt = (sesi.currentSession ?? sesi)?.access_token ?? "";
  const res = await fetch(`${supabaseUrl}/rest/v1/businesses?select=nama&limit=1`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${jwt}` },
  });
  const daftar = (await res.json()) as Array<{ nama: string }>;
  const namaUsaha = daftar[0]?.nama ?? "";

  await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByRole("heading", { name: /^Halo,/ }).waitFor({ timeout: 45_000 });

  // CEK1 — hero sapaan nama usaha.
  const hero = await page.getByRole("heading", { name: /^Halo,/ }).innerText();
  catat("CEK1 hero", namaUsaha.length > 0 && hero.toLowerCase().includes(namaUsaha.toLowerCase()), `"${hero}" / usaha="${namaUsaha}"`);

  // CEK2 — pulse hari ini.
  const isi = await page.locator("main").innerText();
  const labelPulse = ["Penjualan Hari Ini", "Pesanan Masuk", "Tunggu Bayar", "Perlu Kirim"];
  catat("CEK2 pulse", labelPulse.every((l) => isi.includes(l)), labelPulse.join(", "));

  // CEK3 — aksi cepat + tanpa "Catat Kas".
  const adaPaste = await page.locator('a[href="/paste"]').count();
  const adaManual = await page.locator('a[href="/orders/new"]').count();
  const adaStok = await page.locator('a[href="/stock"]').count();
  const adaCatatKas = (await page.getByText(/Catat Kas/).count()) > 0;
  catat("CEK3 aksi cepat", adaPaste > 0 && adaManual > 0 && adaStok > 0 && !adaCatatKas, `paste=${adaPaste} manual=${adaManual} stok=${adaStok} catatKas=${adaCatatKas}`);

  // CEK4 — perlu ditangani (kartu atau empty state) + Lihat semua.
  const seksiPerlu = page.getByText("Perlu Ditangani Segera");
  const adaSeksi = (await seksiPerlu.count()) > 0;
  const adaEmpty = (await page.getByText(/Tidak ada yang perlu ditangani/).count()) > 0;
  const adaLihatSemua = await page.locator('a[href="/orders"]').count();
  catat("CEK4 perlu ditangani", adaSeksi && (adaEmpty || adaLihatSemua > 0), `seksi=${adaSeksi} empty=${adaEmpty} lihatSemua=${adaLihatSemua}`);

  // CEK5 — aktivitas terkini + ringkasan bulanan kompres (fungsi tidak hilang).
  const adaAktivitas = (await page.getByText("Aktivitas Terkini").count()) > 0;
  const adaRingkasan = (await page.getByText(/Penjualan bulan ini/).count()) > 0;
  const linkLaporan = await Promise.all(
    ["/reports/pnl", "/reports/cashflow", "/reports/receivables", "/reports/daily"].map(
      (href) => page.locator(`a[href="${href}"]`).count(),
    ),
  );
  catat("CEK5 aktivitas+ringkasan", adaAktivitas && adaRingkasan && linkLaporan.every((n) => n > 0), `aktivitas=${adaAktivitas} ringkasan=${adaRingkasan} laporan=${linkLaporan.join(",")}`);

  const gagal = hasil.filter((h) => !h.lulus);
  expect(gagal, JSON.stringify(gagal)).toEqual([]);
});
