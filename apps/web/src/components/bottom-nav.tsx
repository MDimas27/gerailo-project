import {
  ClipboardPaste,
  Home,
  Inbox,
  Package,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Link, useLocation } from "react-router";

import { aktifMobile, navMobile } from "@/lib/nav-items";

const IKON: Record<string, LucideIcon> = {
  home: Home,
  inbox: Inbox,
  "clipboard-paste": ClipboardPaste,
  package: Package,
  wallet: Wallet,
};

// Bottom-nav mobile G1 (UI-UX §3): 5 tujuan, Paste menonjol di tengah.
// Disembunyikan di desktop (md:hidden), tidak tercetak (no-print),
// menghormati safe-area iOS (D1). State aktif dari `aktifMobile` (exact "/").
export function BottomNav() {
  const { pathname } = useLocation();
  const aktif = aktifMobile(pathname);

  return (
    <nav
      aria-label="Navigasi utama"
      className="no-print fixed inset-x-0 bottom-0 z-50 border-t border-border bg-surface/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex h-20 max-w-md items-center justify-between px-2">
        {navMobile.map((tujuan) => {
          const Ikon = IKON[tujuan.ikon] ?? Home;
          const aktifSekarang = aktif === tujuan.id;

          if (tujuan.menonjol) {
            return (
              <Link
                aria-current={aktifSekarang ? "page" : undefined}
                aria-label="Smart Paste"
                className="flex min-h-12 min-w-14 -translate-y-5 flex-col items-center justify-center rounded-full bg-primary px-3 py-2 text-white shadow-lg shadow-primary/30 transition-transform active:scale-95"
                key={tujuan.id}
                to={tujuan.path}
              >
                <Ikon aria-hidden="true" className="size-6" />
                <span className="mt-0.5 text-[9px] font-semibold leading-tight">
                  {tujuan.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              aria-current={aktifSekarang ? "page" : undefined}
              className={`flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-control px-1 py-1 ${
                aktifSekarang ? "text-primary" : "text-muted"
              }`}
              key={tujuan.id}
              to={tujuan.path}
            >
              <Ikon aria-hidden="true" className="size-6" />
              <span
                className={`text-[11px] leading-tight ${
                  aktifSekarang ? "font-semibold" : "font-medium"
                }`}
              >
                {tujuan.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
