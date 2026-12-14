import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { Link } from "react-router";

// M1 K1 — shell halaman auth (design/stitch/halaman_masuk_login/code.html):
// min-h-screen bg-background flex flex-col justify-between px-5 py-7.
export function AuthLayout({
  header,
  footer,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className="min-h-screen bg-background flex flex-col justify-between px-5 py-7"
      data-m1="auth-shell"
    >
      {header}
      <main className="my-auto py-6 space-y-5 max-w-md w-full mx-auto">{children}</main>
      {footer}
    </div>
  );
}

// Logo Gerailo + nama + domain; kanan = badge (register) atau tautan bantuan (login).
export function AuthHeader({ badge }: { badge?: string }) {
  return (
    <header className="flex items-center justify-between" data-m1="auth-header">
      <div className="flex items-center gap-2.5">
        <img
          src="/icons/icon-192.png"
          alt="Logo Gerailo"
          className="w-10 h-10 rounded-xl object-cover shadow-sm shrink-0"
        />
        <div>
          <span className="text-base font-bold text-on-surface block leading-none">Gerailo</span>
          <span className="text-[11px] text-text-secondary">app.gerailo.com</span>
        </div>
      </div>
      {badge ? (
        <span className="px-2.5 py-1 rounded-full bg-secondary-container text-primary text-[11px] font-bold">
          {badge}
        </span>
      ) : (
        <Link
          to="/privasi"
          className="text-xs font-semibold text-primary hover:underline px-2.5 py-1.5 rounded-lg hover:bg-surface-container-low transition-colors"
        >
          Butuh bantuan?
        </Link>
      )}
    </header>
  );
}

// Footer auth: baris tautan switch + baris trust (opsional, mis. OTP tanpa trust).
export function AuthFooter({
  children,
  trust = true,
}: {
  children?: ReactNode;
  trust?: boolean;
}) {
  return (
    <footer className="text-center space-y-2 pt-2" data-m1="auth-footer">
      {children}
      {trust ? (
        <p className="text-[11px] text-text-secondary flex items-center justify-center gap-1">
          <Lock className="h-[13px] w-[13px] text-status-success" aria-hidden data-icon="lock" />
          <span>Terenkripsi &amp; aman • Dikelola tanpa password</span>
        </p>
      ) : null}
    </footer>
  );
}
