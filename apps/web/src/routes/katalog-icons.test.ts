// Guard regresi G8i K1–K14 (temuan device Test 14 Des 2026):
// 1) `.material-symbols-outlined` TIDAK PERNAH dimuat fontnya (index.html tanpa link
//    Google Fonts) → ikon dirender sebagai teks literal raksasa yang menumpuk.
//    Ruling proyek: "ikon tetap Lucide" (LESSONS #11; Material Symbols = backlog G8g).
// 2) Escape `\u00b7` di dalam teks JSX dirender LITERAL (bukan "·") karena JSX text
//    bukan string JS.
// Test ini membaca sumber dan GAGAL bila pola terlarang kembali.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const sumber = readFileSync(resolve(here, "katalog-toko.tsx"), "utf8");

describe("katalog-toko.tsx — guard ikon & escape", () => {
  it("tidak memakai kelas material-symbols-outlined (font tidak dimuat → teks raksasa)", () => {
    const cocok = sumber.match(/material-symbols-outlined/g) ?? [];
    expect(cocok.length, "gunakan ikon Lucide, bukan Material Symbols (LESSONS #11)").toBe(0);
  });

  it("tidak memuat escape \\u00b7 literal di teks (harus karakter · langsung)", () => {
    const illegal = sumber.match(/\\u00b7/g) ?? [];
    expect(illegal.length, "JSX text merender \\u00b7 apa adanya — tulis karakter ·").toBe(0);
  });

  it("tidak memakai kelas font-awesome (fa-*) yang tidak terpasang", () => {
    const cocok = sumber.match(/\bfa-[a-z-]+/g) ?? [];
    expect(cocok.length).toBe(0);
  });

  // Temuan device 14 Des 2026: showToast memakai `toastRef.current.textContent = message`
  // sehingga ikon CheckCircle2 + span #toastMsg HANCUR setelah share pertama.
  // RED evidence: docs/evidence/g8i/device-diagnosis/interaksi/hasil-interaksi.json
  //   ("toast tampil setelah share" FAIL, teks tak berubah, ikon hilang).
  it("tidak menimpa textContent (menghancurkan ikon + #toastMsg toast)", () => {
    const cocok = sumber.match(/\.textContent\s*=/g) ?? [];
    expect(cocok.length, "pakai state React untuk toast, jangan manipulasi textContent").toBe(0);
  });
});
