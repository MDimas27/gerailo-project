import { describe, expect, it } from "vitest";

import { naikQty, turunQty } from "./qty-stepper";

// Fixture: form konfirmasi Smart Paste (UI-UX §4 Paste — qty hasil parse
// wajib bisa dikoreksi seller) + aturan qty 0 = item tidak valid
// (`qtyAman` di paste-confirm.tsx). Tombol − tidak boleh menghasilkan 0/negatif.
describe("qty-stepper", () => {
  it("#12 naik dari '2' → '3' (state form tetap string)", () => {
    expect(naikQty("2")).toBe("3");
  });

  it("#13 turun '3' → '2'; turun '1' → tetap '1'", () => {
    expect(turunQty("3")).toBe("2");
    expect(turunQty("1")).toBe("1");
  });

  it("#14 naik dari kosong → '1'", () => {
    expect(naikQty("")).toBe("1");
    expect(turunQty("")).toBe("1");
  });
});
