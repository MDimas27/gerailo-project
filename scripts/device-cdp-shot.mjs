// Raw CDP (tanpa Playwright) — stabil untuk Android Chrome (LESSONS #61).
// Usage: node scripts/device-cdp-shot.mjs <pageIdOrUrlSubstring> <outPrefix>
import { mkdirSync, writeFileSync } from "node:fs";

const CDP_HOST = "http://127.0.0.1:9223";
const target = process.argv[2] ?? "/toko/";
const outPrefix = process.argv[3] ?? "docs/evidence/g8i/device-diagnosis/shot";

mkdirSync(outPrefix.replace(/\/[^/]+$/, ""), { recursive: true });

const list = await (await fetch(`${CDP_HOST}/json/list`)).json();
const pages = list.filter((t) => t.type === "page");
const hit = pages.find((p) => p.url.includes(target));
if (!hit) {
  console.error("No page matching:", target);
  console.error(pages.map((p) => `${p.id} ${p.url}`).join("\n"));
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
      if (pending.has(id)) {
        pending.delete(id);
        reject(new Error(`Timeout ${method}`));
      }
    }, 30000);
  });
}

ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  }
});

await new Promise((resolve, reject) => {
  ws.addEventListener("open", resolve);
  ws.addEventListener("error", reject);
});
console.log("WS connected");

await send("Page.enable");
await send("Runtime.enable");

// Viewport + overflow diagnostics
const diag = await send("Runtime.evaluate", {
  expression: `(() => {
    const vw = window.innerWidth;
    const out = [];
    document.querySelectorAll('body *').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && (r.right > vw + 1 || r.left < -1)) {
        out.push({ tag: el.tagName.toLowerCase(), cls: (el.className||'').toString().slice(0,100), left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width), txt: (el.textContent||'').trim().slice(0,50) });
      }
    });
    const arts = Array.from(document.querySelectorAll('article')).slice(0,3).map(a => {
      const r = a.getBoundingClientRect();
      const cs = getComputedStyle(a);
      return { cls: (a.className||'').slice(0,150), w: Math.round(r.width), h: Math.round(r.height), display: cs.display, flexDir: cs.flexDirection, overflow: cs.overflow };
    });
    const imgs = Array.from(document.querySelectorAll('article img')).slice(0,3).map(i => { const r = i.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), cls: (i.className||'').slice(0,80) }; });
    return JSON.stringify({ vw, ih: window.innerHeight, dpr: window.devicePixelRatio, docScrollW: document.documentElement.scrollWidth, overflowCount: out.length, overflow: out.slice(0,20), articles: arts, imgs }, null, 1);
  })()`,
  returnByValue: true,
});
console.log("DIAG:", diag.result.value);

// Screenshot
const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
writeFileSync(`${outPrefix}-viewport.png`, Buffer.from(shot.data, "base64"));
console.log("Saved", `${outPrefix}-viewport.png`);

// Full page screenshot: get full size then capture with clip
const metrics = await send("Page.getLayoutMetrics");
const css = metrics.cssContentSize || metrics.contentSize;
console.log("Content size:", JSON.stringify(css));
const full = await send("Page.captureScreenshot", {
  format: "png",
  captureBeyondViewport: true,
  clip: { x: 0, y: 0, width: css.width, height: Math.min(css.height, 6000), scale: 1 },
});
writeFileSync(`${outPrefix}-fullpage.png`, Buffer.from(full.data, "base64"));
console.log("Saved", `${outPrefix}-fullpage.png`);

ws.close();
process.exit(0);
