// Halaman pelacakan publik Work Order (Fase 7) — /t/wrk_… TANPA login.
// Data hanya dari Worker GET /api/public/work-order/:token (no-store): tanpa
// HPP/material_cost/technician_fee/lokasi/HP penuh; foto sudah signed URL.
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router";
import { MapPin } from "lucide-react";

import { formatRupiah, parseRupiah } from "@gerailo/shared";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { workerBaseUrl } from "@/lib/worker-url";
import {
  labelStatusWorkOrder,
  tahapanWorkOrder,
  type WoStatus,
} from "@/lib/work-order-presentation";

const PATTERN_TOKEN = /^wrk_[0-9a-f]{32}$/;

type FotoPublik = {
  type: string;
  caption: string | null;
  uploaded_at: string | null;
  url: string | null;
};

type ChecklistPublik = {
  title: string;
  is_done: boolean;
  order_index: number;
};

export type PublicWorkOrder = {
  nomor: string;
  title: string;
  description: string | null;
  status: WoStatus;
  target_date: string | null;
  target_time: string | null;
  teknisi_nama: string | null;
  pic_name: string;
  pic_phone: string;
  estimated_total: string | number;
  sisa_tagihan: string | number;
  progress_note: string | null;
  proof_submitted_at: string | null;
  received_by: string | null;
  received_at: string | null;
  completed_at: string | null;
  checklist?: ChecklistPublik[];
  photos?: FotoPublik[];
};

const LABEL_FOTO: Record<string, string> = {
  before: "Sebelum",
  progress: "Progres",
  after: "Sesudah",
};

function usePublicWorkOrder(token: string) {
  return useQuery({
    queryKey: ["public-work-order", token],
    queryFn: async (): Promise<PublicWorkOrder | null> => {
      const respons = await fetch(
        `${workerBaseUrl}/api/public/work-order/${encodeURIComponent(token)}`,
        { headers: { Accept: "application/json" }, cache: "no-store" },
      );

      if (respons.status === 404) {
        return null;
      }

      if (!respons.ok) {
        throw new Error("GAGAL_MEMUAT");
      }

      return (await respons.json()) as PublicWorkOrder;
    },
    enabled: PATTERN_TOKEN.test(token),
    retry: false,
  });
}

function formatWaktu(iso: string | null): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });
}

function TidakDitemukan() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-3 px-5 py-10">
      <Card className="text-center">
        <p className="font-body-md font-medium text-body-md text-on-surface">
          Pekerjaan tidak ditemukan.
        </p>
        <p className="mt-1 font-body-sm text-body-sm text-text-secondary">
          Periksa kembali tautan dari teknisi atau pemilik usaha.
        </p>
      </Card>
    </main>
  );
}

export function WorkOrderTrackingPage() {
  const params = useParams<{ token: string }>();
  const token = params.token ?? "";
  const kueri = usePublicWorkOrder(token);

  if (!PATTERN_TOKEN.test(token)) {
    return <TidakDitemukan />;
  }

  if (kueri.isLoading) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-3 px-5 py-10">
        <p className="font-body-md text-body-md text-text-secondary">Memuat pekerjaan...</p>
      </main>
    );
  }

  if (kueri.isError || !kueri.data) {
    return <TidakDitemukan />;
  }

  const wo = kueri.data;
  const checklist = [...(wo.checklist ?? [])].sort((a, b) => a.order_index - b.order_index);
  const photos = wo.photos ?? [];
  const sisa = parseRupiah(wo.sisa_tagihan);
  const selesaiPada = formatWaktu(wo.completed_at);

  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-4 px-5 py-8"
      data-status={wo.status}
      data-testid="wo-tracking"
    >
      <header className="flex flex-col gap-1">
        <p className="font-body-sm text-body-sm text-text-secondary">Pelacakan Pekerjaan</p>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col">
            <h1 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
              {wo.title}
            </h1>
            <p className="font-label-md text-label-md text-text-secondary">{wo.nomor}</p>
          </div>
          <Badge className="font-label-sm text-label-sm" variant="neutral">
            {labelStatusWorkOrder(wo.status)}
          </Badge>
        </div>
      </header>

      <Card className="flex flex-col gap-2 p-4" data-testid="wo-tracking-stepper">
        <div className="flex items-center gap-1" aria-hidden="true">
          {tahapanWorkOrder(wo.status).map((t) => (
            <span
              key={t.key}
              className={
                "h-1.5 flex-1 rounded-full " +
                (t.selesai
                  ? "bg-primary-container"
                  : t.aktif
                    ? "bg-primary-container/50"
                    : "bg-surface-container")
              }
            />
          ))}
        </div>
        <div className="flex flex-wrap gap-2 font-body-sm text-body-sm text-text-secondary">
          {tahapanWorkOrder(wo.status).map((t) => (
            <span className={t.aktif ? "font-semibold text-on-surface" : ""} key={t.key}>
              {t.label}
            </span>
          ))}
        </div>
      </Card>

      <Card className="flex flex-col gap-2 p-4">
        <p className="font-body-sm text-body-sm text-on-surface">
          PIC: <span className="font-semibold">{wo.pic_name}</span> · {wo.pic_phone}
        </p>
        {wo.target_date ? (
          <p className="font-body-sm text-body-sm text-text-secondary">
            Jadwal: {wo.target_date}
            {wo.target_time ? ` ${String(wo.target_time).slice(0, 5)}` : ""}
          </p>
        ) : null}
        {wo.teknisi_nama ? (
          <p className="font-body-sm text-body-sm text-text-secondary">Teknisi: {wo.teknisi_nama}</p>
        ) : null}
        {wo.description ? (
          <p className="font-body-md text-body-md text-on-surface">{wo.description}</p>
        ) : null}
        {wo.progress_note ? (
          <p className="rounded-xl bg-surface-container-low p-3 font-body-sm text-body-sm text-on-surface">
            Catatan progres: {wo.progress_note}
          </p>
        ) : null}
      </Card>

      <Card className="flex flex-col gap-2 p-4">
        <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Checklist</h2>
        {checklist.length === 0 ? (
          <p className="font-body-sm text-body-sm text-text-secondary">Belum ada checklist.</p>
        ) : (
          <ul className="flex flex-col gap-1.5" data-testid="wo-tracking-checklist">
            {checklist.map((item, i) => (
              <li
                className="flex items-center gap-2 rounded-lg bg-surface-container-low px-3 py-2 font-body-md text-body-md"
                key={`${item.order_index}-${i}`}
              >
                <span
                  className={
                    "flex size-5 items-center justify-center rounded-full text-[11px] font-bold " +
                    (item.is_done
                      ? "bg-primary-container text-on-primary"
                      : "bg-surface-container text-text-secondary")
                  }
                >
                  {item.is_done ? "✓" : "–"}
                </span>
                <span className={item.is_done ? "text-on-surface" : "text-text-secondary"}>
                  {item.title}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="flex flex-col gap-2 p-4">
        <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Foto Lapangan</h2>
        {photos.filter((p) => p.url).length === 0 ? (
          <p className="font-body-sm text-body-sm text-text-secondary">Belum ada foto.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {photos.map((foto, i) =>
              foto.url ? (
                <figure
                  className="overflow-hidden rounded-xl bg-surface-container-low"
                  key={`${foto.type}-${i}`}
                >
                  <img
                    alt={`Foto ${LABEL_FOTO[foto.type] ?? foto.type}`}
                    className="h-40 w-full object-cover"
                    data-testid="wo-tracking-photo"
                    src={foto.url}
                  />
                  <figcaption className="px-2 py-1 font-body-sm text-[11px] text-text-secondary">
                    Foto {LABEL_FOTO[foto.type] ?? foto.type}
                    {foto.caption ? ` · ${foto.caption}` : ""}
                  </figcaption>
                </figure>
              ) : null,
            )}
          </div>
        )}
      </Card>

      {wo.status === "completed" ? (
        <Card className="flex flex-col gap-2 p-4">
          <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">
            Selesai & Serah Terima
          </h2>
          <p className="font-body-sm text-body-sm text-on-surface">
            Diterima oleh: <span className="font-semibold">{wo.received_by ?? "-"}</span>
          </p>
          <p className="font-body-sm text-body-sm text-text-secondary">
            Selesai pada: <span data-testid="wo-tracking-completed-at">{selesaiPada}</span>
          </p>
          <p className="font-body-md text-body-md font-semibold tabular-nums text-on-surface">
            {sisa > 0n ? `Sisa tagihan: ${formatRupiah(sisa)}` : "Pembayaran lunas."}
          </p>
          {sisa > 0n ? (
            <p className="font-body-sm text-body-sm text-text-secondary">
              Estimasi total: {formatRupiah(wo.estimated_total)}
            </p>
          ) : null}
        </Card>
      ) : null}

      <footer className="flex items-center justify-between gap-2 pt-2 font-body-sm text-[11px] text-text-secondary">
        <span>Powered by Gerailo</span>
        <span className="inline-flex items-center gap-1">
          <MapPin aria-hidden="true" className="size-3" />
          Tautan aman · tanpa data internal
        </span>
      </footer>
    </main>
  );
}
