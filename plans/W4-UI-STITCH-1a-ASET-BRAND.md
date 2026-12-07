# W4-UI-STITCH-1a-ASET-BRAND — Micro-slice aset brand (logo/splash/icon/favicon)

> dibuat 7 Des 2026 · status: **SELESAI — PRODUKSI 7 Des (tag
> `brand-assets-production-v1` → `4f1d914`)** · micro-slice di antara Modul 1 dan Modul 2
> (ACC founder: icon homescreen dibutuhkan pilot 17 Des) · tag pola #75 ·
> freeze: **tanpa `vite.config.ts`, tanpa dependensi baru, tanpa logic baru,
> file statis saja** · `design/stitch/` = sumber visual; **TIDAK regenerate via
> MCP** (MCP Stitch = backlog pasca-launch).

## 0. Temuan audit (fakta, sebelum rencana)

Audit 7 Des menemukan placement **sudah ada dan live sejak commit `8252df5`
(23 Nov, "Brand: pasang logo, favicon, dan splash final")**:

| Aset Stitch (`design/stitch/…`) | Dimensi file Stitch | Placement existing (`apps/web/public/…`) | Dimensi | Status |
|---|---|---|---|---|
| `logo_splash_screen_gerailo/screen.png` | 1200×1024 | `branding/splash.png` | 1200×1024 | **byte-identik** (sha256 `8dee1137…`) — sudah diadopsi |
| `icon_pwa_homescreen_gerailo_512x512/screen.png` | **200×200 (preview)** | `icons/icon-192.png`, `icons/icon-512.png` | 192/512 | desain identik; resolusi public LEBIH TINGGI dari file Stitch (preview) → **jangan diganti** (upscale = kualitas turun) |
| idem | 200×200 | `icons/icon-maskable-192.png`, `icon-maskable-512.png` | 192/512 | identik + safe-zone maskable OK |
| `favicon_address_bar_gerailo_64x64/screen.png` | **200×200 (preview)** | `favicon.png` (64), `favicon-32.png` (32), `icons/apple-touch-icon.png` (180) | 32/64/180 | identik, resolusi target sudah ada |

Referensi `apps/web/index.html` (sudah benar, **tidak diubah**):
`favicon.png` 64 · `favicon-32.png` 32 · `icons/apple-touch-icon.png` ·
`branding/splash.png` (apple-touch-startup-image).
Manifest PWA di `vite.config.ts` **sudah** menunjuk `/icons/icon-{192,512}.png`
(`any`) + `/icons/icon-maskable-{192,512}.png` (`maskable`) — **file yang sama
dengan yang dipoles; config TIDAK disentuh** (freeze).

**Gap nyata yang tersisa (satu-satunya delta kode):**
1. **`icons/apple-touch-icon.png` = RGBA (alpha)** dengan sudut transparan.
   Apple mensyaratkan ikon **opaque** — iOS dapat mengomposit alpha dengan latar
   gelap/aneh di homescreen. Perbaikan = turunkan ulang 180×180 **opaque
   full-bleed** dari master `icon-512.png` (tanpa desain baru, tanpa MCP).
2. `apple-touch-startup-image` menunjuk splash 1200×1024 yang **tidak cocok
   dimensi iPhone mana pun** → referensi inert di iOS modern. **Matrix splash
   iOS = item B** (per ruling founder) — tidak dipaksa masuk scope; link
   dibiarkan (harmless) dan dicatat di §Deviasi.

> Catatan ekspektasi: tidak ada penggantian file ikon/favicon/manifest —
> placement sudah sesuai Stitch. Cycle ini = verifikasi + 1 polish (apple-touch
> opaque) + **bukti homescreen** (DoD founder).

## 1. Tujuan sesi & kondisi akhir staging

Setelah sesi: 4 aset brand terverifikasi placement-nya per-file (tabel §2),
`apple-touch-icon.png` opaque 180×180 (iOS bersih, tanpa latar gelap), manifest
PWA + index.html terbukti menunjuk aset yang ada dan dilayani 200 di staging &
produksi, dan **homescreen Android + iOS menampilkan ikon Gerailo** dengan bukti
screenshot before/after. Vitest **tetap 372**, pgTAP **tetap 678**, lint/
typecheck/build hijau; tag `brand-assets-production-v1` sebelum docs (#75).

## 2. Tabel placement per-file (DIBEKUKAN untuk ACC founder)

| # | File target | Aksi | Sumber | Catatan |
|---|---|---|---|---|
| 1 | `apps/web/public/icons/apple-touch-icon.png` | **GANTI** (derive 180×180 opaque, squircle di atas warna tepi teal yang di-sample dari `icon-512.png`; tanpa desain baru) | `icon-512.png` (master existing) | satu-satunya file yang berubah; PNG menjadi RGB (tanpa alpha) |
| 2 | `apps/web/public/icons/icon-192.png` | verifikasi saja (tidak diubah) | existing (identik Stitch) | DoD: dimensi 192×192, RGB/RGBA sah, dilayani 200 |
| 3 | `apps/web/public/icons/icon-512.png` | verifikasi saja | existing | idem 512 |
| 4 | `apps/web/public/icons/icon-maskable-192.png` | verifikasi saja | existing | safe-zone ada |
| 5 | `apps/web/public/icons/icon-maskable-512.png` | verifikasi saja | existing | idem |
| 6 | `apps/web/public/favicon.png` (64) | verifikasi saja | existing | dipakai tab browser |
| 7 | `apps/web/public/favicon-32.png` (32) | verifikasi saja | existing | idem |
| 8 | `apps/web/public/branding/splash.png` | verifikasi saja (byte-identik Stitch) | existing | startup link inert → §Deviasi (matrix = B) |
| 9 | `apps/web/index.html` | **TIDAK diubah** (sudah benar) | — | verifikasi 4 referensi |
| 10 | `apps/web/vite.config.ts` | **TIDAK disentuh** (freeze) | — | manifest icons sudah lengkap + maskable |

## 3. Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Selesai |
|---|---|---|---|---|
| 1 | Audit + screenshot BEFORE homescreen (Android terpasang bundle produksi sekarang; iOS founder-manual bila tak ada perangkat) | evidence | `docs/evidence/ui-stitch-brand/before/` | [x] |
| 2 | RED probe: buktikan `apple-touch-icon.png` saat ini RGBA/alpha (`colorType=6`) + render iOS-mock gelap | probe | `docs/evidence/ui-stitch-brand/red-apple-touch.txt` | [x] |
| 3 | Script derive `scripts/derive-brand-icon.mjs` (Playwright render 180×180 opaque dari `icon-512.png`; tanpa dependensi baru, tanpa MCP) | tooling | `scripts/derive-brand-icon.mjs` | [x] |
| 4 | Jalankan derive → `apps/web/public/icons/apple-touch-icon.png` opaque (RGB) → verifikasi `colorType=2`, 180×180 | aset | `apps/web/public/icons/apple-touch-icon.png` | [x] |
| 5 | `pnpm lint` + `typecheck` + `test` (372) + `build` hijau; cek `dist/` memuat ikon; `check:mojibake` | ops | — | [x] |
| 6 | Deploy staging (CI push) → capture AFTER di staging (asset 200 + manifest + homescreen) | ops/evidence | `docs/evidence/ui-stitch-brand/after/` | [x] |
| 7 | ACC promosi → production deploy → **smoke pasca-deploy produksi**: `/icons/apple-touch-icon.png` 200 `image/png` opaque, manifest (192/512 any+maskable), favicon, splash; homescreen produksi | ops | — | [x] |
| 8 | Tag **`brand-assets-production-v1` SEBELUM docs** (#75) → laporan/AGENTS/LESSONS/REVIEW/ROADMAP | docs | — | [x] |

## 4. Golden test matrix (tanpa unit test baru — DoD founder: Vitest 372 tetap)

| # | Bukti | Fixture/sumber | Assert | RED proof | File |
|---|---|---|---|---|---|
| B1 | apple-touch opaque | syarat Apple (ikon opaque, tanpa alpha) + master `icon-512.png` | PNG `colorType=2` (RGB), 180×180, tidak ada piksel alpha | probe `colorType=6` (RGBA) sebelum derive tersimpan | `docs/evidence/ui-stitch-brand/red-apple-touch.txt` |
| B2 | placement lengkap | tabel §2 | semua 8 file ada; dimensi header PNG sesuai (32/64/180/192/512); splash sha256 = Stitch | n/a (audit) | `retest-results.json` |
| B3 | served di staging & produksi | `index.html` + manifest `vite.config.ts` | HTTP 200 + `content-type: image/png` untuk apple-touch/icon-192/512/maskable/favicon/splash; manifest memuat 4 entri ikon | — | output smoke |
| B4 | homescreen | DoD founder | screenshot ikon Gerailo di homescreen Android (sebelum/sesudah) + iOS (founder-manual ≤24 jam) | — | `before/`, `after/` |
| B5 | regresi | kanonik | Vitest **372** tetap, pgTAP **678** tetap (nol DB), lint/typecheck/build hijau | — | CI |

## 5. Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| Aset (suci) | 1 penulis | `apps/web/public/icons/apple-touch-icon.png`, `scripts/derive-brand-icon.mjs` | serial | RED probe B1 → opak |
| Evidence/docs | 1 penulis (setelah aset) | `docs/evidence/ui-stitch-brand/**`, AGENTS/LESSONS/REVIEW/ROADMAP/plan | serial-setelah-commit | tag #75 |
| DILARANG | — | `apps/web/vite.config.ts`, `apps/web/index.html` (hanya verifikasi), `packages/supabase/**`, `apps/worker/**`, `package.json` (tanpa dependensi baru), file ikon lain (no-op) | — | stop condition |

## 6. Definition of Done

- [x] Placement per-file §2 terbukti (8 file, dimensi, sha256 splash = Stitch)
- [x] `apple-touch-icon.png` opaque RGB 180×180; RED probe alpha tersimpan
- [x] Vitest **372** tetap (tanpa test baru) · pgTAP **678** tetap · lint/typecheck/build/mojibake hijau
- [x] Screenshot **homescreen before/after Android** + iOS (founder ≤24 jam, hasil ke evidence) — Android terbukti (after); before = belum terpasang; iOS founder-manual
- [x] Smoke pasca-deploy produksi: 8 URL aset 200 `image/png` + manifest 4 ikon
- [x] Tag `brand-assets-production-v1` SEBELUM docs; REVIEW MERGE; AGENTS/LESSONS/ROADMAP
- [x] Nol perubahan `vite.config.ts`/`index.html`/dependensi/logic; evidence tanpa PII

## 7. Risiko & mitigasi & rollback

| Risiko | Mitigasi |
|---|---|
| Derive mengubah tampilan ikon iOS (warna latar beda) | latar = warna tepi teal yang di-sample dari `icon-512.png`; screenshot before/after founder |
| Playwright render menghasilkan alpha | assert `colorType=2` + cek piksel sudut; bila alpha → set `body{background}` + `omitBackground:false` |
| Cache ikon homescreen (PWA lama) | uji dengan uninstall/reinstall di perangkat uji; catat di evidence |
| Founder mengharapkan penggantian ikon | tabel §0/§2 jujur: placement sudah ada sejak `8252df5`, resolusi publik > preview Stitch |
| Splash iOS matrix | item B (ruling); link inert dibiarkan + dicatat §Deviasi |
| Rollback | revert 1 file (`apple-touch-icon.png`) ke commit sebelumnya; DB nol perubahan |

## 8. Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **Splash iOS matrix = item B** (ruling founder): file splash 1200×1024
  byte-identik Stitch; `apple-touch-startup-image` tanpa media query tidak
  cocok dimensi iPhone → inert, dibiarkan (harmless). Penanganan matrix
  (multi-resolusi + media queries) = backlog beta.
- **Tidak ada penggantian icon/favicon/manifest**: resolusi target sudah benar
  dan desain identik; file Stitch = preview 200×200 (upscale dilarang).

## 9. BACKLOG (di luar scope)

- **B**: splash iOS matrix (multi-resolusi 1179×2556/1290×2796 dll + media queries).
- **C**: `apple-touch-icon` varian dark/tinted (iOS 18) bila diminta pilot.
- **C**: MCP Stitch generate aset vektor/export beresolusi tinggi pasca-launch.

## 10. Review (/ecc-review — 7 Des 2026)

### Bukti dikumpulkan

- **Commit sesi** (`689f23f..0cf0c26`, 4 commit, satu task satu commit):
  `b4fb51a` Docs plan (fase PLAN) → `d10634f` task 2–5 (aset + RED + derive +
  regresi) → `4f1d914` task 6 (bukti staging + homescreen Android) → `0cf0c26`
  task 8 (laporan penutup). Task 7 = **ops murni** (ACC produksi + deploy CI +
  smoke) tanpa commit kode — buktinya di `retest-results.json`.
- **Diffstat 16 berkas**: 1 aset (`apple-touch-icon.png`), 2 script baru
  (`derive-brand-icon.mjs`, `verify-brand-assets.mjs`), 4 evidence PNG, 3 JSON
  evidence, plan, AGENTS/LESSONS/REVIEW/ROADMAP. **Nol** berkas di
  `apps/web/src`, `packages/`, `packages/supabase`, `vite.config.ts`,
  `index.html`, `wrangler`, `.github` (verifikasi `git diff --name-only`).
- **Angka test** (diproduksi ulang saat review): pgTAP **`Files=23, Tests=678`**
  dibaca langsung dari log CI hijau final `47722397055` (conclusion `success`) —
  kanonik tetap, **nol deviasi** (nol perubahan DB). Vitest **372 tetap**
  (tanpa test baru — DoD ACC founder). Lint 0 error (1 warning lama),
  typecheck hijau, build hijau (dist apple-touch 180×180 `colorType=2`).
- **Provenance deploy**: tag `brand-assets-production-v1` → `4f1d914`
  (dibuat SEBELUM docs, pola #75, pushed); CI produksi `47721383181`
  (approval founder); bundle `index-i4rKqzIH.js` (JS tak berubah); Worker
  `b346d007-9637-43aa-acfd-56ecc273aa82`; rollback `299f2e3d-…`; migrasi
  "up to date"; smoke produksi 8/8 aset 200 `image/png` + manifest 4 ikon +
  `app.gerailo.com` apple-touch 200 (`produksi/verify-production.json`).

### Audit HARD-RULES

- [x] **Core posting tunggal** — n/a: nol RPC, nol DB; tidak ada INSERT manual.
- [x] **Tanpa enum/status baru** — nol perubahan DB/migrasi.
- [x] **Guard punya bukti MERAH** — `red-apple-touch.txt`: file lama
      `colorType=6` (alpha, melanggar syarat Apple) terbukti SEBELUM derive;
      sesudah = `colorType=2` opaque (IHDR 180×180 diverifikasi lokal + staging
      + produksi).
- [x] **Retur HPP snapshot** — n/a (tidak menyentuh stok/jurnal).
- [x] **pgTAP kanonik = CI hijau terakhir** — `Files=23, Tests=678` cocok,
      selisih 0.
- [x] **Provenance deploy lengkap** — CI run, bundle hash, Worker Version ID,
      tag, rollback semua tercatat di `retest-results.json` + AGENTS.

### Audit rules/00 + domain

- [x] Jurnal immutable — tidak tersentuh (nol berkas DB).
- [x] Tidak ada query lintas usaha — nol kode aplikasi berubah (aset statis saja).
- [x] Uang BIGINT — n/a (tidak ada logika uang).
- [x] Secret-scan 2 script baru: tanpa `service_role` / `LLM_API_KEY` / `sk-` /
      `Bearer` / token (grep bersih); script hanya fetch URL publik.
- [x] Scope: hanya delta brand yang di-ACC; nol fitur baru; deviasi (splash iOS
      matrix) diklasifikasi item B sesuai ruling — tidak dikerjakan.
- [x] `rules/03` (git/deploy): commit kecil, deploy produksi HANYA via
      `production.yml` + approval founder + smoke pasca-deploy; rollback
      terdokumentasi.

### Temuan

- **Nol temuan blokir.**
- Catatan non-blokir: (1) iOS homescreen = founder-manual ≤24 jam (checklist di
  `retest-results.json`; hasil screenshot menyusul ke evidence); (2) evidence
  homescreen Android = screencap launcher penuh (≈3 MB PNG) — diterima sebagai
  bukti visual, metode capture patuh (tanpa `adb shell input`/uiautomator).

### Verdict: **MERGE** — 7 Des 2026

Semua checklist lolos; test hijau (pgTAP 678 / Vitest 372 tetap); bukti lengkap
dengan provenance. Sesi ditutup; REVIEW.md sudah memuat verdict yang sama.
