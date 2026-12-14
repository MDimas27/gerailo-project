#!/usr/bin/env node
// G8i T15 fixture (idempotent) — menyiapkan data uji katalog PUBLIK di staging:
// logo toko, 3 foto produk, status stok Tersedia/Menipis/Habis, dan satu paket
// bundle (harga_promo < harga_jual). Hanya menyentuh bisnis uji milik sesi
// (owner `test-*`), TIDAK menyentuh data dogfooding founder (pola #99-6).
//
//   node scripts/setup-g8i-fixture.mjs --env .env.staging --session %TEMP%/sesi-g8i.json
//
// Nol migrasi/RPC baru: create_product + record_stock_move + REST update
// (kolom kategori/harga_promo/foto_paths/deskripsi sudah ada sejak 0002/0020).
import { readFileSync } from "node:fs";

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
const anonKey = env.VITE_SUPABASE_ANON_KEY;
const sesi = JSON.parse(readFileSync(flag("--session") || ".smoke-sesi.json", "utf8"));
const jwt = sesi.access_token;
if (!supabaseUrl || !anonKey || !jwt) {
  throw new Error("butuh VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, dan sesi access_token");
}

const auth = { apikey: anonKey, Authorization: `Bearer ${jwt}` };

async function rest(path, init = {}) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...init,
    headers: {
      ...auth,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(init.headers ?? {}),
    },
  });
  const teks = await res.text();
  if (!res.ok) {
    throw new Error(`REST ${init.method ?? "GET"} ${path} -> ${res.status} ${teks.slice(0, 200)}`);
  }
  return teks ? JSON.parse(teks) : null;
}

async function rpc(nama, body) {
  return rest(`rpc/${nama}`, { method: "POST", body: JSON.stringify(body) });
}

// PNG 1x1 opaque sintetis (bukan foto nyata — pola #116-6).
const PNG_1X1 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

async function unggah(path) {
  const bytes = Buffer.from(PNG_1X1, "base64");
  const res = await fetch(`${supabaseUrl}/storage/v1/object/katalog-media/${path}`, {
    method: "POST",
    headers: {
      ...auth,
      "Content-Type": "image/png",
      "x-upsert": "true",
    },
    body: bytes,
  });
  if (!res.ok) {
    const teks = await res.text();
    throw new Error(`upload ${path} -> ${res.status} ${teks.slice(0, 200)}`);
  }
  return path;
}

// 1) bisnis uji = store_profiles milik sesi (RLS owner); TIDAK lintas usaha.
const profil = await rest("store_profiles?select=business_id,slug,katalog_aktif&limit=1");
if (!profil?.[0]?.business_id) {
  throw new Error("store_profiles kosong untuk pemilik sesi");
}
const businessId = profil[0].business_id;

// Jangan menyentuh bisnis non-uji.
const bisnis = await rest(`businesses?select=id,nama,owner_id&id=eq.${businessId}`);
const namaBisnis = bisnis?.[0]?.nama ?? "";
if (!/uji|smoke|test/i.test(namaBisnis)) {
  throw new Error(`bisnis "${namaBisnis}" bukan bisnis uji — fixture dibatalkan`);
}

if (!profil[0].slug) {
  const slug = `smoke-katalog-${Date.now().toString(36).slice(-5)}`;
  await rest(`store_profiles?business_id=eq.${businessId}`, {
    method: "PATCH",
    body: JSON.stringify({ slug }),
  });
}
await rest(`store_profiles?business_id=eq.${businessId}`, {
  method: "PATCH",
  body: JSON.stringify({ katalog_aktif: true }),
});

// 2) logo toko (katalog-media; nama file UUID-ish, bukan nama asli user #116-2)
const logoPath = await unggah(`${businessId}/g8i/logo.png`);
await rest(`store_profiles?business_id=eq.${businessId}`, {
  method: "PATCH",
  body: JSON.stringify({ logo_path: logoPath }),
});

// 3) foto produk (3 file)
const fotoPaths = [];
for (let i = 1; i <= 3; i += 1) {
  fotoPaths.push(await unggah(`${businessId}/g8i/foto-${i}.png`));
}

async function pastikanProduk(nama, fields) {
  const ada = await rest(
    `products?business_id=eq.${businessId}&nama=eq.${encodeURIComponent(nama)}&select=id`,
  );
  if (ada?.[0]?.id) {
    await rest(`products?id=eq.${ada[0].id}`, {
      method: "PATCH",
      body: JSON.stringify(fields.patch),
    });
    return ada[0].id;
  }
  const id = await rpc("create_product", {
    p_business_id: businessId,
    p_nama: nama,
    p_harga_jual: fields.harga_jual,
    p_stok_min: fields.stok_min,
    p_aliases: [],
    p_stok_awal: 0,
  });
  await rest(`products?id=eq.${id}`, {
    method: "PATCH",
    body: JSON.stringify({ ...fields.patch, tampil_katalog: true, aktif: true }),
  });
  return id;
}

async function pastikanStok(productId, target) {
  const saldoRow = await rest(`v_stock_balance?select=saldo&product_id=eq.${productId}`);
  const adaGerak = await rest(`stock_movements?select=id&product_id=eq.${productId}&limit=1`);
  const saldo = Number(saldoRow?.[0]?.saldo ?? 0);
  const delta = target - saldo;
  if (delta > 0) {
    await rpc("record_stock_move", {
      p_product_id: productId,
      p_type: "MASUK",
      p_qty: delta,
      p_reason: "fixture G8i T15",
    });
  } else if (delta < 0) {
    await rpc("record_stock_move", {
      p_product_id: productId,
      p_type: "PENYESUAIAN",
      p_qty: delta,
      p_reason: "fixture G8i T15 (koreksi)",
    });
  } else if (!adaGerak?.[0]) {
    // Belum ada movement: sum() = NULL → status_stok NULL. Buat saldo 0 eksplisit
    // agar status_stok = 'Habis' (bukan chip hilang).
    await rpc("record_stock_move", {
      p_product_id: productId,
      p_type: "MASUK",
      p_qty: 1,
      p_reason: "fixture G8i T15 (init)",
    });
    await rpc("record_stock_move", {
      p_product_id: productId,
      p_type: "PENYESUAIAN",
      p_qty: -1,
      p_reason: "fixture G8i T15 (habis)",
    });
  }
  return { saldo, target };
}

const produk = [
  {
    nama: "G8i Uji Tersedia",
    harga_jual: 25000,
    stok_min: 3,
    patch: {
      kategori: "Makanan",
      deskripsi_singkat: "Produk uji T15 berstok cukup.",
      foto_paths: fotoPaths,
      harga_promo: null,
      tampil_katalog: true,
      aktif: true,
    },
    stok: 10,
  },
  {
    nama: "G8i Uji Menipis",
    harga_jual: 30000,
    stok_min: 5,
    patch: {
      kategori: "Minuman",
      deskripsi_singkat: "Produk uji T15 stok menipis.",
      harga_promo: null,
      tampil_katalog: true,
      aktif: true,
    },
    stok: 2,
  },
  {
    nama: "G8i Uji Habis",
    harga_jual: 20000,
    stok_min: 0,
    patch: {
      kategori: "Lainnya",
      deskripsi_singkat: "Produk uji T15 stok habis.",
      harga_promo: null,
      tampil_katalog: true,
      aktif: true,
    },
    stok: 0,
  },
  {
    nama: "Paket Uji G8i",
    harga_jual: 150000,
    stok_min: 0,
    patch: {
      kategori: "bundle",
      deskripsi_singkat: "Paket bundling uji T15 (harga coret).",
      harga_promo: 130000,
      tampil_katalog: true,
      aktif: true,
    },
    stok: 5,
  },
];

const ringkasan = { businessId, logoPath, fotoPaths, produk: [] };
for (const p of produk) {
  const id = await pastikanProduk(p.nama, p);
  const stok = await pastikanStok(id, p.stok);
  ringkasan.produk.push({ nama: p.nama, id, stok });
}

// 4) verifikasi jalur publik (anon key): status + promo terlihat di katalog.
const slugFinal = (
  await rest(`store_profiles?select=slug&business_id=eq.${businessId}`)
)?.[0]?.slug;
const katalog = await fetch(`${supabaseUrl}/rest/v1/rpc/get_public_catalog`, {
  method: "POST",
  headers: { apikey: anonKey, "Content-Type": "application/json" },
  body: JSON.stringify({ p_slug: slugFinal }),
}).then((r) => r.json());

const terlihat = (katalog?.produk ?? []).map((p) => ({
  nama: p.nama,
  status: p.status_stok,
  promo: p.harga_promo,
  foto: (p.foto_paths ?? []).length,
}));
ringkasan.katalog = { slug: slugFinal, produk: terlihat };
console.log(JSON.stringify(ringkasan, null, 2));
