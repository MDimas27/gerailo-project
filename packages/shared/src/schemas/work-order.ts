import { z } from "zod";

// Fase 7 Work Order — skema zod shared (kontrak payload RPC 0035, ACC 19 Des 2026).
// Uang = string BIGINT rupiah (parse/format akhir hanya via money.ts di UI).
export const workOrderStatuses = [
  "survey",
  "scheduled",
  "in_progress",
  "completed",
] as const;
export type WorkOrderStatus = (typeof workOrderStatuses)[number];

export const paymentStatuses = ["unpaid", "dp_received", "pending", "paid"] as const;
export type PaymentStatus = (typeof paymentStatuses)[number];

export const workPhotoTypes = ["before", "progress", "after"] as const;
export type WorkPhotoType = (typeof workPhotoTypes)[number];

const idSchema = z.uuid("ID tidak valid");

const tanggalSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD");

const jamSchema = z
  .string()
  .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Format jam harus HH:MM");

const rupiahPositifSchema = z
  .string()
  .trim()
  .regex(/^[1-9]\d*$/, "Nominal harus angka rupiah lebih dari 0");

const rupiahNonNegatifSchema = z
  .string()
  .trim()
  .regex(/^\d+$/, "Nominal harus angka rupiah 0 atau lebih");

export const workChecklistItemSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Judul checklist wajib diisi")
    .max(160, "Judul checklist maksimal 160 karakter"),
  is_custom: z.boolean().default(false),
});

export const createWorkOrderSchema = z.object({
  business_id: idSchema,
  title: z
    .string()
    .trim()
    .min(1, "Judul pekerjaan wajib diisi")
    .max(120, "Judul pekerjaan maksimal 120 karakter"),
  description: z
    .string()
    .trim()
    .max(1000, "Deskripsi maksimal 1000 karakter")
    .nullable()
    .optional(),
  location: z
    .string()
    .trim()
    .max(300, "Lokasi maksimal 300 karakter")
    .nullable()
    .optional(),
  pic_name: z
    .string()
    .trim()
    .min(1, "Nama PIC wajib diisi")
    .max(120, "Nama PIC maksimal 120 karakter"),
  pic_phone: z
    .string()
    .trim()
    .min(6, "Nomor PIC minimal 6 karakter")
    .max(30, "Nomor PIC maksimal 30 karakter"),
  customer_id: idSchema.nullable().optional(),
  target_date: tanggalSchema.nullable().optional(),
  target_time: jamSchema.nullable().optional(),
  estimated_total: rupiahPositifSchema,
  material_cost: rupiahNonNegatifSchema.default("0"),
  technician_fee: rupiahNonNegatifSchema.default("0"),
  checklist: z
    .array(workChecklistItemSchema)
    .max(50, "Checklist maksimal 50 item")
    .default([]),
});

export type CreateWorkOrderInput = z.infer<typeof createWorkOrderSchema>;

export const assignTechnicianSchema = z.object({
  work_order_id: idSchema,
  technician_member_id: idSchema,
  target_date: tanggalSchema,
  target_time: jamSchema,
});

export type AssignTechnicianInput = z.infer<typeof assignTechnicianSchema>;

export const rotateWorkShareTokenSchema = z.object({
  work_order_id: idSchema,
});

export type RotateWorkShareTokenInput = z.infer<typeof rotateWorkShareTokenSchema>;

export const createWorkOrderResponseSchema = z.object({
  id: idSchema,
  nomor: z.string().regex(/^WRK-\d{8}-\d{3,}$/, "Nomor work order tidak valid"),
  share_token: z
    .string()
    .regex(/^wrk_[0-9a-f]{32}$/, "Token work order tidak valid"),
  status: z.enum(workOrderStatuses),
  estimated_total: z.string(),
});

export type CreateWorkOrderResponse = z.infer<typeof createWorkOrderResponseSchema>;

export const assignTechnicianResponseSchema = z.object({
  id: idSchema,
  status: z.enum(workOrderStatuses),
  assigned_technician_id: idSchema,
  target_date: z.string().nullable(),
  target_time: z.string().nullable(),
});

export type AssignTechnicianResponse = z.infer<typeof assignTechnicianResponseSchema>;

export type RotateWorkShareTokenResponse = string;
