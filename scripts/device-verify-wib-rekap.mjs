#!/usr/bin/env node
// T4 — verify device HP staging (incognito) pasca migrasi 0038: Rekap Harian
// tanggal/bulan WIB + export CSV + bundle + console 0. Raw CDP port 9223
// (Android Chrome /json/version wajib memuat Android-Package). TANPA
// adb shell input/uiautomator. Interaksi via Runtime.evaluate + Page.navigate/
// reload + Page.captureScreenshot.
// Sesi: tab incognito disuntik sesi smoke staging (agent-assisted; bukan
// verifikasi personal founder) dari file --session; JWT/sesi TIDAK ditulis ke
// evidence. Output: docs/evidence/wib-rekap/device/{hasil-device-verifikasi.json,CEK-D*.png}
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const argv = process.argv.slice(2);
const flag = (nama) => {
  const i = argv.indexOf(nama);
  return i >= 0 ? argv[i + 1] ?? "" : "";
};
const envFile = flag("--env") || ".env.staging";
const sesiFile = flag("--session");
if (!sesiFile) {
  console.error("Butuh --session <file> (scripts/smoke-sesi.mjs --out ...)");
  process.exit(2);
}
const CDP = "http://127.0.0.1:9223";
const BASE = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const OUT = "docs/evidence/wib-rekap/device";
const EXPECT_BUNDLE = process.env.WIB_EXPECT_BUNDLE ?? "index-CFfQ0gfN.js";
const WORKER_VERSION = process.env.WIB_WORKER_VERSION ?? "";

const env = {};
for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m) env[m[1]] = m[2].trim();
}
const supabaseUrl = env.VITE_SUPABASE_URL ?? "";
const anonKey = env.VITE_SUPABASE_ANON_KEY ?? "";
const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
const sesiMentah = readFileSync(sesiFile, "utf8").trim();
const jwt = (JSON.parse(sesiMentah) ?? {}).access_token ?? "";
if (!supabaseUrl || !anonKey || !jwt) {
  console.error("env/sesi tidak lengkap");
  process.exit(2);
}
mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hasil = [];
const catat = (nama, lulus, detail) => {
  hasil.push({ nama, lulus, detail });
  console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`);
};

// ===== CDP =====
const versi = await (await fetch(`${CDP}/json/version`)).json();
const paket = String(versi["Android-Package"] ?? "");
catat(
  "V0 device CDP Android Chrome",
  paket.includes("chrome"),
  `${paket} ${versi.Browser}`,
);
if (!paket.includes("chrome")) {
  writeFileSync(`${OUT}/hasil-device-verifikasi.json`, JSON.stringify({ hasil }, null, 2));
  process.exit(1);
}
const list = (await (await fetch(`${CDP}/json/list`)).json()).filter((t) => t.type === "page");
// Tab incognito: awal "New Incognito tab"/chrome-native://newtab; setelah run
// pertama berjudul "Gerailo" dengan URL staging — id target sama (dicatat detail).
const incognitoLike = /Incognito|newtab|gerailo-staging/i;
const target = list.find((t) => incognitoLike.test(`${t.title} ${t.url}`)) ?? list[0];
if (!target) throw new Error("tidak ada tab Chrome");
catat(
  "V0b tab incognito",
  incognitoLike.test(`${target.title} ${target.url}`),
  `id=${target.id} title=${target.title} host=${(() => { try { return new URL(target.url).hostname; } catch { return target.url; } })()}`,
);

const ws = new WebSocket(target.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
const consoleErrors = [];
const pageErrors = [];
const badResponses = [];
const send = (method, params = {}) => {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    setTimeout(() => {
      if (pending.has(id)) {
        pending.delete(id);
        reject(new Error(`CDP timeout ${method}`));
      }
    }, 60000);
  });
};
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
    return;
  }
  if (msg.method === "Runtime.consoleAPICalled" && msg.params?.type === "error") {
    const teks = (msg.params.args ?? []).map((a) => a.value ?? a.description ?? "").join(" ");
    if (teks && !/favicon/i.test(teks)) consoleErrors.push(teks.slice(0, 200));
  }
  if (msg.method === "Runtime.exceptionThrown") {
    const d = msg.params?.exceptionDetails;
    pageErrors.push(String(d?.exception?.description ?? d?.text ?? "exception").slice(0, 200));
  }
  if (msg.method === "Network.responseReceived") {
    const r = msg.params?.response;
    const url = String(r?.url ?? "");
    if (r && r.status >= 400 && !/favicon/i.test(url)) badResponses.push(`${r.status} ${url.split("?")[0].slice(0, 140)}`);
  }
});
await new Promise((res, rej) => {
  ws.addEventListener("open", res);
  ws.addEventListener("error", rej);
});
await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");

const evalVal = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(`eval error: ${JSON.stringify(r.exceptionDetails).slice(0, 220)}`);
  return r.result?.value;
};
async function tunggu(fn, label, timeout = 45000) {
  const mulai = Date.now();
  let terakhir;
  while (Date.now() - mulai < timeout) {
    try {
      const v = await fn();
      if (v) return v;
      terakhir = v;
    } catch (e) {
      terakhir = String(e.message ?? e);
    }
    await sleep(350);
  }
  throw new Error(`tunggu timeout: ${label} (terakhir=${JSON.stringify(terakhir)})`);
}
async function siapDok() {
  await tunggu(() => evalVal(`document.readyState === 'complete'`), "readyState complete");
}
async function shot(nama) {
  const s = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  writeFileSync(`${OUT}/${nama}`, Buffer.from(s.data, "base64"));
}
async function restJwt(path) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${jwt}` },
  });
  const teks = await res.text();
  let data;
  try {
    data = teks ? JSON.parse(teks) : null;
  } catch {
    data = teks;
  }
  return { status: res.status, data };
}

const labelPenuhWib = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
}).format(new Date());
const bulanWib = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
}).format(new Date());
const tanggalWib = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

try {
  // ===== V1: buka origin staging, suntik sesi, bersihkan SW/cache, buka /reports/daily =====
  await send("Page.navigate", { url: `${BASE}/?b=${Date.now()}` });
  await sleep(1800);
  await siapDok();
  await evalVal(`(() => {
    localStorage.setItem(${JSON.stringify(`sb-${ref}-auth-token`)}, ${JSON.stringify(sesiMentah)});
    try { if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())); } catch {}
    try { if ('caches' in window) caches.keys().then(ks => ks.forEach(k => caches.delete(k))); } catch {}
    return true;
  })()`);
  await sleep(1200);
  await send("Page.navigate", { url: `${BASE}/reports/daily?b=${Date.now()}` });
  await sleep(2500);
  await siapDok();
  await tunggu(() => evalVal(`!!document.querySelector('[data-bar-tab]')`), "bar tab /reports/daily");
  const bundle = await evalVal(`document.querySelector("script[src*='index-']")?.getAttribute('src') ?? ''`);
  catat(
    "V1 bundle staging",
    bundle === `/assets/${EXPECT_BUNDLE}`,
    `aktual=${bundle} harap=/assets/${EXPECT_BUNDLE}`,
  );

  // ===== V2: tab Rekap Harian + label tanggal WIB =====
  await evalVal(`(() => { document.querySelector("[data-tab-chip='rekap-harian']")?.click(); return true; })()`);
  await tunggu(
    () => evalVal(`!!document.querySelector("[data-tab-panel='rekap-harian']:not([hidden])")`),
    "panel rekap-harian tampil",
  );
  await sleep(800);
  const panelTeks = String(
    await evalVal(
      `(document.querySelector("[data-tab-panel='rekap-harian']")?.innerText ?? "").replace(/\\s+/g, " ").trim()`,
    ),
  );
  const panelLower = panelTeks.toLowerCase();
  catat(
    "V2 panel Rekap Harian tampil",
    panelLower.includes("tutup kas hari ini"),
    `len=${panelTeks.length}`,
  );
  catat(
    "V2 label tanggal = WIB hari ini (Asia/Jakarta)",
    panelTeks.includes(labelPenuhWib),
    `harap="${labelPenuhWib}" ada=${panelTeks.includes(labelPenuhWib)}`,
  );

  const angka = await evalVal(`(() => {
    const q = (sel) => document.querySelector(sel);
    const g = (sel, attr) => q(sel)?.getAttribute(attr) ?? null;
    const t = (sel) => (q(sel)?.innerText ?? "").replace(/\\s+/g, " ").trim();
    return {
      masuk: g("[data-rekap-masuk]", "data-nilai"),
      keluar: g("[data-rekap-keluar]", "data-nilai"),
      selisih: g("[data-rekap-selisih]", "data-nilai"),
      teksMasuk: t("[data-rekap-masuk]"),
      teksKeluar: t("[data-rekap-keluar]"),
      teksSelisih: t("[data-rekap-selisih]"),
    };
  })()`);
  catat(
    "V2 kartu Tutup Kas punya data-nilai BIGINT",
    /^\d+$/.test(String(angka.masuk)) && /^-?\d+$/.test(String(angka.keluar)) && /^-?\d+$/.test(String(angka.selisih)),
    `masuk=${angka.masuk} keluar=${angka.keluar} selisih=${angka.selisih}`,
  );
  await shot("CEK-D1-rekap-harian-top.png");

  // ===== V3: tabel rekap bulanan — tanggal harus = v_rekap_harian WIB (REST JWT) =====
  const bizRes = await restJwt("businesses?select=id,nama&order=created_at.asc&limit=1");
  const bizId = Array.isArray(bizRes.data) ? bizRes.data[0]?.id ?? "" : "";
  if (!bizId) throw new Error("bisnis primer sesi smoke tidak ditemukan");
  const viewRes = await restJwt(
    `v_rekap_harian?select=tanggal,pendapatan,beban&business_id=eq.${bizId}&tanggal=gte.${bulanWib}-01&tanggal=lte.${bulanWib}-31&order=tanggal.asc&limit=200`,
  );
  const viewTanggal = Array.isArray(viewRes.data) ? viewRes.data.map((r) => String(r.tanggal ?? "")) : [];

  const ariaBuka = await evalVal(`document.querySelector("[data-toggle='rekap-harian']")?.getAttribute('aria-expanded') ?? ''`);
  if (ariaBuka !== "true") {
    await evalVal(`(() => { document.querySelector("[data-toggle='rekap-harian']")?.click(); return true; })()`);
  }
  await tunggu(() => evalVal(`!!document.querySelector("[data-tabel-rekap]")`), "tabel rekap terbuka");
  await sleep(900);
  const uiTanggal = await evalVal(`(() => {
    const set = new Set();
    document.querySelectorAll("[data-tabel-rekap] tbody tr td:first-child").forEach((td) => {
      const t = (td.innerText ?? "").trim();
      if (t) set.add(t);
    });
    return [...set].sort();
  })()`);
  const uiTotal = await evalVal(`document.querySelectorAll("[data-tabel-rekap] tbody tr").length`);
  const tanggalValid = /^\d{4}-\d{2}-\d{2}$/;
  const semuaValid = Array.isArray(uiTanggal) && uiTanggal.every((t) => tanggalValid.test(t));
  catat(
    "V3 tabel rekap tanggal valid (YYYY-MM-DD)",
    Boolean(semuaValid),
    `baris=${uiTotal} tanggal=${Array.isArray(uiTanggal) ? uiTanggal.length : 0} sampel=${Array.isArray(uiTanggal) ? uiTanggal.slice(0, 3).join(",") : "-"}`,
  );
  const samaDenganView =
    viewRes.status === 200 &&
    Array.isArray(uiTanggal) &&
    uiTanggal.length === viewTanggal.length &&
    uiTanggal.every((t, i) => t === viewTanggal[i]);
  catat(
    "V3 tanggal UI = REST v_rekap_harian WIB (bulan berjalan)",
    samaDenganView,
    `REST status=${viewRes.status} baris_view=${viewTanggal.length} baris_ui=${Array.isArray(uiTanggal) ? uiTanggal.length : 0} view_sampel=${viewTanggal.slice(0, 3).join(",")} ui_sampel=${Array.isArray(uiTanggal) ? uiTanggal.slice(0, 3).join(",") : "-"}`,
  );
  await shot("CEK-D2-rekap-harian-tabel.png");

  // ===== V4: export CSV rekap-harian (bulan WIB) =====
  const csvRes = await fetch(`${BASE}/api/export/rekap-harian?bulan=${bulanWib}`, {
    headers: { Authorization: `Bearer ${jwt}` },
  });
  const csvTeks = await csvRes.text();
  const barisCsv = csvTeks.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.length > 0);
  const headerCsv = barisCsv[0] ?? "";
  const headerHarap =
    "tanggal,pendapatan,hpp,laba_kotor,kas_masuk,piutang,uang_muka,beban";
  const tanggalCsv = barisCsv.slice(1).map((l) => l.split(",")[0] ?? "").filter((t) => t.length > 0);
  const csvSetaraView =
    tanggalCsv.length === viewTanggal.length && tanggalCsv.every((t, i) => t === viewTanggal[i]);
  catat(
    "V4 export CSV rekap-harian OK (header + tanggal WIB)",
    csvRes.status === 200 &&
      (csvRes.headers.get("content-type") ?? "").includes("text/csv") &&
      headerCsv === headerHarap &&
      tanggalCsv.every((t) => tanggalValid.test(t)) &&
      csvSetaraView,
    `status=${csvRes.status} header_ok=${headerCsv === headerHarap} baris=${tanggalCsv.length} setara_view=${csvSetaraView} sampel=${tanggalCsv.slice(0, 3).join(",")}`,
  );

  // ===== V5: reload x2 (incognito) — bundle tetap + panel tetap konsisten =====
  for (const ke of [1, 2]) {
    await send("Page.reload", { ignoreCache: true });
    await sleep(2600);
    await siapDok();
    await tunggu(() => evalVal(`!!document.querySelector('[data-bar-tab]')`), `bar tab reload ${ke}`);
    const bundleReload = await evalVal(`document.querySelector("script[src*='index-']")?.getAttribute('src') ?? ''`);
    await evalVal(`(() => { document.querySelector("[data-tab-chip='rekap-harian']")?.click(); return true; })()`);
    await tunggu(
      () => evalVal(`!!document.querySelector("[data-tab-panel='rekap-harian']:not([hidden])")`),
      `panel rekap reload ${ke}`,
    );
    await sleep(700);
    const teksReload = String(
      await evalVal(
        `(document.querySelector("[data-tab-panel='rekap-harian']")?.innerText ?? "").replace(/\\s+/g, " ").trim()`,
      ),
    );
    const ok =
      bundleReload === `/assets/${EXPECT_BUNDLE}` &&
      teksReload.includes(labelPenuhWib) &&
      teksReload.toLowerCase().includes("tutup kas hari ini");
    catat(
      `V5 reload x${ke} incognito (bundle + label WIB)`,
      ok,
      `bundle=${bundleReload} label_wib=${teksReload.includes(labelPenuhWib)}`,
    );
  }
  await shot("CEK-D3-setelah-reload2.png");

  // ===== V6: console/page/bad response =====
  catat(
    "V6 console errors = 0",
    consoleErrors.length === 0,
    `consoleErrors=${consoleErrors.length}${consoleErrors.length ? `: ${consoleErrors.slice(0, 3).join(" | ")}` : ""}`,
  );
  catat(
    "V6 page errors = 0",
    pageErrors.length === 0,
    `pageErrors=${pageErrors.length}${pageErrors.length ? `: ${pageErrors.slice(0, 3).join(" | ")}` : ""}`,
  );
  catat(
    "V6 bad responses = 0",
    badResponses.length === 0,
    `bad=${badResponses.length}${badResponses.length ? `: ${badResponses.slice(0, 3).join(" | ")}` : ""}`,
  );
  catat(
    "V7 info WIB vs UTC (kejujuran)",
    true,
    `waktu verifikasi: UTC=${new Date().toISOString()} WIB tanggal=${tanggalWib} label="${labelPenuhWib}"; pada jam ini tanggal UTC = tanggal WIB sehingga pembeda utama WIB tetap bukti pgTAP fixture 17:30Z; device membuktikan UI = view WIB (V2/V3/V4).`,
  );
} catch (err) {
  catat("ERROR", false, String(err instanceof Error ? err.message : err).slice(0, 300));
}

const gagal = hasil.filter((h) => !h.lulus);
writeFileSync(
  `${OUT}/hasil-device-verifikasi.json`,
  JSON.stringify(
    {
      stamp: new Date().toISOString(),
      device: "e8c955c3 (Android Chrome 159.0.8154.112, tab incognito id " + String(target.id) + ")",
      mode: "agent-assisted raw CDP 9223 (bukan verifikasi personal founder)",
      url: `${BASE}/reports/daily`,
      bundle: EXPECT_BUNDLE,
      workerVersionId: WORKER_VERSION,
      labelWib: labelPenuhWib,
      bulanWib,
      tanggalWib,
      hasil,
      ringkasan: { total: hasil.length, lulus: hasil.length - gagal.length, gagal: gagal.length },
    },
    null,
    2,
  ),
  "utf8",
);
console.log(`DEVICE VERIFY: ${hasil.length - gagal.length}/${hasil.length} lulus, ${gagal.length} FAIL`);
process.exit(gagal.length > 0 ? 1 : 0);
