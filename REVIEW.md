# REVIEW.md — Catatan Review PM/Tech Lead (Gerailo)

> Sumber review: `git diff`, pengecekan file langsung, dan CI. PM TIDAK mengedit
> source code — setiap temuan menuliskan instruksi perbaikan spesifik (file target +
> DoD) yang lalu dimasukkan sebagai task di `SPEC.md` §3. Review mengikuti aturan
> `rules/00–03` + `sop/HARD-RULES.md`.
>
> Severity: **P1** = bug penghalang/risiko uang/RLS/keamanan (blok MERGE) ·
> **P2** = bug fungsional/UX berarti (perbaiki sebelum close task) ·
> **P3** = catatan/nit/backlog.

## Status

Task 1 (M8 P0) **SELESAI PRODUKSI 29 Nov** — tag `m8-production-v1` → `7ab2bd0`,
Worker Version `f537c26c-f598-48e0-9a87-5db99eef62f1`, bundle `index-DnDryxyt.js`,
smoke HP produksi PASSED 2×. Task 2 (M8 P1) **SELESAI STAGING 29 Nov** — pgTAP
`Files=18, Tests=557`, Vitest 210, smoke HP PASSED 14,4 dtk (CI `46229897210` 4/4,
bundle `index-BeXK4l8B.js`); produksi menunggu deploy berikutnya. Review MERGE atas
commit `42697ab..d8cafbb`; temuan di bawah; laporan lengkap di
`plans/W4-M8-SMART-TRANSACTION.md`.

## Daftar Temuan

| ID | Tanggal | Task/Commit | File | Severity | Ringkasan | Status |
|---|---|---|---|---|---|---|
| RV-001 | 29 Nov | `9a00825` | `apps/web/src/routes/transaction.tsx` | P2 | **Bug uang: BIGINT di dalam jsonb PostgREST = number JSON** (bukan string seperti kolom int8 top-level); helper parse salah memanggil `.replace()` pada number → diam-diam jadi 0 → blok instruksi bayar tidak tampil. Tertangkap smoke HP, bukan unit test | **DIPERBAIKI** — semua angka jsonb via `parseRupiah` (menerima `string \| number`), tipe hook diperluas; tanpa `Number()` |
| RV-002 | 29 Nov | sesi smoke | — | P3 | `.env*` (gitignored ✓, tak ter-track) memuat secret plaintext dan pernah di-`cat` ke output sesi — prinsip rules/00 §8: agent tidak boleh echo/menyimpan kunci | **SELESAI** — disiplin dicatat di LESSONS #74; tidak ada secret masuk repo/evidence |
| RV-003 | 29 Nov | smoke runs gagal | staging DB | P3 | 3 order uji yatim (`ORD-20261129-004`–`006`, DRAFT) tersisa dari run smoke yang gagal sebelum alur penuh | **BACKLOG** — bersihkan via `cancel_order` (bukan hapus) pada sesi berikutnya; order `007` (SELESAI) sengaja dipertahankan sebagai bukti |
| RV-004 | 29 Nov | P1 smoke | `apps/worker/src/index.ts` | P2 | **Route POST lapor pembayaran tidak terdaftar di wiring `index.ts`** — hanya ada di `createPublicOrderRoute` (unit test lewat), sementara Worker wiring manual per-handler → staging menjawab 404 polos; tertangkap smoke HP, bukan unit test | **DIPERBAIKI** (`32a912c`) — handler POST diekspor terpisah + `app.post(...)` di `index.ts`; pelajaran: wiring index wajib dites smoke end-to-end |

## Template Temuan (salin saat mengisi)

```
### RV-### · <tanggal> · <P1|P2|P3> · <status: TERBUKA|DIPERBAIKI|SELESAI|BACKLOG>
- Konteks: <task/commit/file yang direview>
- Temuan: <gejala/bug/penyimpangan aturan + bukti (baris, output CI, screenshot)>
- Instruksi perbaikan ke Developer:
  - Target file: <path>
  - Langkah: <spesifik>
  - Definition of Done: <kriteria verifikasi — test/hijau/RED probe/dll.>
```

## Aturan Review

1. Golden test area suci (migrasi/RPC/RLS/uang/parser) wajib terbukti MERAH dulu —
   PR tanpa RED probe ditolak (rules/00 §5, `sop/HARD-RULES.md` §3).
2. Verifikasi angka: pgTAP & Vitest dari output CI (bukan klaim); hash bundle +
   Worker Version ID dicatat sebagai provenance.
3. Uang: tidak boleh ada `Number()` pada nilai BIGINT di komponen; semua via `money.ts`.
4. Jurnal/RLS/migrasi: satu penulis serial; diff di area ini diperiksa baris per baris.
5. Halaman publik (M8): cek masking PII, tanpa HPP, rate limit, tanpa cache SW `/t/*`,
   token tidak di-log penuh (rules/00 §13).
