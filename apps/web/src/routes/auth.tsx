import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { ArrowRight, BadgeCheck, Calculator, Mail, MailCheck, Store, Truck, Zap } from "lucide-react";

import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { loginSchema, registerSchema } from "@/lib/auth-schema";
import { tujuanSetelahMasuk } from "@/lib/auth-redirect";
import { KUNCI_OTP_EMAIL } from "@/lib/otp";
import { useBusinesses } from "@/hooks/use-businesses";
import { AuthFooter, AuthHeader, AuthLayout } from "@/components/auth/auth-layout";
import { AuthModeTabs } from "@/components/auth/auth-mode-tabs";

type AuthMode = "login" | "register";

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
    const parsed = registerSchema.safeParse({ email, privacyConsent: setuju });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Periksa data pendaftaran Anda.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: sendError } = await supabase.auth.signInWithOtp({
      email: parsed.data.email,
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
    sessionStorage.setItem(KUNCI_OTP_EMAIL, parsed.data.email);
    setBusy(false);
    navigate("/auth/verify");
  };

  return (
    <>
      <AuthModeTabs mode="register" />
      <div className="space-y-2.5" data-m1="register-hero">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-container text-primary text-[11px] font-bold">
          <Zap className="h-3.5 w-3.5" aria-hidden data-icon="bolt" />
          <span>Buka Toko Pertama • Setup 30 Detik</span>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-on-surface">
          Buat Akun Gerailo Gratis
        </h1>
        <p className="text-sm text-text-secondary leading-relaxed">
          Satu tempat untuk katalog produk, link tracking order profesional, dan hitung HPP
          otomatis.
        </p>
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-border text-[11px] font-semibold text-on-surface">
            <Store className="h-3.5 w-3.5 text-primary" aria-hidden data-icon="storefront" />
            <span>Katalog Rapi</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-border text-[11px] font-semibold text-on-surface">
            <Truck className="h-3.5 w-3.5 text-primary" aria-hidden data-icon="local_shipping" />
            <span>Tracking Klien</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-border text-[11px] font-semibold text-on-surface">
            <Calculator className="h-3.5 w-3.5 text-primary" aria-hidden data-icon="calculate" />
            <span>Hitung HPP</span>
          </span>
        </div>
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
          <label className="text-xs font-bold text-on-surface block" htmlFor="reg-email">
            Alamat Email Anda
          </label>
          <div className="flex items-center h-12 rounded-xl bg-surface-container-low border border-border px-3.5 gap-2.5 focus-within:border-primary focus-within:bg-surface transition-colors">
            <Mail className="h-[18px] w-[18px] text-text-secondary shrink-0" aria-hidden data-icon="mail" />
            <input
              id="reg-email"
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
          <p className="text-[11px] text-text-secondary">
            Kami akan kirim kode verifikasi 6 digit ke email ini — tanpa perlu buat password.
          </p>
        </div>

        {/* Consent PDP: TIDAK pre-checked (ruling K2/Q2); wajib aktif opt-in. */}
        <label className="flex items-start gap-2.5 cursor-pointer select-none pt-0.5">
          <input
            type="checkbox"
            required
            checked={setuju}
            onChange={(event) => setSetuju(event.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-border text-primary accent-[#005c55] shrink-0"
          />
          <span className="text-xs text-on-surface-variant leading-relaxed">
            Saya menyetujui{" "}
            <Link to="/privasi" className="font-semibold text-primary hover:underline">
              Kebijakan Privasi
            </Link>{" "}
            dan{" "}
            <Link to="/syarat" className="font-semibold text-primary hover:underline">
              Syarat Layanan
            </Link>{" "}
            Gerailo.
          </span>
        </label>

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
          <span>{busy ? "Memproses..." : "Daftar & Kirim Kode Verifikasi"}</span>
          <ArrowRight className="h-[18px] w-[18px]" aria-hidden data-icon="arrow_forward" />
        </button>
      </form>
    </>
  );
}

export function AuthPage({ mode }: { mode: AuthMode }) {
  const { session } = useAuth();
  const businesses = useBusinesses({ enabled: !!session });

  if (session) {
    if (businesses.isLoading) {
      return <p className="p-6 text-sm text-muted">Memuat sesi...</p>;
    }
    const b = businesses.data?.[0];
    return (
      <Navigate
        to={tujuanSetelahMasuk({
          punyaUsaha: !!b,
          onboardingSelesai: b?.onboarding_selesai ?? false,
        })}
        replace
      />
    );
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
            {/* FOUNDER-REVIEW: teks desain (K2) — perlu ACC sebelum produksi */}
            <p className="text-[11px] text-text-secondary">
              Tanpa kartu kredit • 0% komisi transaksi
            </p>
          </AuthFooter>
        )
      }
    >
      {mode === "login" ? <LoginScreen /> : <RegisterScreen />}
    </AuthLayout>
  );
}
