// M1 G7 — absensi Google OAuth di seluruh berkas auth (ruling Q1: tombol Google TIDAK dibuat).
import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");

describe("auth — G7 absensi Google OAuth", () => {
  it("tidak ada signInWithOAuth / teks tombol Google di routes & components auth", () => {
    const files = [
      resolve(root, "routes/auth.tsx"),
      resolve(root, "routes/auth-verify.tsx"),
      ...readdirSync(resolve(root, "components/auth")).map((n) =>
        resolve(root, "components/auth", n),
      ),
    ];
    for (const f of files) {
      const isi = readFileSync(f, "utf8");
      expect(/signInWithOAuth/.test(isi), `${f}: signInWithOAuth`).toBe(false);
      expect(/Masuk dengan Akun Google|Daftar dengan Akun Google/.test(isi), `${f}: teks Google`).toBe(
        false,
      );
    }
  });
});
