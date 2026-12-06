// Consent PDP (Task ③ W4-LAUNCH-GATE; ACC founder 6 Des).
// Tanpa migrasi: timestamp disimpan ke auth user_metadata via updateUser
// (kolom businesses.pdpr_consent_at tidak ter-grant update — 0002; temuan
// skema = backlog 1 baris, Track B). Timestamp saja — tanpa PII tambahan.
export const TEKS_CONSENT =
  "Wajib menyetujui Kebijakan Privasi & Syarat Layanan.";

export function butuhPersetujuan(setuju: boolean): boolean {
  return !setuju;
}

export function timestampSekarang(): string {
  return new Date().toISOString();
}
