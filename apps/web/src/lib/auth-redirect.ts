import { completeUrl as completeUrlShared, skipUrl as skipUrlShared } from "@gerailo/shared";

// M1 Extended E7 — tujuan redirect setelah sesi/verifikasi OTP (ACC C5):
//  - onboarding_selesai=true → "/"
//  - belum punya usaha → "/onboarding-cepat"
//  - belum selesai + onboarding_step 0 → "/onboarding-cepat"
//  - belum selesai + onboarding_step 1/2 (legacy) → "/onboarding" (wizard lama)
export type TujuanSetelahMasuk = "/" | "/onboarding" | "/onboarding-cepat";

export function tujuanSetelahMasuk(status: {
  punyaUsaha: boolean;
  onboardingSelesai: boolean;
  onboardingStep?: number;
}): TujuanSetelahMasuk {
  if (!status.punyaUsaha) return "/onboarding-cepat";
  if (status.onboardingSelesai) return "/";
  const step = status.onboardingStep ?? 0;
  if (step >= 1) return "/onboarding";
  return "/onboarding-cepat";
}

// Re-export helper rute dari shared (E5) agar konsumen web satu pintu.
export function skipUrl(): string {
  return skipUrlShared();
}

export function completeUrl(): string {
  return completeUrlShared();
}
