// Fase 7 Work Order — detail & update progres (Seller/Teknisi) + state Selesai
// & Serah Terima. RLS: teknisi hanya work order assigned; panel keuangan/HPP
// dan aksi owner TIDAK dirender untuk teknisi. Uang via money.ts/presentation.
import { useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { Camera, CheckCircle2, ClipboardList, MapPin, MessageCircle, Phone } from "lucide-react";

import {
  formatRupiah,
  parseRupiah,
  waWorkDijadwalkan,
  waWorkPenawaran,
  waWorkProgres,
  waWorkSelesai,
} from "@gerailo/shared";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";
import {
  unggahFotoWorkOrder,
  useAssignTechnician,
  useMarkCompleted,
  useRecordWorkPayment,
  useSubmitCompletionProof,
  useUpdateWorkProgress,
  useWorkOrder,
  useWorkOrderMembers,
  type WorkChecklistItem,
  type WorkOrderRecord,
  type WorkPhotoItem,
  type WorkRole,
} from "@/hooks/use-work-orders";
import { useAuth } from "@/lib/auth";
import { kompresiFotoWork } from "@/lib/kompresi-foto";
import {
  formatNominalWork,
  labelPaymentWorkOrder,
  labelStatusWorkOrder,
  labelTipeWork,
  sisaTagihanWork,
  tahapanWorkOrder,
} from "@/lib/work-order-presentation";
import { supabase } from "@/lib/supabase";
import { useQuery } from "@tanstack/react-query";

const KELAS_INPUT =
  "min-h-10 w-full rounded-xl bg-surface px-3 font-body-md text-body-md text-on-surface shadow-sm outline-none placeholder:text-outline focus:bg-surface-bright transition-all";

const LABEL_FOTO: Record<string, string> = {
  before: "Sebelum",
  progress: "Progres",
  after: "Sesudah",
};

function useFotoSignedUrl(path: string | null) {
  return useQuery({
    queryKey: ["wo-foto-url", path],
    enabled: Boolean(path),
    staleTime: 9 * 60_000,
    queryFn: async () => {
      if (!path) return null;
      const { data, error } = await supabase.storage
        .from("work-order-photos")
        .createSignedUrl(path, 10 * 60);
      if (error || !data?.signedUrl) return null;
      return data.signedUrl;
    },
  });
}

function FotoItem({ foto }: { foto: WorkPhotoItem }) {
  const signed = useFotoSignedUrl(foto.storage_path);
  return (
    <div className="flex items-center gap-2 rounded-xl bg-surface-container-low p-2" data-testid="wo-photo-item">
      {signed.data ? (
        <img alt={`Foto ${LABEL_FOTO[foto.type] ?? foto.type}`} className="size-12 rounded-lg object-cover" src={signed.data} />
      ) : (
        <span className="flex size-12 items-center justify-center rounded-lg bg-surface-container text-text-secondary">
          <Camera aria-hidden="true" className="size-4" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-label-sm text-label-sm text-on-surface">Foto {LABEL_FOTO[foto.type] ?? foto.type}</p>
        {foto.caption ? (
          <p className="truncate font-body-sm text-body-sm text-text-secondary">{foto.caption}</p>
        ) : null}
      </div>
    </div>
  );
}

function ChecklistBar({
  item,
  onToggle,
  sibuk,
}: {
  item: WorkChecklistItem;
  onToggle: (checked: boolean) => void;
  sibuk: boolean;
}) {
  return (
    <li className="flex items-center gap-2 rounded-lg bg-surface-container-low px-3 py-2" data-testid="wo-checklist-item">
      <input
        checked={item.is_done}
        className="size-4 accent-primary"
        data-testid="wo-checklist-check"
        disabled={sibuk}
        onChange={(e) => onToggle(e.target.checked)}
        type="checkbox"
      />
      <span
        className={
          "font-body-md text-body-md " +
          (item.is_done ? "text-text-secondary line-through" : "text-on-surface")
        }
      >
        {item.title}
      </span>
    </li>
  );
}

function DetailWorkOrder({
  wo,
  peran,
}: {
  wo: WorkOrderRecord;
  peran: WorkRole | null;
}) {
  const members = useWorkOrderMembers();
  const assignMut = useAssignTechnician();
  const progressMut = useUpdateWorkProgress();
  const proofMut = useSubmitCompletionProof();
  const markMut = useMarkCompleted();
  const payMut = useRecordWorkPayment();

  const adalahTeknisi = peran === "technician";
  const adalahAdmin = peran === "owner" || peran === "admin";
  const anggota = members.data ?? [];
  const daftarTeknisi = anggota.filter((m) => m.role === "technician");
  const namaTeknisi =
    anggota.find((m) => m.id === wo.assigned_technician_id)?.nama ?? null;

  const checklist = [...(wo.work_checklists ?? [])].sort((a, b) => a.order_index - b.order_index);
  const fotoList = wo.work_photos ?? [];
  const bayarList = wo.work_payments ?? [];
  const totalDibayar = bayarList
    .filter((p) => p.type === "dp" || p.type === "payment")
    .reduce((acc, p) => acc + parseRupiah(p.amount), 0n);
  const sisaAngka = parseRupiah(wo.estimated_total) - totalDibayar;
  const sisaString = (sisaAngka > 0n ? sisaAngka : 0n).toString();
  const sisaTeks = sisaTagihanWork(wo.estimated_total, totalDibayar.toString());
  const selesaiPada = wo.completed_at
    ? new Date(wo.completed_at).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Jakarta",
      })
    : "";

  const teknisiRef = useRef<HTMLSelectElement>(null);
  const catatanRef = useRef<HTMLTextAreaElement>(null);
  const [targetDate, setTargetDate] = useState("");
  const [targetTime, setTargetTime] = useState("");
  const [checklistBaru, setChecklistBaru] = useState("");
  const [receivedBy, setReceivedBy] = useState("");
  const [sibukFoto, setSibukFoto] = useState<"before" | "after" | null>(null);
  const [errorAksi, setErrorAksi] = useState<string | null>(null);

  const [tampilBayar, setTampilBayar] = useState(false);
  const [payTipe, setPayTipe] = useState<"dp" | "payment">("dp");
  const [payJumlah, setPayJumlah] = useState("");
  const [paySumber, setPaySumber] = useState<"KAS" | "BANK">("KAS");
  const [payMetode, setPayMetode] = useState("TRANSFER");
  const [payKeterangan, setPayKeterangan] = useState("");

  const [tampilBiaya, setTampilBiaya] = useState(false);
  const [biayaJumlah, setBiayaJumlah] = useState("");
  const [biayaBeban, setBiayaBeban] = useState<"6-6040" | "5-5010">("6-6040");
  const [biayaSumber, setBiayaSumber] = useState<"KAS" | "BANK" | "UTANG_SUPPLIER">("KAS");
  const [biayaKeterangan, setBiayaKeterangan] = useState("");

  const bukaWa = (teks: string) => {
    window.open(`https://wa.me/?text=${encodeURIComponent(teks)}`, "_blank", "noopener,noreferrer");
  };

  const dasarWa = { nomor: wo.nomor, judul: wo.title, shareToken: wo.share_token };
  const teksDijadwalkan = waWorkDijadwalkan(
    {
      ...dasarWa,
      targetDate: wo.target_date,
      targetTime: wo.target_time,
      teknisiNama: namaTeknisi,
    },
    window.location.origin,
  );
  const teksPenawaran = waWorkPenawaran(
    {
      ...dasarWa,
      estimasiTotal: wo.estimated_total,
      targetDate: wo.target_date,
      targetTime: wo.target_time,
    },
    window.location.origin,
  );
  const teksProgres = waWorkProgres(
    {
      ...dasarWa,
      checklistSelesai: checklist.filter((c) => c.is_done).length,
      checklistTotal: checklist.length,
    },
    window.location.origin,
  );
  const teksSelesai = waWorkSelesai(
    {
      ...dasarWa,
      receivedBy: wo.received_by,
      completedAt: selesaiPada,
      sisaTagihan: sisaString,
    },
    window.location.origin,
  );

  const prosesFoto = async (jenis: "before" | "after", berkas: File | undefined) => {
    if (!berkas) return;
    setErrorAksi(null);
    setSibukFoto(jenis);
    try {
      const blob = await kompresiFotoWork(berkas);
      const path = await unggahFotoWorkOrder({
        businessId: wo.business_id,
        workOrderId: wo.id,
        berkas: blob,
      });
      await progressMut.mutateAsync({
        workOrderId: wo.id,
        photos: [{ type: jenis, storage_path: path }],
      });
    } catch (err) {
      setErrorAksi(err instanceof Error ? err.message : "Gagal mengunggah foto.");
    } finally {
      setSibukFoto(null);
    }
  };

  const submitAssign = () => {
    setErrorAksi(null);
    const teknisiPilih = teknisiRef.current?.value ?? "";
    if (!teknisiPilih) {
      setErrorAksi("Pilih teknisi terlebih dahulu.");
      return;
    }
    if (!targetDate || !targetTime) {
      setErrorAksi("Tanggal dan jam target wajib diisi.");
      return;
    }
    assignMut.mutate(
      {
        workOrderId: wo.id,
        technicianMemberId: teknisiPilih,
        targetDate,
        targetTime,
      },
      { onError: () => setErrorAksi("Gagal menugaskan teknisi.") },
    );
  };

  const submitBayar = () => {
    setErrorAksi(null);
    if (!/^[1-9]\d*$/.test(payJumlah.trim())) {
      setErrorAksi("Nominal pembayaran harus angka lebih dari 0.");
      return;
    }
    payMut.mutate(
      {
        workOrderId: wo.id,
        tipe: payTipe,
        jumlah: payJumlah.trim(),
        sumber: paySumber,
        metode: payMetode,
        keterangan: payKeterangan.trim() || undefined,
      },
      {
        onSuccess: () => {
          setTampilBayar(false);
          setPayJumlah("");
          setPayKeterangan("");
        },
        onError: (err) => {
          setErrorAksi(err instanceof Error ? err.message : "Gagal mencatat pembayaran.");
        },
      },
    );
  };

  const submitBiaya = () => {
    setErrorAksi(null);
    if (!/^[1-9]\d*$/.test(biayaJumlah.trim())) {
      setErrorAksi("Nominal biaya harus angka lebih dari 0.");
      return;
    }
    payMut.mutate(
      {
        workOrderId: wo.id,
        tipe: "expense",
        jumlah: biayaJumlah.trim(),
        sumber: biayaSumber,
        bebanKode: biayaBeban,
        keterangan: biayaKeterangan.trim() || undefined,
      },
      {
        onSuccess: () => {
          setTampilBiaya(false);
          setBiayaJumlah("");
          setBiayaKeterangan("");
        },
        onError: (err) => {
          setErrorAksi(err instanceof Error ? err.message : "Gagal mencatat biaya.");
        },
      },
    );
  };

  const sibuk = progressMut.isPending || proofMut.isPending || markMut.isPending;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-4 px-5 py-8" data-testid="wo-detail">
      <div className="flex items-center justify-between gap-2">
        <Link className="text-xs font-semibold text-primary" to="/orders">
          ← Pesanan
        </Link>
        <Badge variant="neutral" className="font-label-sm text-label-sm">
          {labelStatusWorkOrder(wo.status)}
        </Badge>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-label-md text-label-md text-text-secondary" data-testid="wo-nomor">
            {wo.nomor}
          </p>
          <h1 className="font-headline-sm text-headline-sm font-semibold text-on-surface">{wo.title}</h1>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span
            className="rounded-full bg-surface-container px-3 py-1 font-label-sm text-label-sm text-on-surface"
            data-status={wo.status}
            data-testid="wo-status"
          >
            {labelStatusWorkOrder(wo.status)}
          </span>
          <span
            className="rounded-full bg-secondary-container px-3 py-1 font-label-sm text-label-sm text-on-secondary-container"
            data-payment-status={wo.payment_status}
            data-testid="wo-payment-badge"
          >
            {labelPaymentWorkOrder(wo.payment_status)}
          </span>
        </div>
      </div>

      <Card className="flex flex-col gap-2 p-4">
        <div className="flex items-center gap-1" aria-hidden="true">
          {tahapanWorkOrder(wo.status).map((t) => (
            <span
              key={t.key}
              className={
                "h-1.5 flex-1 rounded-full " +
                (t.selesai ? "bg-primary-container" : t.aktif ? "bg-primary-container/50" : "bg-surface-container")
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
        {wo.description ? (
          <p className="font-body-md text-body-md text-on-surface">{wo.description}</p>
        ) : null}
        {wo.location ? (
          <p className="inline-flex items-center gap-1.5 font-body-sm text-body-sm text-on-surface">
            <MapPin aria-hidden="true" className="size-4 text-text-secondary" />
            {wo.location}
          </p>
        ) : null}
        <p className="inline-flex items-center gap-1.5 font-body-sm text-body-sm text-on-surface">
          <ClipboardList aria-hidden="true" className="size-4 text-text-secondary" />
          {wo.pic_name}
        </p>
        {!adalahTeknisi ? (
          <p className="inline-flex items-center gap-1.5 font-body-sm text-body-sm text-text-secondary">
            <Phone aria-hidden="true" className="size-4" />
            {wo.pic_phone}
          </p>
        ) : null}
        {namaTeknisi ? (
          <p className="font-body-sm text-body-sm text-text-secondary">Teknisi: {namaTeknisi}</p>
        ) : null}
        {wo.target_date ? (
          <p className="font-body-sm text-body-sm text-text-secondary">
            Jadwal: {wo.target_date}
            {wo.target_time ? ` ${String(wo.target_time).slice(0, 5)}` : ""}
          </p>
        ) : null}
      </Card>

      {adalahAdmin && (wo.status === "survey" || wo.status === "scheduled") ? (
        <Card className="flex flex-col gap-3 p-4">
          <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Tugaskan Teknisi & Jadwal</h2>
          <select
            className={KELAS_INPUT}
            data-testid="wo-assign-technician"
            defaultValue={wo.assigned_technician_id ?? ""}
            ref={teknisiRef}
          >
            <option value="">Pilih teknisi</option>
            {daftarTeknisi.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nama}
              </option>
            ))}
          </select>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              className={KELAS_INPUT}
              data-testid="wo-detail-target-date"
              onChange={(e) => setTargetDate(e.target.value)}
              type="date"
              value={targetDate}
            />
            <input
              className={KELAS_INPUT}
              data-testid="wo-detail-target-time"
              onChange={(e) => setTargetTime(e.target.value)}
              type="time"
              value={targetTime}
            />
          </div>
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 font-label-md text-label-md text-on-primary disabled:opacity-60"
            data-testid="wo-assign-submit"
            disabled={assignMut.isPending}
            onClick={submitAssign}
            type="button"
          >
            {assignMut.isPending ? "Menyimpan..." : "Simpan Penugasan"}
          </button>
        </Card>
      ) : null}

      {!adalahTeknisi ? (
        <Card className="flex flex-col gap-3 p-4">
          <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Kirim Pembaruan WA</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-secondary-container px-3 font-label-md text-label-md text-on-secondary-container"
              data-testid="wo-wa-dijadwalkan"
              onClick={() => bukaWa(teksDijadwalkan)}
              type="button"
            >
              <MessageCircle aria-hidden="true" className="size-4" />
              WA Dijadwalkan
            </button>
            <button
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-secondary-container px-3 font-label-md text-label-md text-on-secondary-container"
              data-testid="wo-wa-penawaran"
              onClick={() => bukaWa(teksPenawaran)}
              type="button"
            >
              <MessageCircle aria-hidden="true" className="size-4" />
              WA Penawaran
            </button>
            <button
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-secondary-container px-3 font-label-md text-label-md text-on-secondary-container"
              data-testid="wo-wa-progres"
              onClick={() => bukaWa(teksProgres)}
              type="button"
            >
              <MessageCircle aria-hidden="true" className="size-4" />
              WA Progres
            </button>
            <button
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-secondary-container px-3 font-label-md text-label-md text-on-secondary-container"
              data-testid="wo-wa-selesai"
              onClick={() => bukaWa(teksSelesai)}
              type="button"
            >
              <MessageCircle aria-hidden="true" className="size-4" />
              WA Selesai
            </button>
          </div>
        </Card>
      ) : null}

      {adalahAdmin ? (
        <Card className="flex flex-col gap-3 p-4" data-testid="wo-keuangan">
          <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Keuangan Pekerjaan</h2>
          <div className="grid gap-1 font-body-sm text-body-sm text-text-secondary">
            <p>
              Estimasi total:{" "}
              <span className="font-semibold tabular-nums text-on-surface">
                {formatNominalWork(wo.estimated_total)}
              </span>
            </p>
            <p>Biaya material: {formatNominalWork(wo.material_cost)}</p>
            <p>Upah teknisi: {formatNominalWork(wo.technician_fee)}</p>
            <p>
              Sudah dibayar:{" "}
              <span className="tabular-nums">{formatNominalWork(totalDibayar.toString())}</span> · Sisa:{" "}
              <span className="font-semibold tabular-nums text-status-warning">{sisaTeks}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-primary-container px-3 font-label-md text-label-md text-on-primary"
              data-testid="wo-catat-pembayaran"
              onClick={() => {
                setTampilBiaya(false);
                setTampilBayar((v) => !v);
              }}
              type="button"
            >
              Catat Pembayaran
            </button>
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-surface-container px-3 font-label-md text-label-md text-on-surface-variant"
              data-testid="wo-catat-biaya"
              onClick={() => {
                setTampilBayar(false);
                setTampilBiaya((v) => !v);
              }}
              type="button"
            >
              Catat Biaya
            </button>
            {wo.status === "in_progress" && wo.proof_submitted_at ? (
              <button
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-status-success px-3 font-label-md text-label-md text-on-primary disabled:opacity-60"
                data-testid="wo-mark-completed"
                disabled={markMut.isPending}
                onClick={() => {
                  setErrorAksi(null);
                  markMut.mutate(wo.id, {
                    onError: (err) =>
                      setErrorAksi(err instanceof Error ? err.message : "Gagal menandai selesai."),
                  });
                }}
                type="button"
              >
                <CheckCircle2 aria-hidden="true" className="size-4" />
                Tandai Selesai
              </button>
            ) : null}
            {wo.status === "completed" ? (
              <button
                className="inline-flex min-h-10 items-center justify-center rounded-xl bg-surface-container px-3 font-label-md text-label-md text-on-surface-variant disabled:opacity-60"
                data-testid="wo-koreksi-mundur"
                disabled={progressMut.isPending}
                onClick={() => {
                  setErrorAksi(null);
                  progressMut.mutate(
                    { workOrderId: wo.id, status: "in_progress", progressNote: "Koreksi mundur oleh owner" },
                    {
                      onError: (err) =>
                        setErrorAksi(err instanceof Error ? err.message : "Gagal koreksi mundur."),
                    },
                  );
                }}
                type="button"
              >
                Koreksi Mundur
              </button>
            ) : null}
          </div>

          {tampilBayar ? (
            <div className="flex flex-col gap-2 rounded-xl bg-surface-container-low p-3">
              <select
                className={KELAS_INPUT}
                data-testid="wo-pay-tipe"
                onChange={(e) => setPayTipe(e.target.value as "dp" | "payment")}
                value={payTipe}
              >
                <option value="dp">DP</option>
                <option value="payment">Pelunasan</option>
              </select>
              <input
                className={KELAS_INPUT}
                data-testid="wo-pay-jumlah"
                inputMode="numeric"
                onChange={(e) => setPayJumlah(e.target.value)}
                placeholder="Nominal"
                value={payJumlah}
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  className={KELAS_INPUT}
                  data-testid="wo-pay-sumber"
                  onChange={(e) => setPaySumber(e.target.value as "KAS" | "BANK")}
                  value={paySumber}
                >
                  <option value="KAS">Kas</option>
                  <option value="BANK">Bank</option>
                </select>
                <select
                  className={KELAS_INPUT}
                  data-testid="wo-pay-metode"
                  onChange={(e) => setPayMetode(e.target.value)}
                  value={payMetode}
                >
                  <option value="TRANSFER">Transfer</option>
                  <option value="COD">COD</option>
                  <option value="QRIS">QRIS</option>
                  <option value="LAINNYA">Lainnya</option>
                </select>
              </div>
              <input
                className={KELAS_INPUT}
                data-testid="wo-pay-keterangan"
                onChange={(e) => setPayKeterangan(e.target.value)}
                placeholder="Keterangan (opsional)"
                value={payKeterangan}
              />
              <button
                className="inline-flex min-h-10 items-center justify-center rounded-xl bg-primary px-3 font-label-md text-label-md text-on-primary disabled:opacity-60"
                data-testid="wo-pay-submit"
                disabled={payMut.isPending}
                onClick={submitBayar}
                type="button"
              >
                Simpan Pembayaran
              </button>
            </div>
          ) : null}

          {tampilBiaya ? (
            <div className="flex flex-col gap-2 rounded-xl bg-surface-container-low p-3">
              <input
                className={KELAS_INPUT}
                data-testid="wo-expense-jumlah"
                inputMode="numeric"
                onChange={(e) => setBiayaJumlah(e.target.value)}
                placeholder="Nominal biaya"
                value={biayaJumlah}
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  className={KELAS_INPUT}
                  data-testid="wo-expense-beban"
                  onChange={(e) => setBiayaBeban(e.target.value as "6-6040" | "5-5010")}
                  value={biayaBeban}
                >
                  <option value="6-6040">Beban Operasional</option>
                  <option value="5-5010">HPP Jasa</option>
                </select>
                <select
                  className={KELAS_INPUT}
                  data-testid="wo-expense-sumber"
                  onChange={(e) => setBiayaSumber(e.target.value as "KAS" | "BANK" | "UTANG_SUPPLIER")}
                  value={biayaSumber}
                >
                  <option value="KAS">Kas</option>
                  <option value="BANK">Bank</option>
                  <option value="UTANG_SUPPLIER">Utang Supplier</option>
                </select>
              </div>
              <input
                className={KELAS_INPUT}
                data-testid="wo-expense-keterangan"
                onChange={(e) => setBiayaKeterangan(e.target.value)}
                placeholder="Keterangan biaya"
                value={biayaKeterangan}
              />
              <button
                className="inline-flex min-h-10 items-center justify-center rounded-xl bg-primary px-3 font-label-md text-label-md text-on-primary disabled:opacity-60"
                data-testid="wo-expense-submit"
                disabled={payMut.isPending}
                onClick={submitBiaya}
                type="button"
              >
                Simpan Biaya
              </button>
            </div>
          ) : null}

          {bayarList.length > 0 ? (
            <ul className="flex flex-col gap-1.5">
              {bayarList.map((p) => (
                <li
                  className="flex items-center justify-between gap-2 rounded-lg bg-surface-container-low px-3 py-2 font-body-sm text-body-sm text-on-surface"
                  data-testid="wo-payment-item"
                  key={p.id}
                >
                  <span>
                    {labelTipeWork(p.type)}
                    {p.keterangan ? ` · ${p.keterangan}` : ""}
                  </span>
                  <span className="font-semibold tabular-nums">{formatNominalWork(p.amount)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </Card>
      ) : null}

      <Card className="flex flex-col gap-3 p-4">
        <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Checklist</h2>
        {checklist.length === 0 ? (
          <p className="font-body-sm text-body-sm text-text-secondary">Belum ada checklist.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {checklist.map((item) => (
              <ChecklistBar
                item={item}
                key={item.id}
                onToggle={(checked) => {
                  setErrorAksi(null);
                  progressMut.mutate(
                    { workOrderId: wo.id, checklist: [{ action: "toggle", id: item.id, is_done: checked }] },
                    { onError: () => setErrorAksi("Gagal memperbarui checklist.") },
                  );
                }}
                sibuk={sibuk}
              />
            ))}
          </ul>
        )}

        {(adalahTeknisi || adalahAdmin) && wo.status !== "completed" ? (
          <div className="flex gap-2">
            <input
              className={KELAS_INPUT}
              data-testid="wo-checklist-add-input"
              onChange={(e) => setChecklistBaru(e.target.value)}
              placeholder="Tambah checklist"
              value={checklistBaru}
            />
            <button
              className="inline-flex min-h-10 shrink-0 items-center rounded-xl bg-surface-container px-3 font-label-md text-label-md text-on-surface-variant disabled:opacity-60"
              data-testid="wo-checklist-add-btn"
              disabled={sibuk}
              onClick={() => {
                const judul = checklistBaru.trim();
                if (!judul) return;
                setErrorAksi(null);
                progressMut.mutate(
                  { workOrderId: wo.id, checklist: [{ action: "add", title: judul, is_custom: true }] },
                  {
                    onSuccess: () => setChecklistBaru(""),
                    onError: () => setErrorAksi("Gagal menambah checklist."),
                  },
                );
              }}
              type="button"
            >
              Tambah
            </button>
          </div>
        ) : null}
      </Card>

      {wo.status !== "completed" ? (
        <Card className="flex flex-col gap-3 p-4">
          <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Catatan Progres</h2>
          <textarea
            className={KELAS_INPUT + " min-h-20 py-2"}
            data-testid="wo-progress-note"
            defaultValue={wo.progress_note ?? ""}
            placeholder="Tulis perkembangan pekerjaan di lapangan"
            ref={catatanRef}
          />
          <div className="flex flex-wrap gap-2">
            {wo.status === "scheduled" && (adalahTeknisi || adalahAdmin) ? (
              <button
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 font-label-md text-label-md text-on-primary disabled:opacity-60"
                data-testid="wo-mulai-kerja"
                disabled={sibuk}
                onClick={() => {
                  setErrorAksi(null);
                  progressMut.mutate(
                    { workOrderId: wo.id, status: "in_progress" },
                    { onError: () => setErrorAksi("Gagal memulai pekerjaan.") },
                  );
                }}
                type="button"
              >
                Mulai Kerjakan
              </button>
            ) : null}
            <button
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-surface-container px-4 font-label-md text-label-md text-on-surface-variant disabled:opacity-60"
              data-testid="wo-progress-save"
              disabled={sibuk}
              onClick={() => {
                setErrorAksi(null);
                progressMut.mutate(
                  { workOrderId: wo.id, progressNote: catatanRef.current?.value ?? "" },
                  { onError: () => setErrorAksi("Gagal menyimpan catatan.") },
                );
              }}
              type="button"
            >
              Simpan Catatan
            </button>
          </div>
        </Card>
      ) : null}

      <Card className="flex flex-col gap-3 p-4">
        <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Foto Lapangan</h2>
        {fotoList.length === 0 ? (
          <p className="font-body-sm text-body-sm text-text-secondary">Belum ada foto.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {fotoList.map((foto) => (
              <FotoItem foto={foto} key={foto.id} />
            ))}
          </div>
        )}
        {wo.status !== "completed" ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex flex-col gap-1 font-label-sm text-label-sm text-on-surface">
              {sibukFoto === "before" ? "Mengunggah foto sebelum..." : "Foto sebelum"}
              <input
                accept="image/jpeg,image/png,image/webp"
                className="font-body-sm text-body-sm"
                data-testid="wo-photo-before"
                disabled={sibukFoto !== null}
                onChange={(e) => {
                  const berkas = e.target.files?.[0];
                  void prosesFoto("before", berkas);
                  e.target.value = "";
                }}
                type="file"
              />
            </label>
            <label className="flex flex-col gap-1 font-label-sm text-label-sm text-on-surface">
              {sibukFoto === "after" ? "Mengunggah foto sesudah..." : "Foto sesudah"}
              <input
                accept="image/jpeg,image/png,image/webp"
                className="font-body-sm text-body-sm"
                data-testid="wo-photo-after"
                disabled={sibukFoto !== null}
                onChange={(e) => {
                  const berkas = e.target.files?.[0];
                  void prosesFoto("after", berkas);
                  e.target.value = "";
                }}
                type="file"
              />
            </label>
          </div>
        ) : null}
      </Card>

      {wo.status === "in_progress" ? (
        <Card className="flex flex-col gap-3 p-4">
          <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Ajukan Selesai</h2>
          {wo.proof_submitted_at ? (
            <div
              className="flex flex-col gap-1 rounded-xl bg-surface-container-low p-3 font-body-sm text-body-sm"
              data-testid="wo-proof-submitted"
            >
              <p className="font-semibold text-status-success">Bukti pengajuan selesai terkirim</p>
              <p className="text-text-secondary">Penerima: {wo.received_by}</p>
            </div>
          ) : (
            <>
              <input
                className={KELAS_INPUT}
                data-testid="wo-received-by"
                onChange={(e) => setReceivedBy(e.target.value)}
                placeholder="Nama penerima (mis. Ibu Ratna)"
                value={receivedBy}
              />
              <button
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 font-label-md text-label-md text-on-primary disabled:opacity-60"
                data-testid="wo-submit-proof"
                disabled={proofMut.isPending}
                onClick={() => {
                  setErrorAksi(null);
                  if (!receivedBy.trim()) {
                    setErrorAksi("Nama penerima wajib diisi.");
                    return;
                  }
                  proofMut.mutate(
                    { workOrderId: wo.id, receivedBy: receivedBy.trim() },
                    {
                      onError: (err) =>
                        setErrorAksi(err instanceof Error ? err.message : "Gagal mengajukan selesai."),
                    },
                  );
                }}
                type="button"
              >
                <CheckCircle2 aria-hidden="true" className="size-4" />
                Ajukan Selesai
              </button>
            </>
          )}
        </Card>
      ) : null}

      {wo.status === "completed" ? (
        <Card className="flex flex-col gap-2 p-4" data-testid="wo-serah-terima">
          <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Selesai & Serah Terima</h2>
          <p className="font-body-sm text-body-sm text-on-surface">
            Diterima oleh: <span className="font-semibold">{wo.received_by ?? "-"}</span>
          </p>
          <p className="font-body-sm text-body-sm text-text-secondary" data-testid="wo-completed-at">
            Selesai pada: {selesaiPada || "-"}
          </p>
          <p className="font-body-sm text-body-sm text-text-secondary">
            {sisaAngka > 0n ? `Sisa tagihan: ${formatRupiah(sisaAngka)}` : "Pembayaran lunas."}
          </p>
        </Card>
      ) : null}

      {errorAksi ? (
        <p className="font-body-sm text-body-sm text-status-danger" role="alert">
          {errorAksi}
        </p>
      ) : null}
    </main>
  );
}

export function WorkOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const wo = useWorkOrder(id);
  const members = useWorkOrderMembers();
  const { session } = useAuth();
  const { business, isPending: bizPending } = usePrimaryBusiness();

  if (wo.isPending || members.isPending || bizPending) {
    return <p className="p-6 font-body-sm text-body-sm text-text-secondary">Memuat pekerjaan...</p>;
  }

  const peranSendiri =
    (members.data ?? []).find((m) => m.user_id === session?.user?.id)?.role ??
    (business ? "owner" : null);

  if (peranSendiri && peranSendiri !== "technician" && !business) {
    return <Navigate to="/onboarding" replace />;
  }

  if (wo.error) {
    return (
      <p className="p-6 font-body-md font-medium text-status-danger" role="alert">
        Gagal memuat pekerjaan. Coba muat ulang halaman.
      </p>
    );
  }

  if (!wo.data) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-3 px-5 py-8">
        <Link className="text-xs font-semibold text-primary" to="/orders">
          ← Pesanan
        </Link>
        <p className="font-body-md text-body-md text-text-secondary">Pekerjaan tidak ditemukan.</p>
      </main>
    );
  }

  return <DetailWorkOrder peran={peranSendiri} wo={wo.data} />;
}
