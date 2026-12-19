// Fase 7 Work Order — hooks TanStack Query + panggilan RPC (single source DB).
// Uang BIGINT selalu string di aplikasi; kirim ke RPC via rpcAmount/parseRupiah
// (money.ts). Foto diunggah ke bucket privat `work-order-photos` lalu metadata
// didaftarkan lewat update_work_progress.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { parseRupiah } from "@gerailo/shared";

import { rpcAmount } from "@/lib/rpc-amount";
import { supabase } from "@/lib/supabase";

export type WorkOrderStatus = "survey" | "scheduled" | "in_progress" | "completed";
export type WorkPaymentStatus = "unpaid" | "pending" | "dp_received" | "paid";
export type WorkPhotoType = "before" | "progress" | "after";
export type WorkRole = "owner" | "admin" | "technician";

type JsonInput =
  | string
  | number
  | boolean
  | null
  | JsonInput[]
  | { [key: string]: JsonInput | undefined };

export type WorkChecklistItem = {
  id: string;
  work_order_id: string;
  title: string;
  is_custom: boolean;
  order_index: number;
  is_done: boolean;
  done_at: string | null;
  done_by: string | null;
  created_at: string;
  updated_at: string;
};

export type WorkPhotoItem = {
  id: string;
  work_order_id: string;
  type: WorkPhotoType;
  storage_path: string;
  caption: string | null;
  uploaded_by: string;
  uploaded_at: string;
  created_at: string;
};

export type WorkPaymentItem = {
  id: string;
  work_order_id: string;
  type: "dp" | "payment" | "expense";
  amount: string;
  method: string | null;
  sumber: "KAS" | "BANK" | "UTANG_SUPPLIER";
  beban_kode: string | null;
  keterangan: string | null;
  received_at: string;
  recorded_by: string;
  created_at: string;
};

export type WorkOrderRecord = {
  id: string;
  business_id: string;
  customer_id: string | null;
  nomor: string;
  share_token: string;
  status: WorkOrderStatus;
  title: string;
  description: string | null;
  location: string | null;
  pic_name: string;
  pic_phone: string;
  assigned_technician_id: string | null;
  target_date: string | null;
  target_time: string | null;
  estimated_total: string;
  material_cost: string;
  technician_fee: string;
  dp_received: string;
  payment_status: WorkPaymentStatus;
  progress_note: string | null;
  proof_submitted_at: string | null;
  proof_submitted_by: string | null;
  received_by: string | null;
  received_at: string | null;
  completed_at: string | null;
  completed_by: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  work_checklists?: WorkChecklistItem[];
  work_photos?: WorkPhotoItem[];
  work_payments?: WorkPaymentItem[];
};

export type BusinessMemberRow = {
  id: string;
  business_id: string;
  user_id: string;
  nama: string;
  role: WorkRole;
  accepted_at: string | null;
};

const KUNCI = "work-orders";
const SELECT_LENGKAP = "*, work_checklists(*), work_photos(*), work_payments(*)";

export function useWorkOrders() {
  return useQuery({
    queryKey: [KUNCI],
    queryFn: async (): Promise<WorkOrderRecord[]> => {
      const { data, error } = await supabase
        .from("work_orders")
        .select(SELECT_LENGKAP)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as WorkOrderRecord[];
    },
  });
}

export function useWorkOrder(id: string | undefined) {
  return useQuery({
    queryKey: [KUNCI, id],
    enabled: Boolean(id),
    queryFn: async (): Promise<WorkOrderRecord | null> => {
      if (!id) return null;
      const { data, error } = await supabase
        .from("work_orders")
        .select(SELECT_LENGKAP)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as unknown as WorkOrderRecord | null;
    },
  });
}

export function useWorkOrderMembers() {
  return useQuery({
    queryKey: ["work-order-members"],
    queryFn: async (): Promise<BusinessMemberRow[]> => {
      const { data, error } = await supabase
        .from("business_members")
        .select("id,business_id,user_id,nama,role,accepted_at")
        .order("nama");
      if (error) throw error;
      return (data ?? []) as unknown as BusinessMemberRow[];
    },
  });
}

export type BuatWorkOrderInput = {
  businessId: string;
  title: string;
  description?: string;
  location?: string;
  picName: string;
  picPhone: string;
  customerId?: string | null;
  targetDate?: string | null;
  targetTime?: string | null;
  estimatedTotal: string;
  materialCost?: string;
  technicianFee?: string;
  checklist?: { title: string; is_custom?: boolean }[];
};

export function useCreateWorkOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: BuatWorkOrderInput) => {
      const { data, error } = await supabase.rpc("create_work_order", {
        p_business_id: input.businessId,
        p_title: input.title,
        p_description: (input.description ?? null) as unknown as string,
        p_location: (input.location ?? null) as unknown as string,
        p_pic_name: input.picName,
        p_pic_phone: input.picPhone,
        p_customer_id: (input.customerId ?? null) as unknown as string,
        p_target_date: (input.targetDate ?? null) as unknown as string,
        p_target_time: (input.targetTime ?? null) as unknown as string,
        p_estimated_total: rpcAmount(parseRupiah(input.estimatedTotal)),
        p_material_cost: rpcAmount(parseRupiah(input.materialCost ?? "0")),
        p_technician_fee: rpcAmount(parseRupiah(input.technicianFee ?? "0")),
        p_checklist: (input.checklist ?? []) as unknown as JsonInput,
      });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: [KUNCI] });
      return data as unknown as {
        id: string;
        nomor: string;
        share_token: string;
        status: WorkOrderStatus;
      };
    },
  });
}

export function useAssignTechnician() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      workOrderId: string;
      technicianMemberId: string;
      targetDate?: string | null;
      targetTime?: string | null;
    }) => {
      const { data, error } = await supabase.rpc("assign_technician", {
        p_work_order_id: input.workOrderId,
        p_technician_member_id: input.technicianMemberId,
        p_target_date: (input.targetDate ?? null) as unknown as string,
        p_target_time: (input.targetTime ?? null) as unknown as string,
      });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: [KUNCI] });
      return data;
    },
  });
}

export type ChecklistOpWork =
  | { action: "add"; title: string; is_custom?: boolean }
  | { action: "toggle"; id: string; is_done: boolean }
  | { action: "rename"; id: string; title: string }
  | { action: "delete"; id: string };

export type FotoBaruWork = {
  type: WorkPhotoType;
  storage_path: string;
  caption?: string;
};

export function useUpdateWorkProgress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      workOrderId: string;
      status?: WorkOrderStatus;
      progressNote?: string;
      checklist?: ChecklistOpWork[];
      photos?: FotoBaruWork[];
      targetDate?: string | null;
      targetTime?: string | null;
      paymentStatus?: "pending" | "unpaid";
    }) => {
      const { data, error } = await supabase.rpc("update_work_progress", {
        p_work_order_id: input.workOrderId,
        p_status: input.status,
        p_progress_note: input.progressNote,
        p_checklist: input.checklist as unknown as JsonInput,
        p_photos: input.photos as unknown as JsonInput,
        p_target_date: input.targetDate as unknown as string | undefined,
        p_target_time: input.targetTime as unknown as string | undefined,
        p_payment_status: input.paymentStatus,
      });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: [KUNCI] });
      return data;
    },
  });
}

export type BiayaTambahanWork = {
  amount: string;
  beban_kode: "5-5010" | "6-6040";
  sumber: "KAS" | "BANK" | "UTANG_SUPPLIER";
  keterangan?: string;
};

export function useSubmitCompletionProof() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      workOrderId: string;
      receivedBy: string;
      biayaTambahan?: BiayaTambahanWork[];
    }) => {
      const { data, error } = await supabase.rpc("submit_completion_proof", {
        p_work_order_id: input.workOrderId,
        p_received_by: input.receivedBy,
        p_biaya_tambahan: (input.biayaTambahan ?? []) as unknown as JsonInput,
      });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: [KUNCI] });
      return data;
    },
  });
}

export function useMarkCompleted() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (workOrderId: string) => {
      const { data, error } = await supabase.rpc("mark_completed", {
        p_work_order_id: workOrderId,
      });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: [KUNCI] });
      return data;
    },
  });
}

export function useRecordWorkPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      workOrderId: string;
      tipe: "dp" | "payment" | "expense";
      jumlah: string;
      sumber?: "KAS" | "BANK" | "UTANG_SUPPLIER";
      metode?: string;
      bebanKode?: "5-5010" | "6-6040";
      keterangan?: string;
    }) => {
      const { data, error } = await supabase.rpc("record_work_payment", {
        p_work_order_id: input.workOrderId,
        p_tipe: input.tipe,
        p_jumlah: rpcAmount(parseRupiah(input.jumlah)),
        p_sumber: input.sumber,
        p_metode: input.metode,
        p_beban_kode: input.bebanKode,
        p_keterangan: input.keterangan,
      });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: [KUNCI] });
      return data;
    },
  });
}

export function useRotateWorkShareToken() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (workOrderId: string) => {
      const { data, error } = await supabase.rpc("rotate_work_share_token", {
        p_work_order_id: workOrderId,
      });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: [KUNCI] });
      return data;
    },
  });
}

function ekstensiFoto(mime: string): string {
  if (mime === "image/png") return "png";
  if (mime === "image/jpeg") return "jpg";
  return "webp";
}

/** Unggah berkas foto ke bucket privat lalu kembalikan path metadata. */
export async function unggahFotoWorkOrder(input: {
  businessId: string;
  workOrderId: string;
  berkas: Blob;
}): Promise<string> {
  const ext = ekstensiFoto(input.berkas.type);
  const path = `${input.businessId}/${input.workOrderId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("work-order-photos").upload(path, input.berkas, {
    contentType: input.berkas.type,
    upsert: false,
  });
  if (error) throw error;
  return path;
}
