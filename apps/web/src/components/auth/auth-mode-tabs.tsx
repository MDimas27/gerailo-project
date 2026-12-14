import { Link } from "react-router";

// M1 K2 — tab "Masuk Toko | Daftar Baru" (design halaman_masuk_login/code.html).
// Aktif: bg-primary-container text-on-primary font-bold; non-aktif: text-text-secondary.
const KELAS_AKTIF =
  "py-2 rounded-lg bg-primary-container text-on-primary text-xs font-bold text-center shadow-xs";
const KELAS_DIAM =
  "py-2 rounded-lg text-text-secondary hover:text-on-surface text-xs font-semibold text-center transition-colors";

export function AuthModeTabs({ mode }: { mode: "login" | "register" }) {
  return (
    <nav
      aria-label="Pilih mode masuk atau daftar"
      data-m1="mode-tabs"
      className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface border border-border shadow-xs"
    >
      <Link
        to="/auth/login"
        aria-current={mode === "login" ? "page" : undefined}
        className={mode === "login" ? KELAS_AKTIF : KELAS_DIAM}
      >
        Masuk Toko
      </Link>
      <Link
        to="/auth/register"
        aria-current={mode === "register" ? "page" : undefined}
        className={mode === "register" ? KELAS_AKTIF : KELAS_DIAM}
      >
        Daftar Baru
      </Link>
    </nav>
  );
}
