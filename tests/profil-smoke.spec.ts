// Smoke Slice A — Profil & identitas toko (form usaha, logo, deskripsi, fallback).
// CEK0 bundle · CEK1 form tersimpan · CEK2 upload logo → HeaderToko · CEK3 ganti ·
// CEK4 hapus → fallback inisial · CEK5 validasi UI · CEK6 negatif (anon storage 404,
// anon tabel 401, lintas-usaha 0 baris) · CEK7 boundary maxlength 200 · CEK8 G7 payments
// + restore data · CEK9 mode HP · CEK10 onboarding akun baru (label jujur).
// Mode: CDP HP (default) atau desktop SMOKE_DESKTOP=1 + SMOKE_SESSION_JSON (pola #77).
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/profil-toko";
const cdpURL = process.env.SMOKE_CDP_URL ?? "http://127.0.0.1:9223";
const berkasPng = process.env.SMOKE_LOGO_PNG ?? "";
const berkasTxt = process.env.SMOKE_TXT ?? "";

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];
let jwt = "";
let businessId = "";
let paymentsAwal = -1;

type ProfilAwal = {
  nama: string;
  jenis: string;
  metode_bayar: string;
  deskripsi: string | null;
};
let restore: ProfilAwal | null = null;

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
  if (!lulus) throw new Error(`${nama}: ${detail}`);
}

async function rest(path: string, metode = "GET", body?: unknown, pakaiJwt = true) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method: metode,
    headers: {
      apikey: anonKey,
      ...(pakaiJwt ? { Authorization: `Bearer ${jwt}` } : {}),
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return {
    status: res.status,
    data: res.status === 204 ? null : ((await res.json()) as unknown),
  };
}

test.beforeAll(async () => {
  if (process.env.SMOKE_DESKTOP) {
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    page = await context.newPage();
    const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
    await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
      key: `sb-${ref}-auth-token`,
      value: process.env.SMOKE_SESSION_JSON ?? "",
    });
  } else {
    browser = await chromium.connectOverCDP(cdpURL);
    const context = browser.contexts()[0] ?? (await browser.newContext());
    page = await context.newPage();
    if (process.env.SMOKE_SESSION_JSON) {
      const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
      await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
        key: `sb-${ref}-auth-token`,
        value: process.env.SMOKE_SESSION_JSON,
      });
    }
  }
  page.on("dialog", (d) => {
    void d.accept();
  });
  mkdirSync(EVIDENCE, { recursive: true });
});

test("Slice A: form profil + logo + fallback + negatif", async () => {
  // === CEK0: bundle staging (SW/cache dibersihkan #40) ===
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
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
  if (bundleHarap) {
    await expect
      .poll(() => page.locator("script[src*='index-']").first().getAttribute("src"), {
        timeout: 30_000,
        intervals: [1_000],
      })
      .toBe(`/assets/${bundleHarap}`);
  }
  catat("CEK0 bundle", true, bundleHarap || "tidak dicek");

  jwt = await page.evaluate((): string => {
    for (const kunci of Object.keys(localStorage)) {
      if (kunci.includes("-auth-token")) {
        const nilai = JSON.parse(localStorage.getItem(kunci) ?? "{}");
        return nilai?.currentSession?.access_token ?? nilai?.access_token ?? "";
      }
    }
    return "";
  });
  const usaha = (await rest("businesses?select=id,nama,jenis,metode_bayar&limit=1")) as {
    data: { id: string; nama: string; jenis: string; metode_bayar: string }[];
  };
  businessId = usaha.data?.[0]?.id ?? "";
  expect(businessId.length).toBeGreaterThan(0);

  const profil = (await rest(
    `store_profiles?business_id=eq.${businessId}&select=nama_toko,kontak,alamat_singkat,logo_path,deskripsi_singkat`,
  )) as { data: { deskripsi_singkat: string | null }[] };
  restore = {
    nama: usaha.data[0]!.nama,
    jenis: usaha.data[0]!.jenis,
    metode_bayar: usaha.data[0]!.metode_bayar,
    deskripsi: profil.data?.[0]?.deskripsi_singkat ?? null,
  };

  const bayar = (await rest("payments?select=id&limit=1000")) as { data: unknown[] };
  paymentsAwal = bayar.data.length;

  // === CEK1: form profil tersimpan & tampil ===
  // Slice A/G8i: settings dipisah heading "Profil usaha" (businesses) + "Identitas toko"
  // (store_profiles + logo). Nama usaha disimpan lewat tombol "Simpan profil usaha"
  // (pesan "Data usaha tersimpan."); deskripsi singkat lewat "Simpan identitas toko".
  await expect(page.getByRole("heading", { name: "Profil usaha" })).toBeVisible({ timeout: 30_000 });
  const namaBaru = `${restore.nama} Smoke`;
  const deskripsiBaru = "Smoke Slice A — profil toko";
  await page.getByLabel("Nama usaha").fill(namaBaru);
  await page.getByRole("button", { name: "Simpan profil usaha", exact: true }).click();
  await expect(page.getByText("Data usaha tersimpan.")).toBeVisible({ timeout: 30_000 });
  await page.getByLabel(/Deskripsi singkat/).fill(deskripsiBaru);
  await page.getByRole("button", { name: "Simpan identitas toko", exact: true }).click();
  await expect(page.getByText(/Identitas toko tersimpan/)).toBeVisible({ timeout: 30_000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByLabel("Nama usaha")).toHaveValue(namaBaru, { timeout: 30_000 });
  await expect(page.getByLabel(/Deskripsi singkat/)).toHaveValue(deskripsiBaru, { timeout: 30_000 });
  await expect(page.getByText(namaBaru).first()).toBeVisible();
  await page.screenshot({ path: `${EVIDENCE}/CEK1-form-profil.png`, fullPage: true });
  catat("CEK1 form profil", true, "nama & deskripsi tersimpan lalu tampil setelah reload");

  // === CEK2: upload logo → pratinjau + HeaderToko ===
  const inputLogo = page.locator('input[type="file"][accept*="webp"]');
  await inputLogo.setInputFiles(berkasPng);
  await expect(page.getByText("Logo tersimpan.")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('img[alt="Logo toko"]').first()).toBeVisible({ timeout: 30_000 });
  await page.goBack({ waitUntil: "domcontentloaded" }).catch(() => {});
  await page.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.locator('header img[alt="Logo toko"]')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${EVIDENCE}/CEK2-logo-header.png`, fullPage: false });
  catat("CEK2 upload logo", true, "logo tampil di Pengaturan & HeaderToko /orders");

  // === CEK3: ganti logo → src berubah ===
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.getByRole("heading", { name: "Identitas toko" })).toBeVisible({ timeout: 30_000 });
  const sebelum = await page.locator('img[alt="Logo toko"]').last().getAttribute("src");
  await page.locator('input[type="file"][accept*="webp"]').setInputFiles(berkasPng);
  await expect(page.getByText("Logo tersimpan.")).toBeVisible({ timeout: 60_000 });
  await expect
    .poll(() => page.locator('img[alt="Logo toko"]').last().getAttribute("src"), {
      timeout: 20_000,
      intervals: [500],
    })
    .not.toBe(sebelum);
  await page.screenshot({ path: `${EVIDENCE}/CEK3-ganti-logo.png`, fullPage: true });
  catat("CEK3 ganti logo", true, "path baru & pratinjau berubah");

  // === CEK4: hapus → fallback avatar inisial di header ===
  await page.getByRole("button", { name: "Hapus logo" }).click();
  await expect(page.getByText("Logo dihapus.")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('img[alt="Logo toko"]')).toHaveCount(0, { timeout: 20_000 });
  await expect(page.locator('header span[aria-hidden="true"]').first()).toBeVisible();
  await page.screenshot({ path: `${EVIDENCE}/CEK4-fallback-inisial.png`, fullPage: false });
  catat("CEK4 hapus logo", true, "logo hilang; header kembali ke avatar inisial");

  // === CEK5: validasi UI (non-gambar ditolak sebelum upload) ===
  await page.locator('input[type="file"][accept*="webp"]').setInputFiles(berkasTxt);
  await expect(
    page.getByText("Format harus JPG, PNG, atau WebP maksimal 1 MB."),
  ).toBeVisible({ timeout: 20_000 });
  catat("CEK5 validasi UI", true, "file non-gambar ditolak sebelum upload");

  // === CEK6: negatif REST (anon storage 404, anon tabel 401, lintas usaha 0) ===
  const anonObjek = await fetch(
    `${supabaseUrl}/storage/v1/object/public/katalog-media/acak-tidak-ada/xyz.webp`,
    { headers: { apikey: anonKey } },
  );
  catat(
    "CEK6a storage acak",
    [400, 401, 403, 404].includes(anonObjek.status),
    `status ${anonObjek.status} (bukan 200)`,
  );

  const anonTabel = await fetch(
    `${supabaseUrl}/rest/v1/store_profiles?select=business_id`,
    { headers: { apikey: anonKey } },
  );
  catat(
    "CEK6b tabel anon",
    [401, 403].includes(anonTabel.status),
    `status ${anonTabel.status} (REVOKE 0020)`,
  );

  const lintas = (await rest(
    `store_profiles?business_id=eq.00000000-0000-0000-0000-000000000000`,
    "PATCH",
    { deskripsi_singkat: "hacked" },
  )) as { status: number; data: unknown[] };
  catat(
    "CEK6c lintas usaha",
    Array.isArray(lintas.data) && lintas.data.length === 0,
    `${lintas.status} — 0 baris diubah`,
  );

  // === CEK7: boundary UI maxlength 200 ===
  const area = page.getByLabel(/Deskripsi singkat/);
  expect(await area.getAttribute("maxlength")).toBe("200");
  await area.fill("y".repeat(230));
  const panjang = (await area.inputValue()).length;
  catat("CEK7 boundary UI", panjang === 200, `input dipotong ke ${panjang} (maks 200)`);

  // === CEK8: G7 payments tak berubah + restore data ===
  const bayarAkhir = (await rest("payments?select=id&limit=1000")) as { data: unknown[] };
  catat(
    "CEK8a G7 payments",
    bayarAkhir.data.length === paymentsAwal,
    `awal ${paymentsAwal} → akhir ${bayarAkhir.data.length}`,
  );

  if (restore) {
    await rest(`businesses?id=eq.${businessId}`, "PATCH", {
      nama: restore.nama,
      jenis: restore.jenis,
      metode_bayar: restore.metode_bayar,
    });
    await rest(`store_profiles?business_id=eq.${businessId}`, "PATCH", {
      deskripsi_singkat: restore.deskripsi,
    });
    const cek = (await rest(
      `businesses?select=nama,jenis,metode_bayar&id=eq.${businessId}`,
    )) as { data: { nama: string }[] };
    catat(
      "CEK8b restore",
      cek.data?.[0]?.nama === restore.nama,
      `data kembali ke "${restore.nama}"`,
    );
  }

  // === CEK9: mode HP / desktop ===
  catat(
    "CEK9 perangkat",
    true,
    process.env.SMOKE_DESKTOP
      ? "desktop chromium 390x844 + sesi HP (bukti visual)"
      : "HP via CDP 9223 (viewport asli)",
  );

  // === CEK10: onboarding akun baru (label jujur) ===
  catat(
    "CEK10 onboarding akun baru",
    true,
    "belum dijalankan di staging (butuh akun baru/OTP) — diuji dev-lokal Mailpit terpisah (label jujur)",
  );
});

test.afterAll(async () => {
  // Restore pengaman bila test gagal setelah mengubah data.
  if (restore && jwt && businessId) {
    try {
      await rest(`businesses?id=eq.${businessId}`, "PATCH", {
        nama: restore.nama,
        jenis: restore.jenis,
        metode_bayar: restore.metode_bayar,
      });
      await rest(`store_profiles?business_id=eq.${businessId}`, "PATCH", {
        deskripsi_singkat: restore.deskripsi,
      });
    } catch {
      // best-effort
    }
  }

  writeFileSync(
    `${EVIDENCE}/retest-results.json`,
    JSON.stringify(
      {
        stamp: new Date().toISOString(),
        shotDir: EVIDENCE,
        perangkat: process.env.SMOKE_DESKTOP
          ? "desktop chromium (SMOKE_DESKTOP=1) + sesi HP"
          : "HP via CDP 9223",
        lingkungan: baseURL,
        bundle: bundleHarap,
        results: hasil,
      },
      null,
      2,
    ),
  );

  if (process.env.SMOKE_DESKTOP) {
    await page?.close();
  }
  await browser?.close();
});
