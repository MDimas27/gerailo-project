// M1 K6 — tujuan redirect setelah sesi aktif (M1-ONBOARDING.md:14:
// "/onboarding (wizard 3 langkah) — wajib dilewati pengguna lama").
export function tujuanSetelahMasuk(status: {
  punyaUsaha: boolean;
  onboardingSelesai: boolean;
}): "/onboarding" | "/" {
  if (!status.punyaUsaha) return "/onboarding";
  if (!status.onboardingSelesai) return "/onboarding";
  return "/";
}
