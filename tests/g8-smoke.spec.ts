// Smoke G8 — Catat Uang Keluar (/reports/daily → panel).
// CEK0 bundle · CEK1 form (5 kategori, Kas/Bank, label) · CEK2 catat via UI →
// jurnal T9 REST seimbang · CEK3 negatif RPC (jumlah 0, beban asing) · CEK4
// reversi + double-reversi via REST · CEK5 tanggal lampau = 12:00 WIB (C3, ::date
// tetap) · CEK6 viewport HP. Fixture: bisnis TEST (state.json) — jurnal uji
// PERMANEN sebagai bukti (immutable; pola #99).
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const cdpURL = process.env.CDP_URL ?? "http://127.0.0.1:9223";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/g8";

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
}

async function rest(
  metode: string,
  path: string,
  jwt: string,
  body?: unknown,
): Promise<{ status: number; data: unknown }> {
  const res = (await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method: metode,
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${jwt}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  })) as Response;

  const teks = await res.text();
  return { status: res.status, data: teks.length > 0 ? JSON.parse(teks) : null };
}

async function ambilJwt(): Promise<string> {
  return await page.evaluate((): string => {
    for (const kunci of Object.keys(localStorage)) {
      if (kunci.includes("-auth-token")) {
        const nilai = JSON.parse(localStorage.getItem(kunci) ?? "{}");
        return nilai?.currentSession?.access_token ?? nilai?.access_token ?? "";
      }
    }
    return "";
  });
}

test.beforeAll(async () => {
  if (process.env.SMOKE_DESKTOP) {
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
  mkdirSync(EVIDENCE, { recursive: true });
});

test("G8: catat uang keluar → jurnal T9 → reversi + tanggal C3", async () => {
  await page.goto(`${baseURL}/reports/daily`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  // #40/#96: SW lama — unregister + clear cache dulu.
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
  await page.goto(`${baseURL}/reports/daily`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect
    .poll(() => page.locator("script[src*='index-']").first().getAttribute("src"), {
      timeout: 30_000,
      intervals: [1_000],
    })
    .toBe(`/assets/${bundleHarap}`);
  catat("CEK0 bundle", true, bundleHarap);

  // CEK1 — form panel + 5 kategori + 2 sumber.
  await page.getByRole("button", { name: "Catat Uang Keluar" }).click();
  await expect(page.getByLabel("Nominal Pengeluaran")).toBeVisible({ timeout: 15_000 });
  const opsiKategori = await page.getByLabel("Kategori").locator("option").count();
  const opsiSumber = await page.getByLabel("Sumber Dana").locator("option").count();
  const labelTanggal = await page.getByLabel("Tanggal").isVisible();
  const tombolSimpan = await page
    .getByRole("button", { name: "Simpan Pengeluaran" })
    .isVisible();
  catat(
    "CEK1 form panel",
    opsiKategori === 5 && opsiSumber === 2 && labelTanggal && tombolSimpan,
    `kategori=${opsiKategori} sumber=${opsiSumber} tanggal=${labelTanggal} simpan=${tombolSimpan}`,
  );

  // CEK2 — catat 25.000 Operasional (6-6040) Kas via UI → jurnal T9 seimbang.
  const hariIni = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await page.getByLabel("Nominal Pengeluaran").fill("25000");
  await page.getByLabel("Kategori").selectOption("6-6040");
  await page.getByLabel("Sumber Dana").selectOption("KAS");
  await page.getByLabel("Tanggal").fill(hariIni);
  await page.getByRole("button", { name: "Simpan Pengeluaran" }).click();
  await expect(page.getByRole("status")).toContainText("Pengeluaran tersimpan", {
    timeout: 20_000,
  });

  const jwt = await ambilJwt();
  expect(jwt.length).toBeGreaterThan(50);
  const entri = (await rest(
    "GET",
    "journal_entries?select=id,kejadian&kejadian=eq.T9&order=created_at.desc&limit=1",
    jwt,
  )) as { status: number; data: { id: string }[] };
  const entryId = entri.data[0]?.id ?? "";
  const baris = (await rest(
    "GET",
    `journal_lines?entry_id=eq.${entryId}&select=debit,kredit,accounts(kode)`,
    jwt,
  )) as {
    data: { debit: string; kredit: string; accounts: { kode: string } }[];
  };
  const debit = baris.data.reduce((n, r) => n + Number(r.debit), 0);
  const kredit = baris.data.reduce((n, r) => n + Number(r.kredit), 0);
  const kodeBeban = baris.data.find((r) => Number(r.debit) > 0)?.accounts.kode;
  const kodeKas = baris.data.find((r) => Number(r.kredit) > 0)?.accounts.kode;
  catat(
    "CEK2 catat via UI → jurnal T9",
    baris.data.length === 2 && debit === 25000 && kredit === 25000 &&
      kodeBeban === "6-6040" && kodeKas === "1-1010",
    `entry=${entryId.slice(0, 8)} baris=${baris.data.length} debit=${debit} kredit=${kredit} beban=${kodeBeban} kas=${kodeKas}`,
  );

  // CEK3 — negatif RPC: jumlah 0 & beban asing (whitelist server-side).
  const nol = (await rest("POST", "rpc/catat_pengeluaran", jwt, {
    p_beban_kode: "6-6040",
    p_jumlah: 0,
    p_sumber: "KAS",
    p_tanggal: new Date().toISOString(),
  })) as { status: number; data: { message?: string } };
  const asing = (await rest("POST", "rpc/catat_pengeluaran", jwt, {
    p_beban_kode: "6-9999",
    p_jumlah: 10000,
    p_sumber: "KAS",
    p_tanggal: new Date().toISOString(),
  })) as { status: number; data: { message?: string } };
  catat(
    "CEK3 negatif RPC",
    nol.status >= 400 && /JUMLAH_TIDAK_VALID/.test(nol.data.message ?? "") &&
      asing.status >= 400 && /BEBAN_TIDAK_VALID/.test(asing.data.message ?? ""),
    `nol=${nol.data.message} asing=${asing.data.message}`,
  );

  // CEK4 — reversi via REST + double-reversi ditolak (C2).
  const rev = (await rest("POST", "rpc/reversi_pengeluaran", jwt, {
    p_entry_id: entryId,
  })) as { status: number; data: string | { message?: string } };
  const rev2 = (await rest("POST", "rpc/reversi_pengeluaran", jwt, {
    p_entry_id: entryId,
  })) as { status: number; data: { message?: string } };
  catat(
    "CEK4 reversi + double",
    rev.status === 200 && typeof rev.data === "string" &&
      rev2.status >= 400 && /SUDAH_DIREVERSI/.test(rev2.data.message ?? ""),
    `reversi=${rev.status} rev2=${rev2.status} ${rev2.data.message ?? ""}`,
  );

  // CEK5 — tanggal lampau (D-3) disimpan 05:00 UTC → ::date tetap tanggal terpilih.
  const lampau = new Date(Date.now() + 7 * 60 * 60 * 1000 - 3 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const lampauRes = (await rest("POST", "rpc/catat_pengeluaran", jwt, {
    p_beban_kode: "6-6040",
    p_jumlah: 5000,
    p_sumber: "BANK",
    p_tanggal: `${lampau}T05:00:00.000Z`,
  })) as { status: number; data: string };
  const lampauId = lampauRes.data;
  const lampauBaris = (await rest(
    "GET",
    `journal_lines?entry_id=eq.${lampauId}&select=tanggal,debit,kredit,accounts(kode)&limit=1`,
    jwt,
  )) as {
    data: { tanggal: string; accounts: { kode: string } }[];
  };
  const tanggalTersimpan = (lampauBaris.data[0]?.tanggal ?? "").slice(0, 10);
  const kodeBank = lampauBaris.data[0]?.accounts.kode;
  catat(
    "CEK5 tanggal lampau C3",
    lampauRes.status === 200 && tanggalTersimpan === lampau,
    `${lampau} tersimpan ${tanggalTersimpan} (akun ${kodeBank})`,
  );

  // CEK6 — viewport HP: panel tetap bisa dibuka.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/reports/daily`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByRole("button", { name: "Catat Uang Keluar" }).click();
  const hpForm = await page.getByLabel("Nominal Pengeluaran").isVisible();
  await page.screenshot({ path: `${EVIDENCE}/g8-panel-hp.png`, fullPage: true });
  catat("CEK6 viewport HP", hpForm, `panel terbuka=${hpForm}`);

  writeFileSync(
    `${EVIDENCE}/smoke-results.json`,
    JSON.stringify(
      {
        stamp: new Date().toISOString().slice(11, 16).replace(":", ""),
        shotDir: `${EVIDENCE}/`,
        bundle: bundleHarap,
        env: baseURL,
        results: hasil,
        catatan: "jurnal uji TIDAK dihapus (immutable; reversi membalik) — pola #99",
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
