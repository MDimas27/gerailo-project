import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";

import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { TEKS_CONSENT, butuhPersetujuan, timestampSekarang } from "@/lib/consent-pdp.js";
import { AuthFooter, AuthHeader, AuthLayout } from "@/components/auth/auth-layout";
import { AuthModeTabs } from "@/components/auth/auth-mode-tabs";

type AuthMode = "login" | "register";

export function AuthPage({ mode }: { mode: AuthMode }) {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [stage, setStage] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [setuju, setSetuju] = useState(false);

  useEffect(() => {
    if (stage !== "code") {
      return;
    }

    const timer = window.setInterval(() => {
      void supabase.auth.getSession().then(({ data }) => {
        if (data.session) {
          navigate("/", { replace: true });
        }
      });
    }, 3000);

    return () => window.clearInterval(timer);
  }, [navigate, stage]);

  if (session) {
    return <Navigate to="/" replace />;
  }

  const sendCode = async () => {
    const trimmed = email.trim();

    if (!trimmed) {
      setError("Email wajib diisi.");
      return;
    }

    if (butuhPersetujuan(setuju)) {
      setError(TEKS_CONSENT);
      return;
    }

    setBusy(true);
    setError(null);
    setNotice(null);

    const { error: sendError } = await supabase.auth.signInWithOtp({
      email: trimmed,
      options: {
        shouldCreateUser: mode === "register",
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (sendError) {
      const message = sendError.message.toLowerCase();
      setError(
        message.includes("signups not allowed") || message.includes("user not found")
          ? "Email belum terdaftar. Silakan daftar dulu."
          : message.includes("rate limit") || message.includes("too many")
            ? "Terlalu banyak percobaan. Coba lagi beberapa saat."
            : "Gagal mengirim kode. Periksa email lalu coba lagi.",
      );
    } else {
      setStage("code");
      setNotice(`Kode dikirim ke ${trimmed}. Cek inbox (Mailpit saat lokal).`);
    }

    setBusy(false);
  };

  const verifyCode = async () => {
    const token = code.trim();

    if (token.length < 6) {
      setError("Masukkan 6 digit kode dari email.");
      return;
    }

    setBusy(true);
    setError(null);

    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token,
      type: "email",
    });

    if (verifyError) {
      setError("Kode tidak valid atau kedaluwarsa. Coba kirim ulang.");
      setBusy(false);
      return;
    }

    // Consent PDP (Task ③): kolom sudah ter-grant update (0003:17); timestamp saja.
    try {
      await supabase
        .from("businesses")
        .update({ pdpr_consent_at: timestampSekarang() })
        .in(
          "id",
          (await supabase.from("businesses").select("id")).data?.map((b) => b.id) ?? [],
        );
    } catch {
      // best effort — jangan halangi login
    }

    navigate("/", { replace: true });
  };

  const title = mode === "login" ? "Masuk ke Gerailo" : "Buat akun Gerailo";

  return (
    <AuthLayout header={<AuthHeader />} footer={<AuthFooter />}>
      <div className="flex flex-col gap-6">
        <AuthModeTabs mode={mode} />
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">
          Gerailo
        </p>
        <h1 className="font-headline-md font-semibold text-headline-md text-on-surface">{title}</h1>
        <p className="font-body-md text-body-md text-text-secondary">
          {stage === "email"
            ? "Kami mengirim kode 6 digit ke emailmu, tanpa password."
            : "Masukkan kode 6 digit dari email, atau klik tautan masuk di email."}
        </p>
      </div>

      <form
        className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5"
        onSubmit={(event) => {
          event.preventDefault();
          void (stage === "email" ? sendCode() : verifyCode());
        }}
      >
        {stage === "email" ? (
          <>
          <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@email.com"
              className="min-h-12 rounded-xl bg-surface px-3 font-body-md text-body-md shadow-sm outline-none placeholder:text-outline focus:bg-surface-bright transition-all"
            />
          </label>
          {stage === "email" ? (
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
                <Link
                  className="font-semibold text-primary underline-offset-4 hover:underline"
                  to="/privasi"
                >
                  Kebijakan Privasi
                </Link>{" "}
                dan{" "}
                <Link
                  className="font-semibold text-primary underline-offset-4 hover:underline"
                  to="/syarat"
                >
                  Syarat Layanan
                </Link>
                .
              </span>
            </label>
          ) : null}
          </>
        ) : (
          <>
            <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
              Kode verifikasi
              <input
                type="text"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="123456"
                className="min-h-12 rounded-xl bg-surface px-3 font-body-md font-normal text-body-md tracking-[0.3em] shadow-sm outline-none placeholder:text-outline focus:bg-surface-bright transition-all"
              />
            </label>
            <button
              type="button"
              className="self-start text-sm font-semibold text-primary underline-offset-4 hover:underline"
              onClick={() => {
                setStage("email");
                setCode("");
                setError(null);
              }}
            >
              Ganti email
            </button>
          </>
        )}

        {notice ? (
          <p className="rounded-xl bg-secondary-container px-3 py-2 font-body-md text-body-md text-on-surface">
            {notice}
          </p>
        ) : null}

        {error ? (
          <p role="alert" className="font-body-md font-medium text-body-md text-status-danger">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className="min-h-12 rounded-lg bg-primary px-4 font-label-md font-semibold text-label-md text-on-primary disabled:opacity-60"
        >
          {busy
            ? "Memproses..."
            : stage === "email"
              ? "Kirim kode"
              : "Verifikasi dan masuk"}
        </button>
      </form>

      <p className="text-center font-body-md text-body-md text-text-secondary">
        {mode === "login" ? (
          <>
            Belum punya akun?{" "}
            <Link className="font-semibold text-primary" to="/auth/register">
              Daftar
            </Link>
          </>
        ) : (
          <>
            Sudah punya akun?{" "}
            <Link className="font-semibold text-primary" to="/auth/login">
              Masuk
            </Link>
          </>
        )}
      </p>
      </div>
    </AuthLayout>
  );
}
