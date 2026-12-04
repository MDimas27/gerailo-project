// Base URL Worker. Worker menyajikan app + /api di origin yang sama, jadi build
// produksi/staging memakai path relatif (""). Hanya Vite dev server (port 5173)
// yang butuh Worker terpisah (default 8787).
export function hitungWorkerBaseUrl(dev: boolean, envUrl?: string): string {
  if (!dev) {
    return "";
  }
  return (envUrl ?? "http://localhost:8787").replace(/\/$/, "");
}

export const workerBaseUrl = hitungWorkerBaseUrl(
  Boolean(import.meta.env.DEV),
  import.meta.env.VITE_WORKER_URL,
);
