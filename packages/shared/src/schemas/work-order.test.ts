import { describe, expect, it } from "vitest";

import {
  assignTechnicianResponseSchema,
  assignTechnicianSchema,
  createWorkOrderResponseSchema,
  createWorkOrderSchema,
  rotateWorkShareTokenSchema,
} from "./work-order.js";

const SITI = {
  business_id: "b3500000-0000-4000-8000-000000000001",
  title: "Servis AC Siti",
  description: "Cuci AC 2 unit",
  location: "Jl. Melati No. 45",
  pic_name: "Siti",
  pic_phone: "081234567890",
  customer_id: null,
  target_date: "2026-12-20",
  target_time: "09:00",
  estimated_total: "500000",
  material_cost: "150000",
  technician_fee: "100000",
  checklist: [{ title: "Cek unit", is_custom: false }],
};

describe("work-order schemas", () => {
  it("createWorkOrderSchema menerima payload Siti lengkap", () => {
    const parsed = createWorkOrderSchema.parse(SITI);
    expect(parsed.estimated_total).toBe("500000");
    expect(parsed.material_cost).toBe("150000");
    expect(parsed.technician_fee).toBe("100000");
    expect(parsed.checklist).toHaveLength(1);
  });

  it("createWorkOrderSchema menerapkan default material/fee/checklist", () => {
    const parsed = createWorkOrderSchema.parse({
      business_id: SITI.business_id,
      title: "Servis minimal",
      pic_name: "Siti",
      pic_phone: "081234567890",
      estimated_total: "100000",
    });
    expect(parsed.material_cost).toBe("0");
    expect(parsed.technician_fee).toBe("0");
    expect(parsed.checklist).toEqual([]);
    expect(parsed.description).toBeUndefined();
  });

  it("createWorkOrderSchema menerima field opsional null", () => {
    const parsed = createWorkOrderSchema.parse({
      ...SITI,
      description: null,
      location: null,
      customer_id: null,
      target_date: null,
      target_time: null,
    });
    expect(parsed.description).toBeNull();
    expect(parsed.target_date).toBeNull();
  });

  it.each(["0", "-1", "-500", "12.5", "abc", "", "1e5"])(
    "createWorkOrderSchema menolak estimated_total tidak valid: %s",
    (nilai) => {
      expect(() => createWorkOrderSchema.parse({ ...SITI, estimated_total: nilai })).toThrow();
    },
  );

  it.each(["-1", "-100", "1.5", "abc"])(
    "createWorkOrderSchema menolak material_cost negatif/non-integer: %s",
    (nilai) => {
      expect(() => createWorkOrderSchema.parse({ ...SITI, material_cost: nilai })).toThrow();
    },
  );

  it("createWorkOrderSchema menolak technician_fee tidak valid", () => {
    expect(() => createWorkOrderSchema.parse({ ...SITI, technician_fee: "-1" })).toThrow();
  });

  it("createWorkOrderSchema menolak title/pic kosong dan kepanjangan", () => {
    expect(() => createWorkOrderSchema.parse({ ...SITI, title: "   " })).toThrow();
    expect(() => createWorkOrderSchema.parse({ ...SITI, title: "a".repeat(121) })).toThrow();
    expect(() => createWorkOrderSchema.parse({ ...SITI, pic_name: "" })).toThrow();
    expect(() => createWorkOrderSchema.parse({ ...SITI, description: "a".repeat(1001) })).toThrow();
    expect(() => createWorkOrderSchema.parse({ ...SITI, location: "a".repeat(301) })).toThrow();
  });

  it("createWorkOrderSchema menolak pic_phone terlalu pendek", () => {
    expect(() => createWorkOrderSchema.parse({ ...SITI, pic_phone: "0812" })).toThrow();
  });

  it("createWorkOrderSchema menolak checklist item kosong/kepanjangan", () => {
    expect(() =>
      createWorkOrderSchema.parse({ ...SITI, checklist: [{ title: "   " }] }),
    ).toThrow();
    expect(() =>
      createWorkOrderSchema.parse({ ...SITI, checklist: [{ title: "a".repeat(161) }] }),
    ).toThrow();
  });

  it("createWorkOrderSchema menolak UUID tidak valid", () => {
    expect(() =>
      createWorkOrderSchema.parse({ ...SITI, business_id: "bukan-uuid" }),
    ).toThrow();
    expect(() =>
      createWorkOrderSchema.parse({ ...SITI, customer_id: "123" }),
    ).toThrow();
  });

  it("assignTechnicianSchema menerima payload valid dan menolak tanggal/jam salah", () => {
    const ok = assignTechnicianSchema.parse({
      work_order_id: SITI.business_id,
      technician_member_id: "b3500000-0000-4000-8000-000000000003",
      target_date: "2026-12-21",
      target_time: "10:00",
    });
    expect(ok.target_date).toBe("2026-12-21");

    expect(() =>
      assignTechnicianSchema.parse({ ...ok, target_date: "21-12-2026" }),
    ).toThrow();
    expect(() =>
      assignTechnicianSchema.parse({ ...ok, target_time: "10" }),
    ).toThrow();
    expect(() =>
      assignTechnicianSchema.parse({ ...ok, technician_member_id: "x" }),
    ).toThrow();
  });

  it("rotateWorkShareTokenSchema menerima work_order_id UUID dan menolak selainnya", () => {
    expect(
      rotateWorkShareTokenSchema.parse({ work_order_id: SITI.business_id }).work_order_id,
    ).toBe(SITI.business_id);
    expect(() => rotateWorkShareTokenSchema.parse({ work_order_id: "abc" })).toThrow();
  });

  it("createWorkOrderResponseSchema memvalidasi respons RPC", () => {
    const parsed = createWorkOrderResponseSchema.parse({
      id: SITI.business_id,
      nomor: "WRK-20261219-001",
      share_token: "wrk_0123456789abcdef0123456789abcdef",
      status: "survey",
      estimated_total: "500000",
    });
    expect(parsed.status).toBe("survey");
    expect(() =>
      createWorkOrderResponseSchema.parse({
        ...parsed,
        nomor: "WRK-SALAH",
      }),
    ).toThrow();
    expect(() =>
      createWorkOrderResponseSchema.parse({
        ...parsed,
        share_token: "0123456789abcdef0123456789abcdef",
      }),
    ).toThrow();
  });

  it("assignTechnicianResponseSchema memvalidasi respons RPC", () => {
    const parsed = assignTechnicianResponseSchema.parse({
      id: SITI.business_id,
      status: "scheduled",
      assigned_technician_id: "b3500000-0000-4000-8000-000000000003",
      target_date: "2026-12-21",
      target_time: "10:00:00",
    });
    expect(parsed.status).toBe("scheduled");
    expect(() =>
      assignTechnicianResponseSchema.parse({ ...parsed, status: "completed-lain" }),
    ).toThrow();
  });
});
