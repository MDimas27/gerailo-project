import { Outlet } from "react-router";

import { BottomNav } from "./bottom-nav.js";
import { Sidebar } from "./sidebar.js";

// AppShell G1: kerangka navigasi global seller (ACC PLAN W4-G1-APPSHELL).
// Hanya dipasang pada 8 halaman level-atas (lihat `pakaiShell` di lib/nav-items);
// halaman publik (/t/*), auth, onboarding, dan sub-halaman TIDAK memakai shell.
// Padding bawah mobile memberi ruang bottom-nav fixed (D1); nol di desktop.
export function AppShell() {
  return (
    <div className="flex min-h-dvh bg-background">
      <Sidebar />
      <div className="min-w-0 flex-1 pb-24 md:pb-0">
        <Outlet />
      </div>
      <BottomNav />
    </div>
  );
}
