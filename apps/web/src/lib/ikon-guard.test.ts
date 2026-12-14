// M1 G5 — detektor guard ikon/escape (pola LESSONS #122/#123; ruling #11 Lucide).
import { describe, expect, it } from "vitest";
import { cariPelanggaran } from "./ikon-guard";

describe("ikon-guard — G5 detektor", () => {
  it("menandai material-symbols-outlined", () => {
    const hit = cariPelanggaran('<span className="material-symbols-outlined">home</span>');
    expect(hit.map((h) => h.jenis)).toContain("material-symbols");
  });

  it("menandai escape \\u00b7 literal di teks", () => {
    const hit = cariPelanggaran("<p>Buka \\u00b7 Respon</p>");
    expect(hit.map((h) => h.jenis)).toContain("escape-u00b7");
  });

  it("menandai kelas font-awesome fa-*", () => {
    const hit = cariPelanggaran('<i className="fa-solid fa-house" />');
    expect(hit.map((h) => h.jenis)).toContain("font-awesome");
  });

  it("menandai penugasan .textContent =", () => {
    const hit = cariPelanggaran('toastRef.current.textContent = "hai";');
    expect(hit.map((h) => h.jenis)).toContain("textContent-assign");
  });

  it("kode bersih tidak ditandai", () => {
    const hit = cariPelanggaran('<Link data-icon="mail"><Mail /></Link>');
    expect(hit).toEqual([]);
  });
});
