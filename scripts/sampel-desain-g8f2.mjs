#!/usr/bin/env node
// STEP 0 G8f-2 — ekstrak sampel class desain (kutip dari FILE, pola #114-5)
// untuk golden matrix computed-style. Cetak baris konteks sekitar keyword.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const PETA = {
  "design/stitch/beranda_operasional/code.html": ["Tempel Chat Sekarang", "Penjualan Hari Ini", "Perlu Ditangani Segera"],
  "design/stitch/kelola_pesanan/code.html": ["Lunas", "Siap Dikirim", "Pesan Baru"],
  "design/stitch/detail_order_pembayaran/code.html": ["Tagih via WhatsApp", "Lacak Paket", "Tandai"],
  "design/stitch/produk_stok/code.html": ["Tersedia", "Stok Menipis"],
  "design/stitch/pengaturan_usaha/code.html": ["Aktif", "Ubah Profil"],
  "design/stitch/smart_paste_whatsapp/code.html": ["Tempel", "Cocok"],
  "design/stitch/katalog_produk_publik/code.html": ["Pesan via WA", "Promo"],
  "design/stitch/pelacakan_pesanan_pembeli/code.html": ["Saya sudah transfer", "Status terkini"],
};
const hasil = {};
for (const [p, kws] of Object.entries(PETA)) {
  const isi = readFileSync(p, "utf8").replace(/\r\n/g, "\n");
  const baris = isi.split("\n");
  const nama = p.split("/")[2];
  hasil[nama] = {};
  for (const kw of kws) {
    const hits = [];
    baris.forEach((b, i) => {
      if (b.includes(kw) && hits.length < 2) {
        const ctx = baris.slice(Math.max(0, i - 1), i + 2).map((x) => x.trim().slice(0, 260));
        hits.push({ barisKe: i + 1, ctx });
      }
    });
    hasil[nama][kw] = hits;
  }
}
console.log(JSON.stringify(hasil, null, 1));
try {
  mkdirSync("docs/evidence/g8f2/prep-visual", { recursive: true });
  writeFileSync("docs/evidence/g8f2/prep-visual/sampel-desain.json", JSON.stringify(hasil, null, 2), "utf8");
} catch (err) {
  console.warn("arship sampel-desain.json gagal:", err instanceof Error ? err.message : err);
}
