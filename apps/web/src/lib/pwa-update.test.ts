import { describe, expect, it } from "vitest";

import {
  catatReloadSekali,
  KUNCI_RELOAD_SEKALI,
  perluToastSetelahControllerChange,
} from "./pwa-update.js";

function storagePalsu(awal?: string): Storage {
  const isi = new Map<string, string>();
  if (awal !== undefined) {
    isi.set(KUNCI_RELOAD_SEKALI, awal);
  }

  return {
    get length() {
      return isi.size;
    },
    clear: () => isi.clear(),
    getItem: (kunci) => isi.get(kunci) ?? null,
    key: (indeks) => [...isi.keys()][indeks] ?? null,
    removeItem: (kunci) => {
      isi.delete(kunci);
    },
    setItem: (kunci, nilai) => {
      isi.set(kunci, nilai);
    },
  } as Storage;
}

describe("pembaruan PWA — guard (ACC 3 Des Opsi A)", () => {
  it("controllerchange saat instalasi pertama → TIDAK tampilkan toast", () => {
    expect(perluToastSetelahControllerChange(false)).toBe(false);
  });

  it("controllerchange saat halaman sudah pernah dikontrol SW → toast", () => {
    expect(perluToastSetelahControllerChange(true)).toBe(true);
  });

  it("reload-sekali: percobaan pertama boleh, kedua ditolak (anti-loop)", () => {
    const storage = storagePalsu();
    expect(catatReloadSekali(storage)).toBe(true);
    expect(storage.getItem(KUNCI_RELOAD_SEKALI)).toBe("1");
    expect(catatReloadSekali(storage)).toBe(false);
  });

  it("reload-sekali: penanda lama di sesi → ditolak", () => {
    expect(catatReloadSekali(storagePalsu("1"))).toBe(false);
  });

  it("storage ditolak → izinkan sekali (tidak memblokir pemulihan)", () => {
    const rusak = {
      getItem: () => {
        throw new Error("ditolak");
      },
      setItem: () => {
        throw new Error("ditolak");
      },
    } as unknown as Storage;

    expect(catatReloadSekali(rusak)).toBe(true);
  });
});
