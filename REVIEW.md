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

Belum ada review — menunggu pengerjaan SPEC.md §3 Task 1 (T1.1).

## Daftar Temuan

| ID | Tanggal | Task/Commit | File | Severity | Ringkasan | Status |
|---|---|---|---|---|---|---|
| — | — | — | — | — | (kosong) | — |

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
