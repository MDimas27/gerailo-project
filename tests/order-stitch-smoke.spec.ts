// Smoke UI-STITCH-1 Modul 1 — aliran order (staging, business uji TEST-UI-*).
// O1/O2 Smart Paste → hasil deteksi → periksa & simpan; O3 stepper qty;
// O4 daftar pesanan (fitur 1 Des utuh); O5 kartu + micro-card + Ingatkan WA;
// O6 CTA Order baru; O7 stepper detail 5 tahap; O8 kartu pelanggan;
// O9 item berfoto + sisa stok; O10 audit tanpa FITUR-BARU + Tagih WA.
// Sesi: magic link implicit → inject localStorage (pola #40/#77/#98.4).
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const serviceRole = process.env.SMOKE_SERVICE_ROLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/ui-stitch-order";
const STATE = process.env.SMOKE_STATE ?? `${EVIDENCE}/before/state.json`;

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];
let state: { email: string; userId: string; orderId: string; businessId: string };

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
}

function srHeaders() {
  return { apikey: serviceRole, Authorization: `Bearer ${serviceRole}`, "Content-Type": "application/json" };
}

async function tokenMagicLink(email: string) {
  const res = await fetch(`${supabaseUrl}/auth/v1/admin/generate_link`, {
    method: "POST",
    headers: srHeaders(),
    body: JSON.stringify({ email, type: "magiclink", redirect_to: `${baseURL}/auth/callback` }),
  });
  const data = (await res.json()) as { action_link?: string };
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
  const p = new URLSearchParams(hash);
  return { access: p.get("access_token") ?? "", refresh: p.get("refresh_token") ?? "" };
}

test.beforeAll(async () => {
  state = JSON.parse(readFileSync(STATE, "utf8"));
  mkdirSync(EVIDENCE, { recursive: true });
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  page = await context.newPage();

  const token = await tokenMagicLink(state.email);
  const detail = await fetch(`${supabaseUrl}/auth/v1/admin/users/${state.userId}`, {
    headers: srHeaders(),
  }).then((r) => r.json());
  const ref = new URL(supabaseUrl).hostname.split(".")[0];
  await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.evaluate(
    ({ key, nilai }) => localStorage.setItem(key, JSON.stringify(nilai)),
    {
      key: `sb-${ref}-auth-token`,
      nilai: {
        access_token: token.access,
        refresh_token: token.refresh,
        token_type: "bearer",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        user: detail.user ?? detail,
      },
    },
  );
});

test.afterAll(async () => {
  writeFileSync(
    `${EVIDENCE}/hasil-smoke.json`,
    JSON.stringify({ stamp: new Date().toISOString(), baseURL, hasil }, null, 2),
  );
  await browser?.close();
});

async function bersihkanCache() {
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
}

test("UI-STITCH-1 order flow", async () => {
  await page.goto(`${baseURL}/paste`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await bersihkanCache();
  await page.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });

  // O1 — layar Smart Paste ala Stitch.
  await expect(page.getByRole("heading", { name: "Smart Paste" })).toBeVisible({ timeout: 45_000 });
  const o1 = (await page.locator("main").innerText()).includes("karakter");
  catat("O1 paste hero+counter", o1, `counter=${o1}`);
  await page.screenshot({ path: `${EVIDENCE}/after/paste-desktop.png` });

  // O2 — tempel fixture → hasil deteksi → periksa → simpan (tanpa % karangan).
  const textarea = page.locator("textarea").first();
  await textarea.fill(
    "Nama: Maya Uji\nTelepon: 081200000001\nAlamat: Jl. Melati No. 45, Kemang\nOngkir: 15000\nDP: 50000\nTransfer BCA\n2 Sambal Uji",
  );
  await page.getByRole("button", { name: "Baca pesanan" }).click();
  await expect(page.getByText(/informasi cocok otomatis/)).toBeVisible({ timeout: 60_000 });
  catat("O2a ringkasan verifikasi (tanpa %)", true, "sentence cocok/perlu tampil");

  await page.getByRole("button", { name: "Periksa & konfirmasi" }).click();
  await expect(page.getByRole("heading", { name: /Periksa & simpan pesanan/ })).toBeVisible({ timeout: 30_000 });
  const teksKonfirmasi = await page.locator("main").innerText();
  catat(
    "O2b banner konfirmasi tanpa persen",
    teksKonfirmasi.includes("informasi cocok otomatis") && !/\d+% akurasi/i.test(teksKonfirmasi),
    `tanpa persen=${!/\d+% akurasi/i.test(teksKonfirmasi)}`,
  );
  await page.screenshot({ path: `${EVIDENCE}/after/paste-konfirmasi-desktop.png` });

  // O3 — stepper qty mengubah subtotal.
  const sebelum = await page.locator("main").innerText();
  await page.getByRole("button", { name: /Tambah jumlah item 1/ }).click();
  const sesudah = await page.locator("main").innerText();
  catat("O3 stepper qty", sebelum !== sesudah, "teks ringkasan berubah setelah +");

  // O3b — edge negatif: DP > total ditolak dengan pesan spesifik (bukan generik).
  await page.getByLabel("DP yang disebut pembeli").fill("50000");
  await page.getByRole("button", { name: /Konfirmasi & simpan pesanan/ }).click();
  await expect(page.getByText("DP tidak boleh melebihi total pesanan.")).toBeVisible({ timeout: 15_000 });
  catat("O3b guard DP berlebih", true, "pesan spesifik tampil, tanpa panggil RPC tersimpan");

  // Kembalikan DP wajar lalu simpan.
  await page.getByLabel("DP yang disebut pembeli").fill("10000");
  await page.getByRole("button", { name: /Konfirmasi & simpan pesanan/ }).click();
  await expect(page.getByText("Pesanan tersimpan")).toBeVisible({ timeout: 60_000 });
  catat("O2c simpan draft", true, "draft tersimpan via confirm_draft_order");
  await page.getByRole("link", { name: "Buka detail pesanan" }).click();
  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  // Tunggu konten detail siap (hindari race innerText sebelum render).
  await expect(page.getByRole("button", { name: "Periksa & konfirmasi" })).toBeVisible({ timeout: 30_000 });

  // O7 — stepper detail (DRAFT → pesan alur; konfirmasi → 5 label).
  const detailTeks = await page.locator("main").innerText();
  catat(
    "O7a DRAFT tanpa stepper",
    detailTeks.includes("Konfirmasi pesanan untuk memulai alur kerja."),
    "pesan alur DRAFT",
  );
  await page.getByRole("button", { name: "Periksa & konfirmasi" }).click();
  // G8h (redesign detail order 11–12 Des 2026): toast live "Order dikonfirmasi." +
  // stepper D2 dengan badge `data-g8h="d2-badge-langkah"` (teks lama "Pesanan dikonfirmasi"
  // tidak dirender lagi). Alasan: implementasi live orders-detail.tsx D2.
  await expect(page.getByText("Order dikonfirmasi.")).toBeVisible({ timeout: 45_000 });
  await expect(page.locator('[data-g8h="d2-badge-langkah"]')).toBeVisible({ timeout: 45_000 });
  const stepper = await page.locator("ol").innerText();
  const jumlahTahap = await page.locator("ol > li").count();
  const labelStepper =
    jumlahTahap === 5 && ["Pesanan dibuat", "Diproses", "Dikirim", "Selesai"].every((t) => stepper.includes(t));
  catat(
    "O7b stepper 5 tahap",
    labelStepper,
    labelStepper ? "label kanonik 5 tahap tampil" : `tahap=${jumlahTahap} stepper=${stepper.slice(0, 80)}`,
  );

  // O8 — kartu pelanggan: Chat WA + Telepon + salin alamat; tanpa "order ke-N".
  const adaWa = await page.locator('a[href^="https://wa.me/"]').count();
  const adaTel = await page.locator('a[href^="tel:"]').count();
  const tanpaOrderKe = !detailTeks.includes("order ke-") && !detailTeks.includes("Pelanggan Tetap");
  catat("O8 kartu pelanggan", adaWa > 0 && adaTel > 0 && tanpaOrderKe, `wa=${adaWa} tel=${adaTel} tanpaOrderKe=${tanpaOrderKe}`);

  // O9 — item berfoto/ikon + sisa stok.
  const adaSisaStok = (await page.locator("main").innerText()).includes("Sisa stok:");
  const adaGambar = (await page.locator("main img").count()) > 0;
  catat("O9 item + sisa stok", adaSisaStok, `gambar=${adaGambar} sisaStok=${adaSisaStok}`);

  // O10 — audit tanpa FITUR-BARU + Tagih WA + cetak nota.
  const teksAkhir = await page.locator("main").innerText();
  const tanpaFiturBaru =
    !teksAkhir.includes("Divalidasi oleh") &&
    !teksAkhir.includes("#TRX") &&
    !teksAkhir.includes("Promo Diskon") &&
    !teksAkhir.includes("Pickup Kurir");
  const adaTagih = atau(teksAkhir.includes("Tagih via WA"), teksAkhir.includes("Tandai siap dikirim"));
  const adaCetak = teksAkhir.includes("Cetak nota");
  catat("O10 guard FITUR-BARU + aksi", tanpaFiturBaru && adaTagih && adaCetak, `tanpa=${tanpaFiturBaru} tagih=${adaTagih} cetak=${adaCetak}`);
  await page.screenshot({ path: `${EVIDENCE}/after/orders-detail-desktop.png`, fullPage: false });

  // O4 — daftar pesanan: cari + tab + jumlah + progres (fitur 1 Des utuh).
  await page.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(1200);
  const daftar = await page.locator("main").innerText();
  const adaCari = (await page.locator('input[placeholder*="Cari nomor pesanan"]').count()) > 0;
  const adaTab = daftar.includes("Semua") && daftar.includes("Pesanan Baru") && daftar.includes("Selesai");
  catat("O4 regresi daftar", adaCari && adaTab, `cari=${adaCari} tab=${adaTab}`);

  // O5 — kartu: micro-card pembayaran + aksi + Ingatkan WA.
  const kartu = await page.locator("main").innerText();
  const adaMicro = kartu.includes("DP masuk:") || kartu.includes("Belum ada pembayaran");
  const adaSisa = kartu.includes("Sisa:");
  const adaIngatkan = (await page.locator('a:has-text("Ingatkan WA")').count()) > 0;
  catat("O5 kartu micro + WA", adaMicro && adaSisa && adaIngatkan, `micro=${adaMicro} sisa=${adaSisa} wa=${adaIngatkan}`);
  await page.screenshot({ path: `${EVIDENCE}/after/orders-desktop.png` });

  // O6 — CTA Order baru (nav global tetap AppShell; tanpa sticky duplikat).
  const adaOrderBaru = (await page.getByRole("link", { name: /Order baru/ }).count()) > 0;
  catat("O6 CTA Order baru", adaOrderBaru, `link=${adaOrderBaru}`);

  // O5b/O7c — viewport HP: stepper + kartu tetap tampil.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseURL}/orders/${state.orderId}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(1200);
  const hp = await page.locator("main").innerText();
  catat("O7c stepper viewport HP", hp.includes("Pesanan dibuat") || hp.includes("Selesai"), "label stepper tampil di 390px");
  await page.screenshot({ path: `${EVIDENCE}/after/orders-detail-hp.png` });

  await page.goto(`${baseURL}/orders`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${EVIDENCE}/after/orders-hp.png` });

  const gagal = hasil.filter((row) => !row.lulus);
  expect(gagal, JSON.stringify(gagal)).toHaveLength(0);
});

function atau(a: boolean, b: boolean): boolean {
  return a || b;
}
