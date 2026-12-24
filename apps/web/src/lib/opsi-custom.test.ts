// Track B-3 Partial — OPSI Custom golden test (OP-1..OP-6, NE-3, NE-4)
// Fixture: packages/supabase/migrations/0039_opsi_custom.sql + packages/supabase/types/db.ts
// (dibaca dari HEAD agar RED sebelum commit migrasi & types, HIJAU sesudahnya).
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = resolve(__dirname, "../../../..");
const REF = process.env.B3P_REF ?? "HEAD";

function dariHead(rel: string): string {
  try {
    return execFileSync("git", ["show", `${REF}:${rel}`], {
      cwd: ROOT,
      encoding: "utf8",
    });
  } catch {
    return "";
  }
}

const sql = () => dariHead("packages/supabase/migrations/0039_opsi_custom.sql");
const types = () => dariHead("packages/supabase/types/db.ts");

describe("OPSI Custom (JSONB kuota AI + feature flags)", () => {
  it("OP-1: app_settings.ai_quota_daily default 0 untuk STARTER", () => {
    expect(sql()).toMatch(
      /add column if not exists ai_quota_daily integer not null default 0/i,
    );
    expect(types()).toContain('"ai_quota_daily": number');
  });

  it("OP-2: ai_quota_daily > 0 dapat dikonfigurasi admin via admin_aktifkan_langganan", () => {
    expect(sql()).toContain("p_kuota_ai_daily integer default 0");
    expect(sql()).toContain("set ai_quota_daily = p_kuota_ai_daily");
    expect(sql()).toMatch(/if p_kuota_ai_daily < 0 then[\s\S]*?KUOTA_AI_TIDAK_SAH/);
  });

  it("OP-3: app_settings.feature_flags berisi tepat 2 flag boolean", () => {
    expect(sql()).toMatch(/add column if not exists feature_flags jsonb not null default/i);
    expect(sql()).toContain('"work_mode_enabled":false');
    expect(sql()).toContain('"advanced_reports":false');
    expect(types()).toContain('"feature_flags":');
  });

  it("OP-4: subscriptions.metadata terisi otomatis saat admin_aktifkan_langganan", () => {
    expect(sql()).toMatch(
      /add column if not exists metadata jsonb not null default '\{\}'::jsonb/i,
    );
    expect(sql()).toContain("metadata = v_metadata");
    expect(sql()).toContain(
      "(business_id, paket, status, mulai, berakhir, catatan, dibuat_oleh, metadata)",
    );
    expect(types()).toContain('"metadata": NonNullable<Json>');
  });

  it("OP-5: metadata.paket = STARTER, metadata.kuota_ai = p_kuota_ai_daily", () => {
    expect(sql()).toContain("v_paket text := 'STARTER'");
    expect(sql()).toContain("'paket', v_paket");
    expect(sql()).toContain("'kuota_ai', p_kuota_ai_daily");
    expect(sql()).toContain("'berakhir', v_new_berakhir");
  });

  it("OP-6: metadata.features = object boolean flag", () => {
    expect(sql()).toContain("'features', p_feature_flags");
    expect(sql()).toContain("jsonb_typeof(p_feature_flags) <> 'object'");
    expect(sql()).toMatch(/FEATURE_FLAGS_TIDAK_SAH/);
  });

  it("NE-3: admin_aktifkan_langganan menolak non-admin (42501)", () => {
    expect(sql()).toMatch(/not public\.is_app_admin\(\) then[\s\S]*?BUKAN_ADMIN/);
    expect(sql()).toMatch(/errcode = '42501'/);
  });

  it("NE-4: ai_quota_daily negatif ditolak CHECK constraint", () => {
    expect(sql()).toMatch(/check \(ai_quota_daily >= 0\)/);
  });
});
