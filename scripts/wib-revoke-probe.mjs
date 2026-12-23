#!/usr/bin/env node
// Cycle B-1 T2 — probe read-only REST fase migrasi 0038:
//  1) anon GET bank_accounts -> RED (pra-0038, default privileges) = 200;
//     GREEN (pasca-0038, REVOKE) = 401/403.
//  2) anon GET v_rekap_harian -> 401/403 (postur view existing, kedua fase).
// Nol tulis DB; hanya status HTTP + jumlah baris (nol data/PII/secret disimpan).
//   node scripts/wib-revoke-probe.mjs --env .env.staging --mode green \
//     --out docs/evidence/bank-accounts-revoke/green-run/probe-staging-post.json
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname } from "node:path";

const argv = process.argv.slice(2);
const flag = (nama) => {
  const i = argv.indexOf(nama);
  return i >= 0 ? argv[i + 1] ?? "" : "";
};
const envFile = flag("--env") || ".env.staging";
const mode = (flag("--mode") || "green").toLowerCase();
const out = flag("--out") || "docs/evidence/bank-accounts-revoke/green-run/probe.json";

const env = {};
for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m) env[m[1]] = m[2].trim();
}
const supabaseUrl = env.VITE_SUPABASE_URL ?? "";
const anonKey = env.VITE_SUPABASE_ANON_KEY ?? "";
if (!supabaseUrl || !anonKey) {
  console.error(`VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY kosong di ${basename(envFile)}`);
  process.exit(2);
}

const hasil = [];
function catat(nama, lulus, detail, status, harap) {
  hasil.push({ nama, lulus, detail, status, harap });
  console.log(`${lulus ? "PASS" : "FAIL"} ${nama} :: ${detail}`);
}

async function probe(jalur) {
  const res = await fetch(`${supabaseUrl}${jalur}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
  });
  const teks = await res.text();
  let kode = "";
  let baris = null;
  try {
    const data = teks ? JSON.parse(teks) : null;
    if (Array.isArray(data)) baris = data.length;
    else if (data && typeof data === "object") kode = String(data.code ?? "");
  } catch {
    // bukan JSON — biarkan kode kosong
  }
  return { status: res.status, kode, baris };
}

const bank = await probe("/rest/v1/bank_accounts?select=id&limit=1");
const harapBank = mode === "red" ? [200] : [401, 403];
catat(
  `anon GET bank_accounts (${mode})`,
  harapBank.includes(bank.status),
  `status=${bank.status} kode=${bank.kode || "-"} baris_terlihat=${bank.baris ?? "-"} harap=${harapBank.join("/")}`,
  bank.status,
  harapBank.join("/"),
);

const view = await probe("/rest/v1/v_rekap_harian?select=tanggal&limit=1");
catat(
  "anon GET v_rekap_harian (postur view)",
  [401, 403].includes(view.status),
  `status=${view.status} kode=${view.kode || "-"} harap=401/403`,
  view.status,
  "401/403",
);

mkdirSync(dirname(out), { recursive: true });
writeFileSync(
  out,
  JSON.stringify(
    {
      mode,
      stamp: new Date().toISOString(),
      env: basename(envFile),
      host: new URL(supabaseUrl).hostname,
      catatan:
        "Probe read-only status HTTP anon REST (bank_accounts + v_rekap_harian); nol tulis DB; nol data/PII/secret disimpan.",
      hasil,
    },
    null,
    2,
  ),
  "utf8",
);
const gagal = hasil.filter((h) => !h.lulus).length;
console.log(`PROBE ${mode}: ${hasil.length - gagal}/${hasil.length} lulus`);
process.exit(gagal > 0 ? 1 : 0);
