# Verify Manual Founder — OPSI Custom (staging)

- [ ] V0: bundle staging `index-CFfQ0gfN.js`; console/page error 0.
- [ ] V1: dopo login owner, `/orders` tetap menampilkan Mode Switcher (tidak di-gating oleh `work_mode_enabled=false`).
- [ ] V2: REST `app_settings` mengembalikan `ai_quota_daily=0` + `feature_flags={work_mode_enabled:false, advanced_reports:false}` untuk usaha STARTER.
- [ ] V3: non-admin memanggil `admin_aktifkan_langganan` ditolak 403/42501; admin 6-arg mengisi `subscriptions.metadata` + `app_settings`.

**T8 24 Des 2026 (agent-assisted):** `scripts/device-verify-b3p.mjs` **7/7 PASS** — `/orders` Mode Switcher tampil tanpa gating setelah reload ×2, console/page error 0; screenshot `device/hp-orders-switcher.png`. **Jujur:** HP fisik `adb devices` kosong / raw CDP 9223 unreachable → Playwright HP viewport 390×844 staging, bukan verifikasi personal founder, checklist V0–V3 tetap menunggu founder.

Catatan: UI "Kuota AI: 0/hari", toggle flags, dan gating Mode Switcher **sengaja tidak ada** sesuai ACC founder "DB+OTP saja (Recommended)" (deviasi OP-7/8/9). **ACC founder Opsi A 24 Des 2026**: template OTP staging+produksi dilaporkan sudah 6 digit + link aktif (tidak perlu ubah dashboard); gate produksi menunggu soak ≥2 hari dari 24 Des (earliest **26 Des**) + trigger ACC `"ACC PRODUCTION TRACK B-3 PARTIAL"` terpisah; **belum ada `production.yml`/tag**.
