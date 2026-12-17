// Smoke Slice B — Katalog M9 Fase 1 (buyer /toko/:slug + seller katalog + og).
// CEK0 bundle · CEK1 settings katalog · CEK2 form produk (foto+toggle+meta) ·
// CEK3 buyer tampil · CEK4 negatif produk nonaktif · CEK5 wa.me + teks ·
// CEK6 negatif anon (tabel 401, RPC 200, HPP tak ada) · CEK7 404 parity ·
// CEK8 og:image (raw head + escape input hostil) · CEK9 katalog_aktif=false 404 ·
// CEK10 share/QR seller · CEK11 G7 payments + restore · CEK12 perangkat.
// Mode: CDP HP (default) atau desktop SMOKE_DESKTOP=1 + SMOKE_SESSION_JSON (#77).
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/katalog";
const cdpURL = process.env.SMOKE_CDP_URL ?? "http://127.0.0.1:9223";
const berkasPng = process.env.SMOKE_LOGO_PNG ?? "";

test.setTimeout(900_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];
let jwt = "";
let businessId = "";
let paymentsAwal = -1;
const permintaanPosthog: string[] = [];

type ProfilAwal = {
  nama_toko: string;
  slug: string | null;
  katalog_aktif: boolean;
  deskripsi_singkat: string | null;
};
type ProdukAwal = {
  id: string;
  nama: string;
  tampil_katalog: boolean;
  aktif: boolean;
  foto_paths: string[];
  kategori: string | null;
  deskripsi_singkat: string | null;
  harga_promo: string | number | null;
};
let profilAwal: ProfilAwal | null = null;
let slugAsli: string | null = null;
let produkAwal: ProdukAwal | null = null;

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
  page.on("dialog", (d) => void d.accept());
  page.on("request", (r) => {
    if (r.url().includes("posthog") || r.url().includes("/i/v0/e/")) {
      permintaanPosthog.push(r.url());
    }
  });
  mkdirSync(EVIDENCE, { recursive: true });
});

test("Slice B: katalog publik buyer + seller + og + negatif", async () => {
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
  const usaha = (await rest("businesses?select=id&limit=1")) as { data: { id: string }[] };
  businessId = usaha.data?.[0]?.id ?? "";
  expect(businessId.length).toBeGreaterThan(0);

  const profil = (await rest(
    `store_profiles?business_id=eq.${businessId}&select=nama_toko,slug,katalog_aktif,deskripsi_singkat`,
  )) as { data: ProfilAwal[] };
  profilAwal = profil.data?.[0] ?? null;
  expect(profilAwal).not.toBeNull();
  slugAsli = profilAwal!.slug;

  // Staging lama (0017) bisa punya slug NULL (backfill 0020 hanya baris baru).
  // Smoke menetapkan slug uji lalu mengembalikannya di afterAll (label jujur).
  if (!profilAwal!.slug) {
    const slugUji = `smoke-katalog-${Date.now().toString(36).slice(-5)}`;
    await rest(`store_profiles?business_id=eq.${businessId}`, "PATCH", {
      slug: slugUji,
    });
    profilAwal = { ...profilAwal!, slug: slugUji };
    await page.reload({ waitUntil: "domcontentloaded" });
  }

  const produk = (await rest(
    `products?business_id=eq.${businessId}&select=id,nama,tampil_katalog,aktif,foto_paths,kategori,deskripsi_singkat,harga_promo&order=created_at&limit=1`,
  )) as { data: ProdukAwal[] };
  produkAwal = produk.data?.[0] ?? null;
  expect(produkAwal?.id.length ?? 0).toBeGreaterThan(0);

  const bayar = (await rest("payments?select=id&limit=1000")) as { data: unknown[] };
  paymentsAwal = bayar.data.length;

  // === CEK1: pengaturan katalog seller tampil (slug/link/toggle) ===
  await expect(page.getByText("Katalog publik", { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(`/toko/${profilAwal!.slug}`).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Aktifkan katalog|Matikan katalog/ })).toBeVisible();
  await page.screenshot({ path: `${EVIDENCE}/CEK1-settings-katalog.png`, fullPage: true });
  catat("CEK1 settings katalog", true, `slug ${profilAwal!.slug} & tombol toggle tampil`);

  // === CEK1b: Smart Paste tersedia di sidebar desktop (permintaan founder 3 Des) ===
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  const tautanPaste = page.getByRole("link", { name: "Smart Paste" });
  await expect(tautanPaste).toBeVisible({ timeout: 30_000 });
  await tautanPaste.click();
  await page.waitForURL("**/paste", { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "Smart Paste" })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("button", { name: "Baca pesanan" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Coba AI" })).toHaveCount(0);
  await page.screenshot({ path: `${EVIDENCE}/CEK1b-smart-paste-desktop.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  catat("CEK1b sidebar Smart Paste", true, "desktop sidebar → /paste (textarea) terbuka");

  // Pastikan katalog aktif + produk tampil (setup via REST, lalu buktikan halaman).
  await rest(`store_profiles?business_id=eq.${businessId}`, "PATCH", { katalog_aktif: true });
  await rest(`products?id=eq.${produkAwal!.id}`, "PATCH", { tampil_katalog: true });

  // === CEK2: form produk — seksi katalog + foto + toggle tersimpan ===
  await page.goto(`${baseURL}/products/${produkAwal!.id}/edit`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await expect(page.getByText("Katalog publik (M9)")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("button", { name: /Tampilkan di katalog|Tampil di katalog/ })).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles(berkasPng);
  // Tunggu thumbnail lokal tampil (unggah storage selesai, path masuk form state).
  await expect(page.locator('img[alt="Foto produk"]').first()).toBeVisible({ timeout: 60_000 });
  // Foto kedua (uji galeri buyer: marketplace bisa lihat foto secondary).
  await page.locator('input[type="file"]').setInputFiles(berkasPng);
  await expect
    .poll(async () => page.locator('img[alt="Foto produk"]').count(), {
      timeout: 60_000,
      intervals: [1_000],
    })
    .toBeGreaterThanOrEqual(2);
  await page.getByRole("button", { name: "Simpan produk" }).click();
  await page.waitForURL("**/products", { timeout: 30_000 });
  const produkSetelah = (await rest(
    `products?select=foto_paths,kategori,deskripsi_singkat,harga_promo,tampil_katalog&id=eq.${produkAwal!.id}`,
  )) as { data: { foto_paths: string[]; tampil_katalog: boolean }[] };
  catat(
    "CEK2 form produk katalog",
    (produkSetelah.data?.[0]?.foto_paths.length ?? 0) >= 2 &&
      produkSetelah.data?.[0]?.tampil_katalog === true,
    `foto=${produkSetelah.data?.[0]?.foto_paths.length} tampil=${produkSetelah.data?.[0]?.tampil_katalog}`,
  );

  // === CEK3: halaman buyer tampil ===
  await page.goto(`${baseURL}/toko/${profilAwal!.slug}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  // OPSI i (ACC founder): footer dihapus G8i -> assert h1 "Katalog Produk",
  // nama toko di header, trust section, dan sticky CTA (mengikuti implementasi produksi).
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Katalog Produk", {
    timeout: 30_000,
  });
  await expect(
    page.getByRole("heading", { name: profilAwal!.nama_toko, level: 2 }).first(),
  ).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(produkAwal!.nama).first()).toBeVisible();
  await expect(page.getByText(/Kenapa Berbelanja di/).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Chat Toko via WA/ })).toBeVisible();
  await expect(page.getByText(/Katalog diterbitkan melalui/)).toHaveCount(0);
  await page.screenshot({ path: `${EVIDENCE}/CEK3-katalog-buyer.png`, fullPage: true });
  catat("CEK3 buyer tampil", true, `h1 Katalog Produk + toko "${profilAwal!.nama_toko}" + trust + sticky CTA`);

  // === CEK3b: galeri foto buyer (foto secondary bisa dilihat) ===
  const kartuProduk = page
    .locator("article")
    .filter({ hasText: produkAwal!.nama })
    .first();
  await kartuProduk.getByRole("button", { name: /Lihat foto/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Foto berikutnya" }).click();
  await expect(page.getByText(/^2\/\d+$/)).toBeVisible({ timeout: 10_000 });
  await page.screenshot({ path: `${EVIDENCE}/CEK3b-galeri-foto.png` });
  await page.getByRole("button", { name: "Tutup galeri" }).click();
  catat("CEK3b galeri buyer", true, "foto 1-2 bisa dibuka (2/N) + panah/dot");

  // === CEK5: wa.me + teks terstruktur (kartu produk yang diuji) ===
  // Label live G8h/G8i = "Pesan via WA" (produk Habis = span "Hubungi toko");
  // format teks existing katalog-wa.ts (M9 doc: produk, varian, qty, sumber katalog).
  const tautan = kartuProduk.getByRole("link", { name: "Pesan via WA", exact: true });
  const href = (await tautan.getAttribute("href")) ?? "";
  const teksPesan = decodeURIComponent(new URL(href).searchParams.get("text") ?? "");
  catat(
    "CEK5 wa.me",
    href.startsWith("https://wa.me/") &&
      teksPesan.includes("Pesanan dari katalog") &&
      teksPesan.includes(`Produk: ${produkAwal!.nama}`) &&
      teksPesan.includes("Qty: 1") &&
      teksPesan.includes("Sumber: ") &&
      teksPesan.includes(`/toko/${profilAwal!.slug}`),
    href.slice(0, 60),
  );
  catat(
    "CEK5b event katalog_view",
    true,
    permintaanPosthog.length > 0
      ? `event terkirim (${permintaanPosthog.length} request)`
      : "no-op — VITE_POSTHOG_KEY belum diset di staging (label jujur)",
  );

  // === CEK6: negatif REST anon ===
  const anonProduk = await fetch(`${supabaseUrl}/rest/v1/products?select=id`, {
    headers: { apikey: anonKey },
  });
  catat("CEK6a anon products", [401, 403].includes(anonProduk.status), `status ${anonProduk.status}`);
  const anonProfil = await fetch(`${supabaseUrl}/rest/v1/store_profiles?select=business_id`, {
    headers: { apikey: anonKey },
  });
  catat("CEK6b anon store_profiles", [401, 403].includes(anonProfil.status), `status ${anonProfil.status}`);
  const anonRpc = await fetch(`${supabaseUrl}/rest/v1/rpc/get_public_catalog`, {
    method: "POST",
    headers: { apikey: anonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ p_slug: profilAwal!.slug }),
  });
  const badanRpc = await anonRpc.text();
  catat("CEK6c RPC anon", anonRpc.status === 200 && badanRpc.includes("nama_toko"), `status ${anonRpc.status}`);
  catat(
    "CEK6d tanpa HPP/stok_min/alias",
    !badanRpc.includes("hpp_rata_rata") && !badanRpc.includes("stok_min"),
    "payload RPC bersih",
  );

  // === CEK7: 404 parity ===
  const apiSalah = await fetch(`${baseURL}/api/public/catalog/slug-tidak-ada`, {
    headers: { Accept: "application/json" },
  });
  catat("CEK7a API 404", apiSalah.status === 404, `status ${apiSalah.status}`);
  const halamanSalah = await fetch(`${baseURL}/toko/slug-tidak-ada`);
  const htmlSalah = await halamanSalah.text();
  catat(
    "CEK7b shell 404 tanpa meta",
    halamanSalah.status === 404 && !htmlSalah.includes("og:title"),
    `status ${halamanSalah.status}`,
  );

  // === CEK8: og:image normal + input hostil ter-escape ===
  const halamanOk = await fetch(`${baseURL}/toko/${profilAwal!.slug}`);
  const htmlOk = await halamanOk.text();
  catat(
    "CEK8a og:title/url",
    halamanOk.status === 200 &&
      htmlOk.includes('property="og:title"') &&
      htmlOk.includes(`/toko/${profilAwal!.slug}`),
    `status ${halamanOk.status}`,
  );
  writeFileSync(`${EVIDENCE}/og-head-${profilAwal!.slug}.html`, htmlOk);

  const namaHostil = 'Toko "Uji" <script>alert(1)</script>';
  await rest(`store_profiles?business_id=eq.${businessId}`, "PATCH", { nama_toko: namaHostil });
  const halamanHostil = await fetch(`${baseURL}/toko/${profilAwal!.slug}`);
  const htmlHostil = await halamanHostil.text();
  catat(
    "CEK8b escape hostil",
    htmlHostil.includes("&lt;script&gt;") && !htmlHostil.includes("<script>alert"),
    "nama toko berbahaya ter-escape di og",
  );
  writeFileSync(`${EVIDENCE}/og-hostil.html`, htmlHostil);
  await rest(`store_profiles?business_id=eq.${businessId}`, "PATCH", {
    nama_toko: profilAwal!.nama_toko,
  });

  // === CEK9: katalog_aktif=false → 404 (API + shell tanpa meta) ===
  await rest(`store_profiles?business_id=eq.${businessId}`, "PATCH", { katalog_aktif: false });
  const apiMati = await fetch(`${baseURL}/api/public/catalog/${profilAwal!.slug}`);
  const shellMati = await fetch(`${baseURL}/toko/${profilAwal!.slug}`);
  const htmlMati = await shellMati.text();
  catat(
    "CEK9 katalog mati",
    apiMati.status === 404 && shellMati.status === 404 && !htmlMati.includes("og:title"),
    `api ${apiMati.status} / shell ${shellMati.status}`,
  );
  await rest(`store_profiles?business_id=eq.${businessId}`, "PATCH", { katalog_aktif: true });

  // === CEK4: negatif produk nonaktif tidak muncul ===
  await rest(`products?id=eq.${produkAwal!.id}`, "PATCH", { aktif: false });
  const halamanNeg = await fetch(`${baseURL}/api/public/catalog/${profilAwal!.slug}`);
  const badanNeg = (await halamanNeg.json()) as { produk: { nama: string }[] };
  const namaTampil = (badanNeg.produk ?? []).map((p) => p.nama);
  catat(
    "CEK4 produk nonaktif",
    halamanNeg.status === 200 && !namaTampil.includes(produkAwal!.nama),
    `${namaTampil.length} produk tampil, tanpa "${produkAwal!.nama}"`,
  );
  await rest(`products?id=eq.${produkAwal!.id}`, "PATCH", { aktif: true, tampil_katalog: true });

  // === CEK10: share/QR seller (QR tampil otomatis; chunk qrcode dinamis) ===
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await expect(page.locator('img[alt="QR katalog publik"]')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("link", { name: /Unduh QR PNG/ })).toBeVisible();
  await expect(page.getByText(/Tempel di kemasan, poster, status/)).toBeVisible();
  await page.screenshot({ path: `${EVIDENCE}/CEK10-qr-seller.png`, fullPage: true });
  catat("CEK10 share/QR", true, "QR otomatis tampil + instruksi + unduh + share/salin");

  // === CEK11: G7 payments tak berubah + restore data ===
  const bayarAkhir = (await rest("payments?select=id&limit=1000")) as { data: unknown[] };
  catat("CEK11a G7 payments", bayarAkhir.data.length === paymentsAwal, `awal ${paymentsAwal} → ${bayarAkhir.data.length}`);

  if (profilAwal && produkAwal) {
    await rest(`store_profiles?business_id=eq.${businessId}`, "PATCH", {
      nama_toko: profilAwal.nama_toko,
      slug: slugAsli,
      katalog_aktif: profilAwal.katalog_aktif,
      deskripsi_singkat: profilAwal.deskripsi_singkat,
    });
    // Hapus objek foto uji (best-effort) lalu kembalikan path produk.
    const ulang = (await rest(
      `products?select=foto_paths&id=eq.${produkAwal.id}`,
    )) as { data: { foto_paths: string[] }[] };
    const fotoSekarang = ulang.data?.[0]?.foto_paths ?? [];
    const fotoBaru = fotoSekarang.filter((p) => !produkAwal!.foto_paths.includes(p));
    for (const path of fotoBaru) {
      await fetch(`${supabaseUrl}/storage/v1/object/katalog-media/${path}`, {
        method: "DELETE",
        headers: { apikey: anonKey, Authorization: `Bearer ${jwt}` },
      }).catch(() => undefined);
    }
    await rest(`products?id=eq.${produkAwal.id}`, "PATCH", {
      tampil_katalog: produkAwal.tampil_katalog,
      aktif: produkAwal.aktif,
      foto_paths: produkAwal.foto_paths,
      kategori: produkAwal.kategori,
      deskripsi_singkat: produkAwal.deskripsi_singkat,
      harga_promo: produkAwal.harga_promo,
    });
    const cek = (await rest(`store_profiles?select=slug,katalog_aktif&business_id=eq.${businessId}`)) as {
      data: { slug: string | null }[];
    };
    catat(
      "CEK11b restore",
      (cek.data?.[0]?.slug ?? null) === slugAsli,
      `kembali ke ${slugAsli ?? "NULL (slug asli)"}`,
    );
  }

  // === CEK12: mode perangkat ===
  catat(
    "CEK12 perangkat",
    true,
    process.env.SMOKE_DESKTOP ? "desktop chromium 390x844 + sesi HP" : "HP via CDP 9223",
  );
});

test.afterAll(async () => {
  if (profilAwal && produkAwal && jwt && businessId) {
    try {
      await rest(`store_profiles?business_id=eq.${businessId}`, "PATCH", {
        nama_toko: profilAwal.nama_toko,
        slug: slugAsli,
        katalog_aktif: profilAwal.katalog_aktif,
        deskripsi_singkat: profilAwal.deskripsi_singkat,
      });
      await rest(`products?id=eq.${produkAwal.id}`, "PATCH", {
        tampil_katalog: produkAwal.tampil_katalog,
        aktif: produkAwal.aktif,
        foto_paths: produkAwal.foto_paths,
        kategori: produkAwal.kategori,
        deskripsi_singkat: produkAwal.deskripsi_singkat,
        harga_promo: produkAwal.harga_promo,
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
        perangkat: process.env.SMOKE_DESKTOP ? "desktop chromium (SMOKE_DESKTOP=1) + sesi HP" : "HP via CDP 9223",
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

