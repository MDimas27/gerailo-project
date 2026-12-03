// Sumber tunggal navigasi global (G1 AppShell).
// Fixture & semantik dibekukan di plans/W4-G1-APPSHELL.md (ACC PLAN 2 Des 2026):
// - mobile: 5 tujuan UI-UX §3 (Beranda exact, lain prefix; Paste tengah menonjol)
// - sidebar: 7 entri §3 verbatim; "Laporan" = toggle submenu 4 link Beranda
// - pakaiShell: hanya 8 halaman level-atas seller yang memakai shell;
//   publik/sub-halaman TIDAK (rules/00 §13 — nav dilarang bocor ke /t/*).
// Modul murni tanpa React/DOM supaya bisa diuji unit (Vitest).

export type IdMobile = "beranda" | "pesanan" | "paste" | "produk" | "keuangan";

export type IdSidebar =
  | "beranda"
  | "pesanan"
  | "paste"
  | "produk"
  | "pelanggan"
  | "keuangan"
  | "laporan"
  | "pengaturan";

export type TujuanMobile = {
  id: IdMobile;
  label: string;
  path: string;
  // Nama ikon Lucide (dipetakan di komponen — tanpa dependensi ikon di sini).
  ikon: string;
  menonjol?: boolean;
};

export type AnakLaporan = { label: string; path: string };

export type TujuanSidebar = {
  id: IdSidebar;
  label: string;
  ikon: string;
  // `path` absen untuk entri toggle (Laporan) yang hanya membuka submenu.
  path?: string;
  anak?: AnakLaporan[];
};

export const navMobile: readonly TujuanMobile[] = [
  { id: "beranda", label: "Beranda", path: "/", ikon: "home" },
  { id: "pesanan", label: "Pesanan", path: "/orders", ikon: "inbox" },
  { id: "paste", label: "Smart Paste", path: "/paste", ikon: "clipboard-paste", menonjol: true },
  { id: "produk", label: "Produk", path: "/products", ikon: "package" },
  { id: "keuangan", label: "Keuangan", path: "/reports/daily", ikon: "wallet" },
];

// Label & urutan anak "Laporan" persis link laporan di Beranda (home.tsx:126-149):
// Laba rugi · Arus kas · Piutang & UMP · Rekap harian.
export const navSidebar: readonly TujuanSidebar[] = [
  { id: "beranda", label: "Beranda", path: "/", ikon: "home" },
  { id: "pesanan", label: "Pesanan", path: "/orders", ikon: "inbox" },
  // Smart Paste di desktop (permintaan founder 3 Des — WhatsApp Web/Desktop
  // disalin ke /paste). Mobile memakai aksi tengah bottom-nav.
  { id: "paste", label: "Smart Paste", path: "/paste", ikon: "clipboard-paste" },
  { id: "produk", label: "Produk & Stok", path: "/products", ikon: "package" },
  { id: "pelanggan", label: "Pelanggan", path: "/customers", ikon: "users" },
  { id: "keuangan", label: "Keuangan", path: "/reports/daily", ikon: "wallet" },
  {
    id: "laporan",
    label: "Laporan",
    ikon: "file-text",
    anak: [
      { label: "Laba rugi", path: "/reports/pnl" },
      { label: "Arus kas", path: "/reports/cashflow" },
      { label: "Piutang & UMP", path: "/reports/receivables" },
      { label: "Rekap harian", path: "/reports/daily" },
    ],
  },
  { id: "pengaturan", label: "Pengaturan", path: "/settings", ikon: "settings" },
];

// Hanya 8 halaman level-atas seller yang memakai shell. Daftar exact (bukan
// prefix) supaya sub-halaman form/detail tetap tanpa nav (Stitch: header kembali).
// /tes-smart-paste sengaja tidak ada — route itu redirect ke /paste (n-a).
const HALAMAN_SHELL = new Set([
  "/",
  "/orders",
  "/paste",
  "/products",
  "/customers",
  "/stock",
  "/reports/daily",
  "/settings",
]);

function normalisasi(path: string): string {
  const tanpaQuery = path.split(/[?#]/)[0] ?? "";
  const tanpaSlashAkhir = tanpaQuery.replace(/\/+$/, "");
  return tanpaSlashAkhir === "" ? "/" : tanpaSlashAkhir;
}

/** Cocok exact untuk "/" (anti bug "Beranda aktif di semua halaman") dan prefix untuk sisanya. */
function cocok(path: string, tujuan: string): boolean {
  if (tujuan === "/") return path === "/";
  return path === tujuan || path.startsWith(`${tujuan}/`);
}

const URUTAN_MOBILE: ReadonlyArray<readonly [IdMobile, string]> = [
  ["beranda", "/"],
  ["pesanan", "/orders"],
  ["paste", "/paste"],
  ["produk", "/products"],
  ["keuangan", "/reports/daily"],
];

export function aktifMobile(path: string): IdMobile | null {
  const bersih = normalisasi(path);
  const ketemu = URUTAN_MOBILE.find(([, tujuan]) => cocok(bersih, tujuan));
  return ketemu ? ketemu[0] : null;
}

export function aktifSidebar(path: string): IdSidebar | null {
  const bersih = normalisasi(path);

  if (bersih === "/") return "beranda";
  // Daily = Keuangan (D2), bukan Laporan — cek sebelum prefix /reports/.
  if (bersih === "/reports/daily") return "keuangan";
  if (bersih.startsWith("/reports/")) return "laporan";
  if (cocok(bersih, "/paste")) return "paste";
  if (cocok(bersih, "/products") || cocok(bersih, "/stock")) return "produk";
  if (cocok(bersih, "/orders")) return "pesanan";
  if (cocok(bersih, "/customers")) return "pelanggan";
  if (cocok(bersih, "/settings")) return "pengaturan";
  return null;
}

/** Apakah halaman ini memakai AppShell (bottom-nav/sidebar)? */
export function pakaiShell(path: string): boolean {
  return HALAMAN_SHELL.has(normalisasi(path));
}
