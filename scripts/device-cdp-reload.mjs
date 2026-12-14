// Muat ulang halaman di Android Chrome via raw CDP: unregister SW + hapus cache,
// navigate dengan cachebuster, tunggu render, lalu screenshot.
// Usage: node scripts/device-cdp-reload.mjs <urlSubstring> <outPrefix>
import { mkdirSync, writeFileSync } from "node:fs";

const CDP_HOST = "http://127.0.0.1:9223";
const target = process.argv[2] ?? "/toko/";
const outPrefix = process.argv[3] ?? "docs/evidence/g8i/device-diagnosis/reload";
mkdirSync(outPrefix.replace(/\/[^/]+$/, ""), { recursive: true });

const list = await (await fetch(`${CDP_HOST}/json/list`)).json();
const hit = list.find((t) => t.type === "page" && t.url.includes(target));
if (!hit) {
  console.error("No page matching:", target);
  process.exit(1);
}
console.log("TARGET:", hit.id, hit.url);

const ws = new WebSocket(hit.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    setTimeout(() => {
      if (pending.has(id)) { pending.delete(id); reject(new Error(`Timeout ${method}`)); }
    }, 45000);
  });
}
const events = [];
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  } else if (msg.method) events.push(msg.method);
});
await new Promise((res, rej) => { ws.addEventListener("open", res); ws.addEventListener("error", rej); });

await send("Page.enable");
await send("Runtime.enable");

// 1) bersihkan SW + cache (fire-and-forget; awaitPromise=false agar tidak
//    menggantung saat konteks halaman dibongkar oleh unregister SW)
await send("Runtime.evaluate", {
  expression: `(() => {
    try { if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())); } catch {}
    try { if ('caches' in window) caches.keys().then(ks => ks.forEach(k => caches.delete(k))); } catch {}
    return 'cleared';
  })()`,
  awaitPromise: false,
  returnByValue: true,
});
await new Promise((r) => setTimeout(r, 1500));

// 2) navigate dengan cachebuster (pertahankan path, atau TARGET_URL bila diberikan)
const base = process.env.TARGET_URL ?? hit.url.split("?")[0];
const nav = `${base}${base.includes("?") ? "&" : "?"}refresh=${Date.now()}`;
console.log("NAVIGATE:", nav);
await send("Page.navigate", { url: nav });

// 3) tunggu load + settle
await new Promise((r) => setTimeout(r, 6000));
try { await send("Runtime.evaluate", { expression: "document.readyState", returnByValue: true }); } catch { /* konteks bisa transien saat reload */ }

// 4) diagnosa
const diag = await send("Runtime.evaluate", {
  expression: `(() => {
    const vw = window.innerWidth;
    const out = [];
    document.querySelectorAll('body *').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && (r.right > vw + 1 || r.left < -1)) out.push({ tag: el.tagName.toLowerCase(), cls: (el.className||'').toString().slice(0,80), left: Math.round(r.left), right: Math.round(r.right), txt: (el.textContent||'').trim().slice(0,40) });
    });
    const ms = document.querySelectorAll('.material-symbols-outlined').length;
    const svgIcons = document.querySelectorAll('[data-icon]').length;
    const bundle = document.querySelector("script[src*='index-']")?.getAttribute('src');
    const cards = Array.from(document.querySelectorAll('article')).slice(0,2).map(a => { const r=a.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });
    const imgs = Array.from(document.querySelectorAll('article img')).slice(0,2).map(i => { const r=i.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });
    return JSON.stringify({ bundle, vw, overflowCount: out.length, overflow: out.slice(0,10), materialSymbolsLeft: ms, lucideIcons: svgIcons, cards, imgs }, null, 1);
  })()`,
  returnByValue: true,
});
console.log("DIAG:", diag.result.value);

// 5) screenshot viewport + full
const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
writeFileSync(`${outPrefix}-viewport.png`, Buffer.from(shot.data, "base64"));
const metrics = await send("Page.getLayoutMetrics");
const css = metrics.cssContentSize || metrics.contentSize;
const full = await send("Page.captureScreenshot", {
  format: "png", captureBeyondViewport: true,
  clip: { x: 0, y: 0, width: css.width, height: Math.min(css.height, 6000), scale: 1 },
});
writeFileSync(`${outPrefix}-fullpage.png`, Buffer.from(full.data, "base64"));
console.log("Saved:", `${outPrefix}-viewport.png`, `${outPrefix}-fullpage.png`);

ws.close();
process.exit(0);
