# Verify Manual Founder — OPSI Custom (staging)

- [ ] V0: bundle staging `index-CFfQ0gfN.js`; console/page error 0.
- [ ] V1: dopo login owner, `/orders` tetap menampilkan Mode Switcher (tidak di-gating oleh `work_mode_enabled=false`).
- [ ] V2: REST `app_settings` mengembalikan `ai_quota_daily=0` + `feature_flags={work_mode_enabled:false, advanced_reports:false}` untuk usaha STARTER.
- [ ] V3: non-admin memanggil `admin_aktifkan_langganan` ditolak 403/42501; admin 6-arg mengisi `subscriptions.metadata` + `app_settings`.

**T8 24 Des 2026 (agent-assisted):** `scripts/device-verify-b3p.mjs` **7/7 PASS** — `/orders` Mode Switcher tampil tanpa gating setelah reload ×2, console/page error 0; screenshot `device/hp-orders-switcher.png`. **Jujur:** HP fisik `adb devices` kosong / raw CDP 9223 unreachable → Playwright HP viewport 390×844 staging, bukan verifikasi personal founder, checklist V0–V3 tetap menunggu founder.

Catatan: UI "Kuota AI: 0/hari", toggle flags, dan gating Mode Switcher **sengaja tidak ada** sesuai ACC founder "DB+OTP saja (Recommended)" (deviasi OP-7/8/9). **ACC founder Opsi A 24 Des 2026**: template OTP staging+produksi dilaporkan sudah 6 digit + link aktif (tidak perlu ubah dashboard); **ACC produksi `"ACC PRODUCTION TRACK B-3 PARTIAL"` + `"OVERRIDE SOAK — DEPLOY TRACK B-3 PARTIAL PRODUKSI SEKARANG"` 24 Des** → `production.yml` run **`51538476709`** @ `6fb710c` 2/2, `0039` ter-apply produksi, bundle `index-DOy5rJQc.js`, Worker `3023ec78-ef64-48c2-98d0-42bd6fa63c1b`, tag **`track-b3-partial-production-v1`**, smoke produksi read-only **9/9 PASS** (`docs/evidence/track-b3p-produksi/`: kolom `ai_quota_daily`/`feature_flags`/`subscriptions.metadata` ada di schema PostgREST produksi + guard anon RPC 6-arg 401/42501; nol tulis DB). Checklist V0–V3 di atas tetap gate verify manual founder.
