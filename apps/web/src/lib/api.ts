import { snapTokenRequestSchema, type SnapTokenRequest } from "@gerailo/shared";

import { supabase } from "@/lib/supabase";
import { workerBaseUrl } from "@/lib/worker-url.js";

const workerUrl = workerBaseUrl;

export type FieldSource = "katalog" | "teks" | "kosong";
export type Confidence = "TINGGI" | "SEDANG" | "RENDAH";
export type MetodeBayar = "TRANSFER" | "COD" | "QRIS" | "LAINNYA";

export type Field<T> = {
  value: T | null;
  source: FieldSource;
};

export type Candidate = {
  product_id: string;
  nama: string;
  skor: number;
};

export type ItemEkstraksi = {
  product_id: string | null;
  nama_produk: Field<string>;
  qty: Field<number>;
  harga_satuan: Field<string>;
  candidates: Candidate[];
};

export type ExtractionWire = {
  sumber: "POLA" | "AI";
  confidence: Confidence;
  pelanggan: {
    nama: Field<string>;
    telepon: Field<string>;
    alamat: Field<string>;
  };
  items: ItemEkstraksi[];
  ongkir: Field<string>;
  dp: Field<string>;
  metode_bayar: Field<MetodeBayar>;
  total: string;
  flags: string[];
};

export type HasilEkstraksi = {
  extraction: ExtractionWire;
  logId?: string;
  tokens?: number;
  pesan?: string;
};

export type SnapTokenWire = {
  token: string;
  redirect_url: string;
  client_key: string;
  provider_order_id: string;
  amount: string;
  order_id: string;
  jenis: SnapTokenRequest["jenis"];
  environment: "sandbox" | "production";
};

export type ParserMetricsWire = {
  total: number;
  parser: number;
  ai: number;
  dikoreksi: number;
  hitRateParser: number;
  akurasiFinal: number;
  tokenAi: number;
  diambilPada: string;
  terbaru: Array<{
    sumber: "PARSER" | "AI";
    skor: string | number;
    token: number;
    model: string | null;
    dikoreksi: boolean;
    created_at: string;
  }>;
};

function sebagaiObjek(nilai: unknown): Record<string, unknown> | null {
  if (typeof nilai !== "object" || nilai === null || Array.isArray(nilai)) {
    return null;
  }

  return nilai as Record<string, unknown>;
}

function pesanError(kode: string): string {
  if (kode === "AUTH_REQUIRED" || kode === "AUTH_INVALID") {
    return "Sesi berakhir. Masuk lagi untuk memakai Smart Paste.";
  }

  if (kode === "INPUT_TIDAK_VALID") {
    return "Teks pesanan tidak valid. Periksa lagi.";
  }

  if (kode === "AI_NOT_CONFIGURED") {
    return "AI tidak aktif, lanjut manual.";
  }

  if (kode.startsWith("LLM")) {
    return "AI sedang tidak tersedia. Coba Baca pesanan dengan pola.";
  }

  return "Gagal membaca pesanan. Coba lagi sebentar.";
}

async function tokenWorker(): Promise<string> {
  const { data: sesi } = await supabase.auth.getSession();
  const token = sesi.session?.access_token;

  if (!token) {
    throw new Error("Sesi berakhir. Masuk lagi.");
  }

  return token;
}

function cekWorkerUrl(): void {
  // Build produksi/staging memakai path relatif (same-origin) — tidak perlu URL.
}

async function kirimKeWorker(
  jalur: string,
  teks: string,
): Promise<{ status: number; data: unknown }> {
  cekWorkerUrl();
  const token = await tokenWorker();
  const respons = await fetch(`${workerUrl}${jalur}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ teks }),
  });

  return { status: respons.status, data: await respons.json().catch(() => null) };
}

export async function ekstrakChat(teks: string, pakaiAi = false): Promise<HasilEkstraksi> {
  const { status, data } = await kirimKeWorker(
    pakaiAi ? "/api/smart-paste/ai" : "/api/smart-paste",
    teks,
  );
  const objek = sebagaiObjek(data);

  if (!responsBerhasil(status)) {
    if (status === 429 && objek?.parser) {
      return {
        extraction: objek.parser as ExtractionWire,
        pesan:
          typeof objek.pesan === "string"
            ? objek.pesan
            : "Kuota AI habis bulan ini.",
      };
    }

    throw new Error(
      pesanError(typeof objek?.error === "string" ? objek.error : "PARSER_GAGAL"),
    );
  }

  if (pakaiAi) {
    if (!objek?.extraction) {
      throw new Error("Respons AI tidak valid. Coba lagi.");
    }

    return {
      extraction: objek.extraction as ExtractionWire,
      logId: typeof objek.log_id === "string" ? objek.log_id : undefined,
      tokens: typeof objek.tokens === "number" ? objek.tokens : undefined,
    };
  }

  if (!objek) {
    throw new Error("Respons parser tidak valid. Coba lagi.");
  }

  return { extraction: objek as unknown as ExtractionWire };
}

export async function ambilMetrikParser(): Promise<ParserMetricsWire> {
  cekWorkerUrl();
  const token = await tokenWorker();
  const respons = await fetch(`${workerUrl}/api/admin/parser-metrics`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data: unknown = await respons.json().catch(() => null);

  if (!responsBerhasil(respons.status)) {
    const objek = sebagaiObjek(data);

    if (respons.status === 403) {
      throw new Error("Akses admin ditolak.");
    }

    throw new Error(
      pesanError(typeof objek?.error === "string" ? objek.error : "METRIK_GAGAL"),
    );
  }

  return data as ParserMetricsWire;
}

function pesanErrorMidtrans(kode: string): string {
  if (kode === "AUTH_REQUIRED" || kode === "AUTH_INVALID") {
    return "Sesi berakhir. Masuk lagi untuk membuat pembayaran.";
  }

  if (kode === "MIDTRANS_BELUM_DISET") {
    return "Pembayaran online belum aktif. Hubungi admin.";
  }

  if (kode === "INPUT_TIDAK_VALID") {
    return "Data pembayaran tidak valid. Periksa pesanan.";
  }

  if (kode.includes("TRANSISI")) {
    return "Status pesanan tidak memungkinkan pembayaran online.";
  }

  if (kode === "ORDER_SUDAH_LUNAS") {
    return "Pesanan sudah lunas.";
  }

  if (kode === "SNAP_GAGAL") {
    return "Midtrans sedang tidak tersedia. Coba lagi sebentar.";
  }

  return "Gagal membuat pembayaran online. Coba lagi.";
}

export async function ambilSnapToken(input: {
  orderId: string;
  jenis: SnapTokenRequest["jenis"];
}): Promise<SnapTokenWire> {
  cekWorkerUrl();
  const token = await tokenWorker();
  const validasi = snapTokenRequestSchema.parse({
    order_id: input.orderId,
    jenis: input.jenis,
  });
  const respons = await fetch(`${workerUrl}/api/payments/midtrans/token`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(validasi),
  });
  const data: unknown = await respons.json().catch(() => null);
  const objek = sebagaiObjek(data);

  if (!responsBerhasil(respons.status)) {
    throw new Error(
      pesanErrorMidtrans(typeof objek?.error === "string" ? objek.error : "TOKEN_GAGAL"),
    );
  }

  if (
    !objek
    || typeof objek.token !== "string"
    || typeof objek.redirect_url !== "string"
    || typeof objek.client_key !== "string"
    || typeof objek.provider_order_id !== "string"
    || typeof objek.amount !== "string"
    || typeof objek.order_id !== "string"
    || (objek.jenis !== "DP" && objek.jenis !== "PELUNASAN")
    || (objek.environment !== "sandbox" && objek.environment !== "production")
  ) {
    throw new Error("Respons pembayaran tidak valid. Coba lagi.");
  }

  return objek as unknown as SnapTokenWire;
}

function responsBerhasil(status: number): boolean {
  return status >= 200 && status < 300;
}
