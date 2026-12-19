import type { Database } from "@gerailo/supabase/types";
import {
  parseRupiah,
  toRpcAmount,
  type JenisExport,
} from "@gerailo/shared";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { CatalogProduct } from "../services/parser/types.js";
import type { LaporanCsv } from "../routes/export.js";

export type WorkerEnv = {
  APP_ENV?: string;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  /** Binding aset statis (wrangler `assets`) — dipakai /toko/* untuk og:image. */
  ASSETS?: { fetch: (req: Request) => Promise<Response> };
  LLM_API_KEY?: string;
  LLM_BASE_URL?: string;
  LLM_MODEL?: string;
  ADMIN_EMAILS?: string;
  MIDTRANS_SERVER_KEY?: string;
  MIDTRANS_CLIENT_KEY?: string;
  MIDTRANS_SIGNATURE_SECRET_KEY?: string;
  MIDTRANS_PREVIOUS_SIGNATURE_SECRET_KEY?: string;
  MIDTRANS_ENVIRONMENT?: string;
};

export type SnapUser = {
  id: string;
  email?: string | null;
  token: string;
};

export type PaymentIntent = {
  providerOrderId: string;
  amount: bigint;
  orderId: string;
  jenis: "DP" | "PELUNASAN";
};

type Json =
  | string
  | number
  | boolean
  | null
  | Json[]
  | { [kunci: string]: Json };

export type ParserMetricRingkas = {
  sumber: "PARSER" | "AI";
  skor: string | number;
  token: number;
  model: string | null;
  dikoreksi: boolean;
  created_at: string;
};

export type ParserMetrics = {
  total: number;
  parser: number;
  ai: number;
  dikoreksi: number;
  hitRateParser: number;
  akurasiFinal: number;
  tokenAi: number;
  diambilPada: string;
  terbaru: ParserMetricRingkas[];
};

type Klien = SupabaseClient<Database>;

function envWajib(
  env: WorkerEnv,
  nama: "SUPABASE_URL" | "SUPABASE_ANON_KEY",
): string {
  const nilai = env[nama];

  if (!nilai) {
    throw new Error(`${nama}_BELUM_DISET`);
  }

  return nilai;
}

function klienDasar(env: WorkerEnv, token?: string): Klien {
  return createClient<Database>(
    envWajib(env, "SUPABASE_URL"),
    envWajib(env, "SUPABASE_ANON_KEY"),
    {
      global: token
        ? { headers: { Authorization: `Bearer ${token}` } }
        : undefined,
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}

export async function verifyJwt(
  env: WorkerEnv,
  token: string,
): Promise<{ id: string; email: string | null; token: string } | null> {
  const { data, error } = await klienDasar(env).auth.getUser(token);

  if (error || !data.user) {
    return null;
  }

  return {
    id: data.user.id,
    email: data.user.email ?? null,
    token,
  };
}

export async function fetchKatalog(
  env: WorkerEnv,
  token: string,
): Promise<CatalogProduct[]> {
  const klien = klienDasar(env, token);
  const { data: produk, error } = await klien
    .from("products")
    .select("id,nama,harga_jual,aktif")
    .eq("aktif", true);

  if (error) {
    throw new Error(`KATALOG_GAGAL: ${error.message}`);
  }

  const daftar = produk ?? [];
  const petaAlias = new Map<string, string[]>();

  if (daftar.length > 0) {
    const { data: alias, error: aliasError } = await klien
      .from("product_aliases")
      .select("product_id,alias")
      .in(
        "product_id",
        daftar.map((satu) => satu.id),
      );

    if (aliasError) {
      throw new Error(`ALIAS_GAGAL: ${aliasError.message}`);
    }

    for (const satu of alias ?? []) {
      const saat = petaAlias.get(satu.product_id) ?? [];
      saat.push(satu.alias);
      petaAlias.set(satu.product_id, saat);
    }
  }

  return daftar.map((satu): CatalogProduct => ({
    id: satu.id,
    nama: satu.nama,
    aliases: petaAlias.get(satu.id) ?? [],
    harga_jual: parseRupiah(String(satu.harga_jual)),
    aktif: satu.aktif,
  }));
}

export async function logExtraction(
  env: WorkerEnv,
  token: string,
  skor: number,
  teks: string,
): Promise<void> {
  const { error } = await klienDasar(env, token).rpc(
    "log_parser_extraction",
    { p_skor: skor, p_teks_asli: teks },
  );

  if (error) {
    throw new Error(`LOG_GAGAL: ${error.message}`);
  }
}

export async function claimAiQuota(
  env: WorkerEnv,
  token: string,
  input: {
    model: string;
    tokens: number;
    skor: number;
    teks: string;
  },
): Promise<string> {
  const { data, error } = await klienDasar(env, token).rpc("claim_ai_quota", {
    p_model: input.model,
    p_tokens: input.tokens,
    p_skor: input.skor,
    p_teks_asli: input.teks,
  });

  if (error) {
    if (error.message.includes("AI_QUOTA_EXCEEDED")) {
      throw new Error("AI_QUOTA_EXCEEDED");
    }

    throw new Error(`KUOTA_GAGAL: ${error.message}`);
  }

  return String(data);
}

export function isAdminEmail(env: WorkerEnv, email: string | null): boolean {
  if (!email) {
    return false;
  }

  const daftar = (env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((satu) => satu.trim().toLowerCase())
    .filter(Boolean);

  return daftar.includes(email.toLowerCase());
}

export async function fetchParserMetrics(
  env: WorkerEnv,
  token: string,
): Promise<ParserMetrics> {
  const { data, error } = await klienDasar(env, token)
    .from("ai_usage_logs")
    .select("sumber,skor,token,model,dikoreksi,created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    throw new Error(`METRIK_GAGAL: ${error.message}`);
  }

  const logs = (data ?? []) as unknown as ParserMetricRingkas[];
  const parser = logs.filter((satu) => satu.sumber === "PARSER").length;
  const ai = logs.filter((satu) => satu.sumber === "AI").length;
  const dikoreksi = logs.filter((satu) => satu.dikoreksi).length;
  const total = logs.length;

  return {
    total,
    parser,
    ai,
    dikoreksi,
    hitRateParser: total === 0 ? 0 : parser / total,
    akurasiFinal: total === 0 ? 0 : (total - dikoreksi) / total,
    tokenAi: logs.reduce((jumlah, satu) => jumlah + (satu.token ?? 0), 0),
    diambilPada: new Date().toISOString(),
    terbaru: logs.slice(0, 20),
  };
}

function klienServiceRole(env: WorkerEnv): Klien {
  const kunci = env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!kunci) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY_BELUM_DISET");
  }

  return createClient<Database>(envWajib(env, "SUPABASE_URL"), kunci, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function createPaymentIntent(
  env: WorkerEnv,
  pengguna: SnapUser,
  input: { orderId: string; jenis: "DP" | "PELUNASAN" },
): Promise<PaymentIntent> {
  const { data, error } = await klienDasar(env, pengguna.token).rpc(
    "create_payment_intent",
    {
      p_order_id: input.orderId,
      p_jenis: input.jenis,
      p_expiry_minutes: 30,
    },
  );

  if (error || !data) {
    throw new Error(`INTENT_GAGAL: ${error?.message ?? "RESPON_KOSONG"}`);
  }

  const objek = data as unknown as Record<string, unknown>;

  if (
    typeof objek.provider_order_id !== "string"
    || typeof objek.amount !== "string"
    || typeof objek.order_id !== "string"
    || typeof objek.jenis !== "string"
  ) {
    throw new Error("INTENT_RESPON_TIDAK_VALID");
  }

  return {
    providerOrderId: objek.provider_order_id,
    amount: parseRupiah(objek.amount),
    orderId: objek.order_id,
    jenis: objek.jenis === "DP" ? "DP" : "PELUNASAN",
  };
}

export async function logPaymentEvent(
  env: WorkerEnv,
  input: {
    eventId: string;
    payload: Json;
    signatureStatus: "UNVERIFIED" | "VERIFIED" | "INVALID";
  },
): Promise<void> {
  const { error } = await klienServiceRole(env).rpc("log_payment_event", {
    p_provider: "MIDTRANS",
    p_event_id: input.eventId,
    p_payload: input.payload,
    p_signature_status: input.signatureStatus,
  });

  if (error) {
    throw new Error(`LOG_EVENT_GAGAL: ${error.message}`);
  }
}

export async function markPaymentEventVerified(
  env: WorkerEnv,
  input: { eventId: string; signatureStatus: "VERIFIED" | "INVALID" },
): Promise<void> {
  const { error } = await klienServiceRole(env).rpc(
    "mark_payment_event_verified",
    {
      p_event_id: input.eventId,
      p_signature_status: input.signatureStatus,
    },
  );

  if (error) {
    throw new Error(`MARK_VERIFIED_GAGAL: ${error.message}`);
  }
}

export async function applyPaymentEvent(
  env: WorkerEnv,
  input: {
    eventId: string;
    providerOrderId: string;
    grossAmount: bigint;
    transactionStatus: string;
    statusCode: string;
    fraudStatus?: string | null;
  },
): Promise<string> {
  const { data, error } = await klienServiceRole(env).rpc("apply_payment_event", {
    p_event_id: input.eventId,
    p_provider_order_id: input.providerOrderId,
    p_gross_amount: toRpcAmount(input.grossAmount) as unknown as number,
    p_transaction_status: input.transactionStatus,
    p_status_code: input.statusCode,
    p_fraud_status: input.fraudStatus ?? undefined,
  });

  if (error || typeof data !== "string") {
    throw new Error(`APPLY_GAGAL: ${error?.message ?? "RESPON_KOSONG"}`);
  }

  return data;
}

function bulanBerikut(bulan: string): string {
  const [tahun = 0, bulanAngka = 0] = bulan.split("-").map(Number);
  const berikut = bulanAngka === 12
    ? `${tahun + 1}-01`
    : `${tahun}-${String(bulanAngka + 1).padStart(2, "0")}`;
  return berikut;
}

type KonfigView = {
  view: string;
  kolom: string[];
  order: string;
  bulanKolom: string | null;
};

const KONFIG_EXPORT: Record<Exclude<JenisExport, "persediaan">, KonfigView> = {
  "rekap-harian": {
    view: "v_rekap_harian",
    kolom: ["tanggal", "pendapatan", "hpp", "laba_kotor", "kas_masuk", "piutang", "uang_muka", "beban"],
    order: "tanggal",
    bulanKolom: "tanggal",
  },
  pnl: {
    view: "v_pnl_bulan",
    kolom: ["bulan", "pendapatan", "hpp", "beban", "laba_kotor"],
    order: "bulan",
    bulanKolom: "bulan",
  },
  "arus-kas": {
    view: "v_arus_kas",
    kolom: ["tanggal", "akun_kode", "akun_nama", "masuk", "keluar"],
    order: "tanggal",
    bulanKolom: "tanggal",
  },
  "piutang-ump": {
    view: "v_piutang_ump",
    kolom: ["nomor", "status", "customer_nama", "customer_telepon", "total", "piutang", "uang_muka", "created_at"],
    order: "created_at",
    bulanKolom: null,
  },
};

export async function fetchPublicOrder(
  env: WorkerEnv,
  token: string,
): Promise<Record<string, unknown> | null> {
  // Halaman pembeli publik (M8): dipanggil TANPA JWT buyer — klien anon;
  // baca data hanya via RPC SECURITY DEFINER `get_public_order` (RLS bypass
  // terkontrol di dalam RPC, masking PII diuji pgTAP 0017).
  const klien = klienDasar(env);
  const { data, error } = await klien.rpc("get_public_order", {
    p_token: token,
  });

  if (error) {
    throw new Error(`PUBLIC_ORDER_GAGAL: ${error.message}`);
  }

  return (data ?? null) as Record<string, unknown> | null;
}

export async function fetchPublicWorkOrder(
  env: WorkerEnv,
  token: string,
): Promise<Record<string, unknown> | null> {
  // Halaman pelacakan publik Work Order (Fase 7): klien anon + RPC SECURITY
  // DEFINER `get_public_work_order` (masking PII diuji pgTAP 0037). Token
  // tidak di-log; hasil null = 404 paritas.
  const klien = klienDasar(env);
  const { data, error } = await klien.rpc("get_public_work_order", {
    p_token: token,
  });

  if (error) {
    throw new Error(`PUBLIC_WORK_ORDER_GAGAL: ${error.message}`);
  }

  return (data ?? null) as Record<string, unknown> | null;
}

export async function signWorkPhoto(
  env: WorkerEnv,
  storagePath: string,
): Promise<string | null> {
  // Bucket privat `work-order-photos`: signed URL TTL 600 dtk via service_role
  // (hanya di Worker; path mentah tidak pernah diteruskan ke browser).
  const { data, error } = await klienServiceRole(env)
    .storage.from("work-order-photos")
    .createSignedUrl(storagePath, 10 * 60);

  if (error || !data?.signedUrl) {
    return null;
  }

  return data.signedUrl;
}

export async function laporPembayaranBuyer(
  env: WorkerEnv,
  token: string,
  jumlah: bigint,
  catatan: string,
): Promise<Record<string, unknown>> {
  // M8 P1: tulis publik satu-satunya — insert payment_reports (DILAPORKAN)
  // via klien anon; TIDAK PERNAH menyentuh payments/jurnal/orders.status.
  const klien = klienDasar(env);
  const { data, error } = await klien.rpc("add_payment_report", {
    p_token: token,
    // argumen RPC BIGINT = string runtime, cast tipe sesuai konvensi (#36).
    p_jumlah: jumlah.toString() as unknown as number,
    p_catatan: catatan,
  });

  if (error || !data) {
    throw new Error(
      `LAPOR_GAGAL: ${error?.code ?? "RESPON_KOSONG"} ${error?.message ?? ""}`,
    );
  }

  return data as unknown as Record<string, unknown>;
}

// QRIS seller (E1): baca path via RPC anon (aktif saja) lalu tandatangani
// signed URL 10 menit dengan service_role (hanya di Worker). Nonaktif/hapus/
// token salah → null → route menjawab 404 (tidak bisa diakses publik).
export async function ambilQrisPublik(
  env: WorkerEnv,
  token: string,
): Promise<{ url: string } | null> {
  const { data, error } = await klienDasar(env).rpc("get_public_qris", {
    p_token: token,
  });

  if (error) {
    throw new Error(`PUBLIC_QRIS_GAGAL: ${error.message}`);
  }

  const baris = (data ?? []) as unknown as Array<{ image_path: string | null }>;
  const path = baris[0]?.image_path ?? null;

  if (!path) {
    return null;
  }

  const { data: signed, error: signError } = await klienServiceRole(env)
    .storage.from("qris-seller")
    .createSignedUrl(path, 10 * 60);

  if (signError || !signed?.signedUrl) {
    return null;
  }

  return { url: signed.signedUrl };
}

// Katalog publik (M9 Fase 1): baca {toko, produk[]} via RPC anon — paritas
// penuh dengan browser (grant EXECUTE anon; tabel tetap REVOKE). Slug salah/
// katalog mati → RPC NULL → route menjawab 404 (tanpa bocor eksistensi).
export async function ambilKatalogPublik(
  env: WorkerEnv,
  slug: string,
): Promise<Record<string, unknown> | null> {
  const { data, error } = await klienDasar(env).rpc("get_public_catalog", {
    p_slug: slug,
  });

  if (error) {
    throw new Error(`PUBLIC_KATALOG_GAGAL: ${error.message}`);
  }

  return (data ?? null) as Record<string, unknown> | null;
}

export async function fetchExportReport(
  env: WorkerEnv,
  token: string,
  jenis: JenisExport,
  bulan: string | null,
): Promise<LaporanCsv> {
  const klien = klienDasar(env, token);

  if (jenis === "persediaan") {
    const [saldoRes, produkRes] = await Promise.all([
      klien.from("v_stock_balance").select("product_id,saldo"),
      klien.from("products").select("id,nama,hpp_rata_rata").order("nama"),
    ]);

    if (saldoRes.error) {
      throw new Error(`EXPORT_GAGAL: ${saldoRes.error.message}`);
    }

    if (produkRes.error) {
      throw new Error(`EXPORT_GAGAL: ${produkRes.error.message}`);
    }

    const saldo = new Map(
      ((saldoRes.data ?? []) as { product_id: string; saldo: string | number }[]).map(
        (row) => [row.product_id, parseRupiah(String(row.saldo ?? "0"))],
      ),
    );

    const kolom = ["produk", "saldo", "hpp", "nilai", "unit_tanpa_harga"];
    const baris = ((produkRes.data ?? []) as { id: string; nama: string; hpp_rata_rata: string | number }[]).map(
      (produk) => {
        const hpp = parseRupiah(String(produk.hpp_rata_rata ?? "0"));
        const saldoProduk = saldo.get(produk.id) ?? 0n;
        const nilai = saldoProduk > 0n && hpp > 0n ? saldoProduk * hpp : null;
        const unit = saldoProduk > 0n && hpp <= 0n ? 1 : 0;
        return [produk.nama, saldoProduk, hpp, nilai, unit] as LaporanCsv["baris"][number];
      },
    );

    return { kolom, baris };
  }

  const konfig = KONFIG_EXPORT[jenis];
  const relasi = konfig.view as Parameters<typeof klien.from>[0];
  let permintaan = klien.from(relasi).select(konfig.kolom.join(","));

  if (konfig.bulanKolom && bulan) {
    permintaan = permintaan
      .gte(konfig.bulanKolom, `${bulan}-01`)
      .lt(konfig.bulanKolom, `${bulanBerikut(bulan)}-01`);
  }

  const { data, error } = await permintaan.order(konfig.order, { ascending: true });

  if (error) {
    throw new Error(`EXPORT_GAGAL: ${error.message}`);
  }

  const baris = ((data ?? []) as unknown as Record<string, unknown>[]).map((row) =>
    konfig.kolom.map(
      (kolom) => (row[kolom] ?? null) as string | null,
    ),
  );

  return { kolom: konfig.kolom, baris };
}
