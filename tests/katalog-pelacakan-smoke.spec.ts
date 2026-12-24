// Smoke UI-STITCH-2 Modul 2 — poles 2 layar publik buyer (katalog /toko/:slug +
// pelacakan /t/:token). TERPISAH dari tests/katalog-smoke.spec.ts (22 CEK) dan
// 4 suite m8 — keduanya tetap dijalankan sebagai regresi.
//
// Data uji: fixture state.json dari scripts/capture-katalog-pelacakan.mjs
// (business TEST-UI-*, tanpa PII). Env:
//   PWA_BASE_URL, SMOKE_SUPABASE_URL, SMOKE_ANON_KEY, SMOKE_SERVICE_ROLE,
//   SMOKE_STATE, SMOKE_EXPECT_BUNDLE, SMOKE_EVIDENCE
// Konvensi hasil: docs/evidence/README.md (stamp/shotDir/results[]).
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const serviceRole = process.env.SMOKE_SERVICE_ROLE ?? "";
const statePath = process.env.SMOKE_STATE ?? "docs/evidence/ui-stitch-katalog-pelacakan/before/state.json";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/ui-stitch-katalog-pelacakan";

test.setTimeout(600_000);

type State = {
  email: string;
  userId: string;
  orderId: string;
  businessId: string;
  slug: string;
  shareToken: string;
  user: Record<string, unknown>;
};

type Hasil = { nama: string; lulus: boolean; detail: string };
const hasil: Hasil[] = [];
let browser: Browser;
let page: Page;
let state: State;
let jwt = "";

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
  if (!lulus) throw new Error(`${nama}: ${detail}`);
}

function srHeaders() {
  return { apikey: serviceRole, Authorization: `Bearer ${serviceRole}`, "Content-Type": "application/json" };
}

function userHeaders() {
  return { apikey: anonKey, Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" };
}

async function jwtDariMagicLink(email: string): Promise<string> {
  const res = await fetch(`${supabaseUrl}/auth/v1/admin/generate_link`, {
    method: "POST",
    headers: srHeaders(),
    body: JSON.stringify({ email, type: "magiclink", redirect_to: `${baseURL}/auth/callback` }),
  });
  const data = await res.json();
  if (!res.ok || !data.action_link) {
    throw new Error(`magic link gagal: ${res.status}`);
  }
  let url = String(data.action_link);
  for (let i = 0; i < 5; i++) {
    const r = await fetch(url, { redirect: "manual" });
    const loc = r.headers.get("location");
    if (!loc) break;
    url = loc;
  }
  const hash = url.includes("#") ? url.slice(url.indexOf("#") + 1) : url.slice(url.indexOf("?") + 1);
  return new URLSearchParams(hash).get("access_token") ?? "";
}

async function enrichFixture() {
  // store_profiles: service_role DI-REVOKE (desain 0020, LESSONS #89) -> JWT owner.
  const profil = {
    slug: state.slug,
    nama_toko: `TEST-UI-${(state as State & { stamp?: string }).stamp ?? "smoke"}`,
    katalog_aktif: true,
    kontak: "6281200000001",
    deskripsi_singkat: "Katalog uji poles UI — data TEST, bukan toko nyata.",
    alamat_singkat: "Jakarta Selatan (uji)",
  };
  const pr = await fetch(`${supabaseUrl}/rest/v1/store_profiles?business_id=eq.${state.businessId}`, {
    method: "PATCH",
    headers: { ...userHeaders(), Prefer: "return=representation" },
    body: JSON.stringify(profil),
  });
  const rows = await pr.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error(`profil tidak ter-update: ${pr.status} ${JSON.stringify(rows).slice(0, 160)}`);
  }

  // Produk: service_role punya grant (M2). CHECK harga_promo < harga_jual.
  const produk = await fetch(`${supabaseUrl}/rest/v1/products?business_id=eq.${state.businessId}&select=id`, {
    headers: srHeaders(),
  }).then((r) => r.json());
  if (Array.isArray(produk) && produk[0]?.id) {
    await fetch(`${supabaseUrl}/rest/v1/products?id=eq.${produk[0].id}`, {
      method: "PATCH",
      headers: { ...srHeaders(), Prefer: "return=minimal" },
      body: JSON.stringify({ tampil_katalog: true, harga_promo: 8000 }),
    });
  }

  // Rekening aktif (S12): idempoten — cek dulu, insert bila kosong.
  // 0038_wib_revoke.sql:112-113 mencabut grant service_role & memberi
  // select/insert/update kepada authenticated (RLS owner) -> JWT owner.
  const rek = await fetch(`${supabaseUrl}/rest/v1/bank_accounts?business_id=eq.${state.businessId}&select=id`, {
    headers: userHeaders(),
  }).then((r) => r.json());
  if (Array.isArray(rek) && rek.length === 0) {
    await fetch(`${supabaseUrl}/rest/v1/bank_accounts`, {
      method: "POST",
      headers: { ...userHeaders(), Prefer: "return=minimal" },
      body: JSON.stringify({ business_id: state.businessId, bank: "BCA (uji)", nomor_rekening: "777888999", atas_nama: "TEST UI" }),
    });
  }
}

test.beforeAll(async () => {
  state = JSON.parse(readFileSync(statePath, "utf8")) as State;
  jwt = await jwtDariMagicLink(state.email);
  if (!jwt) {
    throw new Error("JWT kosong (magic link gagal)");
  }
  await enrichFixture();
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  page = await context.newPage();
  mkdirSync(EVIDENCE, { recursive: true });
});

test.afterAll(async () => {
  writeFileSync(join(EVIDENCE, "smoke-results.json"), JSON.stringify({ stamp: "070740", hasil }, null, 2));
  await browser?.close();
});

test("UI-STITCH-2: poles katalog + pelacakan (S1-S20)", async () => {
  // S1 — bundle staging sesuai CI.
  await page.goto(`${baseURL}/toko/${state.slug}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  const html = await page.content();
  const m = /\/assets\/(index-[A-Za-z0-9_-]+\.js)/.exec(html);
  catat("S1 bundle staging", Boolean(m), m?.[1] ?? "bundle tidak ditemukan");
  if (bundleHarap) {
    catat("S1b bundle = CI", m?.[1] === bundleHarap, `${m?.[1]} vs ${bundleHarap}`);
  }

  // S2 — header toko: nama + logo/inisial + Chat Toko (kontak terisi).
  await expect(page.getByText(/TEST-UI-/).first()).toBeVisible();
  const chat = page.locator('a[href*="wa.me"]', { hasText: "Chat Toko" });
  catat("S2 header toko", (await chat.count()) > 0, "nama toko + tombol Chat Toko (kontak) tampil");

  // S3 — layout 1 kolom vertikal di viewport HP (390px), lebar kartu penuh (~358px).
  // Deviasi beralasan (ACC T1/T4): desain aktif 15 Des katalog_produk_publik/code.html
  // memakai .flex.flex-col.gap-space-md -> implementasi live konsisten 1 kolom; grid 2 kolom lama sudah basi.
  const kartu = page.locator("article").first();
  await expect(kartu).toBeVisible();
  const box = await kartu.boundingBox();
  catat("S3 daftar 1 kolom vertikal HP", Boolean(box && box.width >= 300), `lebar kartu ${box?.width ?? 0}px`);
  await page.screenshot({ path: join(EVIDENCE, "CEK3-katalog-hp.png"), fullPage: true });

  // S4 — harga promo dicoret: promo tampil + harga lama line-through.
  const promo = page.getByText("Rp8.000", { exact: false });
  const lama = page.locator("span.line-through").first();
  catat("S4 harga promo dicoret", (await promo.count()) > 0 && (await lama.count()) > 0, "Rp8.000 + harga lama dicoret");

  // S5 — TANPA angka stok.
  const isi = await page.locator("body").innerText();
  catat("S5 tanpa angka stok", !/\d+\s*(pcs|unit|buah)/i.test(isi), "regex angka stok tidak muncul");

  // S6 — TANPA rating/"terjual N".
  // Guard dipertahankan; regex 4.x dibatasi batas token (#G8i banner "14.00" bukan rating).
  catat(
    "S6 tanpa rating",
    !/[★⭐]|terjual\s+\d|(?:^|\s)4[.,]\d(?:\s|$)/i.test(isi),
    "regex rating tidak muncul",
  );

  // S7 — TANPA keranjang (putusan B).
  catat("S7 tanpa keranjang", !/Item dipilih/i.test(isi), "bottom bar keranjang tidak ada");

  // S8 — tombol WA per produk + teks single-item TIDAK berubah (jalur beli).
  // Label live G8h/G8i = "Pesan via WA" (format teks existing katalog-wa.ts tetap).
  const wa = page.locator('a[href*="wa.me"]').filter({ hasText: "Pesan via WA" });
  const waHref = (await wa.count()) > 0 ? await wa.first().getAttribute("href") : null;
  const waTeks = waHref ? decodeURIComponent(waHref.split("text=")[1] ?? "") : "";
  catat(
    "S8 teks WA single-item",
    Boolean(
      waTeks.includes("Pesanan dari katalog") &&
        waTeks.includes("Produk: Sambal Uji") &&
        waTeks.includes("Sumber: ") &&
        waTeks.includes("/toko/"),
    ),
    waTeks.replace(/\n/g, " | ").slice(0, 120),
  );

  // S9 — OPSI i (ACC founder): footer "diterbitkan melalui Gerailo" dihapus G8i;
  // assert diupdate ke trust section + sticky CTA "Chat Toko via WA".
  const stickyCta = page.locator('a[href*="wa.me"]', { hasText: "Chat Toko via WA" });
  catat(
    "S9 trust section + sticky CTA (footer dihapus G8i - OPSI i)",
    /Kenapa Berbelanja di/i.test(isi) &&
      !/Katalog diterbitkan melalui/i.test(isi) &&
      (await stickyCta.count()) > 0,
    "trust section + sticky CTA Chat Toko via WA; footer lama tidak ada",
  );

  // S10 — no-store API katalog + og:image tidak rusak.
  const api = await fetch(`${baseURL}/api/public/catalog/${state.slug}`);
  const cc = api.headers.get("cache-control") ?? "";
  catat("S10a API katalog no-store", cc.includes("no-store"), `cache-control: ${cc}`);
  const htmlOg = await (await fetch(`${baseURL}/toko/${state.slug}`)).text();
  const ogOk = /property="og:title"/i.test(htmlOg) && /property="og:url"/i.test(htmlOg);
  catat("S10b og preview WA", ogOk, "og:title + og:url ada (og:image kondisional: fixture tanpa logo/foto)");

  // S11 — pelacakan: "Status terkini" + 5 label stepper kanonik.
  await page.goto(`${baseURL}/t/${state.shareToken}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  // Tunggu konten async tampil (pengganti waitForTimeout 1200ms yang flaky di staging).
  await expect(page.getByText(/Status terkini/i).first()).toBeVisible({ timeout: 30_000 });
  const isiT = await page.locator("body").innerText();
  const label = ["Pesanan dibuat", "Menunggu pembayaran", "Diproses", "Dikirim", "Selesai"];
  catat("S11 stepper 5 tahap", /Status terkini/i.test(isiT) && label.every((l) => isiT.includes(l)), "Status terkini + 5 label");
  await page.screenshot({ path: join(EVIDENCE, "CEK11-pelacakan-hp.png"), fullPage: true });

  // S12 — kartu rekening + tombol Salin.
  const salin = page.getByRole("button", { name: /Salin nomor/i });
  const adaSalin = (await salin.count()) > 0;
  if (adaSalin) {
    await salin.first().click();
    await expect(page.getByText(/Tersalin/)).toBeVisible({ timeout: 5_000 });
  }
  catat("S12 rekening + salin", adaSalin && /777888999/.test(isiT), "kartu BCA (uji) + tombol Salin → Tersalin");
  await page.screenshot({ path: join(EVIDENCE, "CEK12-salin-rekening.png") });

  // S13 — DRAFT tanpa pembayaran: panel DP TIDAK tampil (conditional; jalur DP
  // positif = regresi m8 suites). Tidak ada DP karangan.
  catat("S13 panel DP kondisional", !/DP dibayar/i.test(isiT) && /Instruksi pembayaran/i.test(isiT), "tanpa DP: instruksi tampil, panel DP tidak");

  // S14 — belum dikirim: kartu Pengiriman TIDAK tampil (tidak ada kurir/resi karangan).
  catat("S14 pengiriman kondisional", !/\bPengiriman\b/.test(isiT.replace(/Instruksi pembayaran/g, "")), "tanpa kurir/resi karangan");

  // S15 — masking PII: telepon/alamat pembeli tidak bocor.
  catat("S15 masking PII", !/081200000001|Jl\. Melati/i.test(isiT), "telepon/alamat pembeli tidak tampil");

  // S16 — TANPA "Estimasi" (putusan C).
  catat("S16 tanpa Estimasi", !/Estimasi|Tiba di Alamat/i.test(isiT), "tidak ada ETA karangan");

  // S17 — CTA WA teks template tidak berubah.
  const cta = page.locator('a[href*="wa.me"]', { hasText: "Tanya / konfirmasi ke toko via WhatsApp" });
  catat("S17 CTA WA", (await cta.count()) > 0, "CTA template tetap");

  // S18 — badge aman + footer.
  catat("S18 badge aman", /Aman · tanpa login/i.test(isiT) && /Halaman transaksi diterbitkan melalui Gerailo/i.test(isiT), "badge + footer");

  // S19 — cetak/PDF masih ada.
  catat("S19 tombol cetak", (await page.getByRole("button", { name: /Cetak \/ Simpan PDF/i }).count()) > 0, "tombol cetak ada");

  // S20 — API order no-store (token = capability).
  const apiOrder = await fetch(`${baseURL}/api/public/order/${state.shareToken}`);
  const ccO = apiOrder.headers.get("cache-control") ?? "";
  catat("S20 API order no-store", ccO.includes("no-store"), `cache-control: ${ccO}`);
});
