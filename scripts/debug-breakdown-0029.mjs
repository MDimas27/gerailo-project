#!/usr/bin/env node
/* eslint-disable no-undef */
// Breakdown kas hari ini (business utama): kode, kejadian, jam WIB, debit/kredit.
import { readFileSync } from "node:fs";
const [supa, anon, sesiPath] = process.argv.slice(2);
const sesi = JSON.parse(readFileSync(sesiPath, "utf8"));
const jwt = sesi.currentSession?.access_token ?? sesi.access_token;
const H = { apikey: anon, Authorization: `Bearer ${jwt}` };
const TZ = 7 * 3600 * 1000;
const wib = new Date(Date.now() + TZ);
const mulai = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate()) - TZ).toISOString();
const selesai = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate() + 1) - TZ).toISOString();

const bizRes = await (await fetch(`${supa}/rest/v1/businesses?select=id,nama&order=created_at.asc&limit=1`, { headers: H })).json();
const bizId = bizRes[0]?.id ?? "";

const url = `${supa}/rest/v1/journal_lines?select=debit,kredit,tanggal,accounts(kode),journal_entries(kejadian)&business_id=eq.${bizId}&tanggal=gte.${mulai}&tanggal=lt.${selesai}`;
const rows = await (await fetch(url, { headers: H })).json();
if (!Array.isArray(rows)) {
  console.log("REST ERROR:", JSON.stringify(rows).slice(0, 140));
  process.exit(1);
}
let masuk = 0n, keluar = 0n, dibuang = 0n;
const kelompok = new Map();
for (const r of rows) {
  const kode = r.accounts?.kode ?? "";
  const kejadian = r.journal_entries?.kejadian ?? "?";
  const jam = r.tanggal.slice(11, 16);
  const d = BigInt(r.debit), k = BigInt(r.kredit);
  const isKas = kode === "1-1010" || kode === "1-1020";
  const net = d > k ? d - k : k > d ? -(k - d) : 0n;
  if (!isKas) dibuang += 1n;
  else if (net > 0n) masuk += net;
  else if (net < 0n) keluar += -net;
  const kunci = `${kode}|${kejadian}|${net > 0n ? "masuk" : net < 0n ? "keluar" : "net0"}`;
  const arr = kelompok.get(kunci) ?? { n: 0, total: 0n, jamPertama: jam };
  arr.n += 1; arr.total += net < 0n ? -net : net;
  kelompok.set(kunci, arr);
}
console.log("baris:", rows.length, "| dibuang(bukan kas):", dibuang.toString(), "| masuk:", masuk.toString(), "| keluar:", keluar.toString());
for (const [kunci, v] of [...kelompok.entries()].sort()) {
  console.log(` ${kunci} n=${v.n} total=${v.total} jam1=${v.jamPertama}`);
}
