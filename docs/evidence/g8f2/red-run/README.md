# RED run G8f-2 Tahap A (T1, 10 Des 2026)

- **Bukti**: `hasil-red.json` (30 assertion: **PASS-flag 9 · FAIL-flag 22** —
  SEMUA GS1–GS10 gagal ≥1 properti dengan nilai lama eksak tercatat).
- **Anti RED-overtake (#115-1)**: GS0 `bundle pra-sweep = index-jAjXS8V_.js`
  (staging live saat run; bundle T0 docs-only identik dengan 0029 T7). Spec
  **throw** bila bundle bukan pra-sweep — run dijalankan SEBELUM T2 (sweep)
  di-push.
- **Sumber nilai harap**: desain eksak dikutip FILE —
  `docs/evidence/g8f2/prep-visual/sampel-desain.json` +
  `sampel-desain-baris.json` (beranda_operasional:104/24/32/136 ·
  kelola_pesanan:43/45/297 · produk_stok:92 · pengaturan_usaha:99 ·
  smart_paste_whatsapp:44).
- **Nilai lama kunci (tercatat)**: CTA beranda `bg-primary rgb(0,92,85)` /
  fontSize 16px / weight 400 (harap putih + primary-container 15px/600) ·
  hero kartu `surface-container-low/70 oklab` (harap putih) · heading 16px
  (harap 15px) · badge angka 10px/700 (harap 11px/600) · tab nonaktif
  `text-ink rgb(18,28,38)` 12px radius 12px (harap on-surface-variant 13px
  rounded-full) · badge Lunas `bg-primary-soft rgb(204,251,241)` 12px (harap
  teks status-success transparan 11px) · chip count transparan (harap
  surface-container) · chip stok `emerald-50 oklch` (harap putih +
  status-warning) · chip paket transparan/ink (harap primary-container
  on-primary) · textarea putih 16px (harap background 12px body-sm).
- **Skrip**: `tests/g8f2-sweep.spec.ts` (GS0–GS10 + fungsi ringan per halaman)
  · `scripts/cek-token-g8f2.mjs` → `docs/evidence/g8f2/cek-token/hasil.json`
  (baseline 656: A 444 · B 194 · C 18).
- **Eksekusi**: `npx playwright test tests/g8f2-sweep.spec.ts --workers=1` ·
  sesi staging fresh (`scripts/smoke-sesi.mjs --env .env.staging`) · desktop
  390×844 · 3 run (GS6 selector diperbaiki dua kali — fallback locator
  terkunci sebelum data ter-load; final = badge "Lunas" bg-primary-soft).
