// M1 Extended E5 — rute onboarding cepat (ACC C1/C5/C7):
// satu layar /onboarding-cepat; "Lewati dulu" → wizard lama /onboarding.
export const ONBOARDING_CEPAT_PATH = "/onboarding-cepat";
export const ONBOARDING_LEGACY_PATH = "/onboarding";
export const HOME_PATH = "/";

export function nextStepUrl(status: { onboardingSelesai: boolean }): string {
  return status.onboardingSelesai ? HOME_PATH : ONBOARDING_CEPAT_PATH;
}

export function skipUrl(): string {
  return ONBOARDING_LEGACY_PATH;
}

export function completeUrl(): string {
  return HOME_PATH;
}
