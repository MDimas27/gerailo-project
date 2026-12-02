// Suntik og:image server-side untuk halaman katalog /toko/:slug (M9 Fase 1).
// Kontrak: plans/W4-SLICE-B-KATALOG.md V3 + ACC Q3 — semua nilai WAJIB di-escape
// (input hostil <script>/"/>/&/' = stored XSS via metadata → test FAIL KERAS).
// Toko tanpa logo → TANPA tag og:image (dilarang tag kosong/URL mati).

export type DataOgKatalog = {
  slug: string;
  nama: string;
  deskripsi: string | null;
  logoUrl: string | null;
  dasarUrl: string;
};

/** Escape 5 karakter berbahaya HTML. Urutan penting: `&` lebih dulu. */
export function escapeHtml(nilai: string): string {
  return nilai
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Meta og lama (dari index.html statis) diganti, bukan ditumpuk — WA membaca
// kemunculan pertama, jadi duplikasi = konten basi.
const TAG_OG_LAMA = /<meta\s+property="og:[^"]*"[^>]*>\s*/gi;

export function suntikOg(html: string, data: DataOgKatalog | null): string {
  if (!data) {
    return html;
  }

  const dasar = data.dasarUrl.replace(/\/+$/, "");
  const meta = [
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${escapeHtml(data.nama)}">`,
  ];

  const deskripsi = (data.deskripsi ?? "").trim();

  if (deskripsi !== "") {
    meta.push(`<meta property="og:description" content="${escapeHtml(deskripsi)}">`);
  }

  if (data.logoUrl) {
    meta.push(`<meta property="og:image" content="${escapeHtml(data.logoUrl)}">`);
  }

  meta.push(
    `<meta property="og:url" content="${escapeHtml(`${dasar}/toko/${data.slug}`)}">`,
  );

  const bersih = html.replace(TAG_OG_LAMA, "");

  return bersih.replace(/<\/head>/i, `    ${meta.join("\n    ")}\n  </head>`);
}
