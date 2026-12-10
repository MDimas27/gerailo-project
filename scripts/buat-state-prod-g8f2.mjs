#!/usr/bin/env node
/* eslint-disable no-undef */
// G8f-2 — buat STATE produksi untuk order-stitch dari user uji smoke-sesi
// (state.json lama = user staging tanpa business di produksi — akar 500).
// Pemakaian:
//   node scripts/buat-state-prod-g8f2.mjs --sesi %TEMP%\sesi-prod-g8f2.json --out docs/evidence/g8f2/produksi/state.json
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const argv = process.argv.slice(2);
const flag = (n) => {
  const i = argv.indexOf(n);
  return i >= 0 ? argv[i + 1] : "";
};
const sesiPath = flag("--sesi");
const outPath = flag("--out");
const env = {};
for (const line of readFileSync(process.env.DEBUG_ENV ?? ".env.production", "utf8").split(/\r?\n/)) {
  const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
  if (m) env[m[1]] = m[2];
}
const sesi = JSON.parse(readFileSync(sesiPath, "utf8"));
const userId = sesi.user.id;
const detail = await (
  await fetch(`${env.VITE_SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
    },
  })
).json();
const u = detail.user ?? detail;
const jwt = await (
  await (
    await fetch(`${env.VITE_SUPABASE_URL}/auth/v1/admin/generate_link`, {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: u.email ?? "test@local", type: "magiclink", redirect_to: `${process.env.DEBUG_BASE ?? ""}/auth/callback` }),
    })
  ).json()
).action_link;
let urlJ = String(jwt);
for (let i = 0; i < 5; i++) {
  const r = await fetch(urlJ, { redirect: "manual" });
  const loc = r.headers.get("location");
  if (!loc) break;
  urlJ = loc;
}
const hashJ = urlJ.includes("#") ? urlJ.slice(urlJ.indexOf("#") + 1) : urlJ.slice(urlJ.indexOf("?") + 1);
const token = new URLSearchParams(hashJ).get("access_token") ?? "";
const hJwt = { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${token}`, "User-Agent": "gerailo-smoke/1.0" };
const bizList = await (await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/businesses?select=id&order=created_at.asc&limit=1`, { headers: hJwt })).json();
const bizId = Array.isArray(bizList) && bizList[0] ? bizList[0].id : "";
const orderList = bizId
  ? await (await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/orders?select=id&business_id=eq.${bizId}&order=created_at.desc&limit=1`, { headers: hJwt })).json()
  : [];
const hasil = { email: u.email ?? "test@local", userId, user: u, orderId: Array.isArray(orderList) && orderList[0] ? orderList[0].id : "", businessId: bizId };
mkdirSync(outPath.replace(/[\\/][^\\/]+$/, ""), { recursive: true });
writeFileSync(outPath, JSON.stringify(hasil, null, 2), "utf8");
console.log("OK state ->", outPath, "| email:", (u.email ?? "").slice(0, 8) + "***", "| id:", userId.slice(0, 8) + "…", "| order:", (hasil.orderId || "-").slice(0, 8) + "…", "| bisnis:", bizId.slice(0, 8) + "…");
