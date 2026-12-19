// Route publik Work Order (Fase 7): GET /api/public/work-order/:token —
// tanpa JWT, rate limit 30/menit (ip+token), no-store, 404 paritas.
// Foto bukti ditandatangani via service_role (TTL 600 dtk) lalu storage_path
// mentah DIBUANG dari respons; token tidak pernah di-log penuh.
// Kontrak: plans/W4-WORK-ORDER.md §2.7 + rules/00 §13.
import { Hono, type Context } from "hono";

export type WorkOrderPayload = Record<string, unknown>;

export type PublicWorkOrderDeps = {
  fetchWorkOrder: (token: string) => Promise<WorkOrderPayload | null>;
  signPhoto: (storagePath: string) => Promise<string | null>;
  ratelimit: (kunci: string) => Promise<boolean>;
};

const PATTERN_TOKEN = /^wrk_[0-9a-f]{32}$/;

async function fotoTerlindung(deps: PublicWorkOrderDeps, mentah: unknown): Promise<WorkOrderPayload[]> {
  if (!Array.isArray(mentah)) {
    return [];
  }

  const hasil: WorkOrderPayload[] = [];
  for (const item of mentah) {
    if (!item || typeof item !== "object") continue;
    const foto = item as Record<string, unknown>;
    const path = typeof foto.storage_path === "string" ? foto.storage_path : "";
    const url = path ? await deps.signPhoto(path) : null;
    hasil.push({
      type: foto.type ?? null,
      caption: foto.caption ?? null,
      uploaded_at: foto.uploaded_at ?? null,
      url,
    });
  }
  return hasil;
}

export function publicWorkOrderHandler(deps: PublicWorkOrderDeps) {
  return async (c: Context) => {
    const token = c.req.param("token") ?? "";

    if (!PATTERN_TOKEN.test(token)) {
      return c.json({ error: "WORK_ORDER_TIDAK_DITEMUKAN" }, 404);
    }

    const ip = c.req.header("CF-Connecting-IP") ?? "tanpa-ip";
    const boleh = await deps.ratelimit(`${ip}:${token}`);
    if (!boleh) {
      return c.json({ error: "TERLALU_SERING" }, 429);
    }

    const wo = await deps.fetchWorkOrder(token);
    if (!wo) {
      return c.json({ error: "WORK_ORDER_TIDAK_DITEMUKAN" }, 404);
    }

    const photos = await fotoTerlindung(deps, wo.photos);
    const aman: WorkOrderPayload = { ...wo };
    delete aman.photos;

    return c.json({ ...aman, photos }, 200, { "Cache-Control": "no-store" });
  };
}

export function createPublicWorkOrderRoute(deps: PublicWorkOrderDeps) {
  const rute = new Hono();
  rute.get("/public/work-order/:token", publicWorkOrderHandler(deps));
  return rute;
}
