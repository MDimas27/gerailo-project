# Produksi Deploy M1 Extended — 16 Des 2026

- **Tag rilis**: `m1-extended-production-v1` (annotated object `249a02ae6a3a7dd67bdf87ec7c4839c3c6fd302b`) → commit `0c3911d454cdc6666157f916ba3e6b6ed1f2fc04` (`0c3911d`)
- **Workflow**: `production.yml` (workflow_dispatch, ref `main`) — **run `49704751029`** @ `1cbe2c3` (`1cbe2c3` = `0c3911d` + commit docs penutup; `git diff --name-only 0c3911d..1cbe2c3` = **nol berkas kode aplikasi**, hanya docs/evidence/plans) — **2/2 job SUCCESS**: `quality`, `deploy-production`
- **Approval environment `production`**: MDimas27 (ACC founder 16 Des 2026 — production deploy M1 Extended)
- **Migrasi production ter-apply** (log `supabase db push`): `0030_onboarding_step.sql`, `0031_create_sample_order.sql` → `Finished supabase db push.`
- **Web bundle production**: `index-CUgQdm5P.js` (CSS `index-luIZDu4S.css`); aset `GET /assets/index-CUgQdm5P.js` = **200** (len 1.269.358)
- **Worker production Version ID**: **`e9b9ac9b-9df8-477d-89ab-1fb3efb518a5`**
- **Rollback target Worker**: `93e4bac6-2dd6-4a8a-9093-27cbe6f168f4` (G8i; bundle `index-D46-o4_2.js`) — rollback via `wrangler versions rollback`
- **Health**: `GET /api/health` = 200 `{"status":"ok","service":"gerailo-worker"}`; `GET /` = 200 (script src `index-CUgQdm5P.js`)
- **Verifikasi produksi (run lokal Playwright vs bundle production `index-CUgQdm5P.js`)**:
  - `tests/m1-extended-smoke.spec.ts`: **88/88 assertion PASS** (16 test, 50.5 dtk) — `produksi/m1-extended/`
  - `tests/m1-auth-smoke.spec.ts`: **73/73 assertion PASS** (11 test, 28.3 dtk) — `produksi/m1-base/`
  - `scripts/probe-guard-publik-m1x.mjs`: **10/10 PASS** — `produksi/guard-publik/`
- **Soak**: mulai **16 Des 2026** → ≥2 hari (18 Des) sebelum checkpoint 19 Des; monitoring error rate/performa/feedback.
- **Catatan**: `production.yml` mensyaratkan `github.ref == 'refs/heads/main'` (tidak bisa dispatch langsung pada ref tag). Karena docs penutup `1cbe2c3` sudah di-commit setelah tag, dispatch dari `main` memuat diff docs-only; kode aplikasi yang dibangun identik dengan commit tag `0c3911d`.
- **P2/P1 (W4-0032)**: P1.0 pre-check multi-usaha (read-only) boleh jalan sekarang; P1.1 migrasi `0032_status_toko.sql` menunggu soak OK + checkpoint (sesuai arahan founder).
