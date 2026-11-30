# W4-SSOT-V2-1 — Revisi SSoT `Gerailo_Blueprint.md` v2.0 → v2.1

> dibuat oleh /ecc-plan pada 30 Nov 2026 · status: DRAFT
> Kontrak: ACC founder 2 pesan ("Kontrak Revisi SSoT v2.1" + "ACC Gate PREP").
> Sesi docs-only — TANPA kode/migrasi/RPC/RLS/jurnal/test/deploy/tag.

## Tujuan sesi

Menerbitkan `docs/SSOT/Gerailo_Blueprint.md` **v2.1** sesuai kontrak founder:
(1) penyamaan blueprint dengan realita produksi (ADR-10 Workers+Hono, URL
`/t/:token` + `/toko/:slug`, tulis publik staging-only, rules/00 §13–§14 naik ke
§7.4, katalog = filter produk master M2, Smart Paste = modul inti, jurnal
double-entry immutable, `orders.source` = migrasi Fase 2, PostHog events Fase 1);
(2) penguatan narasi bisnis §1–4 + framing rilis (pra-rilis publik; MVP publik =
M1–M8 + M9 Fase 1 + STARTER); (3) terminologi baru (hapus "pasca-launch"/"fitur
lanjutan setelah launch"/"Bulan 2+" → "backlog pengembangan berikutnya"); (4)
pointer AGENTS + PDF artefak v2.1 + evidence checklist.

**Kondisi staging/produksi setelah sesi:** TIDAK BERUBAH secara fungsional —
bundle staging tetap `index-37yR0Fr3.js`, produksi tetap `index-CWiyMheW.js`
(Worker `397c1279-…`); pgTAP kanonik tetap **`Files=18, Tests=557`**, Vitest
**213**; tanpa deploy produksi, tanpa tag. Yang berubah hanya dokumen repo.

## Konteks yang dibaca

- [x] AGENTS.md (PROSES WAJIB + status proyek)
- [x] sop/HARD-RULES.md (6 aturan keras)
- [x] LESSONS-LEARNED.md #50–#77 + backlog + "PERLU SSoT v1.x"
- [x] rules/00-iron-rules.md (§12 hierarki dokumen; §13–§14 naik ke SSoT)
- [x] docs/TECH-STACK.md (ADR-10) · docs/ROADMAP.md (W1–W4 + DoD 13)
- [x] docs/MODULES/M9-DIGITAL-CATALOG.md · plans/W4-M8-SMART-TRANSACTION.md (terakhir, semua [x])
- [x] plans/TEMPLATE-PLAN.md · sop/SWARM-DISCIPLINE.md
- [x] Kontrak founder: "Kontrak Revisi SSoT v2.1" + "ACC Gate PREP" (2 pesan)
- [ ] docs/DATA-MODEL.md / API-CONTRACTS.md / ACCOUNTING-RULES.md — **tidak dimodifikasi**; dikutip silang di §19–21 (peta dokumen) tanpa mengubah isinya
- N/A: skills/<modul> (tidak ada modul kode), rules/01–03 (tidak menyentuh jurnal/parser/git-deploy khusus — #03 hanya "commit kecil + tanpa deploy manual" yang dipatuhi)

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| C0 | Add baseline SSoT v2.0 **apa adanya** (`.md` + `.pdf`, tanpa diubah satu kata pun) → commit → push → CI | docs | `docs/SSOT/Gerailo_Blueprint.md`, `docs/SSOT/Gerailo_Blueprint.pdf` | [ ] |
| C1 | **§10 arsitektur = realita ADR-10**: tabel stack (Workers+Hono SATU Worker `/api/*`+aset statis, TanStack Query, Tailwind+shadcn, zod, vite-plugin-pwa, Sentry+PostHog, monorepo pnpm); §10.2 pola endpoint `/api/public/...` + RPC SECURITY DEFINER whitelist + rate limit + no-store + 404 non-ungkap; §10.3 tetap (VITE_* = publik) + rujuk rules/00 §8; §10.5 ditulis ulang (Worker = backend; Edge Functions tidak dipakai); rujuk `docs/TECH-STACK.md` | docs | `docs/SSOT/Gerailo_Blueprint.md` §10 | [ ] |
| C2 | **§7 halaman publik = aturan produksi**: URL terkunci `/toko/:slug` (§7.1) + `/t/:token` (§7.2, slug dibuang); §7.4 → 11 butir (Redaksi R1 kontrak: staging-only write, token ≥128-bit + rotasi 404, masking HPP eksplisit di pembeli DAN katalog, label terverifikasi pasca-konfirmasi seller, SW no-cache `/t/*`, chip status stok boleh/angka dilarang) + rujuk silang rules/00 §13–§14; §11.2 domain structure disamakan; §20 baris URL/endpoint | docs | `docs/SSOT/Gerailo_Blueprint.md` §7, §11.2, §20 | [ ] |
| C3 | **§1–4 narasi bisnis dimatangkan** (prioritas founder): blok siapa/kondisi/masalah/tujuan (6 poin instruksi Bagian 4); framing rilis di §1 (pra-rilis publik; MVP publik = M1–M8 + M9 Fase 1 sesuai ROADMAP + STARTER); batasan tetap; North Star tidak berubah. Tanpa segmen/fitur baru | docs | `docs/SSOT/Gerailo_Blueprint.md` §1–4 | [ ] |
| C4 | **§5–6 label status jujur**: Work Mode = tidak termasuk MVP publik → backlog pengembangan berikutnya (visi katalog layanan dipertahankan berlabel); §5.4 empat mode harga = konsep backlog (katalog MVP menampilkan `harga`/`harga_promo`); klarifikasi chip status stok; §6 hapus 2 rujukan PNG (`assets/ekosistem-gerailo.png`, `assets/struktur-katalog.png`) — tabel 5 tahap tetap | docs | `docs/SSOT/Gerailo_Blueprint.md` §5–6 | [ ] |
| C5 | **§8–9 modul & model data = skema terkunci**: §8.1 MVP list = M1–M9 aktual + status jujur (M1 `[~]` sisa edit profil/pengaturan; M8 `[~]` sisa PDF print/resi link/template WA); Smart Paste naik inti (M3); §8.2+§8.3 digabung "Backlog pengembangan berikutnya" (kelompok melengkapi-dasar + fitur-advance); §9.1 peta entitas per Redaksi R3 (katalog = filter produk M2 + `store_profiles`; entitas katalog terpisah = opsi ditunda; PostHog `katalog_view`{slug} / `wa_click`{slug,item_id}; `orders.source` enum manual/catalog Fase 2 additive; tanpa objek Invoice; jurnal double-entry + COA 19; Attachment → bukti bayar signed URL; backlog: Slug Alias, Membership multi-bisnis); §9.3 per Redaksi R4 (jurnal immutable + platform tidak pegang dana buyer) | docs | `docs/SSOT/Gerailo_Blueprint.md` §8–9 | [ ] |
| C6 | **§12/14/15/19–21 + terbit v2.1**: §12.2 STARTER = paket eksekusi rilis (kuota AI, billing QRIS/link, fallback manual); Free/Pro/Business tetap berlabel hipotesis; §14 menunjuk ROADMAP.md (semantik milestone saja); §15 sumber metrik PostHog Fase 1 (skema event dikunci) + tabel agregat Fase 2; §19–21 peta dokumen aktual (PRODUCT/DATA-MODEL/UI-UX/TECH-STACK/ROADMAP) + hierarki rules/00 #12 + penegasan `.md` = sumber, docx/pdf = artefak; §20 tabel keputusan final diperbarui (stack, URL, tulis publik, Smart Paste, katalog Fase 1, `orders.source`, status rilis); meta v2.1 + riwayat versi per Redaksi R5 | docs | `docs/SSOT/Gerailo_Blueprint.md` §12/14/15/19–21 + header | [ ] |
| C7 | **Sweep repo + pointer + PDF v2.1**: (a) sweep 3 istilah terlarang di `AGENTS.md`, `docs/ROADMAP.md`, `docs/MODULES/M9-DIGITAL-CATALOG.md`, SSoT (mapping kontrak; "Bulan 2"/"bulan ke-2" tanggal TIDAK disentuh); (b) pointer AGENTS SSoT → `docs/SSOT/Gerailo_Blueprint.md` v2.1 (docx/pdf = artefak); (c) LESSONS "PERLU SSoT v1.x" → ditandai terselesaikan oleh v2.1; (d) regenerasi `docs/SSOT/Gerailo_Blueprint.pdf` dari `.md` final via skrip sementara di `%TEMP%\opencode` (npx marked → HTML → Playwright `page.pdf()`; skrip TIDAK di-commit); sanity PDF >50 KB | docs | AGENTS.md, ROADMAP.md, MODULES/M9, LESSONS, SSoT pdf | [ ] |
| C8 | **Evidence + penutup**: `docs/evidence/ssot-v2-1/checklist.json` (hasil sweep G1–G5 + daftar commit C0–C7 + short hash + CI run id hijau + tanggal; isi minimal per kontrak Q4); LESSONS entri **#78** penutup sesi (termasuk catat deviasi routing GLM semua task); status AGENTS diperbarui (SSoT v2.1 terbit) → commit → push → CI hijau final | docs | `docs/evidence/ssot-v2-1/`, LESSONS, AGENTS | [ ] |

Prefix commit: `Docs: <task>` (preseden docs-only `52b6181 Docs: tutup M4 …`);
hanya file yang tercantum di lane yang boleh masuk setiap commit.

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof (cara bukti gagal) | File |
|---|---|---|---|---|---|
| G1 | Sweep istilah terlarang | 3 istilah dari ACC Q3: `pasca-launch`, `jalur fitur lanjutan setelah launch`, `Bulan 2+` × target {docs/SSOT/Gerailo_Blueprint.md, AGENTS.md, docs/ROADMAP.md, docs/MODULES/*.md} | grep -c tiap istilah = **0** | Baseline sebelum C7: grep > 0 (angka hit dicatat per istilah di checklist.json) | output grep → checklist.json |
| G2 | Rujukan gambar rusak | Kontrak Gate #5 (PNG = artefak luar repo) | 0 baris `![…](assets/…)` / `assets/*.png` di SSoT | Baseline: 2 rujukan (`ekosistem-gerailo.png`, `struktur-katalog.png`) — hilang dari repo | grep SSoT |
| G3 | Klaim faktual basi = 0 | Kontrak founder + TECH-STACK + rules/00 §13–14; daftar klaim: `Supabase Edge Functions`, `{slug}/o/`, `/{slug}/catalog`, `catalog_items`, `catalog_categories`, `catalog_item_images`, `catalog_metrics` (sebagai baseline, bukan opsi-ditunda), `tanpa form input publik`, `pencatatan keuangan operasional sederhana`, angka basi {432, 434, 458, 475, 498, 499, 533} sebagai "kanonik" | grep -c tiap klaim di SSoT final = **0**; klaim kanonik wajib ADA: `Cloudflare Workers`, `/t/:token`… (angka 557/213/CI `46239120763` hanya di §19–21 bila dikutip) | Baseline: grep > 0 per klaim (hitung sebelum commit terkait) | grep → checklist.json |
| G4 | CI quality hijau per push | HARD-RULES #5 (angka kanonik = CI hijau terakhir) | `gh run` conclusion = success setiap commit; bundle staging tetap `index-37yR0Fr3.js` (docs bukan input bundle) | Run merah = stop condition (c): fix 1×; merah 2× berturut → berhenti & lapor | CI run id → checklist.json |
| G5 | Rujukan § internal konsisten (tambahan ACC Q3) | Daftar heading SSoT final | Setiap `§N.N` / `Bagian N.N` / `Bagian N` menunjuk heading yang ADA (0 dangling) | Parsing daftar heading vs daftar rujukan; baseline harus 0 dangling; revisi yang menghapus/rename section tanpa memperbaiki rujukan = FAIL | grep → checklist.json |

> Fixture diturunkan dari dokumen (kontrak founder, TECH-STACK, rules/00), bukan
> dari kode. Tidak ada guard DB/kode baru — HARD-RULES #3 (RED probe) dipenuhi
> lewat bukti MERAH berupa hit grep baseline sebelum sweep (G1–G3).

### Test pendukung

- Negatif scope: `git diff --name-only` tiap commit hanya menyentuh berkas lane
  (dilarang: `apps/**`, `packages/**`, `.github/**`, migrasi).
- Edge: `git diff --check` bersih (whitespace) tiap commit; file `.md` UTF-8
  tanpa BOM (edit via tool `edit`/node fs, bukan `Set-Content -Encoding UTF8` PS5);
  sanity artefak: PDF ter-render, size > 50 KB, jumlah halaman > 5.

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| L1 SSoT-dok | GLM (semua task — deviasi routing di-ACC) | `docs/SSOT/Gerailo_Blueprint.md` (+ add `.md`/`.pdf` baseline di C0) | **serial** C0→C6 | CI hijau per push |
| L2 sweep/pointer | GLM | `AGENTS.md`, `docs/ROADMAP.md`, `docs/MODULES/M9-DIGITAL-CATALOG.md`, `LESSONS-LEARNED.md` (bagian PERLU SSoT), `docs/SSOT/Gerailo_Blueprint.pdf` | serial, setelah C6 | CI hijau |
| L3 evidence | GLM | `docs/evidence/ssot-v2-1/`, `LESSONS-LEARNED.md` (#78), `AGENTS.md` (status) | serial, terakhir | CI hijau final |

- Satu penulis serial untuk ketiga lane (dokumen keputusan butuh satu suara;
  kontrak ACC routing "GLM semua task"). Tanpa subagent/paralel.
- **Larangan mutlak lane mana pun:** `apps/**`, `packages/**` (kode, migrasi,
  RPC, RLS, test), `.github/**`, secrets/env, tag/deploy produksi.
- Lane aman yang boleh berjalan bersamaan: riset baca-only (tidak dipakai —
  konteks sudah lengkap).

## Definition of Done

- [ ] 9 commit C0–C8 ter-push, CI hijau (quality 4/4) pada tiap push; CI run id
      final + hash bundle staging (`index-37yR0Fr3.js`, tidak berubah) tercatat
- [ ] G1–G5 hijau dengan bukti MERAH (angka hit baseline) di checklist.json
- [ ] Verify manual: buka diff per commit (review founder di akhir via laporan +
      diff ringkas — pengganti review per-commit per ACC); buka PDF v2.1 hasil
      regenerasi (bukan smoke HP — tidak ada perubahan aplikasi)
- [ ] Review MERGE: rules/00 (khususnya #11 bahasa Indonesia, #12 hierarki —
      perubahan SSoT lewat changelog v2.1, bukan edit diam-diam) + HARD-RULES #5/#6
- [ ] Evidence `docs/evidence/ssot-v2-1/checklist.json` (isi minimal: sweep per
      istilah = 0, daftar commit C0–C8 + short hash, CI run id, tanggal)
- [ ] Pointer AGENTS.md = `Gerailo_Blueprint.md` v2.1 (sumber); docx/pdf = artefak
- [ ] LESSONS "PERLU SSoT v1.x" ditandai selesai + entri #78
- [ ] Status AGENTS.md diperbarui; laporan `/ecc-laporan`
- [ ] Tanpa deploy produksi, tanpa tag, tanpa perubahan kode/migrasi

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| SSoT di puncak hierarki — redaksi salah menjadi "kebenaran" yang menimpa repo | Commit kecil per bagian (diff reviewable); setiap klaim faktual disilang ke AGENTS/LESSONS/TECH-STACK sebelum ditulis; stop condition (b) untuk keputusan baru |
| Overreach sweep (mengubah kalimat di luar maksud founder) | Hanya 3 pola terlarang + heading ROADMAP yang di-ACC; "Bulan 2"/"bulan ke-2" (rentang tanggal) TIDAK disentuh; mapping kata-demi-kata di kontrak |
| Tooling PDF gagal | Sudah diverifikasi `npx marked@18.3.0` + Playwright PDF OK; skrip sementara di `%TEMP%\opencode` (tidak masuk repo); gagal → stop condition (b), lapor founder |
| CI merah pada commit docs | Stop condition (c): fix 1×; merah 2× berturut → berhenti & lapor (ACC founder) |
| Encoding/BOM korup saat edit file besar | Edit via tool `edit`/node fs (UTF-8 tanpa BOM); `git diff --check` tiap commit; sanity PDF |
| Angka basi masuk SSoT | G3 (daftar angka terlarang) + kutip hanya dari AGENTS/LESSONS kanonik (557 / 213 / CI `46239120763`) |

**Rollback:** `git revert` per commit (docs-only, aman); baseline v2.0 tetap
utuh di history C0; tanpa rollback infra (tidak ada deploy/tag).

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **Push gabungan C1–C4** (`git push` mengirim semua commit lokal) dalam satu CI run
  `46363420127` — commit tetap atomik di history; C5 dan C6 dipush satu per satu
  (`46363851416`, `46364179003`). Tidak ada perubahan isi.
- **§20 dipusatkan di C6** (bukan dipecah C2/C6) agar tabel keputusan final berubah
  dalam satu commit yang reviewable.
- **G3 diperhalus:** istilah `Supabase Edge Functions` dan nama entitas katalog
  terpisah tetap muncul HANYA dalam kalimat "tidak dipakai"/"ditunda" (wajib per
  kontrak Gate #1/A1). Assert = 0 untuk pemakaian sebagai baseline; verifikasi
  konteks per-baris (ALLOWED) dicatat di checklist.json.
- **Routing model GLM semua task** = deviasi yang SUDAH di-ACC founder (dicatat di
  LESSONS #78).

## BACKLOG (temuan sesi ini yang di luar scope)

- — (diisi saat berjalan; eksisting tetap tercatat: cancel order yatim
  `ORD-20261129-004..006`, sisa M8 {PDF print, resi link-tracking, template WA},
  hardening W4 — TIDAK dibuka sesi ini)
