// Fase 7 Work Order — form buat work order (owner/admin). Uang = string BIGINT
// (validasi zod shared; konversi RPC hanya lewat money.ts di hooks).
import { useState } from "react";
import { useNavigate, Link, Navigate } from "react-router";

import { createWorkOrderSchema } from "@gerailo/shared";

import { Card } from "@/components/ui/card";
import { HeaderToko } from "@/components/header-toko";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";
import { useCreateWorkOrder } from "@/hooks/use-work-orders";

const KELAS_INPUT =
  "min-h-11 w-full rounded-xl bg-surface px-3 font-body-md text-body-md text-on-surface shadow-sm outline-none placeholder:text-outline focus:bg-surface-bright transition-all";

export function WorkOrderNewPage() {
  const { business, isPending, error } = usePrimaryBusiness();
  const createMut = useCreateWorkOrder();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [picName, setPicName] = useState("");
  const [picPhone, setPicPhone] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [targetTime, setTargetTime] = useState("");
  const [estimatedTotal, setEstimatedTotal] = useState("");
  const [materialCost, setMaterialCost] = useState("0");
  const [technicianFee, setTechnicianFee] = useState("0");
  const [checklistInput, setChecklistInput] = useState("");
  const [checklist, setChecklist] = useState<{ title: string; is_custom: boolean }[]>([]);
  const [pesan, setPesan] = useState<string | null>(null);

  if (isPending) {
    return <p className="p-6 font-body-sm text-body-sm text-text-secondary">Memuat usaha...</p>;
  }
  if (error || !business) {
    return <Navigate to="/onboarding" replace />;
  }

  const tambahChecklist = () => {
    const judul = checklistInput.trim();
    if (!judul) return;
    if (judul.length > 160) {
      setPesan("Judul checklist maksimal 160 karakter.");
      return;
    }
    setChecklist((prev) => [...prev, { title: judul, is_custom: false }]);
    setChecklistInput("");
    setPesan(null);
  };

  const kirim = () => {
    setPesan(null);
    const parsed = createWorkOrderSchema.safeParse({
      business_id: business.id,
      title,
      description: description.trim() ? description.trim() : null,
      location: location.trim() ? location.trim() : null,
      pic_name: picName,
      pic_phone: picPhone,
      customer_id: null,
      target_date: targetDate || null,
      target_time: targetTime || null,
      estimated_total: estimatedTotal,
      material_cost: materialCost || "0",
      technician_fee: technicianFee || "0",
      checklist,
    });

    if (!parsed.success) {
      setPesan(parsed.error.issues[0]?.message ?? "Data belum lengkap.");
      return;
    }

    const v = parsed.data;
    createMut.mutate(
      {
        businessId: v.business_id,
        title: v.title,
        description: v.description ?? undefined,
        location: v.location ?? undefined,
        picName: v.pic_name,
        picPhone: v.pic_phone,
        customerId: null,
        targetDate: v.target_date ?? null,
        targetTime: v.target_time ?? null,
        estimatedTotal: v.estimated_total,
        materialCost: v.material_cost,
        technicianFee: v.technician_fee,
        checklist: v.checklist,
      },
      {
        onSuccess: (hasil) => {
          navigate(`/work-orders/${hasil.id}`);
        },
        onError: () => {
          setPesan("Gagal menyimpan work order. Coba lagi.");
        },
      },
    );
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-5 px-5 py-8">
      <HeaderToko
        judul="Buat Work Order"
        deskripsi="Catat pekerjaan jasa & proyek untuk pelanggan"
        kembali={{ to: "/orders", label: "← Pesanan" }}
      />

      <Card className="flex flex-col gap-4 p-4">
        <label className="flex flex-col gap-1">
          <span className="font-label-md text-label-md text-on-surface">Judul pekerjaan</span>
          <input
            className={KELAS_INPUT}
            data-testid="wo-title"
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Servis AC Siti"
            value={title}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label-md text-label-md text-on-surface">Deskripsi</span>
          <textarea
            className={KELAS_INPUT + " min-h-20 py-2"}
            data-testid="wo-description"
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Rincian pekerjaan (opsional)"
            value={description}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label-md text-label-md text-on-surface">Lokasi</span>
          <input
            className={KELAS_INPUT}
            data-testid="wo-location"
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Alamat/lokasi pekerjaan"
            value={location}
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="font-label-md text-label-md text-on-surface">Nama PIC</span>
            <input
              className={KELAS_INPUT}
              data-testid="wo-pic-name"
              onChange={(e) => setPicName(e.target.value)}
              placeholder="Nama pelanggan di lokasi"
              value={picName}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label-md text-label-md text-on-surface">Telepon PIC</span>
            <input
              className={KELAS_INPUT}
              data-testid="wo-pic-phone"
              inputMode="tel"
              onChange={(e) => setPicPhone(e.target.value)}
              placeholder="08xxxxxxxxxx"
              value={picPhone}
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="font-label-md text-label-md text-on-surface">Target tanggal</span>
            <input
              className={KELAS_INPUT}
              data-testid="wo-target-date"
              onChange={(e) => setTargetDate(e.target.value)}
              type="date"
              value={targetDate}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label-md text-label-md text-on-surface">Target jam</span>
            <input
              className={KELAS_INPUT}
              data-testid="wo-target-time"
              onChange={(e) => setTargetTime(e.target.value)}
              type="time"
              value={targetTime}
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1">
            <span className="font-label-md text-label-md text-on-surface">Estimasi total</span>
            <input
              className={KELAS_INPUT}
              data-testid="wo-estimated-total"
              inputMode="numeric"
              onChange={(e) => setEstimatedTotal(e.target.value)}
              placeholder="500000"
              value={estimatedTotal}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label-md text-label-md text-on-surface">Biaya material</span>
            <input
              className={KELAS_INPUT}
              data-testid="wo-material-cost"
              inputMode="numeric"
              onChange={(e) => setMaterialCost(e.target.value)}
              value={materialCost}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label-md text-label-md text-on-surface">Upah teknisi</span>
            <input
              className={KELAS_INPUT}
              data-testid="wo-technician-fee"
              inputMode="numeric"
              onChange={(e) => setTechnicianFee(e.target.value)}
              value={technicianFee}
            />
          </label>
        </div>

        <div className="flex flex-col gap-2">
          <span className="font-label-md text-label-md text-on-surface">Checklist awal</span>
          <div className="flex gap-2">
            <input
              className={KELAS_INPUT}
              data-testid="wo-checklist-input"
              onChange={(e) => setChecklistInput(e.target.value)}
              placeholder="Contoh: Cek unit"
              value={checklistInput}
            />
            <button
              className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-surface-container px-4 font-label-md text-label-md text-on-surface-variant"
              data-testid="wo-checklist-add"
              onClick={tambahChecklist}
              type="button"
            >
              Tambah
            </button>
          </div>
          {checklist.length > 0 ? (
            <ul className="flex flex-col gap-1">
              {checklist.map((item, i) => (
                <li
                  className="flex items-center justify-between rounded-lg bg-surface-container-low px-3 py-1.5 font-body-sm text-body-sm text-on-surface"
                  key={`${item.title}-${i}`}
                >
                  <span>{item.title}</span>
                  <button
                    className="text-status-danger"
                    onClick={() => setChecklist((prev) => prev.filter((_, idx) => idx !== i))}
                    type="button"
                  >
                    Hapus
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {pesan ? (
          <p className="font-body-sm text-body-sm text-status-danger" role="alert">
            {pesan}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <button
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-primary px-4 font-label-md text-label-md text-on-primary disabled:opacity-60"
            data-testid="wo-submit"
            disabled={createMut.isPending}
            onClick={kirim}
            type="button"
          >
            {createMut.isPending ? "Menyimpan..." : "Simpan Work Order"}
          </button>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-surface-container px-4 font-label-md text-label-md text-on-surface-variant"
            to="/orders"
          >
            Batal
          </Link>
        </div>
      </Card>
    </main>
  );
}
