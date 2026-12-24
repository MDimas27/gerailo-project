# Verify Manual Founder — OPSI Custom (staging)

- [ ] V0: bundle staging `index-CFfQ0gfN.js`; console/page error 0.
- [ ] V1: dopo login owner, `/orders` tetap menampilkan Mode Switcher (tidak di-gating oleh `work_mode_enabled=false`).
- [ ] V2: REST `app_settings` mengembalikan `ai_quota_daily=0` + `feature_flags={work_mode_enabled:false, advanced_reports:false}` untuk usaha STARTER.
- [ ] V3: non-admin memanggil `admin_aktifkan_langganan` ditolak 403/42501; admin 6-arg mengisi `subscriptions.metadata` + `app_settings`.

Catatan: UI "Kuota AI: 0/hari", toggle flags, dan gating Mode Switcher **sengaja tidak ada** sesuai ACC founder "DB+OTP saja (Recommended)" (deviasi OP-7/8/9). ACC produksi = keputusan founder terpisah.
