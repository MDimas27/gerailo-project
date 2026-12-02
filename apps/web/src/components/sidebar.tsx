import { useState } from "react";
import {
  ChevronDown,
  ClipboardPaste,
  FileText,
  Home,
  Inbox,
  Package,
  Settings,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Link, useLocation } from "react-router";

import { aktifSidebar, navSidebar } from "@/lib/nav-items";

const IKON: Record<string, LucideIcon> = {
  home: Home,
  inbox: Inbox,
  "clipboard-paste": ClipboardPaste,
  package: Package,
  users: Users,
  wallet: Wallet,
  "file-text": FileText,
  settings: Settings,
};

// Sidebar desktop G1 (UI-UX §3 + Smart Paste, permintaan founder 3 Des — 8 entri).
// "Laporan" = toggle submenu (Opsi A, ACC 2 Des): default collapsed,
// <button aria-expanded> bukan navigate; parent highlight saat di
// /reports/{pnl,cashflow,receivables}; di /reports/daily yang aktif tetap
// Keuangan (tanpa exception). Disembunyikan di mobile, tidak tercetak (no-print).
export function Sidebar() {
  const { pathname } = useLocation();
  const aktif = aktifSidebar(pathname);
  const [laporanTerbuka, setLaporanTerbuka] = useState(aktif === "laporan");

  return (
    <aside className="no-print sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-surface md:flex">
      <div className="flex items-center gap-2 px-4 py-5">
        <span className="text-lg font-semibold text-primary">Gerailo</span>
      </div>

      <nav aria-label="Navigasi samping" className="flex flex-1 flex-col gap-1 px-2 pb-4">
        {navSidebar.map((tujuan) => {
          const Ikon = IKON[tujuan.ikon] ?? Home;
          const aktifSekarang = aktif === tujuan.id;

          if (tujuan.anak) {
            return (
              <div key={tujuan.id}>
                <button
                  aria-expanded={laporanTerbuka}
                  className={`flex w-full items-center gap-3 rounded-control px-3 py-2 text-left text-sm ${
                    aktifSekarang
                      ? "bg-primary-soft font-semibold text-primary"
                      : "font-medium text-ink hover:bg-background"
                  }`}
                  onClick={() => setLaporanTerbuka((buka) => !buka)}
                  type="button"
                >
                  <Ikon aria-hidden="true" className="size-4" />
                  <span className="flex-1">{tujuan.label}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`size-4 transition-transform ${laporanTerbuka ? "rotate-180" : ""}`}
                  />
                </button>
                {laporanTerbuka ? (
                  <div className="mt-1 flex flex-col gap-1 pl-9">
                    {tujuan.anak.map((anak) => {
                      const anakAktif = pathname === anak.path;
                      return (
                        <Link
                          aria-current={anakAktif ? "page" : undefined}
                          className={`rounded-control px-2 py-1.5 text-sm ${
                            anakAktif
                              ? "bg-primary-soft font-semibold text-primary"
                              : "text-muted hover:bg-background"
                          }`}
                          key={anak.path}
                          to={anak.path}
                        >
                          {anak.label}
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          }

          return (
            <Link
              aria-current={aktifSekarang ? "page" : undefined}
              className={`flex items-center gap-3 rounded-control px-3 py-2 text-sm ${
                aktifSekarang
                  ? "bg-primary-soft font-semibold text-primary"
                  : "font-medium text-ink hover:bg-background"
              }`}
              key={tujuan.id}
              to={tujuan.path ?? "/"}
            >
              <Ikon aria-hidden="true" className="size-4" />
              {tujuan.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
