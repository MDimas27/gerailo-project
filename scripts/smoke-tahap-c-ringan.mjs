#!/usr/bin/env node
// G8f-2 T13d — smoke fungsi ringan area terdampak Tahap C:
// /reports/daily (4 tab: arus-kas · laba-rugi · piutang-ump · rekap-harian),
// /auth/login (publik anon), /toko/:slug (katalog publik — subset guard).
// Read-only (nol tulis DB/data). Catatan: tests/g8-smoke.spec.ts &
// tests/katalog-smoke.spec.ts basi sejak redesign G8h (LESSONS #128) —
// probe ini pengganti ringan area terdampak, bukan refresh suite basi.
//   node scripts/smoke-tahap-c-ringan.mjs --env .env.staging --session %TEMP%/sesi.json --out docs/evidence/g8f2/staging/regresi-ringan-c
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
  console.error("Butuh --session <file> (scripts/smoke-sesi.mjs --out ...)");
  process.exit(1);
}
const sesiMentah = readFileSync(sesiFile, "utf8");
const jwt = JSON.parse(sesiMentah).access_token ?? "";
const outDir = flag("--out") || "docs/evidence/g8f2/staging/regresi-ringan-c";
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

const browser = await chromium.launch();
const ctxAuth = await browser.newContext({ viewport: { width: 390, height: 844 } });
const pageAuth = await ctxAuth.newPage();
const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
await pageAuth.goto(`${base}/?b=${Date.now()}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
await pageAuth.evaluate(
  ({ key, value }) => window.localStorage.setItem(key, value),
  { key: `sb-${ref}-auth-token`, value: sesiMentah },
);

// ===== 1) /reports/daily — 4 tab state ala desain =====
try {
  await pageAuth.goto(`${base}/reports/daily?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pageAuth.locator("[data-bar-tab]").first().waitFor({ state: "visible", timeout: 30_000 });
  const kunci = ["arus-kas", "laba-rugi", "piutang-ump", "rekap-harian"];
  const chipCount = await pageAuth.locator("[data-tab-chip]").count();
  catat("2029 tab count 4", chipCount === 4, `count=${chipCount}`);
  for (const k of kunci) {
    const chip = pageAuth.locator(`[data-tab-chip='${k}']`).first();
    catat(`tab ${k} chip ada`, (await chip.count()) > 0, `count=${await chip.count()}`);
  }
  const chipPertama = pageAuth.locator("[data-tab-chip='arus-kas']").first();
  const defaultAktif = await chipPertama.getAttribute("aria-selected");
  catat("tab default arus-kas aktif", defaultAktif === "true", `aria-selected=${defaultAktif}`);
  for (const k of kunci) {
    const chip = pageAuth.locator(`[data-tab-chip='${k}']`).first();
    if ((await chip.count()) === 0) {
      catat(`tab ${k} klik`, false, "chip tidak ada");
      continue;
    }
    await chip.click({ timeout: 15_000 }).catch(() => undefined);
    await pageAuth.waitForTimeout(250);
    const aktif = await chip.getAttribute("aria-selected");
    const panel = pageAuth.locator("[data-tab-panel]:not([hidden])").first();
    const panelKey = await panel.getAttribute("data-tab-panel").catch(() => null);
    const teksPanel = ((await panel.innerText().catch(() => "")) ?? "").trim();
    catat(
      `tab ${k} → panel tampil`,
      aktif === "true" && panelKey === k && teksPanel.length > 10,
      `aria-selected=${aktif} panel=${panelKey} len=${teksPanel.length}`,
    );
  }
} catch (err) {
  catat("reports/daily 4 tab", false, `error: ${err instanceof Error ? err.message : String(err)}`);
}

// ===== 2) /auth/login publik (anon, tanpa sesi) =====
try {
  const ctxAnon = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageAnon = await ctxAnon.newPage();
  await pageAnon.goto(`${base}/auth/login?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pageAnon.locator("input[type='email']").first().waitFor({ state: "visible", timeout: 30_000 });
  const isi = await pageAnon.locator("body").innerText();
  catat("auth/login input email tampil", true, "input[type=email] visible");
  catat(
    "auth/login tombol kirim kode",
    /Kirim Kode Masuk \(6 Digit\)|Masuk/.test(isi),
    `panjang teks=${isi.length}`,
  );
  await ctxAnon.close();
} catch (err) {
  catat("auth/login publik", false, `error: ${err instanceof Error ? err.message : String(err)}`);
}

// ===== 3) /toko/:slug — katalog publik (subset guard) =====
try {
  const katalogRows = await rest(
    "store_profiles?select=slug,katalog_aktif&katalog_aktif=eq.true&slug=not.is.null&limit=50",
  );
  const daftar = Array.isArray(katalogRows.data) ? katalogRows.data : [];
  let slugUji = "";
  let produkUji = null;
  for (const row of daftar) {
    const api = await fetch(`${base}/api/public/catalog/${row.slug}`);
    if (api.status === 200) {
      const badan = await api.json();
      const daftarProduk = badan?.produk ?? [];
      if (daftarProduk.length > 0) {
        slugUji = row.slug;
        produkUji = daftarProduk[0];
        break;
      }
    }
  }
  if (!slugUji) {
    catat("katalog publik slug tersedia", false, "tidak ada katalog aktif ber-produk di staging");
  } else {
    const ctxAnon = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageAnon = await ctxAnon.newPage();
    await pageAnon.goto(`${base}/toko/${slugUji}?b=${Date.now()}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await pageAnon.locator("h1").first().waitFor({ state: "visible", timeout: 30_000 });
    await pageAnon.waitForTimeout(1200);
    const isi = await pageAnon.locator("body").innerText();
    const h1 = await pageAnon.locator("h1").first().innerText().catch(() => "");
    catat("katalog-publik h1", h1.includes("Katalog Produk"), h1 || "(kosong)");
    catat(
      "katalog-publik produk tampil",
      isi.includes(String(produkUji?.nama ?? "")),
      "nama produk API tampil di halaman",
    );
    catat(
      "katalog-publik CTA pesan",
      /Pesan via|Hubungi toko/i.test(isi),
      "CTA WA ter-render",
    );
    catat(
      "katalog-publik trust section",
      /Kenapa Berbelanja di/i.test(isi) && /Chat Toko via WA/i.test(isi),
      "trust section + sticky CTA (desain G8i)",
    );
    catat(
      "katalog-publik tanpa keranjang/angka stok",
      !/Item dipilih|keranjang/i.test(isi) && !/\d+\s*(pcs|unit|buah)\b/i.test(isi),
      "0 pola keranjang + 0 angka stok",
    );
    catat(
      "katalog-publik tanpa rating/Estimasi/HPP/Bukti",
      !/[★⭐]|terjual\s+\d|Estimasi Tiba|\bHPP\b/i.test(isi) &&
        !/Bukti Struk|Bukti Transfer|Bukti terlampir/i.test(isi),
      "0 pola terlarang",
    );
    await ctxAnon.close();
  }
} catch (err) {
  catat("katalog publik", false, `error: ${err instanceof Error ? err.message : String(err)}`);
}

await ctxAuth.close();
await browser.close();
const gagal = hasil.filter((h) => !h.lulus);
writeFileSync(
  `${outDir}/hasil.json`,
  JSON.stringify(
    {
      mode: "GREEN",
      stamp: new Date().toISOString(),
      domain: base,
      catatan:
        "Smoke fungsi ringan area terdampak Tahap C (reports/daily 4 tab, auth publik, katalog publik subset guard) — read-only; pengganti ringan g8-smoke/katalog-smoke yang basi sejak G8h (LESSONS #128).",
      hasil,
      ringkasan: { total: hasil.length, lulus: hasil.length - gagal.length, gagal: gagal.length },
    },
    null,
    2,
  ),
  "utf8",
);
console.log(`SMOKE RINGAN: ${hasil.length - gagal.length}/${hasil.length} lulus, ${gagal.length} FAIL`);
process.exit(gagal.length > 0 ? 1 : 0);
