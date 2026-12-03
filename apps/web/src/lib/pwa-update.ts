// Pembaruan aplikasi PWA (micro-slice ACC 3 Des, Opsi A) — TANPA
// `virtual:pwa-register`: mode autoUpdate plugin memasang auto-reload diam-diam
// (register.js: activated+isUpdate → location.reload), sedangkan keputusan
// founder: reload HANYA saat tombol diklik. Kita registrasi manual (plugin tetap
// menginjeksi registrasi minimal yang idempoten di scope yang sama) + pemicu
// toast = `controllerchange` dengan guard "bukan instalasi pertama".
export const EVENT_PEMBARUAN = "gerailo:pembaruan-tersedia";
export const KUNCI_RELOAD_SEKALI = "gerailo-reload-sekali";

/** Guard toast: controllerchange saat instalasi pertama TIDAK memunculkan toast. */
export function perluToastSetelahControllerChange(
  pernahTerkontrol: boolean,
): boolean {
  return pernahTerkontrol;
}

/** Guard reload-sekali untuk versi campur (dynamic import/chunk 404). */
export function catatReloadSekali(storage: Storage): boolean {
  try {
    if (storage.getItem(KUNCI_RELOAD_SEKALI) === "1") {
      return false;
    }
    storage.setItem(KUNCI_RELOAD_SEKALI, "1");
    return true;
  } catch {
    // Storage ditolak: izinkan sekali per pemuatan halaman.
    return true;
  }
}

export type OpsiPemantau = { intervalMs?: number };

const INTERVAL_DEFAULT_MS = 45 * 60 * 1000;

/**
 * Registrasi manual + cek update berkala + pemicu toast.
 * - `registration.update()` tiap interval & saat tab/app kembali aktif.
 * - `controllerchange` (SW baru aktif) → event `gerailo:pembaruan-tersedia`.
 * - `vite:preloadError` (chunk lama 404 setelah deploy) → reload paksa sekali.
 * Tidak pernah auto-reload karena versi baru; reload hanya dari tombol toast.
 */
export function mulaiPemantauPembaruan(opsi: OpsiPemantau = {}): void {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return;
  }

  let pernahTerkontrol = Boolean(navigator.serviceWorker.controller);
  let pendaftaran: ServiceWorkerRegistration | null = null;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    const tampilkan = perluToastSetelahControllerChange(pernahTerkontrol);
    pernahTerkontrol = true;

    if (tampilkan) {
      window.dispatchEvent(new CustomEvent(EVENT_PEMBARUAN));
    }
  });

  navigator.serviceWorker.ready
    .then((registrasi) => {
      pendaftaran = registrasi;
    })
    .catch(() => {
      // Registrasi gagal: jangan ganggu UX; halaman tetap jalan.
    });

  // Registrasi idempoten (plugin juga menginjeksi register minimal pada scope sama).
  navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
    // Diabaikan — aplikasi tetap berfungsi tanpa SW.
  });

  const cekPembaruan = () => {
    pendaftaran?.update().catch(() => {
      // Offline sesaat: coba lagi pada pemeriksaan berikutnya.
    });
  };

  window.setInterval(cekPembaruan, opsi.intervalMs ?? INTERVAL_DEFAULT_MS);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      cekPembaruan();
    }
  });

  window.addEventListener("vite:preloadError", () => {
    if (catatReloadSekali(window.sessionStorage)) {
      window.location.reload();
    }
  });
}
