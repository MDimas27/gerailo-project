// Fase 7 Work Order — dashboard Jasa & Proyek di /orders (mode Jasa & Proyek).
// Data via TanStack Query (RLS: teknisi hanya melihat work order assigned).
import { useState } from "react";
import { Link } from "react-router";
import { CalendarClock, Plus, Wrench } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useWorkOrderMembers, useWorkOrders, type WorkOrderRecord, type WorkRole } from "@/hooks/use-work-orders";
import {
  labelPaymentWorkOrder,
  labelStatusWorkOrder,
  tahapanWorkOrder,
} from "@/lib/work-order-presentation";

const FILTER_STATUS = [
  { key: "SEMUA", label: "Semua" },
  { key: "survey", label: "Survei" },
  { key: "scheduled", label: "Dijadwalkan" },
  { key: "in_progress", label: "Sedang Dikerjakan" },
  { key: "completed", label: "Selesai" },
] as const;

function KartuWorkOrder({
  wo,
  namaTeknisi,
}: {
  wo: WorkOrderRecord;
  namaTeknisi: string | null;
}) {
  const tahap = tahapanWorkOrder(wo.status);

  return (
    <Card className="flex flex-col gap-2" data-testid="wo-card">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <Link
            className="truncate font-label-md font-semibold text-on-surface hover:underline"
            to={`/work-orders/${wo.id}`}
          >
            {wo.title}
          </Link>
          <p className="truncate font-body-sm text-body-sm text-text-secondary">{wo.nomor}</p>
        </div>
        <Badge variant="neutral" className="font-label-sm text-label-sm">
          {labelStatusWorkOrder(wo.status)}
        </Badge>
      </div>

      <div className="flex items-center gap-1" aria-hidden="true">
        {tahap.map((t) => (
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

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-body-sm text-body-sm text-text-secondary">
        {namaTeknisi ? <span>Teknisi: {namaTeknisi}</span> : <span>Belum ada teknisi</span>}
        {wo.target_date ? (
          <span className="inline-flex items-center gap-1">
            <CalendarClock aria-hidden="true" className="size-3.5" />
            {wo.target_date}
            {wo.target_time ? ` ${String(wo.target_time).slice(0, 5)}` : ""}
          </span>
        ) : null}
        <span>{labelPaymentWorkOrder(wo.payment_status)}</span>
      </div>

      <Link
        className="inline-flex min-h-10 items-center justify-center rounded-xl bg-surface-container px-3 font-label-md text-label-md text-on-surface-variant"
        to={`/work-orders/${wo.id}`}
      >
        Lihat pekerjaan
      </Link>
    </Card>
  );
}

export function TabWorkOrders({
  businessId,
  peran,
}: {
  businessId: string | null;
  peran: WorkRole | null;
}) {
  const workOrders = useWorkOrders();
  const members = useWorkOrderMembers();
  const [filter, setFilter] = useState<(typeof FILTER_STATUS)[number]["key"]>("SEMUA");

  const petaMember = new Map((members.data ?? []).map((m) => [m.id, m.nama]));
  const semua = workOrders.data ?? [];
  const daftar = semua.filter((wo) => filter === "SEMUA" || wo.status === filter);
  const bisaBuat = peran !== "technician" && Boolean(businessId);

  return (
    <section className="flex flex-col gap-4" data-testid="wo-dashboard">
      <Card className="flex flex-col gap-1 border-none bg-primary-container p-4 text-on-primary">
        <h2 className="flex items-center gap-2 font-headline-sm text-headline-sm font-semibold">
          <Wrench aria-hidden="true" className="size-4" />
          Jadwal Hari Ini
        </h2>
        <p className="font-body-sm text-body-sm text-on-primary/80">
          Kelola pekerjaan jasa & proyek lapangan dari survei sampai serah terima.
        </p>
      </Card>

      {bisaBuat ? (
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 font-label-md text-label-md text-on-primary"
          data-testid="wo-create-btn"
          to="/work-orders/new"
        >
          <Plus aria-hidden="true" className="size-4" />
          Buat Work Order
        </Link>
      ) : null}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter status pekerjaan">
        {FILTER_STATUS.map((opsi) => {
          const aktif = filter === opsi.key;
          const jumlah = semua.filter((wo) => opsi.key === "SEMUA" || wo.status === opsi.key).length;
          return (
            <button
              aria-selected={aktif}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full font-label-md text-label-md shadow-sm ${
                aktif
                  ? "bg-primary-container px-4 text-on-primary"
                  : "bg-surface px-3.5 text-on-surface-variant hover:bg-surface-container"
              }`}
              data-testid={`wo-filter-${opsi.key}`}
              key={opsi.key}
              onClick={() => setFilter(opsi.key)}
              role="tab"
              type="button"
            >
              {opsi.label}
              <span className="rounded-full bg-white/20 px-1.5 font-label-sm text-[10px] font-bold">
                {jumlah}
              </span>
            </button>
          );
        })}
      </div>

      {workOrders.isPending ? (
        <p className="font-body-sm text-body-sm text-text-secondary">Memuat pekerjaan...</p>
      ) : null}

      {workOrders.error ? (
        <p className="font-body-md font-medium text-status-danger" role="alert">
          Gagal memuat pekerjaan. Coba muat ulang halaman.
        </p>
      ) : null}

      {!workOrders.isPending && !workOrders.error && daftar.length === 0 ? (
        <Card className="p-5 font-body-sm text-body-sm text-text-secondary">
          Belum ada pekerjaan pada filter ini.
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {daftar.map((wo) => (
          <KartuWorkOrder
            key={wo.id}
            namaTeknisi={wo.assigned_technician_id ? petaMember.get(wo.assigned_technician_id) ?? null : null}
            wo={wo}
          />
        ))}
      </div>
    </section>
  );
}
