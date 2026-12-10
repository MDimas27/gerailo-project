#!/usr/bin/env node
/* eslint-disable no-undef */
// Debug REST HARI INI — masuk/keluar per akun (mask PII; token dari sesi file).
import { readFileSync } from "node:fs";
const [supa, anon, sesiPath] = process.argv.slice(2);
const sesi = JSON.parse(readFileSync(sesiPath, "utf8"));
const jwt = sesi.currentSession?.access_token ?? sesi.access_token;
const TZ = 7 * 3600 * 1000;
const now = new Date();
const wib = new Date(now.getTime() + TZ);
const mulai = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate()) - TZ).toISOString();
const selesai = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate() + 1) - TZ).toISOString();
const url = `${supa}/rest/v1/journal_lines?select=debit,kredit,tanggal,accounts(kode)&accounts.kode=in.(1-1010,1-1020)&tanggal=gte.${mulai}&tanggal=lt.${selesai}`;
const raw = await (await fetch(url, { headers: { apikey: anon, Authorization: `Bearer ${jwt}` } })).text();
const cek = JSON.parse(raw);
for (const r of (Array.isArray(cek) ? cek : [])) {
  if (!r.accounts?.kode) {
    console.log("ROW-TANPA-KODE:", JSON.stringify(r).replace(/[0-9]{6,}/g, (m) => m.slice(0, 3) + "…"));
  }
}
let rows;
try {
  rows = JSON.parse(raw);
} catch {
  console.log("RESPONS BUKAN JSON (status?):", raw.slice(0, 200).replace(/[A-Za-z0-9+/=_-]{30,}/g, (m) => m.slice(0, 8) + "…"));
  process.exit(1);
}
if (!Array.isArray(rows)) {
  console.log("RESPONS ERROR:", JSON.stringify(rows).replace(/[A-Za-z0-9+/=_-]{30,}/g, (m) => m.slice(0, 8) + "…"));
  process.exit(1);
}
let masuk = 0n, keluar = 0n;
const perAkun = new Map();
for (const r of rows) {
  const d = BigInt(r.debit), k = BigInt(r.kredit);
  const kode = r.accounts?.kode ?? "?";
  if (d > k) masuk += d - k; else if (k > d) keluar += k - d;
  const net = d - k;
  perAkun.set(kode, (perAkun.get(kode) ?? 0n) + net);
}
console.log("REST hari ini: masuk=" + masuk, "keluar=" + keluar, "baris=" + rows.length);
for (const [kode, net] of perAkun) console.log(" ", kode, net.toString());
