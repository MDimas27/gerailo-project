#!/usr/bin/env node
/* eslint-disable no-undef */
// Debug REST pakai PATH EKSAK spec CEK35 (unquoted in.) vs supabase-js (quoted).
import { readFileSync } from "node:fs";
const [supa, anon, sesiPath] = process.argv.slice(2);
const sesi = JSON.parse(readFileSync(sesiPath, "utf8"));
const jwt = sesi.currentSession?.access_token ?? sesi.access_token;
const H = { apikey: anon, Authorization: `Bearer ${jwt}` };
const TZ = 7 * 3600 * 1000;
const wib = new Date(Date.now() + TZ);
const mulai = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate()) - TZ).toISOString();
const selesai = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate() + 1) - TZ).toISOString();

for (const [label, filter] of [
  ["unquoted (spec)", "accounts.kode=in.(1-1010,1-1020)"],
  ["quoted (supabase-js)", 'accounts.kode=in.("1-1010","1-1020")'],
]) {
  const url = `${supa}/rest/v1/journal_lines?select=debit,kredit,accounts(kode)&${filter}&tanggal=gte.${mulai}&tanggal=lt.${selesai}`;
  const rows = await (await fetch(url, { headers: H })).json();
  let masuk = 0n, keluar = 0n, nullKode = 0;
  for (const r of rows) {
    const kode = r.accounts?.kode ?? "";
    if (kode !== "1-1010" && kode !== "1-1020") { nullKode++; continue; }
    const d = BigInt(r.debit), k = BigInt(r.kredit);
    if (d > k) masuk += d - k; else if (k > d) keluar += k - d;
  }
  console.log(label, ": baris=", rows.length, "embedNull=", nullKode, "masuk=", masuk.toString(), "keluar=", keluar.toString());
}
