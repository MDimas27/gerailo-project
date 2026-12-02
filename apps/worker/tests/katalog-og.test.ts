// Golden test og:image server-side untuk /toko/:slug (Worker).
// Kontrak: plans/W4-SLICE-B-KATALOG.md V3 + ACC Q3 tambahan — SEMUA nilai yang
// disuntikkan ke HTML WAJIB ter-escape; input hostil (<script>, >, ", &, ')
// = FAIL KERAS (stored XSS via metadata). Toko tanpa logo → TANPA tag og:image
// (dilarang tag kosong / URL mati — watchpoint review gate).
import { describe, expect, it } from "vitest";

import { escapeHtml, suntikOg } from "../src/lib/katalog-og.js";

const HTML = "<!doctype html><html><head><title>Gerailo</title></head><body></body></html>";

const data = {
  slug: "toko-rena",
  nama: "Dapur Rena",
  deskripsi: "Sambal rumahan",
  logoUrl: "https://storage.test/katalog-media/biz-a/logo.webp",
  dasarUrl: "https://gerailo.app",
};

describe("escapeHtml", () => {
  it("meng-escape & < > \" '", () => {
    expect(escapeHtml(`<script>&"'`)).toBe("&lt;script&gt;&amp;&quot;&#39;");
  });
});

describe("suntikOg", () => {
  it("menyuntikkan og:type/title/description/image/url sebelum </head>", () => {
    const hasil = suntikOg(HTML, data);

    expect(hasil).toContain('<meta property="og:title" content="Dapur Rena">');
    expect(hasil).toContain(
      '<meta property="og:description" content="Sambal rumahan">',
    );
    expect(hasil).toContain(
      '<meta property="og:image" content="https://storage.test/katalog-media/biz-a/logo.webp">',
    );
    expect(hasil).toContain(
      '<meta property="og:url" content="https://gerailo.app/toko/toko-rena">',
    );
    expect(hasil.indexOf("og:title")).toBeLessThan(hasil.indexOf("</head>"));
  });

  it("input hostil di nama/deskripsi ter-escape (FAIL KERAS bila lolos mentah)", () => {
    const hasil = suntikOg(HTML, {
      ...data,
      nama: '<script>alert("x")</script>',
      deskripsi: 'Halo "dunia" & <b>semua</b>',
    });

    expect(hasil).not.toContain("<script>alert");
    expect(hasil).toContain(
      'content="&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;"',
    );
    expect(hasil).toContain(
      'content="Halo &quot;dunia&quot; &amp; &lt;b&gt;semua&lt;/b&gt;"',
    );
  });

  it("tanpa logo → TANPA tag og:image (bukan tag kosong/URL mati)", () => {
    const hasil = suntikOg(HTML, { ...data, logoUrl: null });

    expect(hasil).not.toContain("og:image");
    expect(hasil).toContain("og:title");
  });

  it("deskripsi null → tanpa og:description (bukan string kosong)", () => {
    const hasil = suntikOg(HTML, { ...data, deskripsi: null });

    expect(hasil).not.toContain("og:description");
  });

  it("data null (slug salah/katalog mati) → HTML TIDAK diubah", () => {
    expect(suntikOg(HTML, null)).toBe(HTML);
  });

  it("og: prev yang sudah ada diganti, tidak menumpuk", () => {
    const lama =
      '<html><head><meta property="og:title" content="Lama"></head><body></body></html>';
    const hasil = suntikOg(lama, data);

    expect(hasil.match(/property="og:title"/g)).toHaveLength(1);
    expect(hasil).not.toContain('content="Lama"');
  });

  it("og:url memakai dasarUrl + /toko/ + slug (tanpa double slash)", () => {
    const hasil = suntikOg(HTML, { ...data, dasarUrl: "https://gerailo.app/" });

    expect(hasil).toContain(
      'content="https://gerailo.app/toko/toko-rena"',
    );
    expect(hasil).not.toContain("app//toko");
  });
});
