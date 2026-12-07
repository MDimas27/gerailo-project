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

**Sesi 7 Des (micro-slice UI-STITCH-1a aset brand) — verdict: MERGE.**
Audit: placement aset brand **already live sejak `8252df5`** — manifest PWA
(192/512 any+maskable) + index.html (favicon 32/64, apple-touch, splash) benar;
file Stitch icon/favicon = preview 200×200 (public lebih tinggi → tidak diganti).
Delta tunggal: `apple-touch-icon.png` **opaque 180×180 `colorType=2`** (sebelumnya
RGBA/alpha — melanggar syarat Apple; RED probe + derive full-bleed dari
`icon-512.png`; tanpa dep/MCP). Produksi **`brand-assets-production-v1` →
`4f1d914`** (CI `47721383181`, bundle `index-i4rKqzIH.js`, Worker `b346d007-…`,
rollback `299f2e3d-…`, migrasi up to date). Bukti: 8/8 aset 200 + manifest 4 ikon
(staging+produksi), homescreen Android "Gerailo" (WebAPK founder-install;
screencap launcher tanpa `adb input`), mock iOS dark before/after; Vitest **372
tetap**, pgTAP **678 tetap**, lint/typecheck/build hijau. Deviasi tercatat: splash
iOS matrix = item B; iOS homescreen = founder-manual ≤24 jam. Nol perubahan
`vite.config.ts`/`index.html`/dependensi/logic. Evidence:
`docs/evidence/ui-stitch-brand/`.
Poles presentasi 3 layar Stitch (`smart_paste_whatsapp`, `kelola_pesanan`,
`detail_order_pembayaran`) → 4 route existing (`paste`, `paste-confirm`, `orders`,
`orders-detail`); produksi **`ui-stitch-order-production-v1` → `4c166b0`** (CI
`47672211390`, bundle `index-i4rKqzIH.js`, Worker `299f2e3d-6d55-44b6-a90c-746fd0d1248d`,
rollback `26bb0888-…`; migrasi "up to date" — nol DB). Kanonik: pgTAP **678**,
Vitest **358 → 372** (+14 unit RED-first: uang-ringkas 6, order-stitch-mapping 5,
qty-stepper 3). Smoke `order-stitch-smoke` **15/15 staging 15,9 dtk + 15/15
produksi 16,7 dtk**; BEFORE/AFTER 10 PNG × desktop+HP di
`docs/evidence/ui-stitch-order/`. Temuan/review sesi: F1 **bug nyata** DP > total
menghasilkan pesan generik → fix pesan `DP_MELEBIHI_TOTAL` + guard submit + CEK
negatif O3b (RED probe = run smoke gagal tersimpan, `red-dp-melebihi-total.txt`);
F2 **recurrence LESSONS #84** (PowerShell `Set-Content -Encoding utf8` menulis BOM
+ mojibake pada plan → di-restore `git checkout` + edit tool; terdeteksi oleh
pemeriksaan BOM/mojibake sendiri sebelum commit); F3 race smoke produksi O7a
(innerText sebelum render) → tunggu tombol NBE; F4 **v_stock_balance = view
existing M5** (bukan view baru; SELECT-only; dipakai `use-stock.ts`; RLS owner
teruji suite pgTAP 678 — bukti: `docs/MODULES/M5-STOCK.md` + migrasi 0002
`create view public.v_stock_balance` + 0 DDL cycle ini); F5 **klarifikasi §9**:
sticky yang ditolak = **bottom NAV ala Stitch** (LESSONS #88 — AppShell G1 tetap);
sticky CTA per layar **tidak diadopsi** karena bertabrakan `pb-24` bottom-nav —
aksi utama tetap Next Best Action (O6 menguji CTA "Order baru"; O10 menguji aksi
Tagih WA/Cetak nota); F6 **smoke 10 → 15 assert** (additif; O1–O10 beku utuh):
O2c pemisahan assert simpan, O3b edge negatif DP, O7a DRAFT tanpa stepper
(matrix #11), O7c viewport HP (bukti DoD HP), O6 CTA Order baru — pemetaan di
`docs/evidence/ui-stitch-order/retest-results.json`; F7 pairing commit
test+implementasi + RED proof terarsip = disetujui ACC; F8 cleanup: subscriptions
TEST dihapus (204), auth user/business TEST **ditahan FK `journal_entries`
RESTRICT by design** (HARD-RULES #1 — jurnal tidak pernah dihapus; tanpa PII),
tercatat `cleanup.txt`.

**Sesi 3–6 Des (window ①–④ + domain + launch-gate) — verdict: MERGE (2 tahap).**
Semua item window tuntas produksi: legal PDP (`legal-pdp-production-v1` →
`e3f19cc`), G2 Beranda (`g2-beranda-production-v1` → `556cccc`), backup harian
staging+produksi + restore test PASSED, billing slice launch
(`billing-production-v1` → `e090617`), custom domain `app.gerailo.com` + worker
same-origin (`domain-app-gerailo-production-v1` → `447dd56`), dan **launch-gate**
(`launch-gate-production-v1` → `f851ead`): landing minimal `/mulai`+`/daftar`
(DoD #5), consent PDP registrasi (DoD #8), `trial_start` 0023 TANPA parameter,
**Sentry live** (DoD #10; status page = UptimeRobot founder), fallback billing
manual (DoD #6), PostHog event live. Smoke desktop domain + launch-gate hijau
penuh; HP beranda 5/5 + legal 5/5, sisa suite tertahan batas sementara Cloudflare
pada navigasi dokumen dari IP HP (lingkungan; ACC founder 5 Des = bukan blocker).
Temuan review sesi: F1 tag fix domain dibuat pasca-docs (deviasi #75 dicatat), F2
bypass Cache Rules sw.js belum efektif (non-blocking, header origin benar), F3
aset hash `max-age=0` (backlog immutable), F4 consent registrasi — **tertutup** di
launch-gate (checkbox + gate + timestamp), F5 karakter docs rusak oleh PowerShell
backtick (sudah diperbaiki), F6 Sentry unit +3 di atas target 355 → Vitest 358
(kelebihan dicatat), F7 commit dependency lupa package.json → CI frozen-lockfile
gagal (diperbaiki; LESSONS #98.6). Kanonik: pgTAP **Files=23, Tests=678**,
Vitest **358**, lint 0 error, typecheck/build hijau. **Sisa**: iOS fisik + CEK10
founder-manual (checklist terkirim; gate pra-pilot); review pengacara legal
(Track B); UptimeRobot founder.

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
