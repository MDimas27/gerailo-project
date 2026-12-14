import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { ArrowRight, BadgeCheck, Mail, MailCheck } from "lucide-react";

import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { TEKS_CONSENT, butuhPersetujuan } from "@/lib/consent-pdp.js";
import { loginSchema } from "@/lib/auth-schema";
import { AuthFooter, AuthHeader, AuthLayout } from "@/components/auth/auth-layout";
import { AuthModeTabs } from "@/components/auth/auth-mode-tabs";

type AuthMode = "login" | "register";

// Kunci sessionStorage email OTP — diisi di sini, dibaca /auth/verify (K5).
// Email penuh dibawa lewat sessionStorage (bukan URL) untuk menghindari PII di log.
export const KUNCI_OTP_EMAIL = "m1-otp-email";

function pesanGalatKirim(pesan: string): string {
  const m = pesan.toLowerCase();
  if (m.includes("signups not allowed") || m.includes("user not found")) {
    return "Email belum terdaftar. Silakan daftar dulu.";
  }
  if (m.includes("rate limit") || m.includes("too many")) {
    return "Terlalu banyak percobaan. Coba lagi beberapa saat.";
  }
  return "Gagal mengirim kode. Periksa email lalu coba lagi.";
}

function LoginScreen() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const kirim = async () => {
    const parsed = loginSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Periksa email Anda.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: sendError } = await supabase.auth.signInWithOtp({
      email: parsed.data.email,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (sendError) {
      setError(pesanGalatKirim(sendError.message));
      setBusy(false);
      return;
    }
    sessionStorage.setItem(KUNCI_OTP_EMAIL, parsed.data.email);
    setBusy(false);
    navigate("/auth/verify");
  };

  return (
    <>
      <AuthModeTabs mode="login" />
      <div className="space-y-2" data-m1="login-hero">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-low text-primary text-[11px] font-bold">
          <BadgeCheck className="h-3.5 w-3.5" aria-hidden data-icon="verified_user" />
          <span>Akses Toko Terdaftar</span>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-on-surface">
          Selamat Datang Kembali
        </h1>
        <p className="text-sm text-text-secondary leading-relaxed">
          Masuk dengan email terdaftar untuk cek pesanan, progres kerja, dan laporan laba
          bersih hari ini.
        </p>
      </div>

      <form
        noValidate
        className="bg-surface rounded-2xl border border-border p-5 shadow-sm space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void kirim();
        }}
      >
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-on-surface block" htmlFor="login-email">
            Alamat Email Terdaftar
          </label>
          <div className="flex items-center h-12 rounded-xl bg-surface-container-low border border-border px-3.5 gap-2.5 focus-within:border-primary focus-within:bg-surface transition-colors">
            <Mail className="h-[18px] w-[18px] text-text-secondary shrink-0" aria-hidden data-icon="mail" />
            <input
              id="login-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="nama@email.com"
              value={email}
              disabled={busy}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-on-surface placeholder:text-text-secondary/70 focus:outline-none"
            />
          </div>
        </div>

        <div className="p-3 rounded-xl bg-secondary-container/40 flex items-start gap-2.5 text-xs text-on-surface-variant leading-relaxed">
          <MailCheck className="h-[18px] w-[18px] text-primary shrink-0 mt-0.5" aria-hidden data-icon="mark_email_read" />
          <span>
            Kami mengirim <strong>kode 6 digit</strong> ke email Anda. Aman tanpa perlu
            mengingat password.
          </span>
        </div>

        {error ? (
          <p role="alert" className="text-xs font-medium text-status-danger">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className="w-full h-12 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all disabled:opacity-60"
        >
          <span>{busy ? "Memproses..." : "Kirim Kode Masuk (6 Digit)"}</span>
          <ArrowRight className="h-[18px] w-[18px]" aria-hidden data-icon="arrow_forward" />
        </button>
      </form>
    </>
  );
}

function RegisterScreen() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [setuju, setSetuju] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const kirim = async () => {
    if (butuhPersetujuan(setuju)) {
      setError(TEKS_CONSENT);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: sendError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (sendError) {
      setError(pesanGalatKirim(sendError.message));
      setBusy(false);
      return;
    }
    sessionStorage.setItem(KUNCI_OTP_EMAIL, email.trim());
    setBusy(false);
    navigate("/auth/verify");
  };

  return (
    <>
      <AuthModeTabs mode="register" />
      <form
        className="bg-surface rounded-card border border-border p-5 flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void kirim();
        }}
      >
        <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
          Email
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="min-h-12 rounded-xl bg-surface px-3 font-body-md text-body-md shadow-sm outline-none"
          />
        </label>
        <label className="flex items-start gap-2 font-body-sm text-body-sm text-text-secondary">
          <input
            type="checkbox"
            required
            checked={setuju}
            onChange={(event) => setSetuju(event.target.checked)}
            className="mt-0.5 size-4 accent-primary"
          />
          <span>
            Saya menyetujui{" "}
            <Link className="font-semibold text-primary underline-offset-4 hover:underline" to="/privasi">
              Kebijakan Privasi
            </Link>{" "}
            dan{" "}
            <Link className="font-semibold text-primary underline-offset-4 hover:underline" to="/syarat">
              Syarat Layanan
            </Link>
            .
          </span>
        </label>
        {error ? (
          <p role="alert" className="font-body-md font-medium text-status-danger">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          className="min-h-12 rounded-lg bg-primary px-4 font-label-md font-semibold text-label-md text-on-primary disabled:opacity-60"
        >
          {busy ? "Memproses..." : "Kirim kode"}
        </button>
      </form>
    </>
  );
}

export function AuthPage({ mode }: { mode: AuthMode }) {
  const { session } = useAuth();

  if (session) {
    return <Navigate to="/" replace />;
  }

  return (
    <AuthLayout
      header={<AuthHeader badge={mode === "register" ? "Gratis 100%" : undefined} />}
      footer={
        mode === "login" ? (
          <AuthFooter>
            <p className="text-xs text-text-secondary">
              Belum punya toko di Gerailo?{" "}
              {/* FOUNDER-REVIEW: teks desain (K2) — perlu ACC sebelum produksi */}
              <Link className="font-bold text-primary hover:underline" to="/auth/register">
                Buat Toko Gratis (30 Detik)
              </Link>
            </p>
          </AuthFooter>
        ) : (
          <AuthFooter>
            <p className="text-xs text-text-secondary">
              Sudah punya toko di Gerailo?{" "}
              <Link className="font-bold text-primary hover:underline" to="/auth/login">
                Masuk di sini
              </Link>
            </p>
          </AuthFooter>
        )
      }
    >
      {mode === "login" ? <LoginScreen /> : <RegisterScreen />}
    </AuthLayout>
  );
}
