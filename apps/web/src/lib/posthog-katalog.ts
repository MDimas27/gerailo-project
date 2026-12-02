// Events PostHog katalog (M9 Fase 1) — TANPA dependency posthog-js (ACC Q3②).
// Payload PERSIS skema SSoT §9.1: katalog_view{slug}, wa_click{slug, item_id}.
// Tanpa PII/user id/angka uang; distinct_id = UUID acak per panggilan; tanpa key
// = no-op (label jujur); fire-and-forget, TIDAK PERNAH melempar ke UI.
export type EventKatalog = "katalog_view" | "wa_click";

export type PropertiKatalog = {
  slug: string;
  item_id?: string;
};

export type KonfigPosthog = { key: string; host: string };

function bacaKonfig(): KonfigPosthog {
  const env = import.meta.env as unknown as Record<string, string | undefined>;

  return {
    key: env.VITE_POSTHOG_KEY ?? "",
    host: (env.VITE_POSTHOG_HOST ?? "https://us.i.posthog.com").replace(
      /\/+$/,
      "",
    ),
  };
}

export function kirimEventKatalog(
  event: EventKatalog,
  properti: PropertiKatalog,
  konfig: KonfigPosthog = bacaKonfig(),
): void {
  if (konfig.key.trim() === "") {
    return;
  }

  const payload = {
    api_key: konfig.key,
    event,
    distinct_id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    properties:
      event === "wa_click"
        ? { slug: properti.slug, item_id: properti.item_id }
        : { slug: properti.slug },
  };

  void fetch(`${konfig.host}/i/v0/e/`, {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => {
    // Fire-and-forget: kegagalan analytics tak boleh memengaruhi pembeli.
  });
}
