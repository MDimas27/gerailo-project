#!/usr/bin/env node
// Delta map re-baseline Stitch (project 9722280792257201400) — compares the
// pre-export version (git HEAD) with the freshly exported design/stitch assets.
// Usage: node scripts/rebaseline-delta.mjs
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const PETA = {
  beranda_operasional: "beranda_operasional",
  kelola_pesanan: "kelola_pesanan",
  smart_paste_whatsapp: "smart_paste_whatsapp",
  detail_order_pembayaran: "detail_order_pembayaran",
  keuangan_sederhana: "keuangan_sederhana",
  catat_uang_keluar: "catat_uang_keluar",
  produk_stok: "produk_stok",
  pengaturan_usaha: "pengaturan_usaha",
  pelacakan_pesanan_pembeli: "pelacakan_pesanan_pembeli",
  katalog_produk_publik: "katalog_produk_publik",
  template_pesan_wa: "template_pesan_wa",
  pesanan_sukses_delivered: "pesanan_sukses_delivered",
  konfirmasi_selesai_pembukuan: "konfirmasi_selesai_pembukuan",
};

const BARU = [
  "rating_ulasan_pembeli",
  "pelacakan_pekerjaan_work_mode",
  "katalog_layanan_work_mode",
  "detail_progres_pekerjaan",
  "pekerjaan_selesai_serah_terima",
  "onboarding_cepat_30_detik",
  "landing_page_v4",
];

function teks(html) {
  let t = String(html).replace(/\r\n/g, "\n");
  t = t.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ");
  return t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

function metrik(html) {
  const t = teks(html);
  return {
    lenTeks: t.length,
    hash: fnv1a(t),
    keranjang: /Item dipilih|keranjang/i.test(t),
    estimasi: /Estimasi|Tiba di Alamat/i.test(t),
    rating: /4\.\d|terjual/i.test(t),
    angkaStok: /Ready Stock|Tersisa \d|Sisa \d|\d+\s*pcs/i.test(t),
  };
}

function lamaDariGit(jalur) {
  try {
    return metrik(execSync(`git show HEAD:${jalur}`, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
  } catch {
    return null;
  }
}

const hasil = [];
for (const [slug, dir] of Object.entries(PETA)) {
  const jalur = `design/stitch/${dir}/code.html`;
  const baru = metrik(readFileSync(jalur, "utf8"));
  const lama = lamaDariGit(jalur);
  hasil.push({
    slug,
    lama: lama ?? { hash: null, lenTeks: null, status: "gone-di-HEAD" },
    baru: { ...baru, status: "exists" },
    status: lama ? (lama.hash === baru.hash ? "unchanged" : "changed") : "baru",
  });
}
for (const slug of BARU) {
  const jalur = `design/stitch/${slug}/code.html`;
  const baru = metrik(readFileSync(jalur, "utf8"));
  hasil.push({
    slug,
    lama: { hash: null, lenTeks: null, status: "gone (belum ada lokal)" },
    baru: { ...baru, status: "exists" },
    status: "baru",
  });
}

mkdirSync("docs/evidence/ui-stitch-rebaseline", { recursive: true });
writeFileSync(
  "docs/evidence/ui-stitch-rebaseline/delta-map.json",
  JSON.stringify({ project: "9722280792257201400", waktu: new Date().toISOString(), hasil }, null, 2),
);
console.log(
  JSON.stringify(
    hasil.map((h) => ({
      slug: h.slug,
      status: h.status,
      hashLama: h.lama.hash,
      hashBaru: h.baru.hash,
      guard: { keranjang: h.baru.keranjang, estimasi: h.baru.estimasi, rating: h.baru.rating, angkaStok: h.baru.angkaStok },
    })),
    null,
    1,
  ),
);
