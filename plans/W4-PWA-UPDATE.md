# W4-PWA-UPDATE — Pembaruan aplikasi PWA (Opsi A: cek berkala + toast)

> dibuat 3 Des 2026 · status: **SELESAI — PRODUKSI 3 Des 2026 (tag
> `pwa-update-production-v1` → `6b7b997`)** · ACC founder 3 Des · micro-slice
> terpisah, bukan koreksi Slice B (~9 hari lebih awal dari batas ≤16 Des).

## Hasil eksekusi staging (3 Des)

- Implementasi TANPA `virtual:pwa-register` (mode autoUpdate plugin memasang
  auto-reload diam-diam — diverifikasi di `register.js:40-47`); registrasi manual
  idempoten + `registration.update()` tiap 45 menit & saat tab kembali aktif;
  pemicu toast = `controllerchange` + guard "bukan instalasi pertama";
  `vite:preloadError` → reload paksa sekali (guard `sessionStorage`).
- Toast global `PembaruanAplikasi` ("Versi baru tersedia. — Muat ulang"), reload
  HANYA saat tombol diklik; tidak ada auto-reload.
- Unit test guard **5 hijau** (Vitest total **306**), typecheck/lint/build/mojibake hijau.
- **Verifikasi toast end-to-end (vite preview, deterministik)**:
  SW v1 mengontrol halaman → `sw.js` diubah (simulasi deploy) →
  `registration.update()` → **toast tampil** → klik "Muat ulang" → halaman reload
  → **toast tidak muncul lagi** (bukti `docs/evidence/pwa-update/
  toast-verification.json` + 2 screenshot).
- CI staging `47021201742` 4/4 (deploy staging dengan fitur).

## Diagnosis (fakta terukur 3 Des 2026, staging)

- Header `/` dan `/sw.js`: `Cache-Control: public, max-age=0, must-revalidate`
  → cache HTTP sudah benar (bukan sumber masalah).
- `sw.js`: `skipWaiting` + `clientsClaim` aktif (mode `autoUpdate`); registrasi
  injeksi plugin hanya `navigator.serviceWorker.register('/sw.js')` → **tidak ada**
  cek update berkala maupun pemberitahuan versi baru.
- Siklus PWA standar (koreksi founder): **F5 pertama** = SW baru terpasang &
  aktif, tetapi halaman yang dirender masih dari precache lama; **F5 kedua** =
  versi baru tampil; incognito selalu segar; user asli = tutup semua tab lalu
  buka (tanpa skema update: satu kali buka di belakang setiap deploy).
- Perilaku cache **bukan regresi Slice B**; verifikasi staging lanjut dengan
  incognito sampai skema ini terpasang.

## 3 langkah (urutan beku, PLAN dibekukan)

| # | Langkah | File utama | Bukti |
|---|---|---|---|
| 1 | Registrasi manual `virtual:pwa-register` (plugin mendeteksi pemakaian → tidak dobel injeksi; **`vite.config.ts` TIDAK diubah**): `registerSW({ immediate: true, onRegisteredSW })` + `registration.update()` tiap 30–60 menit + pada `visibilitychange`/fokus. | `apps/web/src/lib/pwa-update.ts`, `apps/web/src/main.tsx` | unit test helper + build |
| 2 | Toast global "Versi baru tersedia — Muat ulang" (non-blocking; tombol memanggil `updateSW(true)`). Pemicu = **`controllerchange`** dengan guard "bukan instalasi pertama" (BUKAN `onNeedRefresh` — callback itu hanya hidup di mode `prompt`). | `apps/web/src/components/pembaruan-aplikasi.tsx`, `main.tsx` | manual 2-deploy + smoke |
| 3 | Penanganan versi campur: `vite:preloadError` / dynamic import gagal / chunk 404 di bundle lama → **reload paksa sekali** (guard `sessionStorage`, anti-loop). | `apps/web/src/lib/pwa-update.ts` | unit test guard + manual |

## Detail teknis wajib (syarat ACC founder)

- (a) Pemicu toast = `controllerchange` + guard instalasi pertama; **bukan**
  `onNeedRefresh` (tidak akan pernah muncul di mode autoUpdate).
- (b) Reload **hanya** saat tombol diklik — tidak ada auto-reload siluman
  (risiko kehilangan isian Smart Paste/form produk).
- (c) Versi campur: dynamic import gagal/chunk 404 → reload paksa **sekali**
  (anti-loop via `sessionStorage`).
- (d) `skipWaiting` + `clientsClaim` DIPERTAHANKAN.
- (e) `vite.config.ts` tetap utuh (pembekuan Slice B tidak dilanggar).

## DoD

- [x] Toast muncul setelah deploy baru (SW v1 → sw.js berubah → `update()` →
      toast; klik → versi baru) dan **tidak** muncul pada instalasi pertama
      (verifikasi lokal `toast-verification.json` + produksi `verifikasi-produksi.json`).
- [x] Tidak ada auto-reload (registrasi manual; plugin autoUpdate tidak dipakai);
      reload hanya dari tombol toast — kecuali jalur error versi campur sekali.
- [x] Unit test: predicate guard toast + guard reload-sekali (**5 hijau**;
      Vitest 301 → **306**).
- [x] Build/lint/typecheck/mojibake hijau; CI staging **`47021201742`** 4/4 →
      `production.yml` **`47022081120`** (approval) → smoke **PASSED 18,5 dtk
      (22 CEK)** → **tag `pwa-update-production-v1` → `6b7b997`** sebelum docs.
- [x] Evidence `docs/evidence/pwa-update/` + provenance (bundle
      `index-CCU7pcNq.js`, Worker `25e85f1d-…`, rollback `9b12c8f4-…`).
- [x] AGENTS + LESSONS #91 diperbarui; ROADMAP ditandai selesai (3 Des, ≤16 Des).

## Risiko & rollback

| Risiko | Mitigasi |
|---|---|
| Dobel registrasi SW | Pakai `virtual:pwa-register` → plugin auto-detect, tidak injeksi ganda |
| Toast berulang tiap reload | Guard `sessionStorage` per versi + hanya setelah kontrol berganti |
| Reload loop pada chunk 404 | Flag sekali per sesi (`sessionStorage`) |
| Mengganggu input seller | Toast non-blocking, reload hanya manual (syarat b) |

Rollback: revert 1–3 commit micro-slice; Worker rollback baseline dicatat saat
deploy (pola #75). Tidak menyentuh DB.

## BACKLOG (di luar micro-slice)

- Aset ber-hash `Cache-Control: immutable` (perf; butir 4).
- Interval cek update dapat disetel ulang bila uji lapangan menunjukkan kebutuhan.
