// Helper bukti transaksi 0028 — satu-satunya tempat konstanta + path bukti.
// Kontrak: plans/W4-0028-BUKTI.md (ACC GATE PREP Q1–Q5 + GATE PLAN N1–N3) +
// migrasi 0028 (bucket `bukti-transaksi` 1 MB jpeg/png/webp; CHECK
// bukti_path_pemilik = {business_id}/{entry_id}; RLS owner).
// N1: nama file = UUID — nama asli dari user TIDAK pernah tersimpan
// (nama file struk sering memuat teks PII).
// money.ts TIDAK disentuh (#99-3); helper ini tidak menyentuh uang.

/** Batas ukuran file bukti — HARUS sama dengan config bucket (Q3b). */
export const MAKS_BUKTI = 1_048_576;

/** Tipe file yang diizinkan bucket bukti-transaksi (urutan = migrasi 0028). */
export const MIME_BUKTI = ["image/jpeg", "image/png", "image/webp"] as const;

export type BuktiMime = (typeof MIME_BUKTI)[number];

/** Pesan galat eksak untuk UI (jujur, tanpa karangan teknis). */
export const PESAN_UKURAN_BUKTI = "Maksimal 1 MB";
export const PESAN_FORMAT_BUKTI = "Format harus JPG, PNG, atau WEBP";

export type HasilValidasiBukti = { ok: boolean; alasan: string | null };

/**
 * Lapisan kedua (bucket sudah menegakkan di config — Q3b): validasi ukuran +
 * tipe SEBELUM file dikirim, supaya pesan galat muncul tanpa upload gagal.
 */
export function validasiFileBukti(ukuran: number, mime: string | null): HasilValidasiBukti {
  if (!Number.isFinite(ukuran) || ukuran <= 0 || ukuran > MAKS_BUKTI) {
    return { ok: false, alasan: PESAN_UKURAN_BUKTI };
  }
  if (
    mime === null ||
    !MIME_BUKTI.includes(mime as BuktiMime)
  ) {
    return { ok: false, alasan: PESAN_FORMAT_BUKTI };
  }
  return { ok: true, alasan: null };
}

/** Ekstensi file dari mime yang sudah divalidasi; tipe asing → throws. */
export function ekstensiDariMime(mime: string): "jpg" | "png" | "webp" {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      throw new Error(PESAN_FORMAT_BUKTI);
  }
}

/**
 * N1: path object di bucket `bukti-transaksi` =
 * `{business_id}/{entry_id}/{uuid}.{ext}` — nama asli dari user TIDAK pernah
 * masuk path. Split-part 1 = business_id dan 2 = entry_id = CHECK DB
 * `bukti_path_pemilik`.
 */
export function pathBukti(
  businessId: string,
  entryId: string,
  mime: string,
  buatUuid: () => string = () => crypto.randomUUID(),
): string {
  return `${businessId}/${entryId}/${buatUuid()}.${ekstensiDariMime(mime)}`;
}
