import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { ChevronLeft, Info, MailCheck } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { timestampSekarang } from "@/lib/consent-pdp.js";
import { KUNCI_OTP_EMAIL, normalisasiOtp, otpLengkap, sisaDetikResend } from "@/lib/otp";
import { tujuanSetelahMasuk } from "@/lib/auth-redirect";
import { AuthFooter, AuthLayout } from "@/components/auth/auth-layout";

// M1 Extended E7 — hitung tujuan pasca-verifikasi OTP dari state businesses.
async function tujuanPascaVerifikasi(): Promise<"/" | "/onboarding" | "/onboarding-cepat"> {
  try {
    const { data: bisnis } = await supabase
      .from("businesses")
      .select("id,onboarding_selesai,onboarding_step")
      .order("created_at", { ascending: true })
      .limit(1);
    const b = bisnis?.[0];
    // Consent PDP (Task ③): timestamp best-effort pada usaha utama.
    if (b) {
      try {
        await supabase
          .from("businesses")
          .update({ pdpr_consent_at: timestampSekarang() })
          .eq("id", b.id);
      } catch {
        // best effort
      }
    }
    return tujuanSetelahMasuk({
      punyaUsaha: !!b,
      onboardingSelesai: b?.onboarding_selesai ?? false,
      onboardingStep: b?.onboarding_step ?? 0,
    });
  } catch {
    return "/onboarding-cepat";
  }
}

// M1 K5 — layar Verifikasi Kode Email (design/stitch/verifikasi_kode_otp_email).
// Email penuh (keputusan K1) dibawa via sessionStorage — bukan URL (hindari PII di log).
export function AuthVerifyPage() {
  const navigate = useNavigate();
  const [email] = useState<string>(() => {
    try {
      return sessionStorage.getItem(KUNCI_OTP_EMAIL) ?? "";
    } catch {
      return "";
    }
  });
  const [digit, setDigit] = useState<string[]>(Array(6).fill(""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [detikBerlalu, setDetikBerlalu] = useState(0);
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    const timer = window.setInterval(() => setDetikBerlalu((d) => d + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!email) {
    return <Navigate to="/auth/login" replace />;
  }

  const kode = digit.join("");
  const lengkap = otpLengkap(kode);
  const sisa = sisaDetikResend(detikBerlalu);

  const isiDigit = (nilai: string, mulai = 0) => {
    const bersih = normalisasiOtp(nilai);
    if (!bersih) return;
    setDigit((lama) => {
      const baru = [...lama];
      for (let i = 0; i < bersih.length && mulai + i < 6; i += 1) {
        baru[mulai + i] = bersih[i] ?? "";
      }
      return baru;
    });
    const fokus = Math.min(5, mulai + bersih.length);
    refs.current[fokus]?.focus();
  };

  const onChangeDigit = (index: number, nilai: string) => {
    const angka = normalisasiOtp(nilai);
    if (!angka) {
      setDigit((lama) => {
        const baru = [...lama];
        baru[index] = "";
        return baru;
      });
      return;
    }
    if (angka.length > 1) {
      isiDigit(angka, index);
      return;
    }
    setDigit((lama) => {
      const baru = [...lama];
      baru[index] = angka;
      return baru;
    });
    if (index < 5) refs.current[index + 1]?.focus();
  };

  const onKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !digit[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  const onPaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const teks = event.clipboardData.getData("text");
    isiDigit(teks, index === 0 ? 0 : index);
  };

  const verifikasi = async () => {
    if (!lengkap) {
      setError("Masukkan 6 digit kode dari email.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: kode,
      type: "email",
    });
    if (verifyError) {
      setError("Kode tidak valid atau kedaluwarsa. Coba kirim ulang.");
      setBusy(false);
      return;
    }
    try {
      sessionStorage.removeItem(KUNCI_OTP_EMAIL);
    } catch {
      // abaikan storage tidak tersedia
    }
    const tujuan = await tujuanPascaVerifikasi();
    setBusy(false);
    navigate(tujuan, { replace: true });
  };

  const kirimUlang = async () => {
    if (sisa > 0 || busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const { error: sendError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (sendError) {
      const m = sendError.message.toLowerCase();
      setError(
        m.includes("rate limit") || m.includes("too many")
          ? "Terlalu banyak percobaan. Coba lagi beberapa saat."
          : "Gagal mengirim ulang kode. Coba lagi.",
      );
    } else {
      setNotice(`Kode dikirim ulang ke ${email}.`);
      setDetikBerlalu(0);
      setDigit(Array(6).fill(""));
      refs.current[0]?.focus();
    }
    setBusy(false);
  };

  return (
    <AuthLayout
      header={
        <header className="flex items-center justify-between">
          <Link
            to="/auth/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant hover:text-primary px-2.5 py-1.5 -ml-2.5 rounded-lg hover:bg-surface transition-colors"
          >
            <ChevronLeft className="h-[18px] w-[18px]" aria-hidden data-icon="arrow_back" />
            <span>Ganti email</span>
          </Link>
          <img
            src="/icons/icon-192.png"
            alt="Logo Gerailo"
            className="w-9 h-9 rounded-xl object-cover shadow-sm shrink-0"
          />
        </header>
      }
      footer={
        <AuthFooter trust={false}>
          <p className="text-xs text-text-secondary">
            Salah ketik alamat email?{" "}
            <Link className="font-bold text-primary hover:underline" to="/auth/login">
              Ubah Email
            </Link>
          </p>
        </AuthFooter>
      }
    >
      <div className="space-y-2 text-center flex flex-col items-center">
        <div className="w-14 h-14 rounded-full bg-secondary-container/60 flex items-center justify-center shadow-xs mb-1">
          <MailCheck className="h-[26px] w-[26px] text-primary" aria-hidden data-icon="mark_email_unread" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-on-surface">
          Cek Inbox Email Anda
        </h1>
        <p className="text-sm text-text-secondary leading-relaxed">
          Kami telah mengirim kode 6 digit ke{" "}
          <strong className="text-on-surface" data-m1="otp-email">
            {email}
          </strong>
          . Masukkan kode di bawah atau klik tautan masuk di dalam email.
        </p>
      </div>

      <form
        className="bg-surface rounded-2xl border border-border p-5 shadow-sm space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void verifikasi();
        }}
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-on-surface" htmlFor="otp-0">
              Kode Verifikasi 6 Digit
            </label>
            <span className="text-[11px] font-medium text-text-secondary">Berlaku 10 menit</span>
          </div>
          <div className="grid grid-cols-6 gap-2" data-m1="otp-grid">
            {digit.map((nilai, index) => (
              <input
                key={index}
                id={`otp-${index}`}
                ref={(el) => {
                  refs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={1}
                value={nilai}
                disabled={busy}
                placeholder="•"
                onChange={(event) => onChangeDigit(index, event.target.value)}
                onKeyDown={(event) => onKeyDown(index, event)}
                onPaste={(event) => onPaste(index, event)}
                className={`otp-input h-12 w-full rounded-xl border text-center text-lg font-extrabold text-on-surface focus:outline-none focus:border-primary focus:bg-surface transition-colors ${
                  nilai
                    ? "bg-surface-container-low border-primary/40"
                    : "bg-surface-container-low border-border"
                }`}
              />
            ))}
          </div>
        </div>

        {notice ? (
          <p className="rounded-xl bg-secondary-container px-3 py-2 text-xs text-on-surface">{notice}</p>
        ) : null}
        {error ? (
          <p role="alert" className="text-xs font-medium text-status-danger">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={!lengkap || busy}
          className="w-full h-12 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all disabled:opacity-60"
        >
          <span>{busy ? "Memverifikasi..." : "Verifikasi & Masuk ke Toko"}</span>
        </button>

        {/* M1 Extended E9 — kartu Promosi/Spam (design/stitch/verifikasi_kode_otp_email):
            border-t memisahkan dari OTP boxes; kartu info di atas link Kirim ulang. */}
        <div className="pt-1 space-y-2.5 border-t border-border">
          <div
            data-m1="otp-info-card"
            className="p-3 rounded-xl bg-background border border-border flex items-start gap-2 text-[11px] text-text-secondary leading-relaxed"
          >
            <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden data-icon="info" />
            <span>
              Jika belum terlihat di kotak masuk utama, cek folder <strong>Promosi</strong> atau{" "}
              <strong>Spam</strong> Anda.
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-text-secondary">Belum menerima kode?</span>
            <button
              type="button"
              disabled={sisa > 0 || busy}
              onClick={() => void kirimUlang()}
              className="font-bold text-primary hover:underline disabled:text-text-secondary disabled:no-underline disabled:cursor-not-allowed"
            >
              {sisa > 0 ? `Kirim ulang (00:${String(sisa).padStart(2, "0")})` : "Kirim ulang"}
            </button>
          </div>
        </div>
      </form>
    </AuthLayout>
  );
}
