import { Hono } from "hono";

import {
  applyPaymentEvent,
  claimAiQuota,
  createPaymentIntent,
  fetchKatalog,
  fetchParserMetrics,
  isAdminEmail,
  logExtraction,
  logPaymentEvent,
  markPaymentEventVerified,
  verifyJwt,
  type WorkerEnv,
} from "./lib/supabase.js";
import { createSnapToken, verifyMidtransSignature, type SnapEnvironment } from "./lib/midtrans.js";
import { parserMetricsHandler } from "./routes/admin.js";
import { exportHandler } from "./routes/export.js";
import { fetchExportReport, fetchPublicOrder, fetchPublicWorkOrder, laporPembayaranBuyer, ambilQrisPublik, ambilKatalogPublik, signWorkPhoto } from "./lib/supabase.js";
import {
  midtransWebhookHandler,
  snapTokenHandler,
} from "./routes/payments.js";
import {
  smartPasteAiHandler,
  smartPasteHandler,
} from "./routes/smart-paste.js";
import { paymentReportHandler, publicOrderHandler } from "./routes/public-order.js";
import { qrisHandler } from "./routes/qris.js";
import { publicWorkOrderHandler } from "./routes/work-order.js";
import { katalogHandler } from "./routes/katalog.js";
import { katalogOgHandler } from "./routes/katalog-og.js";
import { createLlmCompleter, extractWithAi } from "./services/parser/llm.js";

/** Fallback in-memory (per isolate) bila binding Ratelimit Cloudflare tak tersedia. */
function ratelimitInMemory(
  batas: number,
  periodeMs: number,
): (kunci: string) => Promise<boolean> {
  const hitung = new Map<string, { n: number; reset: number }>();

  return async (kunci) => {
    const sekarang = Date.now();
    const entri = hitung.get(kunci);

    if (!entri || entri.reset <= sekarang) {
      hitung.set(kunci, { n: 1, reset: sekarang + periodeMs });
      return true;
    }

    entri.n += 1;

    return entri.n <= batas;
  };
}

type Env = { Bindings: WorkerEnv };

const app = new Hono<Env>();

app.get("/api/health", (c) => c.json({ status: "ok", service: "gerailo-worker" }));

app.get("/api/admin/parser-metrics", (c) =>
  parserMetricsHandler({
    verifyToken: (token) => verifyJwt(c.env, token),
    isAdmin: (pengguna) => isAdminEmail(c.env, pengguna.email),
    fetchMetrics: (pengguna) => fetchParserMetrics(c.env, pengguna.token),
  })(c as Parameters<ReturnType<typeof parserMetricsHandler>>[0]),
);

app.post("/api/smart-paste", (c) =>
  smartPasteHandler({
    verifyToken: (token) => verifyJwt(c.env, token),
    fetchKatalog: (pengguna) => fetchKatalog(c.env, pengguna.token),
    logExtraction: (pengguna, skor, teks) =>
      logExtraction(c.env, pengguna.token, skor, teks),
  })(c as Parameters<ReturnType<typeof smartPasteHandler>>[0]),
);

app.post("/api/smart-paste/ai", (c) =>
  smartPasteAiHandler({
    verifyToken: (token) => verifyJwt(c.env, token),
    fetchKatalog: (pengguna) => fetchKatalog(c.env, pengguna.token),
    aiTersedia: Boolean(c.env.LLM_API_KEY?.trim() && c.env.LLM_BASE_URL?.trim()),
    extractWithAi: (pengguna, teks, katalog) =>
      extractWithAi(teks, katalog, {
        model: c.env.LLM_MODEL ?? "nvidia/nemotron-3-ultra-550b-a55b",
        complete: createLlmCompleter(c.env),
        claimQuota: (input) => claimAiQuota(c.env, pengguna.token, input),
      }),
  })(c as Parameters<ReturnType<typeof smartPasteAiHandler>>[0]),
);

function snapEnvironment(env: WorkerEnv): SnapEnvironment {
  return env.MIDTRANS_ENVIRONMENT?.trim().toLowerCase() === "production"
    ? "production"
    : "sandbox";
}

function paymentDeps(env: WorkerEnv) {
  return {
    verifyToken: (token: string) => verifyJwt(env, token),
    createIntent: (
      pengguna: Parameters<typeof createPaymentIntent>[1],
      input: Parameters<typeof createPaymentIntent>[2],
    ) => createPaymentIntent(env, pengguna, input),
    createSnapToken,
    serverKey: env.MIDTRANS_SERVER_KEY,
    clientKey: env.MIDTRANS_CLIENT_KEY,
    environment: snapEnvironment(env),
    verifySignature: (input: {
      orderId: string;
      statusCode: string;
      grossAmount: string;
      signatureKey: string;
    }) =>
      verifyMidtransSignature({
        ...input,
        signatureSecretKey: env.MIDTRANS_SIGNATURE_SECRET_KEY,
        previousSignatureSecretKey: env.MIDTRANS_PREVIOUS_SIGNATURE_SECRET_KEY,
      }),
    logEvent: (input: Parameters<typeof logPaymentEvent>[1]) =>
      logPaymentEvent(env, input),
    markVerified: (input: Parameters<typeof markPaymentEventVerified>[1]) =>
      markPaymentEventVerified(env, input),
    applyEvent: (input: Parameters<typeof applyPaymentEvent>[1]) =>
      applyPaymentEvent(env, input),
  };
}

app.post("/api/payments/midtrans/token", (c) =>
  snapTokenHandler(paymentDeps(c.env))(
    c as Parameters<ReturnType<typeof snapTokenHandler>>[0],
  ),
);

app.post("/api/webhooks/payments/midtrans", (c) =>
  midtransWebhookHandler(paymentDeps(c.env))(
    c as Parameters<ReturnType<typeof midtransWebhookHandler>>[0],
  ),
);

app.get("/api/public/order/:token", (c) =>
  publicOrderHandler({
    fetchOrder: (token) => fetchPublicOrder(c.env, token),
    // rules/00 §13: endpoint publik wajib rate limit — 30 permintaan per
    // IP+token per menit. Binding Ratelimit Cloudflare dijadwalkan pada
    // hardening; fallback in-memory per isolate tetap mengurangi paparan.
    ratelimit: ratelimitInMemory(30, 60_000),
    laporPembayaran: (token, jumlah, catatan) =>
      laporPembayaranBuyer(c.env, token, jumlah, catatan),
  })(
    c as Parameters<ReturnType<typeof publicOrderHandler>>[0],
  ),
);

app.post("/api/public/order/:token/payment-report", (c) =>
  paymentReportHandler({
    fetchOrder: (token) => fetchPublicOrder(c.env, token),
    ratelimit: ratelimitInMemory(5, 60_000),
    laporPembayaran: (token, jumlah, catatan) =>
      laporPembayaranBuyer(c.env, token, jumlah, catatan),
  })(
    c as Parameters<ReturnType<typeof paymentReportHandler>>[0],
  ),
);

// QRIS seller (E1): signed URL hanya bila QR aktif. 404 paritas untuk token
// salah/nonaktif/hapus. Tanpa cache; ratelimit sama dengan endpoint publik lain.
app.get("/api/public/order/:token/qris", (c) =>
  qrisHandler({
    ambilQris: (token) => ambilQrisPublik(c.env, token),
    ratelimit: ratelimitInMemory(30, 60_000),
  })(
    c as Parameters<ReturnType<typeof qrisHandler>>[0],
  ),
);

// Work Order publik (Fase 7): rate limit 30/menit (ip+token), no-store,
// 404 paritas, foto signed URL TTL 600 dtk (storage_path dibuang).
// Satu instance limiter per isolate (bukan dibuat ulang tiap request).
const ratelimitWorkOrderPublik = ratelimitInMemory(30, 60_000);

app.get("/api/public/work-order/:token", (c) =>
  publicWorkOrderHandler({
    fetchWorkOrder: (token) => fetchPublicWorkOrder(c.env, token),
    signPhoto: (path) => signWorkPhoto(c.env, path),
    ratelimit: ratelimitWorkOrderPublik,
  })(
    c as Parameters<ReturnType<typeof publicWorkOrderHandler>>[0],
  ),
);

// Katalog publik M9 Fase 1: 404 paritas slug salah/katalog mati, rate limit
// 30/menit (ip+slug), no-store (rules/00 §14 + API-CONTRACTS §F).
app.get("/api/public/catalog/:slug", (c) =>
  katalogHandler({
    ambilKatalog: (slug) => ambilKatalogPublik(c.env, slug),
    ratelimit: ratelimitInMemory(30, 60_000),
  })(c as Parameters<ReturnType<typeof katalogHandler>>[0]),
);

// og:image server-side /toko/:slug (run_worker_first di wrangler.jsonc):
// shell SPA + meta og per-toko; slug salah/katalog mati → shell 404 TANPA meta.
app.get("/toko/:slug", (c) => {
  const aset = c.env.ASSETS;

  if (!aset) {
    return c.text("NOT_FOUND", 404);
  }

  return katalogOgHandler({
    ambilKatalog: (slug) => ambilKatalogPublik(c.env, slug),
    ambilAset: (req) => aset.fetch(req),
    origin: new URL(c.req.url).origin,
    supabaseUrl: c.env.SUPABASE_URL,
  })(c as Parameters<ReturnType<typeof katalogOgHandler>>[0]);
});

app.get("/api/export/:jenis", (c) =>
  exportHandler({
    verifyToken: (token) => verifyJwt(c.env, token),
    fetchReport: (jenis, pengguna, bulan) =>
      fetchExportReport(c.env, pengguna.token, jenis, bulan),
  })(c as Parameters<ReturnType<typeof exportHandler>>[0]),
);

export default app;
