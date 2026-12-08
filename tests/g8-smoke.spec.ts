// Smoke G8b — Keuangan ala Stitch (/reports/daily).
// CEK0 bundle · CEK1 modal bottom-sheet (7 chip kategori, 4 quick chip, 2
// sumber dana, tanggal native "Ubah", simpan) + guard absensi 6 pola DROPPED ·
// CEK2 catat via UI (chip 🛵 Ongkir → 6-6010) → jurnal T9 REST seimbang ·
// CEK3 negatif RPC (jumlah 0, beban asing) · CEK4 reversi + double-reversi
// (C2/N1) · CEK5 tanggal lampau = 05:00 UTC → ::date tetap (C3) · CEK6 viewport
// HP · CEK7 kartu Inflow/Outflow = Σ v_arus_kas bulan berjalan · CEK8 Riwayat
// Kas Terbaru (label jujur N1: Pesanan/Pengeluaran/Beban/Reversi pengeluaran).
// Fixture: bisnis TEST (state.json) — jurnal uji PERMANEN (immutable; pola #99).
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const cdpURL = process.env.CDP_URL ?? "http://127.0.0.1:9223";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/g8b";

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

// Guard absensi 6 pola DROPPED (ACC 8 Des) — RED proof = arsip kutipan
// code.html di docs/evidence/g8b/klasifikasi-elemen.md §C (pola #103).
const POLA_TERLARANG: [string, RegExp][] = [
  ["saldo-kartu-sumber", /Saldo\s*:\s*Rp/i],
  ["hero-total-saldo", /Total Saldo Operasional Tercatat/i],
  ["catat-masuk", /Catat Masuk/i],
  ["bukti-struk", /Bukti Struk/i],
  ["catatan-textarea", /Catatan Pembelian|Beli cabai rawit/i],
  ["kalimat-dampak", /memotong Kas|Dampak Saldo/i],
];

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

test("G8b: modal catat keluar → jurnal T9 → inflow/outflow → riwayat kas", async () => {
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

  // CEK1 — modal bottom-sheet + 7 chip + 4 quick + 2 sumber + tanggal native + absensi 6 pola.
  await page.getByRole("button", { name: "Catat Keluar" }).click({ timeout: 15_000 });
  const dialog = page.getByRole("dialog", { name: "Catat Uang Keluar" });
  await expect(dialog).toBeVisible({ timeout: 15_000 });
  const chipKategori = await dialog.locator("[data-chip-kategori]").count();
  const chipQuick = await dialog.locator("[data-chip-quick]").count();
  const kartuSumber = await dialog.locator("[data-sumber]").count();
  await dialog.getByRole("button", { name: "Ubah" }).click({ timeout: 15_000 });
  const inputTanggal = await dialog.getByLabel("Tanggal").isVisible();
  const tombolSimpan = await dialog
    .getByRole("button", { name: "Simpan Pengeluaran" })
    .isVisible();
  const bocor: string[] = [];
  for (const [nama, pola] of POLA_TERLARANG) {
    if ((await page.getByText(pola).count()) > 0) {
      bocor.push(nama);
    }
  }
  catat(
    "CEK1 modal + 7 chip + absensi 6 pola",
    chipKategori === 7 && chipQuick === 4 && kartuSumber === 2 && inputTanggal &&
      tombolSimpan && bocor.length === 0,
    `chips=${chipKategori} quick=${chipQuick} sumber=${kartuSumber} tanggal=${inputTanggal} simpan=${tombolSimpan} bocor=${bocor.join(",") || "0"}`,
  );

  // CEK2 — catat 25.000 Ongkir (chip → 6-6010) Kas via modal → jurnal T9 seimbang.
  const hariIni = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await dialog.getByLabel("Nominal Pengeluaran").fill("25000", { timeout: 15_000 });
  await dialog.locator("[data-chip-kategori='6-6010']").click({ timeout: 15_000 });
  await dialog.locator("[data-sumber='KAS']").click({ timeout: 15_000 });
  await dialog.getByLabel("Tanggal").fill(hariIni, { timeout: 15_000 });
  await dialog.getByRole("button", { name: "Simpan Pengeluaran" }).click({ timeout: 15_000 });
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
    "CEK2 catat via modal → jurnal T9",
    baris.data.length === 2 && debit === 25000 && kredit === 25000 &&
      kodeBeban === "6-6010" && kodeKas === "1-1010",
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

  // CEK6 — viewport HP: modal tetap bisa dibuka & form terbaca.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/reports/daily`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByRole("button", { name: "Catat Keluar" }).click({ timeout: 15_000 });
  const hpDialog = page.getByRole("dialog", { name: "Catat Uang Keluar" });
  await expect(hpDialog).toBeVisible({ timeout: 15_000 });
  const hpForm = await hpDialog.getByLabel("Nominal Pengeluaran").isVisible();
  await page.screenshot({ path: `${EVIDENCE}/g8b-modal-hp.png`, fullPage: true });
  catat("CEK6 viewport HP", hpForm, `modal terbuka=${hpForm}`);

  // CEK7 — kartu Inflow/Outflow = Σ v_arus_kas bulan berjalan (read-only).
  const bulanWib = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 7);
  const arus = (await rest(
    "GET",
    `v_arus_kas?select=masuk,keluar&tanggal=gte.${bulanWib}-01&tanggal=lte.${bulanWib}-31`,
    jwt,
  )) as { status: number; data: { masuk: string; keluar: string }[] };
  const totalMasuk = arus.data.reduce((n, r) => n + Number(r.masuk), 0);
  const totalKeluar = arus.data.reduce((n, r) => n + Number(r.keluar), 0);
  const kartuMasuk = Number(
    (await page
      .locator("[data-kartu='inflow'] [data-nilai]")
      .getAttribute("data-nilai", { timeout: 15_000 })) ?? "-1",
  );
  const kartuKeluar = Number(
    (await page
      .locator("[data-kartu='outflow'] [data-nilai]")
      .getAttribute("data-nilai", { timeout: 15_000 })) ?? "-1",
  );
  catat(
    "CEK7 inflow/outflow = v_arus_kas",
    kartuMasuk === totalMasuk && kartuKeluar === totalKeluar,
    `ui=${kartuMasuk}/${kartuKeluar} rest=${totalMasuk}/${totalKeluar} (bulan ${bulanWib})`,
  );

  // CEK8 — Riwayat Kas Terbaru: item ada, label jujur (N1), 3 chip filter.
  const item = page.locator("[data-riwayat-item]");
  await expect(item.first()).toBeVisible({ timeout: 15_000 });
  const jumlahItem = await item.count();
  const labelJujur: boolean[] = [];
  for (let i = 0; i < jumlahItem; i += 1) {
    const label = (
      await item.nth(i).locator("[data-label]").innerText({ timeout: 15_000 })
    ).trim();
    labelJujur.push(
      /^(Pesanan|Pengeluaran|Beban|Reversi pengeluaran|Jurnal kas)/.test(label),
    );
  }
  const filterChips = await page.locator("[data-filter-riwayat]").count();
  catat(
    "CEK8 riwayat kas (N1)",
    jumlahItem >= 1 && labelJujur.every(Boolean) && filterChips === 3,
    `items=${jumlahItem} labelJujur=${labelJujur.join(",")} filter=${filterChips}`,
  );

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
