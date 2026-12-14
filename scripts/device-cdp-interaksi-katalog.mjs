// Uji interaksi katalog di device via raw CDP (tanpa adb input / uiautomator).
// Galeri, toast share, search + empty state.
import { mkdirSync, writeFileSync } from "node:fs";

const CDP_HOST = "http://127.0.0.1:9223";
const URL_KATALOG = process.env.TARGET_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev/toko/trendy-shop";
const OUT = "docs/evidence/g8i/device-diagnosis/interaksi";
mkdirSync(OUT, { recursive: true });

const list = await (await fetch(`${CDP_HOST}/json/list`)).json();
const hit = list.find((t) => t.type === "page" && t.url.includes("/toko/"));
if (!hit) { console.error("tab /toko/ tidak ada"); process.exit(1); }

const ws = new WebSocket(hit.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
const send = (method, params = {}) => {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); reject(new Error(`Timeout ${method}`)); } }, 45000);
  });
};
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) {
      reject(new Error(JSON.stringify(m.error)));
    } else {
      resolve(m.result);
    }
  }
});
await new Promise((r, j) => { ws.addEventListener("open", r); ws.addEventListener("error", j); });
await send("Page.enable");
await send("Runtime.enable");

const results = [];
const catat = (nama, lulus, detail) => { results.push({ nama, lulus, detail }); console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`); };

const evaluate = async (expression, awaitPromise = false) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300));
  return r.result.value;
};

const shot = async (nama) => {
  const s = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  writeFileSync(`${OUT}/${nama}.png`, Buffer.from(s.data, "base64"));
};

// navigate fresh
await send("Page.navigate", { url: `${URL_KATALOG}?t=${Date.now()}` });
await new Promise((r) => setTimeout(r, 4000));

// tunggu sampai artikel produk benar-benar ter-render (hindari race loading state)
let siap = false;
for (let i = 0; i < 20; i++) {
  const n = await evaluate(`document.querySelectorAll("article").length`);
  if (n > 0) { siap = true; break; }
  await new Promise((r) => setTimeout(r, 1000));
}
catat("halaman katalog siap (artikel ter-render)", siap, `artikel=${await evaluate(`document.querySelectorAll("article").length`)}`);

// ---------- 1. Galeri (buka modal foto) ----------
const galeriBefore = await evaluate(`document.querySelectorAll("div.fixed.inset-0.z-50").length`);
catat("galeri tertutup awal", galeriBefore === 0, `modal=${galeriBefore}`);

const bukaGaleri = await evaluate(`(() => {
  const btn = document.querySelector("article button[aria-label^='Lihat foto']");
  if (!btn) return "no-trigger";
  btn.click();
  return "clicked";
})()`);
catat("trigger galeri ada", bukaGaleri === "clicked", `hasil=${bukaGaleri}`);
await new Promise((r) => setTimeout(r, 800));
const galeriOpen = await evaluate(`(() => {
  const m = document.querySelector("div.fixed.inset-0.z-50");
  if (!m) return null;
  return {
    foto: m.querySelectorAll("img").length,
    prev: !!m.querySelector("button[aria-label='Foto sebelumnya']"),
    next: !!m.querySelector("button[aria-label='Foto berikutnya']"),
    close: !!m.querySelector("button[aria-label='Tutup galeri']"),
    dots: m.querySelectorAll("div.flex.justify-center.gap-1\\\\.5 button").length,
  };
})()`);
catat("galeri terbuka", !!galeriOpen, JSON.stringify(galeriOpen));
await shot("01-galeri-terbuka");

if (galeriOpen) {
  const nav = await evaluate(`(() => {
    const m = document.querySelector("div.fixed.inset-0.z-50");
    const next = m.querySelector("button[aria-label='Foto berikutnya']");
    if (!next || next.disabled) return "no-next";
    next.click();
    return "next-clicked";
  })()`);
  await new Promise((r) => setTimeout(r, 400));
  catat("galeri navigasi berikutnya", nav !== "no-next", `hasil=${nav}`);
  const close = await evaluate(`(() => {
    const m = document.querySelector("div.fixed.inset-0.z-50");
    m.querySelector("button[aria-label='Tutup galeri']").click();
    return "closed";
  })()`);
  await new Promise((r) => setTimeout(r, 500));
  const masih = await evaluate(`document.querySelectorAll("div.fixed.inset-0.z-50").length`);
  catat("galeri tertutup via tombol", masih === 0, `modal=${masih} close=${close}`);
}

// ---------- 2. Toast share ----------
const toastBefore = await evaluate(`(() => { const t = document.getElementById('toastNotification'); return t ? t.className.includes('opacity-100') : null; })()`);
catat("toast tersembunyi awal", toastBefore === false, `opacity-100=${toastBefore}`);

const shareClick = await evaluate(`(() => {
  const b = document.querySelector("button[aria-label='Bagikan link WhatsApp']");
  if (!b) return "no-btn";
  b.click();
  return "clicked";
})()`);
await new Promise((r) => setTimeout(r, 700));
let toastAfter = null;
for (let i = 0; i < 10; i++) {
  toastAfter = await evaluate(`(() => { const t = document.getElementById('toastNotification'); if (!t) return null; return { visible: t.className.includes('opacity-100'), text: t.textContent.trim(), bg: getComputedStyle(t).backgroundColor, radius: getComputedStyle(t).borderRadius, top: getComputedStyle(t).top, ikon: !!t.querySelector("[data-icon='check_circle']") }; })()`);
  if (toastAfter?.visible) break;
  await new Promise((r) => setTimeout(r, 300));
}
catat("share button diklik", shareClick === "clicked", `hasil=${shareClick}`);
catat("toast tampil setelah share", !!toastAfter && toastAfter.visible, JSON.stringify(toastAfter));
catat("ikon toast utuh setelah share", !!toastAfter && toastAfter.ikon, `ikon=${toastAfter?.ikon}`);
await shot("02-toast-share");

// ---------- 3. Search + empty state ----------
const searchTest = await evaluate(`(() => {
  const inp = document.querySelector("input[placeholder='Cari produk...']");
  if (!inp) return "no-input";
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(inp, 'zzznotfound');
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  return "filled";
})()`);
catat("search input diisi", searchTest === "filled", `hasil=${searchTest}`);
await new Promise((r) => setTimeout(r, 900));
const emptyState = await evaluate(`(() => {
  const el = document.getElementById('noProductsFound');
  if (!el) return null;
  const cs = getComputedStyle(el);
  const btn = el.querySelector("button");
  return { display: cs.display, judul: el.querySelector("p")?.textContent?.trim(), adaTombol: !!btn, tombolTeks: btn?.textContent?.trim() };
})()`);
catat("empty state muncul", !!emptyState && emptyState.display !== "none", JSON.stringify(emptyState));
await shot("03-empty-state");

const resetTest = await evaluate(`(() => {
  const el = document.getElementById('noProductsFound');
  const btn = el?.querySelector("button");
  if (!btn) return "no-btn";
  btn.click();
  return "clicked";
})()`);
await new Promise((r) => setTimeout(r, 900));
const setelahReset = await evaluate(`(() => {
  const inp = document.querySelector("input[placeholder='Cari produk...']");
  const cards = document.querySelectorAll("article").length;
  const empty = document.getElementById('noProductsFound');
  return { value: inp?.value, cards, emptyHidden: !empty || getComputedStyle(empty).display === 'none' };
})()`);
catat("tombol Lihat Semua Produk mereset", resetTest === "clicked" && setelahReset.value === "" && setelahReset.cards > 0, JSON.stringify(setelahReset));
await shot("04-setelah-reset");

// ---------- ringkasan ----------
const gagal = results.filter((r) => !r.lulus);
writeFileSync(`${OUT}/hasil-interaksi.json`, JSON.stringify({
  url: URL_KATALOG, bundle: await evaluate(`document.querySelector("script[src*='index-']")?.getAttribute('src')`),
  total: results.length, lulus: results.length - gagal.length, gagal: gagal.length, hasil: results,
}, null, 2));
console.log(`\nRINGKASAN: ${results.length - gagal.length}/${results.length} PASS, ${gagal.length} FAIL`);
ws.close();
process.exit(gagal.length === 0 ? 0 : 1);
