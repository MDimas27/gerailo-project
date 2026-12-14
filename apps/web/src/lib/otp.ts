import { z } from "zod";

// M1 K5 — helper OTP (design verifikasi_kode_otp_email/code.html: 6 kotak, timer 60 dtk).
export const KUNCI_OTP_EMAIL = "m1-otp-email";
export const DURASI_RESEND_DETIK = 60;

export function normalisasiOtp(input: string): string {
  return input.replace(/\D+/g, "").slice(0, 6);
}

export function otpLengkap(kode: string): boolean {
  return /^\d{6}$/.test(kode);
}

export function sisaDetikResend(detikBerlalu: number): number {
  return Math.max(0, DURASI_RESEND_DETIK - Math.max(0, Math.floor(detikBerlalu)));
}

export function bisaResend(detikBerlalu: number): boolean {
  return sisaDetikResend(detikBerlalu) <= 0;
}

export const otpSchema = z.object({
  code: z
    .string()
    .length(6, "Kode harus 6 digit")
    .regex(/^\d+$/, "Hanya angka"),
});
