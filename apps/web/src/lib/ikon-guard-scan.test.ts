// M1 G6 — pemindaian guard ikon/escape ke SEMUA routes + components (kecuali test).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { cariPelanggaran } from "./ikon-guard";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");

function daftarTsx(dir: string): string[] {
  const hasil: string[] = [];
  for (const nama of readdirSync(dir)) {
    const penuh = resolve(dir, nama);
    if (statSync(penuh).isDirectory()) {
      hasil.push(...daftarTsx(penuh));
    } else if (nama.endsWith(".tsx") && !nama.includes(".test.")) {
      hasil.push(penuh);
    }
  }
  return hasil;
}

describe("ikon-guard — G6 scan semua routes + components", () => {
  it("0 pelanggaran material-symbols / escape \\u00b7 / fa-* / .textContent =", () => {
    const files = [...daftarTsx(resolve(root, "routes")), ...daftarTsx(resolve(root, "components"))];
    expect(files.length).toBeGreaterThan(10);
    const laporan: string[] = [];
    for (const f of files) {
      const hit = cariPelanggaran(readFileSync(f, "utf8"));
      if (hit.length > 0) {
        laporan.push(`${f.replace(root, "")}: ${hit.map((h) => h.jenis).join(",")}`);
      }
    }
    expect(laporan, laporan.join("\n")).toEqual([]);
  });
});
