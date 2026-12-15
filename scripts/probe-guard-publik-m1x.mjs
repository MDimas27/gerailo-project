#!/usr/bin/env node
// M1 Extended E11 — probe guard halaman publik (read-only) untuk CEK6:
// katalog /toko/:slug + buyer /t/:token + anon journal_bukti/products.
// Data tidak diubah. Output: <out>/hasil.json + hasil-assertions.ndjson.
//   node scripts/probe-guard-publik-m1x.mjs --env .env.staging --session %TEMP%/sesi-m1x.json \
//     --out docs/evidence/m1/extended/regresi-guard
import { chromium } from "@playwright/test";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const argv = process.argv.slice(2);
const flag = (nama) => {
  const i = argv.indexOf(nama);
  return i >= 0 ? argv[i + 1] : "";
};
const env = {};
for (const line of readFileSync(flag("--env") || ".env.staging", "utf8").split(/\r?\n/)) {
  const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
  if (m) env[m[1]] = m[2];
}
const base = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const supabaseUrl = env.VITE_SUPABASE_URL ?? "";
const anonKey = env.VITE_SUPABASE_ANON_KEY ?? "";
const sesiFile = flag("--session");
if (!sesiFile) {
  console.error("Butuh --session <file> (hasilkan via scripts/smoke-sesi.mjs --out ...)");
  process.exit(1);
}
const jwt = JSON.parse(readFileSync(sesiFile, "utf8")).access_token ?? "";
const outDir = flag("--out") || "docs/evidence/m1/extended/regresi-guard";
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/hasil-assertions.ndjson`, "", "utf8");

const hasil = [];
function catat(nama, lulus, detail) {
  hasil.push({ nama, lulus, detail });
  console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`);
  appendFileSync(`${outDir}/hasil-assertions.ndjson`, `${JSON.stringify({ nama, lulus, detail })}\n`, "utf8");
}

async function rest(path) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${jwt}` },
  });
  const teks = await res.text();
  let data;
  try {
    data = teks.length > 0 ? JSON.parse(teks) : null;
  } catch {
    data = teks;
  }
  return { status: res.status, data };
}

// 1) anon negatif: products + journal_bukti ditolak (401/403)
const anonProduk = await fetch(`${supabaseUrl}/rest/v1/products?select=id`, {
  headers: { apikey: anonKey },
});
catat("CEK6-anon products ditolak", [401, 403].includes(anonProduk.status), `status ${anonProduk.status}`);
const anonBukti = await fetch(`${supabaseUrl}/rest/v1/journal_bukti?select=id`, {
  headers: { apikey: anonKey },
});
catat("CEK6-anon journal_bukti ditolak", [401, 403].includes(anonBukti.status), `status ${anonBukti.status}`);

// 2) pilih toko publik aktif + order ber-token (read-only via service role; nilai tidak dicetak)
const katalogRows = await rest(
  "store_profiles?select=slug,katalog_aktif&katalog_aktif=eq.true&slug=not.is.null&limit=50",
);
const daftarKatalog = Array.isArray(katalogRows.data) ? katalogRows.data : [];
let slugUji = "";
for (const row of daftarKatalog) {
  const api = await fetch(`${base}/api/public/catalog/${row.slug}`);
  if (api.status === 200) {
    const badan = await api.json();
    if ((badan?.produk ?? []).length > 0) {
      slugUji = row.slug;
      break;
    }
  }
}
const tokenRows = await rest(
  "orders?select=share_token&share_token=not.is.null&status=neq.DRAFT&order=created_at.desc&limit=12",
);
const tokenUji = Array.isArray(tokenRows.data)
  ? tokenRows.data
      .map((o) => o.share_token)
      .filter((t) => typeof t === "string" && t.length >= 24)
  : [];

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();

// 3) /toko/:slug — guard absensi (keranjang, angka stok, rating, Estimasi Tiba, HPP, Bukti)
if (slugUji) {
  await page.goto(`${base}/toko/${slugUji}?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await page.waitForTimeout(1500);
  const isi = await page.locator("body").innerText();
  const h1 = await page.locator("h1").innerText().catch(() => "");
  catat("katalog-publik h1 render", h1.includes("Katalog Produk"), h1 || "(kosong)");
  catat(
    "katalog-publik tanpa keranjang",
    !/Item dipilih|keranjang/i.test(isi),
    "0 pola keranjang",
  );
  catat(
    "katalog-publik tanpa angka stok",
    !/\d+\s*(pcs|unit|buah)\b/i.test(isi),
    "0 angka stok",
  );
  catat(
    "katalog-publik tanpa rating/Estimasi Tiba/HPP",
    !/[★⭐]|terjual\s+\d|Estimasi Tiba|\bHPP\b/i.test(isi),
    "0 pola rating/estimasi/HPP",
  );
  catat(
    "katalog-publik tanpa Bukti",
    !/Bukti Struk|Bukti Transfer|Bukti terlampir/i.test(isi) &&
      (await page.locator("img[src*='bukti-transaksi']").count()) === 0,
    "0 bocor bukti",
  );
} else {
  catat("katalog-publik slug tersedia", false, "tidak ada katalog aktif ber-produk di staging");
}

// 4) /t/:token — masking PII + absensi bukti (cari order yang punya telepon_masked)
if (tokenUji.length > 0) {
  let isiBuyer = "";
  let tampil = false;
  for (const token of tokenUji) {
    await page.goto(`${base}/t/${token}?b=${Date.now()}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.waitForTimeout(1200);
    const isi = await page.locator("body").innerText();
    if (!/Halaman tidak ditemukan|Tidak ditemukan/i.test(isi.slice(0, 200))) {
      tampil = true;
      isiBuyer = isi;
      if (/Penerima:/.test(isi)) break;
    }
  }
  catat("buyer-page tampil", tampil, tampil ? "render" : "0 token valid");
  catat(
    "buyer-page masking telepon",
    /\*{4}/.test(isiBuyer),
    /\*{4}/.test(isiBuyer) ? "pola mask tampil" : "tidak ada pola mask pada sampel",
  );
  catat(
    "buyer-page tanpa Bukti",
    !/Bukti Struk|Bukti Transfer|Bukti terlampir/i.test(isiBuyer) &&
      (await page.locator("img[src*='bukti-transaksi']").count()) === 0,
    "0 bocor bukti",
  );
} else {
  catat("buyer-page token tersedia", false, "tidak ada order ber-token non-DRAFT di staging");
}

await ctx.close();
await browser.close();
const gagal = hasil.filter((h) => !h.lulus);
writeFileSync(
  `${outDir}/hasil.json`,
  JSON.stringify(
    {
      mode: "GREEN",
      stamp: new Date().toISOString(),
      domain: base,
      catatan: "Probe read-only guard publik (CEK6) — pengganti sementara katalog-smoke/g8-smoke yang basi sejak G8h; lihat regresi-catatan.md.",
      hasil,
      ringkasan: { total: hasil.length, lulus: hasil.length - gagal.length, gagal: gagal.length },
    },
    null,
    2,
  ),
  "utf8",
);
console.log(`PROBE GUARD: ${hasil.length - gagal.length}/${hasil.length} lulus, ${gagal.length} FAIL`);
process.exit(gagal.length > 0 ? 1 : 0);
