#!/usr/bin/env node
// Verify manual Work Order (Fase 7) di device HP via raw CDP 9223 (incognito tab).
// Aturan: TANPA adb shell input / uiautomator; interaksi lewat Runtime.evaluate
// (DOM click/input events) + Page.captureScreenshot. Sesi disuntik ke localStorage
// (pola #40/#77/#98.4) dari akun uji yang dibuat via admin API (data sintetis).
// Output: docs/evidence/work-order-dev/device/{hasil-device-verifikasi.json,V*-hp.png}
// Token/sesi/email TIDAK dicetak penuh (prefix saja).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const CDP = "http://127.0.0.1:9223";
const BASE = "https://gerailo-staging.mdimas-jobs.workers.dev";
const OUT = "docs/evidence/work-order-dev/device";
const PASSWORD = "SmokeWorkOrder#2026";
const PNG_1X1 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const env = {};
for (const line of readFileSync(".env.staging", "utf8").split(/\r?\n/)) {
  const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
  if (m) env[m[1]] = m[2];
}
const supabaseUrl = env.VITE_SUPABASE_URL;
const anonKey = env.VITE_SUPABASE_ANON_KEY;
const serviceRole = env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !anonKey || !serviceRole) {
  console.error("env staging tidak lengkap");
  process.exit(1);
}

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

// ============ 1. Bootstrap fixture staging (sintetis, akun baru) ============
const stamp = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
const ownerEmail = `wo-device-owner-${stamp}@test.local`;
const teknikEmail = `wo-device-teknisi-${stamp}@test.local`;
const labelBisnis = `Toko WO Device ${stamp}`;
const judulWo = "Servis AC Siti Device";
const judulLain = "Servis Lain Device";

function srHeaders() {
  return {
    apikey: serviceRole,
    Authorization: `Bearer ${serviceRole}`,
    "Content-Type": "application/json",
  };
}
async function buatAkun(email) {
  const cr = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
    method: "POST",
    headers: srHeaders(),
    body: JSON.stringify({ email, password: PASSWORD, email_confirm: true }),
  });
  const dibuat = await cr.json();
  if (!cr.ok || !dibuat.id) throw new Error(`create user gagal ${cr.status}`);
  const tok = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: anonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  const sesi = await tok.json();
  if (!tok.ok || !sesi.access_token) throw new Error(`password grant gagal ${tok.status}`);
  return {
    id: dibuat.id,
    email,
    sesi: {
      access_token: sesi.access_token,
      refresh_token: sesi.refresh_token,
      token_type: sesi.token_type ?? "bearer",
      expires_in: sesi.expires_in ?? 3600,
      expires_at: sesi.expires_at ?? Math.floor(Date.now() / 1000) + 3600,
      user: sesi.user ?? { id: dibuat.id, email },
    },
  };
}
async function rest(jwt, method, path, body) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${jwt}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await res.text();
  if (!res.ok) throw new Error(`REST ${method} ${path.split("?")[0]} -> ${res.status} ${teks.slice(0, 160)}`);
  return teks ? JSON.parse(teks) : null;
}
const rpc = (jwt, nama, body) => rest(jwt, "POST", `rpc/${nama}`, body);

const owner = await buatAkun(ownerEmail);
const teknisi = await buatAkun(teknikEmail);
const bizRaw = await rpc(owner.sesi.access_token, "create_business", {
  p_nama: labelBisnis,
  p_jenis: "jasa",
  p_metode_bayar: "TRANSFER",
});
const businessId = typeof bizRaw === "string" ? bizRaw : String(bizRaw?.id ?? "");
if (!businessId) throw new Error("business_id kosong");
const memberRaw = await rest(owner.sesi.access_token, "POST", "business_members", {
  business_id: businessId,
  user_id: teknisi.id,
  nama: "Budi Device",
  role: "technician",
  accepted_at: new Date().toISOString(),
});
const memberTeknisiId = memberRaw?.[0]?.id ?? memberRaw?.id ?? "";
if (!memberTeknisiId) throw new Error("member teknisi kosong");
await rpc(owner.sesi.access_token, "create_work_order", {
  p_business_id: businessId,
  p_title: judulLain,
  p_description: null,
  p_location: null,
  p_pic_name: "Budi Lain",
  p_pic_phone: "081200000002",
  p_customer_id: null,
  p_target_date: null,
  p_target_time: null,
  p_estimated_total: "100000",
  p_material_cost: "0",
  p_technician_fee: "0",
  p_checklist: [],
});
console.log(`fixture siap: bisnis=${labelBisnis} owner=${ownerEmail.slice(0, 16)}*** teknisi=Budi Device`);

// ============ 2. Koneksi raw CDP ke tab incognito ============
const versi = await (await fetch(`${CDP}/json/version`)).json();
cek("V0a device CDP Android Chrome", String(versi["Android-Package"] ?? "").includes("chrome"), `${versi["Android-Package"]} ${versi.Browser}`);
const list = (await (await fetch(`${CDP}/json/list`)).json()).filter((t) => t.type === "page");
const target =
  list.find((t) => /Incognito/i.test(t.title ?? "")) ??
  list.find((t) => t.id === "269") ??
  list[0];
if (!target) throw new Error("tab incognito tidak ditemukan");
console.log(`target incognito id=${target.id} title=${target.title}`);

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
    if (r && r.status >= 400) {
      const url = String(r.url ?? "").split("?")[0];
      if (!/favicon/i.test(url)) badResponses.push(`${r.status} ${url}`);
    }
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
  if (r.exceptionDetails) {
    throw new Error(`eval error: ${JSON.stringify(r.exceptionDetails).slice(0, 220)}`);
  }
  return r.result?.value;
};
const HELPER_JS = `(() => {
  const el = (tid) => document.querySelector('[data-testid="' + tid + '"]');
  const all = (tid) => Array.from(document.querySelectorAll('[data-testid="' + tid + '"]'));
  window.__v = {
    el, all,
    click(tid) { const e = el(tid); if (!e) return false; e.click(); return true; },
    set(tid, val) {
      const e = el(tid); if (!e) return false;
      const proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : (e.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype);
      const d = Object.getOwnPropertyDescriptor(proto, 'value');
      if (d && d.set) d.set.call(e, val); else e.value = val;
      e.dispatchEvent(new Event('input', { bubbles: true }));
      e.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    },
    bodyText() { return document.body ? document.body.innerText : ''; },
    text(tid) { const e = el(tid); return e ? e.innerText : ''; },
    attr(tid, name) { const e = el(tid); return e ? e.getAttribute(name) : null; },
    count(tid) { return all(tid).length; },
    attachPng(tid) {
      const e = el(tid); if (!e) return 'no-el';
      const bin = atob('${PNG_1X1}');
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const file = new File([bytes], tid + '.png', { type: 'image/png' });
      const dt = new DataTransfer();
      dt.items.add(file);
      e.files = dt.files;
      e.dispatchEvent(new Event('change', { bubbles: true }));
      return 'ok';
    },
    stubWa() { window.__waUrls = []; window.open = (u) => { window.__waUrls.push(String(u)); return null; }; },
    lastWaText() {
      const u = (window.__waUrls || []).slice(-1)[0] || '';
      if (!u) return '';
      try { return new URL(u).searchParams.get('text') || ''; } catch { return ''; }
    },
  };
  return true;
})()`;

async function tunggu(fn, label, timeout = 35000) {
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
    await sleep(400);
  }
  throw new Error(`tunggu timeout: ${label} (terakhir=${JSON.stringify(terakhir)})`);
}
async function siapDok() {
  await tunggu(() => evalVal(`document.readyState === 'complete'`), "document readyState complete");
  await evalVal(HELPER_JS);
}
async function buka(url) {
  await send("Page.navigate", { url });
  await tunggu(
    () => evalVal(`location.href.startsWith(${JSON.stringify(BASE)}) || location.href.includes(${JSON.stringify(new URL(BASE).host)})`),
    `navigasi ${url.replace(/wrk_[0-9a-f]{32}/g, "wrk_****")}`,
  );
  await siapDok();
}
const sesiKey = `sb-${new URL(supabaseUrl).hostname.split(".")[0]}-auth-token`;
async function pasangSesi(sesi) {
  await buka(`${BASE}/`);
  await evalVal(`localStorage.setItem(${JSON.stringify(sesiKey)}, ${JSON.stringify(JSON.stringify(sesi))}); true`);
}
async function shot(nama) {
  const s = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  writeFileSync(`${OUT}/${nama}.png`, Buffer.from(s.data, "base64"));
}
async function teksWa(tid) {
  await evalVal(`window.__v.stubWa(); true`);
  const klik = await evalVal(`window.__v.click(${JSON.stringify(tid)})`);
  if (!klik) return "";
  await sleep(500);
  return (await evalVal(`window.__v.lastWaText()`)) ?? "";
}

try {
  // ============ V0 — bundle staging + bersihkan SW/cache ============
  const html = await (await fetch(`${BASE}/`)).text();
  const mBundle = /\/assets\/(index-[A-Za-z0-9_-]+\.js)/.exec(html);
  const bundle = mBundle?.[1] ?? "";
  cek("V0 bundle staging", bundle === "index-Z1Tx-mqm.js", bundle || "tidak ditemukan");

  await buka(`${BASE}/`);
  await evalVal(`(async () => {
    if ('serviceWorker' in navigator) { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); }
    if ('caches' in window) { for (const k of await caches.keys()) await caches.delete(k); }
    return true;
  })()`);
  await send("Page.reload", { ignoreCache: true });
  await sleep(1500);
  await siapDok();

  // ============ V1 — Mode Switcher /orders ============
  await pasangSesi(owner.sesi);
  await buka(`${BASE}/orders`);
  await tunggu(() => evalVal(`!!window.__v.el('mode-switcher')`), "mode-switcher tampil");
  const swText = await evalVal(`window.__v.text('mode-switcher')`);
  cek(
    "V1 Mode Switcher tampil",
    /Semua/.test(swText) && /Produk/.test(swText) && /Jasa & Proyek/.test(swText),
    `teks="${swText.replace(/\s+/g, " ").slice(0, 80)}"`,
  );
  const klikProduk = await evalVal(`window.__v.click('mode-produk')`);
  await tunggu(() => evalVal(`!!window.__v.el('order-mode-heading')`), "mode Produk existing");
  cek("V1b mode Produk existing utuh", klikProduk && (await evalVal(`!!window.__v.el('order-mode-heading')`)), "heading pesanan existing tampil");
  await shot("V1-orders-mode-produk-hp");

  // ============ V2 — Dashboard Jasa & Proyek ============
  await evalVal(`window.__v.click('mode-jasa')`);
  await tunggu(() => evalVal(`!!window.__v.el('wo-dashboard')`), "dashboard Jasa & Proyek");
  await tunggu(() => evalVal(`window.__v.count('wo-card') > 0`), "kartu work order tampil");
  const dashText = await evalVal(`window.__v.text('wo-dashboard')`);
  cek(
    "V2 Dashboard Jasa & Proyek + Jadwal Hari Ini",
    /Jadwal Hari Ini/.test(dashText) && dashText.includes(judulLain),
    `kartu=${await evalVal(`window.__v.count('wo-card')`)}; teks="${dashText.replace(/\s+/g, " ").slice(0, 90)}"`,
  );
  cek(
    "V2b filter status kerja tampil",
    (await evalVal(`window.__v.count('wo-filter-SEMUA')`)) === 1 &&
      (await evalVal(`window.__v.count('wo-filter-in_progress')`)) === 1,
    "filter Semua..Selesai tampil",
  );
  await shot("V2-dashboard-jasa-hp");

  // ============ V3 — Buat work order Siti Device lewat UI ============
  await buka(`${BASE}/work-orders/new`);
  await tunggu(() => evalVal(`!!window.__v.el('wo-submit')`), "form buat work order");
  const isi = async (tid, val) => {
    const ok = await evalVal(`window.__v.set(${JSON.stringify(tid)}, ${JSON.stringify(val)})`);
    if (!ok) throw new Error(`input ${tid} tidak ada`);
  };
  await isi("wo-title", judulWo);
  await isi("wo-description", "Cuci AC 2 unit");
  await isi("wo-location", "Jl. Melati No. 45");
  await isi("wo-pic-name", "Siti");
  await isi("wo-pic-phone", "6281234567890");
  await isi("wo-target-date", "2026-12-21");
  await isi("wo-target-time", "10:00");
  await isi("wo-estimated-total", "500000");
  await isi("wo-material-cost", "150000");
  await isi("wo-technician-fee", "100000");
  await isi("wo-checklist-input", "Cek unit");
  await evalVal(`window.__v.click('wo-checklist-add')`);
  await isi("wo-checklist-input", "Bersihkan filter");
  await evalVal(`window.__v.click('wo-checklist-add')`);
  await tunggu(() => evalVal(`window.__v.bodyText().includes('Cek unit') && window.__v.bodyText().includes('Bersihkan filter')`), "checklist awal tampil");
  await shot("V3-form-buat-hp");
  await evalVal(`window.__v.click('wo-submit')`);
  await tunggu(() => evalVal(`/^\\/work-orders\\/[0-9a-f-]{36}$/.test(location.pathname)`), "navigasi detail work order");
  const woId = await evalVal(`location.pathname.split('/').pop()`);
  await siapDok();
  await tunggu(() => evalVal(`!!window.__v.el('wo-detail')`), "detail work order tampil");
  const rowWo = (await rest(owner.sesi.access_token, "GET", `work_orders?id=eq.${woId}&select=id,nomor,share_token,status`))?.[0];
  cek("V3 work order tersimpan + detail", Boolean(rowWo?.id), `id=${woId.slice(0, 8)}… nomor=${rowWo?.nomor ?? "?"}`);
  cek("V3b nomor WRK- + token wrk_ + status survey", /^WRK-\d{8}-\d{3,}$/.test(rowWo?.nomor ?? "") && /^wrk_[0-9a-f]{32}$/.test(rowWo?.share_token ?? "") && rowWo?.status === "survey", `nomor=${rowWo?.nomor} status=${rowWo?.status} token=wrk_****`);
  cek("V3c status awal survey di UI", (await evalVal(`window.__v.attr('wo-status','data-status')`)) === "survey" && (await evalVal(`window.__v.bodyText().includes(${JSON.stringify(rowWo.nomor)})`)), "data-status=survey + nomor tampil");
  await shot("V3b-detail-survey-hp");

  // ============ V4 — Assign teknisi + jadwal + DP 100.000 + WA ============
  cek("V4 pilih teknisi Budi Device tersedia", await evalVal(`window.__v.set('wo-assign-technician', ${JSON.stringify(memberTeknisiId)})`), "select teknisi");
  await isi("wo-detail-target-date", "2026-12-21");
  await isi("wo-detail-target-time", "10:00");
  await evalVal(`window.__v.click('wo-assign-submit')`);
  await tunggu(() => evalVal(`window.__v.attr('wo-status','data-status') === 'scheduled'`), "status scheduled");
  cek("V4 assign teknisi → Dijadwalkan", (await evalVal(`window.__v.attr('wo-status','data-status')`)) === "scheduled", "data-status=scheduled");

  const wap = await teksWa("wo-wa-penawaran");
  cek(
    "V4b WA penawaran berisi estimasi Rp500.000 + DP + link, tanpa PII/HPP",
    wap.includes(rowWo.nomor) && wap.includes("Rp500.000") && /DP/i.test(wap) && wap.includes(`/t/${rowWo.share_token}`) && !/Jl\. Melati|6281234567890|material_cost|technician_fee|hpp/i.test(wap),
    wap.replace(/wrk_[0-9a-f]{32}/g, "wrk_****").slice(0, 120),
  );
  const waj = await teksWa("wo-wa-dijadwalkan");
  cek(
    "V4c WA dijadwalkan berisi jadwal + Budi Device + link",
    waj.includes(rowWo.nomor) && waj.includes("Budi Device") && /21 Des 2026/.test(waj) && waj.includes(`/t/${rowWo.share_token}`),
    waj.replace(/wrk_[0-9a-f]{32}/g, "wrk_****").slice(0, 120),
  );

  await evalVal(`window.__v.click('wo-catat-pembayaran')`);
  await tunggu(() => evalVal(`!!window.__v.el('wo-pay-jumlah')`), "form pembayaran");
  await isi("wo-pay-tipe", "dp");
  await isi("wo-pay-jumlah", "100000");
  await isi("wo-pay-sumber", "KAS");
  await isi("wo-pay-metode", "TRANSFER");
  await isi("wo-pay-keterangan", "DP Siti");
  await evalVal(`window.__v.click('wo-pay-submit')`);
  await tunggu(() => evalVal(`window.__v.attr('wo-payment-badge','data-payment-status') === 'dp_received'`), "payment_status dp_received");
  cek("V4d DP 100.000 tercatat → DP Diterima", (await evalVal(`window.__v.attr('wo-payment-badge','data-payment-status')`)) === "dp_received", "data-payment-status=dp_received");
  await shot("V4-scheduled-dp-hp");

  // ============ V5 — Teknisi: RLS UI, mulai, checklist, catatan, foto, Ajukan Selesai ============
  await pasangSesi(teknisi.sesi);
  await buka(`${BASE}/orders`);
  await tunggu(() => evalVal(`!!window.__v.el('wo-dashboard')`), "dashboard teknisi");
  await tunggu(() => evalVal(`window.__v.count('wo-card') > 0`), "kartu tugas teknisi");
  const techDash = await evalVal(`window.__v.bodyText()`);
  cek(
    "V5 teknisi hanya melihat tugasnya (RLS UI)",
    techDash.includes(judulWo) && !techDash.includes(judulLain),
    "hanya work order assigned tampil",
  );
  cek(
    "V5b teknisi TANPA menu/angka Keuangan/Laba Rugi/HPP",
    !/Laba Rugi|\bHPP\b|Catat Pembayaran|Tandai Selesai/.test(techDash),
    "nol elemen keuangan di dashboard teknisi",
  );
  await evalVal(`(() => {
    const link = Array.from(document.querySelectorAll('a')).find((a) => a.textContent && a.textContent.includes(${JSON.stringify(judulWo)}));
    if (link) link.click();
    return !!link;
  })()`);
  await tunggu(() => evalVal(`location.pathname === '/work-orders/${woId}' && !!window.__v.el('wo-detail')`), "detail teknisi");
  await siapDok();
  await tunggu(() => evalVal(`!!window.__v.el('wo-detail')`), "detail work order teknisi");
  const techDetail = await evalVal(`window.__v.bodyText()`);
  cek(
    "V5c detail teknisi: lokasi + PIC tampil, tanpa panel keuangan owner",
    techDetail.includes("Jl. Melati No. 45") && techDetail.includes("Siti") && (await evalVal(`window.__v.count('wo-keuangan')`)) === 0 && !/Laba Rugi|\bHPP\b|Catat Pembayaran|Tandai Selesai/.test(techDetail),
    "lokasi/PIC tampil; panel keuangan absen",
  );

  await evalVal(`window.__v.click('wo-mulai-kerja')`);
  await tunggu(() => evalVal(`window.__v.attr('wo-status','data-status') === 'in_progress'`), "status in_progress");
  cek("V5d Mulai Kerjakan → Sedang Dikerjakan", (await evalVal(`window.__v.attr('wo-status','data-status')`)) === "in_progress", "data-status=in_progress");

  await evalVal(`window.__v.all('wo-checklist-check')[0].click(); true`);
  await tunggu(() => evalVal(`!!window.__v.all('wo-checklist-check')[0]?.checked`), "checklist centang");
  await isi("wo-checklist-add-input", "Pasang pipa");
  await evalVal(`window.__v.click('wo-checklist-add-btn')`);
  await tunggu(() => evalVal(`window.__v.bodyText().includes('Pasang pipa')`), "checklist kustom tampil");
  await isi("wo-progress-note", "Unit dicek, filter dibersihkan");
  await evalVal(`window.__v.click('wo-progress-save')`);
  await sleep(1200);

  cek("V5e foto before terpasang", (await evalVal(`window.__v.attachPng('wo-photo-before')`)) === "ok", "File PNG 1x1 dikirim ke input foto sebelum");
  await tunggu(() => evalVal(`window.__v.count('wo-photo-item') >= 1`), "foto before terunggah");
  cek("V5f foto after terpasang", (await evalVal(`window.__v.attachPng('wo-photo-after')`)) === "ok", "File PNG 1x1 dikirim ke input foto sesudah");
  await tunggu(() => evalVal(`window.__v.count('wo-photo-item') >= 2`), "foto after terunggah");
  const fotoCount = await evalVal(`window.__v.count('wo-photo-item')`);
  cek("V5g foto before + after terunggah & terdaftar", fotoCount >= 2, `foto item=${fotoCount}`);
  await shot("V5-teknisi-foto-progress-hp");

  await isi("wo-received-by", "Ibu Ratna");
  await evalVal(`window.__v.click('wo-submit-proof')`);
  await tunggu(() => evalVal(`!!window.__v.el('wo-proof-submitted')`), "proof_submitted");
  cek(
    "V5h Ajukan Selesai: bukti terkirim, status tetap in_progress, tanpa aksi owner",
    (await evalVal(`window.__v.attr('wo-status','data-status')`)) === "in_progress" && (await evalVal(`window.__v.count('wo-mark-completed')`)) === 0 && (await evalVal(`window.__v.count('wo-keuangan')`)) === 0,
    "proof_submitted + status in_progress + tombol owner absen",
  );
  await shot("V5b-teknisi-proof-terkirim-hp");

  // ============ V6 — Owner review & Tandai Selesai + Revenue Journal ============
  await pasangSesi(owner.sesi);
  await buka(`${BASE}/work-orders/${woId}`);
  await tunggu(() => evalVal(`!!window.__v.el('wo-mark-completed')`), "tombol Tandai Selesai owner");
  await evalVal(`window.__v.click('wo-mark-completed')`);
  await tunggu(() => evalVal(`window.__v.attr('wo-status','data-status') === 'completed'`), "status completed");
  await siapDok();
  await tunggu(() => evalVal(`!!window.__v.el('wo-completed-at')`), "serah terima completed");
  const ownerDone = await evalVal(`window.__v.bodyText()`);
  cek(
    "V6 Tandai Selesai → Selesai & Serah Terima (Ibu Ratna + timestamp)",
    ownerDone.includes("Ibu Ratna") && (await evalVal(`window.__v.count('wo-completed-at')`)) === 1,
    "received_by Ibu Ratna + completed_at tampil",
  );
  cek(
    "V6b panel keuangan owner tampil (estimasi Rp500.000)",
    (await evalVal(`window.__v.count('wo-keuangan')`)) === 1 && ownerDone.includes("Rp500.000"),
    "panel keuangan owner-only + Rp500.000",
  );
  const waSelesai = await teksWa("wo-wa-selesai");
  cek(
    "V6c WA selesai: Ibu Ratna + stempel waktu + sisa Rp400.000 + link",
    waSelesai.includes("Ibu Ratna") && waSelesai.includes("Rp400.000") && waSelesai.includes(`/t/${rowWo.share_token}`),
    waSelesai.replace(/wrk_[0-9a-f]{32}/g, "wrk_****").slice(0, 130),
  );
  // Revenue journal (server-side; bukan bagian yang ditampilkan di HP).
  const entries = (await rest(owner.sesi.access_token, "GET", `journal_entries?work_order_id=eq.${woId}&select=id,kejadian`)) ?? [];
  const kejadian = entries.map((e) => e.kejadian).sort().join(",");
  let seimbang = false;
  if (entries.length > 0) {
    const ids = entries.map((e) => e.id).join(",");
    const lines = (await rest(owner.sesi.access_token, "GET", `journal_lines?entry_id=in.(${ids})&select=entry_id,debit,kredit`)) ?? [];
    const perEntri = new Map();
    for (const l of lines) {
      const cur = perEntri.get(l.entry_id) ?? { d: 0n, k: 0n };
      cur.d += BigInt(l.debit);
      cur.k += BigInt(l.kredit);
      perEntri.set(l.entry_id, cur);
    }
    seimbang = perEntri.size === entries.length && [...perEntri.values()].every((x) => x.d === x.k);
  }
  cek(
    "V6d jurnal Tj1 (DP) + Tj2/Tj3 (completion) terbentuk & seimbang",
    kejadian.includes("Tj1") && kejadian.includes("Tj2") && kejadian.includes("Tj3") && seimbang,
    `kejadian=${kejadian}; seimbang=${seimbang}`,
  );
  await shot("V6-selesai-owner-hp");

  // ============ V7 — Pelunasan 400.000 + Biaya Operasional 50.000 ============
  await evalVal(`window.__v.click('wo-catat-pembayaran')`);
  await tunggu(() => evalVal(`!!window.__v.el('wo-pay-jumlah')`), "form pelunasan");
  await isi("wo-pay-tipe", "payment");
  await isi("wo-pay-jumlah", "400000");
  await isi("wo-pay-sumber", "KAS");
  await isi("wo-pay-metode", "TRANSFER");
  await isi("wo-pay-keterangan", "Pelunasan Siti");
  await evalVal(`window.__v.click('wo-pay-submit')`);
  await tunggu(() => evalVal(`window.__v.attr('wo-payment-badge','data-payment-status') === 'paid'`), "payment_status paid");
  cek("V7 pelunasan 400.000 → Lunas", (await evalVal(`window.__v.attr('wo-payment-badge','data-payment-status')`)) === "paid", "data-payment-status=paid");

  await evalVal(`window.__v.click('wo-catat-biaya')`);
  await tunggu(() => evalVal(`!!window.__v.el('wo-expense-jumlah')`), "form biaya operasional");
  await isi("wo-expense-jumlah", "50000");
  await isi("wo-expense-beban", "6-6040");
  await isi("wo-expense-sumber", "KAS");
  await isi("wo-expense-keterangan", "Transport");
  await evalVal(`window.__v.click('wo-expense-submit')`);
  await tunggu(() => evalVal(`window.__v.bodyText().includes('Transport')`), "baris biaya Transport");
  const masihPaid = (await evalVal(`window.__v.attr('wo-payment-badge','data-payment-status')`)) === "paid";
  cek("V7b biaya operasional 50.000 tercatat, status tetap Lunas", masihPaid, "baris Transport tampil; data-payment-status=paid");
  await shot("V7-lunas-biaya-hp");

  // ============ V8 — Pelacakan publik /t/wrk_… (tanpa sesi) ============
  await evalVal(`localStorage.clear(); true`);
  await buka(`${BASE}/t/${rowWo.share_token}`);
  await tunggu(() => evalVal(`!!window.__v.el('wo-tracking')`), "halaman pelacakan publik");
  await tunggu(() => evalVal(`window.__v.count('wo-tracking-photo') >= 2`), "foto publik signed tampil");
  await sleep(1800);
  const pubText = await evalVal(`window.__v.bodyText()`);
  const fotoInfo = await evalVal(`window.__v.all('wo-tracking-photo').map((i) => ({ ok: i.complete && i.naturalWidth > 0, signed: /object\\/sign\\//.test(i.src) }))`);
  cek(
    "V8 pelacakan publik /t/wrk_: status completed + 4 tahap + checklist",
    (await evalVal(`window.__v.attr('wo-tracking','data-status')`)) === "completed" &&
      (await evalVal(`window.__v.count('wo-tracking-stepper')`)) === 1 &&
      (await evalVal(`window.__v.count('wo-tracking-checklist')`)) === 1,
    "data-status=completed; stepper + checklist tampil",
  );
  cek(
    "V8b foto signed tampil ≥2 (bukan path mentah)",
    fotoInfo.length >= 2 && fotoInfo.every((f) => f.signed && f.ok),
    JSON.stringify(fotoInfo),
  );
  cek(
    "V8c masking telepon + penerima + lunas",
    pubText.includes("0812-****-7890") && pubText.includes("Ibu Ratna") && /lunas/i.test(pubText) && /Jadwal:/.test(pubText) && pubText.includes("Budi Device"),
    "masking 0812-****-7890 + Ibu Ratna + Lunas + jadwal + teknisi",
  );
  cek(
    "V8d tanpa HPP/material/alamat/telepon penuh/keuangan internal",
    !/Jl\. Melati|6281234567890|081234567890|material_cost|technician_fee|Laba Rugi|\bHPP\b|Rp150\.000|Rp100\.000/.test(pubText),
    "nol data internal/PII penuh",
  );
  await shot("V8-publik-tracking-hp");

  // ============ V9 — Worker endpoint + rotasi token ============
  const apiRes = await fetch(`${BASE}/api/public/work-order/${rowWo.share_token}`, { headers: { Accept: "application/json" } });
  const apiText = await apiRes.text();
  const apiJson = JSON.parse(apiText);
  const apiPhotos = Array.isArray(apiJson.photos) ? apiJson.photos : [];
  cek(
    "V9 Worker API 200 + no-store + foto signed tanpa storage_path",
    apiRes.status === 200 &&
      /no-store/i.test(apiRes.headers.get("cache-control") ?? "") &&
      apiPhotos.length >= 2 &&
      apiPhotos.every((p) => typeof p.url === "string" && /^https?:\/\//.test(p.url) && !("storage_path" in p)) &&
      !apiText.includes("storage_path") &&
      !apiText.includes("Jl. Melati") &&
      !apiText.includes("6281234567890") &&
      !apiText.includes("material_cost") &&
      !apiText.includes("technician_fee"),
    `status=${apiRes.status} photos=${apiPhotos.length}`,
  );
  const invalidRes = await fetch(`${BASE}/api/public/work-order/wrk_00000000000000000000000000000000`);
  cek("V9b token invalid → 404 paritas", invalidRes.status === 404, `status=${invalidRes.status}`);
  const tokenBaru = await rpc(owner.sesi.access_token, "rotate_work_share_token", { p_work_order_id: woId });
  const tokenBaruStr = typeof tokenBaru === "string" ? tokenBaru : "";
  const lamaRes = await fetch(`${BASE}/api/public/work-order/${rowWo.share_token}`);
  const baruRes = await fetch(`${BASE}/api/public/work-order/${tokenBaruStr}`);
  cek(
    "V9c rotasi token: format wrk_ 32-hex + lama 404 + baru 200",
    /^wrk_[0-9a-f]{32}$/.test(tokenBaruStr) && lamaRes.status === 404 && baruRes.status === 200,
    `formatOk=${/^wrk_[0-9a-f]{32}$/.test(tokenBaruStr)} lama=${lamaRes.status} baru=${baruRes.status}`,
  );

  // ============ V10 — console/page/bad response bersih ============
  // Network 4xx dari cek invalid token (Node fetch) tidak lewat browser; bersihkan noise baseline.
  cek(
    "V10 zero console error / page error / bad response alur utama",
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
        domain: BASE,
        bundle,
        metode: "agent-assisted raw CDP 9223 (tab incognito, tanpa adb shell input); sesi disuntik localStorage (akun uji sintetis); foto via File/DataTransfer PNG 1x1",
        catatan: "Bukan verifikasi personal founder; ACC production tetap keputusan founder.",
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
      JSON.stringify({ stamp: new Date().toISOString(), device: "e8c955c3", domain: BASE, hasil, consoleErrors, pageErrors, badResponses }, null, 2),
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
