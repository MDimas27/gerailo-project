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

**Sesi 3–5 Des (window ①–④ + domain) — verdict: MERGE.** Semua item window tuntas
produksi: legal PDP (`legal-pdp-production-v1` → `e3f19cc`), G2 Beranda
(`g2-beranda-production-v1` → `556cccc`), backup harian staging+produksi + restore
test PASSED, billing slice launch (`billing-production-v1` → `e090617`), serta
custom domain `app.gerailo.com` + worker same-origin
(`domain-app-gerailo-production-v1` → `447dd56`, bundle `index-Bg6Bd36A.js`,
Worker `c6e3e417-…`). Smoke desktop domain hijau penuh (G1 18/18, beranda 5/5,
legal 5/5, katalog 22/22, billing 5/5); HP beranda 5/5 + legal 5/5, sisa suite
tertahan batas sementara Cloudflare pada navigasi dokumen dari IP HP (lingkungan;
ACC founder 5 Des = bukan blocker). Temuan review sesi: F1 tag fix domain dibuat
pasca-docs (deviasi #75 dicatat), F2 bypass Cache Rules sw.js belum efektif
(non-blocking, header origin benar), F3 aset hash `max-age=0` (backlog immutable),
F4 consent PDP registrasi masih gap DoD #8 (butuh ACC micro-slice), F5 karakter
docs rusak oleh PowerShell backtick (sudah diperbaiki). Kanonik: pgTAP
**Files=22, Tests=658**, Vitest **349**, lint 0 error, typecheck/build hijau.

**M8 selesai kecuali 3 item kecil P1:** Task 1 (P0) produksi (`m8-production-v1`),
Task 2 (P1 lapor pembayaran) produksi + Task 3 (Pengaturan) produksi
(`m8-production-v2` → `aac71da`, Worker `397c1279-…`, bundle `index-CWiyMheW.js`;
smoke produksi P0 18,4 dtk + P1 15,3 dtk + T10 17,0 dtk — desktop mode karena
WAF/CF menahan IP HP sementara). Sisa backlog M8: PDF print, resi link-tracking,
template update WA. Review MERGE atas `42697ab..` terkini; temuan RV-001–RV-004
di bawah; laporan lengkap di `plans/W4-M8-SMART-TRANSACTION.md`.

## Daftar Temuan

| ID | Tanggal | Task/Commit | File | Severity | Ringkasan | Status |
|---|---|---|---|---|---|---|
| RV-001 | 29 Nov | `9a00825` | `apps/web/src/routes/transaction.tsx` | P2 | **Bug uang: BIGINT di dalam jsonb PostgREST = number JSON** (bukan string seperti kolom int8 top-level); helper parse salah memanggil `.replace()` pada number → diam-diam jadi 0 → blok instruksi bayar tidak tampil. Tertangkap smoke HP, bukan unit test | **DIPERBAIKI** — semua angka jsonb via `parseRupiah` (menerima `string \| number`), tipe hook diperluas; tanpa `Number()` |
| RV-002 | 29 Nov | sesi smoke | — | P3 | `.env*` (gitignored ✓, tak ter-track) memuat secret plaintext dan pernah di-`cat` ke output sesi — prinsip rules/00 §8: agent tidak boleh echo/menyimpan kunci | **SELESAI** — disiplin dicatat di LESSONS #74; tidak ada secret masuk repo/evidence |
| RV-003 | 29 Nov | smoke runs gagal | staging DB | P3 | 3 order uji yatim (`ORD-20261129-004`–`006`, DRAFT) tersisa dari run smoke yang gagal sebelum alur penuh | **BACKLOG** — bersihkan via `cancel_order` (bukan hapus) pada sesi berikutnya; order `007` (SELESAI) sengaja dipertahankan sebagai bukti |
| RV-004 | 29 Nov | P1 smoke | `apps/worker/src/index.ts` | P2 | **Route POST lapor pembayaran tidak terdaftar di wiring `index.ts`** — hanya ada di `createPublicOrderRoute` (unit test lewat), sementara Worker wiring manual per-handler → staging menjawab 404 polos; tertangkap smoke HP, bukan unit test | **DIPERBAIKI** (`32a912c`) — handler POST diekspor terpisah + `app.post(...)` di `index.ts`; pelajaran: wiring index wajib dites smoke end-to-end |
| RV-005 | 29 Nov | T10 smoke | `tests/m8-t10-smoke.spec.ts` | P3 | Klik via `getByText` pada teks tombol tidak selalu memicu handler React; sesi HP bisa expired tengah run; Chrome HP sesekali diblok WAF/CF ke domain staging | **DIPERBAIKI** — smoke memakai `getByRole("button")`, salin sesi fresh + mode desktop dua-lingkungan (`SMOKE_DESKTOP`/`SMOKE_SESSION_JSON`); dibuat idempoten |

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
