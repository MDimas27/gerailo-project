// Toast pembaruan aplikasi (micro-slice ACC 3 Des, Opsi A). Non-blocking:
// reload HANYA saat tombol diklik (syarat founder b); tidak ada auto-reload.
import { useEffect, useState } from "react";

import { EVENT_PEMBARUAN } from "@/lib/pwa-update";

export function PembaruanAplikasi() {
  const [tersedia, setTersedia] = useState(false);

  useEffect(() => {
    const tampilkan = () => setTersedia(true);
    window.addEventListener(EVENT_PEMBARUAN, tampilkan);
    return () => window.removeEventListener(EVENT_PEMBARUAN, tampilkan);
  }, []);

  if (!tersedia) {
    return null;
  }

  return (
    <div
      className="no-print fixed inset-x-0 bottom-24 z-[60] mx-auto flex w-fit max-w-[92vw] items-center gap-3 rounded-control border border-border bg-surface px-4 py-2.5 shadow-lg md:bottom-6"
      role="status"
    >
      <span className="text-sm font-medium text-ink">
        Versi baru tersedia.
      </span>
      <button
        className="min-h-9 rounded-control bg-primary px-3 text-sm font-semibold text-white"
        onClick={() => window.location.reload()}
        type="button"
      >
        Muat ulang
      </button>
    </div>
  );
}
