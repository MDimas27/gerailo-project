#!/usr/bin/env node
// Verify manual Landing v4 copy Work Mode live (staging) di device HP via raw CDP 9223.
// Tab incognito (tanpa sesi, anon, statis). TANPA adb shell input/uiautomator.
// Interaksi lewat Runtime.evaluate + Page.captureScreenshot.
// Output: docs/evidence/landing-v4-copy/device/{hasil-device-verifikasi.json,*.png}
// Token/sesi/email: tidak ada (halaman publik statis).
import { mkdirSync, writeFileSync } from "node:fs";

const CDP = "http://127.0.0.1:9223";
const BASE = "https://gerailo-staging.mdimas-jobs.workers.dev";
const OUT = "docs/evidence/landing-v4-copy/device";
const EXPECT_BUNDLE = process.env.LC_EXPECT_BUNDLE ?? "index-CFfQ0gfN.js";
mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hasil = [];
const catat = (nama, lulus, detail) => {
  hasil.push({ nama, lulus, detail });
  console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`);
};
const cek = (nama, lulus, detail) => {
  catat(nama, lulus, detail);
  if (!lulus) throw new Error(`${nama}: ${detail}`);
};

const versi = await (await fetch(`${CDP}/json/version`)).json();
catat(
  "V0a device CDP Android Chrome",
  String(versi["Android-Package"] ?? "").includes("chrome"),
  `${versi["Android-Package"]} ${versi.Browser}`,
);
const list = (await (await fetch(`${CDP}/json/list`)).json()).filter((t) => t.type === "page");
const target =
  list.find((t) => /Incognito/i.test(t.title ?? "")) ??
  list.find((t) => String(t.url ?? "").startsWith("chrome-native://newtab")) ??
  list[0];
if (!target) throw new Error("tab incognito tidak ditemukan");
console.log(`target incognito id=${target.id} title=${target.title}`);

const ws = new WebSocket(target.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
const consoleErrors = [];
const pageErrors = [];
const badResponses = [];
const restRpc = [];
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
    if (url.includes("/rest/v1/") || url.includes("/rpc/")) restRpc.push(url.split("?")[0].slice(0, 140));
    if (r && r.status >= 400 && !/favicon/i.test(url)) badResponses.push(`${r.status} ${url.split("?")[0]}`);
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
const HELPER_JS = `(() => {
  window.__lc = {
    txt() { return (document.body ? document.body.innerText : "").replace(/\\s+/g, " ").trim(); },
    count(sel) { return document.querySelectorAll(sel).length; },
    href(sel) { const e = document.querySelector(sel); return e ? e.getAttribute("href") : null; },
    text(sel) { const e = document.querySelector(sel); return e ? e.innerText.replace(/\\s+/g, " ").trim() : ""; },
  };
  return true;
})()`;
async function tunggu(fn, label, timeout = 30000) {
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
    await sleep(300);
  }
  throw new Error(`tunggu timeout: ${label} (terakhir=${JSON.stringify(terakhir)})`);
}
async function siapDok() {
  await tunggu(() => evalVal(`document.readyState === 'complete'`), "document readyState complete");
  await evalVal(HELPER_JS);
}
async function shot(nama) {
  const s = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  writeFileSync(`${OUT}/${nama}`, Buffer.from(s.data, "base64"));
}
async function shotEl(sel, nama) {
  try {
    const rect = await evalVal(`(() => {
      const e = document.querySelector(${JSON.stringify(sel)});
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return {
        x: Math.max(0, r.left + window.scrollX),
        y: Math.max(0, r.top + window.scrollY),
        w: Math.min(window.innerWidth, r.width),
        h: Math.min(5000, e.scrollHeight || r.height),
      };
    })()`);
    if (!rect || rect.w <= 0 || rect.h <= 0) return;
    await sleep(250);
    const s = await send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: true,
      clip: { x: rect.x, y: rect.y, width: rect.w, height: rect.h, scale: 1 },
    });
    writeFileSync(`${OUT}/${nama}`, Buffer.from(s.data, "base64"));
  } catch {
    // screenshot pelengkap
  }
}

try {
  // V0 — buka /mulai anon, bersihkan SW/cache, reload
  await send("Page.navigate", { url: `${BASE}/mulai?b=${Date.now()}` });
  await sleep(1500);
  await siapDok();
  await evalVal(`(async () => {
    if ('serviceWorker' in navigator) { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); }
    if ('caches' in window) { for (const k of await caches.keys()) await caches.delete(k); }
    return true;
  })()`);
  await send("Page.reload", { ignoreCache: true });
  await sleep(1800);
  await siapDok();
  const bundle = (await evalVal(`(document.querySelector("script[src*='index-']")?.getAttribute("src")) || ""`)) || "";
  cek("V0b bundle staging = CI", bundle === `/assets/${EXPECT_BUNDLE}`, `bundle=${bundle}`);
  cek("V0c buka /mulai (anon, tanpa redirect)", (await evalVal(`location.pathname`)) === "/mulai", `path=${await evalVal(`location.pathname`)}`);
  await shot("V1-mulai-full-hp.png");

  // V1 — copy Work Mode live + guard klaim terlarang pagewide
  const txt = (await evalVal(`window.__lc.txt()`)) || "";
  const klaimOk =
    /Pilar 3 • Operasional Rapi & Luwes/i.test(txt) &&
    txt.includes("Kelola Pesanan & Pengerjaan Bertahap dalam Satu Pintu") &&
    /pekerjaan jasa & proyek/i.test(txt) &&
    /checklist/i.test(txt) &&
    /foto progres/i.test(txt) &&
    /bukti serah terima resmi/i.test(txt);
  cek(
    "V1 copy Work Mode live (jasa & proyek/checklist/foto progres/serah terima)",
    klaimOk,
    `jasaProyek=${/pekerjaan jasa & proyek/i.test(txt)} checklist=${/checklist/i.test(txt)} foto=${/foto progres/i.test(txt)} serah=${/bukti serah terima resmi/i.test(txt)}`,
  );
  const forbidden = [
    ["Gratis selamanya", /Gratis selamanya/i],
    ["Gratis 100%", /Gratis 100%/i],
    ["Tanpa kartu kredit", /Tanpa kartu kredit/i],
    ["14 hari", /14\s*hari/i],
    ["Rp49.000", /Rp\s?49\.000/i],
    ["Rp39.000", /Rp\s?39\.000/i],
    ["Rp468.000", /Rp\s?468\.000/i],
    ["30 order", /30\s*order/i],
    ["10 item", /10\s*item/i],
    ["Mode Jasa", /Mode Jasa/i],
    ["Garansi", /Garansi/i],
    ["nama testimoni lama", /\bBu Rena\b|\bHendra\b|\bNadia\b/i],
  ];
  const bocor = forbidden.filter(([, re]) => re.test(txt)).map(([n]) => n);
  cek("V1b guard klaim/numerik/nama terlarang absen", bocor.length === 0, `bocor=${bocor.join(", ") || "0"}`);
  const badgeTotal = await evalVal(`window.__lc.count('[data-landing="segera-hadir"]')`);
  const badgeHarga = await evalVal(`window.__lc.count('#harga [data-landing="segera-hadir"]')`);
  const badgePilar = await evalVal(`window.__lc.count('#pilar-solusi [data-landing="segera-hadir"]')`);
  const badgeSesudah = await evalVal(`window.__lc.count('[data-landing="sesudah"] [data-landing="segera-hadir"]')`);
  cek(
    "V1c badge Segera hadir hanya area harga (2) — Pilar 3/Sesudah 0",
    badgeTotal === 2 && badgeHarga === 2 && badgePilar === 0 && badgeSesudah === 0,
    `total=${badgeTotal} harga=${badgeHarga} pilar=${badgePilar} sesudah=${badgeSesudah}`,
  );

  // V2 — Pilar 3 Work Mode live
  const pilar = await evalVal(`(() => { const e = document.querySelector('#pilar-solusi'); return { cards: document.querySelectorAll('#pilar-solusi [data-landing="pilar-card"]').length, badge: document.querySelectorAll('#pilar-solusi [data-landing="segera-hadir"]').length, txt: document.querySelector('#pilar-solusi')?.innerText || '' }; })()`);
  cek(
    "V2 Pilar 3 tanpa badge Segera hadir + fitur live",
    pilar.cards === 3 &&
      pilar.badge === 0 &&
      /jasa & proyek/i.test(pilar.txt) &&
      /checklist/i.test(pilar.txt) &&
      /foto progres/i.test(pilar.txt) &&
      /serah terima/i.test(pilar.txt),
    `cards=${pilar.cards} badge=${pilar.badge} jasaProyek=${/jasa & proyek/i.test(pilar.txt)}`,
  );
  await shotEl("#pilar-solusi", "CEK1-pilar-workmode-live-hp.png");

  // V3 — baris Sesudah Kredibilitas & Operasional tanpa Segera hadir
  const ses = await evalVal(`(() => { const els = Array.from(document.querySelectorAll('#sebelum-sesudah [data-landing="sesudah"]')); return { count: els.length, badge: document.querySelectorAll('#sebelum-sesudah [data-landing="sesudah"] [data-landing="segera-hadir"]').length, txt: els.map((e) => e.innerText).join(' | ') }; })()`);
  cek(
    "V3 baris Sesudah Kredibilitas/Operasional tanpa badge Segera hadir",
    ses.count === 4 && ses.badge === 0 && /foto progres dan bukti serah terima/i.test(ses.txt) && /bukti serah terima/i.test(ses.txt),
    `count=${ses.count} badge=${ses.badge}`,
  );
  await shotEl("#sebelum-sesudah", "CEK3-sesudah-tanpa-segera-hadir-hp.png");

  // V4 — harga/Pro: fitur Work Mode live, badge/judul harga tetap Segera hadir tanpa angka
  const harga = await evalVal(`(() => {
    const pro = document.querySelector('#harga [data-landing="harga-pro"]');
    const starter = document.querySelector('#harga [data-landing="harga-starter"]');
    const items = pro ? Array.from(pro.querySelectorAll('li')).map((x) => x.innerText.replace(/\\s+/g, ' ').trim()) : [];
    const cta = document.querySelector('[data-landing="cta-pro"]');
    return {
      proBadge: pro ? pro.querySelectorAll('[data-landing="segera-hadir"]').length : -1,
      starterBadge: starter ? starter.querySelectorAll('[data-landing="segera-hadir"]').length : -1,
      items,
      proText: pro ? pro.innerText.replace(/\\s+/g, ' ').trim() : '',
      ctaText: cta ? cta.innerText.replace(/\\s+/g, ' ').trim() : '',
      ctaAriaDisabled: cta ? cta.getAttribute('aria-disabled') : null,
      ctaTag: cta ? cta.tagName : null,
    };
  })()`);
  const itemWork = (harga.items ?? []).find((x) => /Foto progres pengerjaan/i.test(x)) ?? "";
  cek(
    "V4 fitur Pro Work Mode live tanpa sufiks Segera hadir",
    itemWork.includes("Foto progres pengerjaan, bukti serah terima & multi-status") &&
      !/Segera hadir/i.test(itemWork),
    `item="${itemWork.slice(0, 100)}"`,
  );
  cek(
    "V4b kartu Starter & Pro tetap badge Segera hadir; CTA Pro non-link disabled",
    harga.starterBadge === 1 &&
      harga.proBadge === 1 &&
      /Segera hadir/i.test(harga.ctaText) &&
      harga.ctaTag !== "A" &&
      harga.ctaAriaDisabled === "true",
    `starterBadge=${harga.starterBadge} proBadge=${harga.proBadge} cta="${harga.ctaText}" tag=${harga.ctaTag} aria=${harga.ctaAriaDisabled}`,
  );
  cek(
    "V4c judul harga tetap Segera hadir tanpa angka",
    /Harga & kuota: Segera hadir/i.test(harga.proText + " " + txt) && /Harga & kapasitas: Segera hadir/i.test(txt),
    "judul harga Starter/Pro = Segera hadir",
  );
  await shotEl('#harga [data-landing="harga-pro"]', "CEK2-harga-pro-segera-hadir-hp.png");
  await shotEl("#harga", "CEK2-harga-section-hp.png");

  // V5 — trust tetap tanpa "foto progres"; CTA/legal/anchors
  const trust = await evalVal(`(() => { const e = document.querySelector('[data-landing="trust"]'); return e ? e.innerText.replace(/\\s+/g, ' ').trim() : ''; })()`);
  cek("V5 trust tetap tanpa 'foto progres'", trust.length > 0 && !/foto progres/i.test(trust) && /Contoh Alur/i.test(trust), `trust=${trust.length} chars`);
  const ctaHero = await evalVal(`window.__lc.href('a[data-landing="cta-hero"]')`);
  const masuk = await evalVal(`(Array.from(document.querySelectorAll('header a')).find((a) => /Masuk/i.test(a.innerText))?.getAttribute('href')) || ''`);
  const privasi = await evalVal(`window.__lc.href('footer[data-landing="footer"] a[href="/privasi"]')`);
  const syarat = await evalVal(`window.__lc.href('footer[data-landing="footer"] a[href="/syarat"]')`);
  const anchors = await evalVal(`['#akar-masalah','#sebelum-sesudah','#pilar-solusi','#harga'].map((h) => !!document.querySelector(h))`);
  cek(
    "V5b CTA/legal/anchor utuh",
    ctaHero === "/auth/register" && masuk === "/auth/login" && privasi === "/privasi" && syarat === "/syarat" && anchors.every(Boolean),
    `cta=${ctaHero} masuk=${masuk} legal=${privasi}/${syarat} anchors=${anchors.join(",")}`,
  );

  // V6 — Lucide guard
  const icons = await evalVal(`window.__lc.count('[data-icon]')`);
  const material = await evalVal(`window.__lc.count('.material-symbols-outlined')`);
  const materialAny = await evalVal(`window.__lc.count('[class*="material-symbols"]')`);
  const ligatur = ["arrow_forward", "check_circle", "workspace_premium", "inbox_customize", "psychology_alt", "verified_user", "tune"].filter((x) => txt.includes(x));
  cek(
    "V6 Lucide data-icon banyak, Material/ligatur 0",
    icons >= 18 && material === 0 && materialAny === 0 && ligatur.length === 0,
    `icons=${icons} material=${material}/${materialAny} ligatur=${ligatur.join(",") || "0"}`,
  );

  // V7 — static no data, responsif HP, konsol bersih
  cek("V7 nol request REST/RPC", restRpc.length === 0, `restRpc=${restRpc.length}`);
  const m = await evalVal(`({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, ih: window.innerHeight, dpr: window.devicePixelRatio })`);
  cek("V7b HP tanpa overflow horizontal", m.sw <= m.iw + 1, `scrollW=${m.sw} innerW=${m.iw} h=${m.ih} dpr=${m.dpr}`);
  cek(
    "V8 zero console/page/bad response",
    consoleErrors.length === 0 && pageErrors.length === 0 && badResponses.length === 0,
    `console=${consoleErrors.length} page=${pageErrors.length} bad=${badResponses.length}` +
      (consoleErrors.length + pageErrors.length + badResponses.length > 0
        ? ` :: ${[...consoleErrors, ...pageErrors, ...badResponses].slice(0, 3).join(" | ").slice(0, 220)}`
        : ""),
  );

  writeFileSync(
    `${OUT}/hasil-device-verifikasi.json`,
    JSON.stringify(
      {
        stamp: new Date().toISOString(),
        device: "e8c955c3",
        browser: `${versi.Browser} (${versi["Android-Package"]})`,
        target: `incognito id=${target.id}`,
        domain: BASE,
        url: `${BASE}/mulai`,
        bundle,
        metode: "agent-assisted raw CDP 9223 (tab incognito, anon tanpa sesi); SW/cache dibersihkan + reload; interaksi DOM via Runtime.evaluate; screenshot Page.captureScreenshot",
        catatan: "Bukan verifikasi personal founder; ACC production tetap keputusan founder.",
        viewport: m,
        hasil,
      },
      null,
      2,
    ),
  );
  console.log(`SELESAI: ${hasil.filter((h) => h.lulus).length}/${hasil.length} PASS`);
  ws.close();
} catch (err) {
  console.error(`GAGAL: ${err.message}`);
  catat("ABORT", false, err.message.slice(0, 220));
  try {
    writeFileSync(
      `${OUT}/hasil-device-verifikasi.json`,
      JSON.stringify({ stamp: new Date().toISOString(), device: "e8c955c3", domain: BASE, hasil, consoleErrors, pageErrors, badResponses, restRpc }, null, 2),
    );
  } catch {
    /* ignore */
  }
  try {
    ws.close();
  } catch {
    /* ignore */
  }
  process.exit(1);
}
