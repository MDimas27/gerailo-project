#!/usr/bin/env node
/* eslint-disable no-undef */
// Sesi smoke dua-lingkungan (pola #75/#77/#96): pilih pemilik bisnis uji
// (paling banyak order), generate magic-link via service role (env file),
// output JSON sesi localStorage ke file (SMOKE_SESSION_JSON).
//   node scripts/smoke-sesi.mjs --env .env.staging --out %TEMP%/sesi-0026.json
// PII: email TIDAK dicetak — hanya ref pendek.
import { readFileSync, writeFileSync } from "node:fs";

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

const supabaseUrl = env.VITE_SUPABASE_URL;
const serviceRole = env.SUPABASE_SERVICE_ROLE_KEY;
const base = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";

async function api(path, init) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    headers: {
      apikey: serviceRole,
      Authorization: `Bearer ${serviceRole}`,
      "Content-Type": "application/json",
    },
    ...init,
  });
  return res.json();
}

// 1) bisnis uji = pemilik dengan order terbanyak (jurnal permanen #99).
const businesses = await api("businesses?select=id,owner_id,nama");
const orders = await api("orders?select=business_id&limit=1000");
const hitung = new Map();
for (const o of orders ?? []) {
  hitung.set(o.business_id, (hitung.get(o.business_id) ?? 0) + 1);
}
const bisnisUji = [...(businesses ?? [])].sort(
  (a, b) => (hitung.get(b.id) ?? 0) - (hitung.get(a.id) ?? 0),
)[0];
if (!bisnisUji) {
  throw new Error("tidak ada bisnis");
}

// 2) user pemilik bisnis uji (endpoint admin auth, bukan REST).
const users = await fetch(
  `${supabaseUrl}/auth/v1/admin/users?per_page=50&page=1`,
  { headers: { apikey: serviceRole, Authorization: `Bearer ${serviceRole}` } },
).then((r) => r.json()).then((d) => d.users ?? []);
const pemilik = users.find((u) => u.id === bisnisUji.owner_id);
if (!pemilik) {
  throw new Error("pemilik tidak ditemukan");
}

// 3) magic link + tukar jadi sesi (pola capture-order-screens.mjs).
const res = await fetch(`${supabaseUrl}/auth/v1/admin/generate_link`, {
  method: "POST",
  headers: { apikey: serviceRole, Authorization: `Bearer ${serviceRole}`, "Content-Type": "application/json" },
  body: JSON.stringify({ email: pemilik.email, type: "magiclink", redirect_to: `${base}/auth/callback` }),
});
const data = await res.json();
let url = String(data.action_link);
for (let i = 0; i < 5; i += 1) {
  const r = await fetch(url, { redirect: "manual" });
  const loc = r.headers.get("location");
  if (!loc) break;
  url = loc;
}
const hash = url.includes("#") ? url.slice(url.indexOf("#") + 1) : url.slice(url.indexOf("?") + 1);
const p = new URLSearchParams(hash);

const sesi = JSON.stringify({
  access_token: p.get("access_token"),
  refresh_token: p.get("refresh_token"),
  token_type: "bearer",
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: pemilik,
});

const out = flag("--out") || ".smoke-sesi.json";
writeFileSync(out, sesi, "utf8");
if (flag("--state")) {
  writeFileSync(
    flag("--state"),
    JSON.stringify({ email: pemilik.email, user: pemilik }),
    "utf8",
  );
}
console.log(
  `OK sesi -> ${out} | bisnis=uji(order=${hitung.get(bisnisUji.id) ?? 0}) | pemilik=${pemilik.email.slice(0, 4)}*** | domain=${base}`,
);
