// Golden test Task ⑧ Sentry (W4-LAUNCH-GATE; ACC dependency @sentry/*).
// initSentry: no-op bila DSN kosong (stop condition a); menerima "pasang" sebagai
// parameter agar unit test tidak benar-benar memanggil SDK.
import { describe, expect, it } from "vitest";
import { initSentry } from "./sentry-init.js";

describe("sentry-init", () => {
  it("S1: DSN kosong → tidak memasang apa pun (no-op jujur)", () => {
    const panggilan: string[] = [];
    expect(initSentry(undefined, (d) => panggilan.push(d))).toBe(false);
    expect(initSentry("", (d) => panggilan.push(d))).toBe(false);
    expect(panggilan.length).toBe(0);
  });

  it("S2: DSN ada → dipasang sekali, DSN diteruskan tanpa PII tambahan", () => {
    const panggilan: string[] = [];
    const dsn = "https://kunci-contoh@o123456.ingest.us.sentry.io/1234567";
    expect(initSentry(dsn, (d) => panggilan.push(d))).toBe(true);
    expect(panggilan).toEqual([dsn]);
  });

  it("S3: hasil init tidak menyebut data pengguna (tanpa PII)", () => {
    const panggilan: string[] = [];
    initSentry("https://kunci-contoh@o123456.ingest.us.sentry.io/1234567", (d) =>
      panggilan.push(d),
    );
    expect(panggilan.every((d) => !d.includes("@"))).toBe(false); // DSN boleh
    expect(panggilan.join(" ").toLowerCase()).not.toContain("email");
    expect(panggilan.join(" ").toLowerCase()).not.toContain("telepon");
  });
});
