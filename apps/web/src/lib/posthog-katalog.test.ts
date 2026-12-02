// Golden test events PostHog katalog (M9 Fase 1) — TANPA dependency posthog-js
// (ACC Q3②): fetch fire-and-forget, payload PERSIS skema Blueprint §9.1:
// katalog_view{slug}, wa_click{slug, item_id}; tanpa PII/user id/angka uang;
// tanpa key = no-op; tak pernah throw.
import { describe, expect, it, vi } from "vitest";

import { kirimEventKatalog } from "./posthog-katalog.js";

const KONFIG = { key: "phc_uji", host: "https://us.i.posthog.com" };

function tangkapFetch() {
  const fetchMock = vi.fn<
    (url: string, init?: RequestInit) => Promise<Response>
  >(async () => new Response("{}", { status: 200 }));
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

describe("kirimEventKatalog", () => {
  it("tanpa key → fetch TIDAK dipanggil (no-op jujur)", () => {
    const fetchMock = tangkapFetch();

    kirimEventKatalog(
      "katalog_view",
      { slug: "toko-rena" },
      { key: "", host: KONFIG.host },
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("katalog_view → payload persis {api_key, event, distinct_id, properties{slug}}", async () => {
    const fetchMock = tangkapFetch();

    kirimEventKatalog("katalog_view", { slug: "toko-rena" }, KONFIG);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]! as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://us.i.posthog.com/i/v0/e/");
    expect(init.method).toBe("POST");

    const badan = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(Object.keys(badan).sort()).toEqual(
      ["api_key", "distinct_id", "event", "properties"].sort(),
    );
    expect(badan.api_key).toBe("phc_uji");
    expect(badan.event).toBe("katalog_view");
    expect(badan.properties).toEqual({ slug: "toko-rena" });
    expect(typeof badan.distinct_id).toBe("string");
    expect(String(badan.distinct_id)).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
  });

  it("wa_click → properties {slug, item_id} persis (tanpa field lain)", async () => {
    const fetchMock = tangkapFetch();

    kirimEventKatalog(
      "wa_click",
      { slug: "toko-rena", item_id: "p1" },
      KONFIG,
    );

    const badan = JSON.parse(
      String((fetchMock.mock.calls[0]![1] as RequestInit | undefined)?.body),
    ) as Record<string, unknown>;
    expect(badan.event).toBe("wa_click");
    expect(badan.properties).toEqual({ slug: "toko-rena", item_id: "p1" });
  });

  it("distinct_id acak per panggilan (bukan identitas tetap)", () => {
    const fetchMock = tangkapFetch();

    kirimEventKatalog("katalog_view", { slug: "a" }, KONFIG);
    kirimEventKatalog("katalog_view", { slug: "a" }, KONFIG);

    const id1 = (
      JSON.parse(
        String((fetchMock.mock.calls[0]![1] as RequestInit | undefined)?.body),
      ) as {
        distinct_id: string;
      }
    ).distinct_id;
    const id2 = (
      JSON.parse(
        String((fetchMock.mock.calls[1]![1] as RequestInit | undefined)?.body),
      ) as {
        distinct_id: string;
      }
    ).distinct_id;
    expect(id1).not.toBe(id2);
  });

  it("fetch gagal tidak melempar (fire-and-forget)", async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new Error("jaringan putus");
    }) as unknown as typeof fetch;

    expect(() =>
      kirimEventKatalog("katalog_view", { slug: "a" }, KONFIG),
    ).not.toThrow();
  });
});
