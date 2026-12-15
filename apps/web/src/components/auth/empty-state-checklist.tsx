import { Link } from "react-router";
import { CheckCircle2, ChevronRight } from "lucide-react";
import { langkahChecklistProgresif, type NomorLangkah, type ProgresChecklist } from "@gerailo/shared";

// M1 Extended E8 — checklist progresif Beranda Toko Baru (ACC C8):
// progres dihitung dari DB; 3 langkah desain tanpa kata "Layanan" (Q4/Q7).
const TUJUAN: Record<NomorLangkah, string> = {
  1: "/products/new",
  2: "/paste",
  3: "/settings#katalog",
};

const KETERANGAN: Record<NomorLangkah, string> = {
  1: "Isi harga jual & modal (HPP) biar untung otomatis",
  2: "Tempel chat WhatsApp pembeli, jadi order 3 detik",
  3: "Biar pembeli lihat katalog rapi & percaya",
};

export function EmptyStateChecklist({ progres }: { progres: ProgresChecklist }) {
  const langkah = langkahChecklistProgresif(progres);

  return (
    <section
      data-m1="empty-checklist"
      className="bg-surface rounded-2xl border border-border p-4 shadow-xs space-y-3"
    >
      <div>
        <h2 className="text-sm font-bold text-on-surface">3 Langkah Cepat Memulai</h2>
        <p className="text-xs text-text-secondary mt-0.5">
          Kerjakan pelan-pelan, tidak perlu sekaligus.
        </p>
      </div>
      <div className="space-y-2.5">
        {langkah.map((item) => {
          const aktif = item.status === "aktif";
          const selesai = item.status === "selesai";
          return (
            <Link
              key={item.nomor}
              to={TUJUAN[item.nomor]}
              data-m1="step"
              data-status={item.status}
              className={`p-3.5 rounded-xl flex items-center justify-between gap-3 ${
                aktif
                  ? "bg-primary-container border border-primary text-on-primary"
                  : selesai
                    ? "bg-surface border border-border"
                    : "bg-background border border-border"
              }`}
            >
              <div className="flex items-center gap-3">
                {selesai ? (
                  <CheckCircle2
                    className="h-5 w-5 text-status-success shrink-0"
                    aria-hidden
                    data-icon="check_circle"
                  />
                ) : (
                  <div
                    className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                      aktif
                        ? "bg-on-primary/15 text-on-primary"
                        : "bg-surface border border-border text-text-secondary"
                    }`}
                  >
                    {item.nomor}
                  </div>
                )}
                <div>
                  <p
                    className={`text-xs font-bold ${
                      aktif
                        ? "text-on-primary"
                        : selesai
                          ? "text-text-secondary line-through"
                          : "text-on-surface"
                    }`}
                  >
                    {item.judul}
                  </p>
                  <p
                    className={`text-[11px] ${
                      aktif ? "text-on-primary/80" : "text-text-secondary"
                    }`}
                  >
                    {KETERANGAN[item.nomor]}
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`h-5 w-5 shrink-0 ${aktif ? "text-on-primary" : "text-text-secondary"}`}
                aria-hidden
                data-icon="chevron_right"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
