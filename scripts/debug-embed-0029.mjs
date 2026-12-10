#!/usr/bin/env node
/* eslint-disable no-undef */
// Debug embed accounts null — telusuri account_id row T1 DP smoke.
import { readFileSync } from "node:fs";
const [supa, anon, sesiPath] = process.argv.slice(2);
const sesi = JSON.parse(readFileSync(sesiPath, "utf8"));
const jwt = sesi.currentSession?.access_token ?? sesi.access_token;
const H = { apikey: anon, Authorization: `Bearer ${jwt}` };

const rows = await (await fetch(`${supa}/rest/v1/journal_lines?select=id,entry_id,account_id,business_id,debit,kredit&tanggal=gte.2026-12-10T01:01:14.000Z&tanggal=lte.2026-12-10T01:01:15.000Z`, { headers: H })).json();
for (const r of rows) {
  console.log("LINE:", JSON.stringify(r).replace(/[0-9a-f]{12,}/g, (m) => m.slice(0, 8) + "…"));
  if (r.account_id) {
    const akun = await (await fetch(`${supa}/rest/v1/accounts?select=id,kode,nama,business_id&id=eq.${r.account_id}`, { headers: H })).json();
    console.log("  AKUN via id=eq:", JSON.stringify(akun).replace(/[0-9a-f]{12,}/g, (m) => m.slice(0, 8) + "…"));
  }
}
