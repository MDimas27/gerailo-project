#!/usr/bin/env node
/* eslint-disable no-undef */
// Derive apple-touch-icon 180x180 OPAQUE dari master icon-512.png (UI-STITCH-1a).
// Tanpa dependensi baru: Chromium (Playwright) untuk decode/sample warna + kanvas,
// lalu encoder PNG minimal RGB (node:zlib + CRC32) agar hasil colorType=2.
//
// Pemakaian:
//   node scripts/derive-brand-icon.mjs            # derive + verifikasi
//   node scripts/derive-brand-icon.mjs --mock     # + render mock iOS (dark bg) ke evidence
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { deflateSync } from "node:zlib";

const MASTER = "apps/web/public/icons/icon-512.png";
const TARGET = "apps/web/public/icons/apple-touch-icon.png";
const EVIDENCE = "docs/evidence/ui-stitch-brand";
const UKURAN = 180;

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(tipe, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const badan = Buffer.concat([Buffer.from(tipe, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(badan), 0);
  return Buffer.concat([len, badan, crc]);
}

function encodePngRgb(width, height, rgb) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colorType RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const baris = [];
  for (let y = 0; y < height; y += 1) {
    baris.push(Buffer.from([0]));
    baris.push(rgb.subarray(y * width * 3, (y + 1) * width * 3));
  }
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.concat(baris), { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const ikonData = readFileSync(MASTER).toString("base64");
const browser = await chromium.launch();
const page = await browser.newPage();
const hasil = await page.evaluate(
  async ({ dataUrl, ukuran }) => {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const kanvas = document.createElement("canvas");
    kanvas.width = img.width;
    kanvas.height = img.height;
    const ctx = kanvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, img.width, img.height);
    const px = data.data;
    // Bounding box piksel tidak transparan (squircle brand).
    let minX = img.width;
    let minY = img.height;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < img.height; y += 1) {
      for (let x = 0; x < img.width; x += 1) {
        if (px[(y * img.width + x) * 4 + 3] > 250) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    // Warna latar = piksel tepi atas di tengah squircle (di dalam bentuk, +4px).
    const sampleY = minY + 4;
    const sampleX = Math.floor((minX + maxX) / 2);
    const idx = (sampleY * img.width + sampleX) * 4;
    const latar = [px[idx], px[idx + 1], px[idx + 2]];
    const innerLebar = maxX - minX + 1;
    const innerTinggi = maxY - minY + 1;
    // Full-bleed: crop masuk 14% agar tepi squircle master tidak tampil sebagai
    // "ring" di dalam ikon (iOS yang membulatkan sudut sendiri).
    const insetX = Math.round(innerLebar * 0.14);
    const insetY = Math.round(innerTinggi * 0.14);
    const srcX = minX + insetX;
    const srcY = minY + insetY;
    const srcW = innerLebar - insetX * 2;
    const srcH = innerTinggi - insetY * 2;
    // Kanvas target opaque: fill latar, lalu crop full-bleed master → 180x180.
    const out = document.createElement("canvas");
    out.width = ukuran;
    out.height = ukuran;
    const octx = out.getContext("2d", { willReadFrequently: true });
    octx.fillStyle = `rgb(${latar[0]},${latar[1]},${latar[2]})`;
    octx.fillRect(0, 0, ukuran, ukuran);
    octx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, ukuran, ukuran);
    const hasilData = octx.getImageData(0, 0, ukuran, ukuran).data;
    let minAlpha = 255;
    for (let i = 3; i < hasilData.length; i += 4) {
      if (hasilData[i] < minAlpha) minAlpha = hasilData[i];
    }
    return {
      bbox: { minX, minY, maxX, maxY },
      latar,
      minAlpha,
      rgba: Array.from(hasilData),
      ukuran,
    };
  },
  { dataUrl: `data:image/png;base64,${ikonData}`, ukuran: UKURAN },
);

if (hasil.minAlpha !== 255) {
  throw new Error(`hasil masih mengandung alpha (minAlpha=${hasil.minAlpha})`);
}

const rgb = Buffer.alloc(UKURAN * UKURAN * 3);
for (let i = 0, j = 0; i < hasil.rgba.length; i += 4, j += 3) {
  rgb[j] = hasil.rgba[i];
  rgb[j + 1] = hasil.rgba[i + 1];
  rgb[j + 2] = hasil.rgba[i + 2];
}

mkdirSync(dirname(TARGET), { recursive: true });
const png = encodePngRgb(UKURAN, UKURAN, rgb);
writeFileSync(TARGET, png);

// Verifikasi header hasil.
const cek = readFileSync(TARGET);
const lebar = cek.readUInt32BE(16);
const tinggi = cek.readUInt32BE(20);
const colorType = cek[25];
console.log("bbox master:", JSON.stringify(hasil.bbox));
console.log("warna latar (edge teal):", hasil.latar.join(","));
console.log(`hasil: ${lebar}x${tinggi} colorType=${colorType} (2=RGB opaque) ${cek.length} B`);

const mock = process.argv.includes("--mock");
mkdirSync(EVIDENCE, { recursive: true });
if (mock) {
  // Bukti visual: render ikon pada latar gelap (meniru komposit iOS) before/after.
  const latarGelap = `data:text/html,${encodeURIComponent(
    `<body style="margin:0;background:#111;display:grid;place-items:center;height:100vh">` +
      `<img src="data:image/png;base64,${ikonData}" width="180" height="180" />` +
      `</body>`,
  )}`;
  await page.goto(latarGelap);
  await page.screenshot({ path: `${EVIDENCE}/before/apple-touch-on-dark.png` });

  const terang = `data:text/html,${encodeURIComponent(
    `<body style="margin:0;background:#111;display:grid;place-items:center;height:100vh">` +
      `<img src="data:image/png;base64,${png.toString("base64")}" width="180" height="180" />` +
      `</body>`,
  )}`;
  await page.goto(terang);
  await page.screenshot({ path: `${EVIDENCE}/after/apple-touch-on-dark.png` });
  console.log("mock iOS dark: before/ + after/ tersimpan");
}

await browser.close();
